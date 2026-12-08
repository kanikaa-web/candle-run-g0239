"use strict";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

const COLS = 25;
const ROWS = 17;
const TILE = 28;

const LEVELS = [
    { name: "ABANDONED BASEMENT", keys: 1, ghosts: 1, drain: 1.3 },
    { name: "HAUNTED HOSPITAL", keys: 2, ghosts: 2, drain: 1.6 },
    { name: "DARK MANSION", keys: 3, ghosts: 3, drain: 1.9 },
    { name: "FORGOTTEN CATACOMBS", keys: 4, ghosts: 4, drain: 2.2 }
];

let maze = [];
let player;
let exit;
let keys = [];
let wax = [];
let ghosts = [];

let level = 0;
let candle = 100;
let keysFound = 0;
let runTime = 0;
let itemsCollected = 0;

let state = "menu";
let lastTime = 0;

let moveX = 0;
let moveY = 0;
let soundOn = true;

const activeDirections = new Set();

const directions = {
    up: [0, -1],
    down: [0, 1],
    left: [-1, 0],
    right: [1, 0]
};

// SOUND

let audioContext = null;

function sound(frequency, duration = 0.12) {
    if (!soundOn) return;

    try {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        audioContext = audioContext || new AudioContextClass();

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(0.03, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);

    } catch (error) {
        console.log("Audio unavailable");
    }
}

// MAZE GENERATION

function generateMaze() {

    maze = Array.from(
        { length: ROWS },
        () => Array(COLS).fill(1)
    );

    const stack = [[1, 1]];

    maze[1][1] = 0;

    while (stack.length > 0) {

        const [x, y] = stack[stack.length - 1];

        const options = [];

        const directionsList = [
            [0, -2],
            [0, 2],
            [-2, 0],
            [2, 0]
        ];

        for (const [dx, dy] of directionsList) {

            const nx = x + dx;
            const ny = y + dy;

            if (
                nx > 0 &&
                ny > 0 &&
                nx < COLS - 1 &&
                ny < ROWS - 1 &&
                maze[ny][nx] === 1
            ) {
                options.push([nx, ny, dx, dy]);
            }
        }

        if (options.length === 0) {
            stack.pop();
        } else {

            const choice =
                options[Math.floor(Math.random() * options.length)];

            const [nx, ny, dx, dy] = choice;

            maze[y + dy / 2][x + dx / 2] = 0;
            maze[ny][nx] = 0;

            stack.push([nx, ny]);
        }
    }

    exit = {
        x: COLS - 2,
        y: ROWS - 2
    };

    maze[exit.y][exit.x] = 0;
}

// RANDOM OPEN LOCATIONS

function getOpenSpots() {

    const spots = [];

    for (let y = 1; y < ROWS - 1; y++) {
        for (let x = 1; x < COLS - 1; x++) {

            if (
                maze[y][x] === 0 &&
                Math.abs(x - 1) + Math.abs(y - 1) > 7 &&
                Math.abs(x - exit.x) + Math.abs(y - exit.y) > 4
            ) {
                spots.push({
                    x: x + 0.5,
                    y: y + 0.5
                });
            }
        }
    }

    for (let i = spots.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [spots[i], spots[j]] = [spots[j], spots[i]];
    }

    return spots;
}

// START LEVEL

function startLevel() {

    generateMaze();

    const config = LEVELS[level];

    player = {
        x: 1.5,
        y: 1.5,
        radius: 0.23
    };

    candle = 100;
    keysFound = 0;

    activeDirections.clear();
    moveX = 0;
    moveY = 0;

    keys = [];
    wax = [];
    ghosts = [];

    const spots = getOpenSpots();

    for (let i = 0; i < config.keys; i++) {
        if (spots.length) keys.push(spots.pop());
    }

    for (let i = 0; i < 3; i++) {
        if (spots.length) wax.push(spots.pop());
    }

    for (let i = 0; i < config.ghosts; i++) {

        if (!spots.length) break;

        const spot = spots.pop();

        ghosts.push({
            ...spot,
            radius: 0.23,
            speed: 0.4 + i * 0.08,
            direction: Math.random() * Math.PI * 2,
            turnTime: 0
        });
    }

    $("levelLabel").textContent =
        `${level + 1} - ${config.name}`;

    $("keyText").textContent =
        `0 / ${config.keys}`;

    $("candleText").textContent = "100%";
    $("candleBar").style.width = "100%";

    $("hintText").textContent =
        "Collect all keys and find the exit.";

    render();
}

// COLLISION

function isWall(x, y) {

    const tx = Math.floor(x);
    const ty = Math.floor(y);

    return (
        tx < 0 ||
        ty < 0 ||
        tx >= COLS ||
        ty >= ROWS ||
        maze[ty][tx] === 1
    );
}

function canMove(x, y, radius) {

    return (
        !isWall(x - radius, y - radius) &&
        !isWall(x + radius, y - radius) &&
        !isWall(x - radius, y + radius) &&
        !isWall(x + radius, y + radius)
    );
}

function moveActor(actor, dx, dy) {

    const nx = actor.x + dx;

    if (canMove(nx, actor.y, actor.radius)) {
        actor.x = nx;
    }

    const ny = actor.y + dy;

    if (canMove(actor.x, ny, actor.radius)) {
        actor.y = ny;
    }
}

// TIMER

function formatTime(seconds) {

    const total = Math.floor(seconds);

    const minutes = String(
        Math.floor(total / 60)
    ).padStart(2, "0");

    const secs = String(
        total % 60
    ).padStart(2, "0");

    return `${minutes}:${secs}`;
}

// OVERLAY

function showOverlay(title, message, eyebrow, showResume = false) {

    $("overlayTitle").textContent = title;
    $("overlayText").textContent = message;
    $("overlayEyebrow").textContent = eyebrow;

    $("resumeBtn").style.display =
        showResume ? "block" : "none";

    $("overlay").classList.remove("hidden");
}

function hideOverlay() {
    $("overlay").classList.add("hidden");
}

// GAME OVER

function gameOver(message) {

    state = "over";

    showOverlay(
        "GAME OVER",
        message,
        "THE FLAME IS GONE"
    );

    sound(80, 0.4);
}

// COLLECT ITEMS

function collectItems() {

    keys = keys.filter(key => {

        if (
            Math.hypot(
                player.x - key.x,
                player.y - key.y
            ) < 0.48
        ) {

            keysFound++;
            itemsCollected++;

            $("keyText").textContent =
                `${keysFound} / ${LEVELS[level].keys}`;

            $("hintText").textContent = "Key collected!";

            sound(700);

            return false;
        }

        return true;
    });

    wax = wax.filter(item => {

        if (
            Math.hypot(
                player.x - item.x,
                player.y - item.y
            ) < 0.48
        ) {

            candle = Math.min(100, candle + 24);

            itemsCollected++;

            $("hintText").textContent =
                "Candle power restored!";

            sound(450);

            return false;
        }

        return true;
    });

    if (
        Math.hypot(
            player.x - (exit.x + 0.5),
            player.y - (exit.y + 0.5)
        ) < 0.52
    ) {

        if (keysFound === LEVELS[level].keys) {
            nextLevel();
        } else {
            $("hintText").textContent =
                `Find ${LEVELS[level].keys - keysFound} more keys!`;
        }
    }
}

// LEVEL PROGRESSION

function nextLevel() {

    sound(850, 0.3);

    if (level < LEVELS.length - 1) {

        level++;

        startLevel();

        $("hintText").textContent =
            `Welcome to level ${level + 1}!`;

    } else {

        state = "won";

        showOverlay(
            "YOU ESCAPED!",
            `All four levels completed in ${formatTime(runTime)}. Items collected: ${itemsCollected}.`,
            "THE FLAME SURVIVED"
        );
    }
}

// GAME UPDATE

function update(dt) {

    if (state !== "playing") return;

    runTime += dt;

    candle -= LEVELS[level].drain * dt;

    if (candle <= 0) {

        candle = 0;

        gameOver("Your candle has burned out.");

        return;
    }

    const magnitude = Math.hypot(moveX, moveY) || 1;

    if (moveX || moveY) {

        moveActor(
            player,
            (moveX / magnitude) * 3 * dt,
            (moveY / magnitude) * 3 * dt
        );
    }

    ghosts.forEach(ghost => {

        ghost.turnTime -= dt;

        const dx = player.x - ghost.x;
        const dy = player.y - ghost.y;

        const distance = Math.hypot(dx, dy);

        if (distance < 4.2 && distance > 0.001) {

            moveActor(
                ghost,
                (dx / distance) * ghost.speed * dt,
                (dy / distance) * ghost.speed * dt
            );

        } else {

            if (ghost.turnTime <= 0) {

                ghost.direction = Math.random() * Math.PI * 2;
                ghost.turnTime = 1.5;
            }

            moveActor(
                ghost,
                Math.cos(ghost.direction) * ghost.speed * dt,
                Math.sin(ghost.direction) * ghost.speed * dt
            );
        }

        if (
            Math.hypot(
                player.x - ghost.x,
                player.y - ghost.y
            ) < 0.43
        ) {
            gameOver("A ghost caught you in the haunted maze.");
        }
    });

    if (state !== "playing") return;

    collectItems();

    $("candleBar").style.width =
        `${Math.max(0, candle)}%`;

    $("candleText").textContent =
        `${Math.ceil(candle)}%`;

    $("timeText").textContent =
        formatTime(runTime);
}

// DRAW GAME

function render() {

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#050809";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const offsetX = (canvas.width - COLS * TILE) / 2;
    const offsetY = (canvas.height - ROWS * TILE) / 2;

    ctx.save();
    ctx.translate(offsetX, offsetY);

    // MAZE

    for (let y = 0; y < ROWS; y++) {

        for (let x = 0; x < COLS; x++) {

            const px = x * TILE;
            const py = y * TILE;

            if (maze[y][x] === 1) {

                ctx.fillStyle = "#182020";
                ctx.fillRect(px, py, TILE, TILE);

                ctx.fillStyle = "#293330";
                ctx.fillRect(px + 1, py + 1, TILE - 2, 3);

                ctx.strokeStyle = "#0b1011";
                ctx.strokeRect(px, py, TILE, TILE);

            } else {

                ctx.fillStyle =
                    (x + y) % 2 ? "#111819" : "#131b1b";

                ctx.fillRect(px, py, TILE, TILE);
            }
        }
    }

    // EXIT

    ctx.fillStyle =
        keysFound >= LEVELS[level].keys
            ? "#d6a05d"
            : "#743b39";

    ctx.fillRect(
        exit.x * TILE + 5,
        exit.y * TILE + 3,
        TILE - 10,
        TILE - 5
    );

    // KEYS

    keys.forEach(key => {

        ctx.strokeStyle = "#f5c96e";
        ctx.lineWidth = 3;

        ctx.beginPath();

        ctx.arc(
            key.x * TILE,
            key.y * TILE,
            6,
            0,
            Math.PI * 2
        );

        ctx.stroke();
    });

    // CANDLE REFILLS

    wax.forEach(item => {

        ctx.fillStyle = "#e9b86a";

        ctx.beginPath();

        ctx.arc(
            item.x * TILE,
            item.y * TILE,
            5,
            0,
            Math.PI * 2
        );

        ctx.fill();
    });

    // GHOSTS

    ghosts.forEach(ghost => {

        ctx.save();

        ctx.translate(
            ghost.x * TILE,
            ghost.y * TILE
        );

        ctx.shadowBlur = 15;
        ctx.shadowColor = "#9ad9d0";

        ctx.fillStyle = "#a4c7c1";

        ctx.beginPath();
        ctx.arc(0, -2, 7, Math.PI, 0);
        ctx.lineTo(7, 7);
        ctx.lineTo(3, 4);
        ctx.lineTo(0, 8);
        ctx.lineTo(-3, 4);
        ctx.lineTo(-7, 7);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    });

    // PLAYER

    const px = player.x * TILE;
    const py = player.y * TILE;

    ctx.save();

    ctx.translate(px, py);

    ctx.shadowBlur = 12;
    ctx.shadowColor = "#f5bd65";

    ctx.fillStyle = "#d8b77c";

    ctx.beginPath();
    ctx.arc(0, 1, 7, 0, Math.PI * 2);
    ctx.fill();

    // CANDLE FLAME

    ctx.fillStyle = "#f8c76c";

    ctx.beginPath();

    ctx.ellipse(
        9,
        -8,
        3,
        6 + Math.sin(performance.now() / 55),
        0,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.restore();
    ctx.restore();

    // DARKNESS EFFECT

    const lightX = offsetX + player.x * TILE;
    const lightY = offsetY + player.y * TILE;

    const radius = 72 + candle * 1.15;

    ctx.save();

    ctx.fillStyle = "rgba(0,0,0,0.94)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.globalCompositeOperation = "destination-out";

    const light = ctx.createRadialGradient(
        lightX,
        lightY,
        10,
        lightX,
        lightY,
        radius
    );

    light.addColorStop(0, "rgba(0,0,0,1)");
    light.addColorStop(0.68, "rgba(0,0,0,0.88)");
    light.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = light;

    ctx.beginPath();
    ctx.arc(lightX, lightY, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // WARM CANDLE GLOW

    const glow = ctx.createRadialGradient(
        lightX,
        lightY,
        5,
        lightX,
        lightY,
        radius * 0.65
    );

    glow.addColorStop(0, "rgba(255,177,76,0.10)");
    glow.addColorStop(1, "rgba(255,177,76,0)");

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// GAME LOOP

function gameLoop(timestamp) {

    if (state !== "playing") return;

    const dt = Math.min(
        (timestamp - lastTime) / 1000,
        0.05
    );

    lastTime = timestamp;

    update(dt);
    render();

    if (state === "playing") {
        requestAnimationFrame(gameLoop);
    }
}

// START GAME

function startGame() {

    level = 0;
    runTime = 0;
    itemsCollected = 0;

    startLevel();

    $("menuScreen").classList.add("hidden");
    $("gameScreen").classList.remove("hidden");

    hideOverlay();

    state = "playing";

    lastTime = performance.now();

    requestAnimationFrame(gameLoop);
}

// PAUSE

function pauseGame() {

    if (state !== "playing") return;

    state = "paused";

    clearMovement();

    showOverlay(
        "PAUSED",
        "Your candle is still burning.",
        "TAKE A BREATH",
        true
    );
}

// RESUME

function resumeGame() {

    if (state !== "paused") return;

    hideOverlay();

    state = "playing";

    lastTime = performance.now();

    requestAnimationFrame(gameLoop);
}

// RESTART

function restartGame() {

    if (state === "won") {
        startGame();
        return;
    }

    startLevel();

    hideOverlay();

    state = "playing";

    lastTime = performance.now();

    requestAnimationFrame(gameLoop);
}

// MAIN MENU

function mainMenu() {

    state = "menu";

    clearMovement();

    hideOverlay();

    $("gameScreen").classList.add("hidden");
    $("menuScreen").classList.remove("hidden");
}

// MOVEMENT — supports multiple held keys and reliable key release

function refreshMovement() {

    let x = 0;
    let y = 0;

    activeDirections.forEach(direction => {
        x += directions[direction][0];
        y += directions[direction][1];
    });

    moveX = Math.max(-1, Math.min(1, x));
    moveY = Math.max(-1, Math.min(1, y));
}

function setDirection(direction) {

    if (state !== "playing") return;

    activeDirections.add(direction);
    refreshMovement();
}

function stopDirection(direction) {

    activeDirections.delete(direction);
    refreshMovement();
}

function clearMovement() {

    activeDirections.clear();
    moveX = 0;
    moveY = 0;
}

const keyboardDirections = {
    w: "up",
    arrowup: "up",
    s: "down",
    arrowdown: "down",
    a: "left",
    arrowleft: "left",
    d: "right",
    arrowright: "right"
};

// KEYBOARD

document.addEventListener("keydown", event => {

    const key = event.key.toLowerCase();
    const direction = keyboardDirections[key];

    if (direction || key === " ") {
        event.preventDefault();
    }

    if (key === "escape") {

        if (state === "playing") {
            pauseGame();
        } else if (state === "paused") {
            resumeGame();
        }

        return;
    }

    if (direction) {
        setDirection(direction);
    }
});

document.addEventListener("keyup", event => {

    const direction =
        keyboardDirections[event.key.toLowerCase()];

    if (direction) {
        event.preventDefault();
        stopDirection(direction);
    }
});

// PREVENT STUCK MOVEMENT

window.addEventListener("blur", clearMovement);

// MOBILE TOUCH CONTROLS

document.querySelectorAll("[data-dir]").forEach(button => {

    const direction = button.dataset.dir;

    button.addEventListener("pointerdown", event => {

        event.preventDefault();

        if (button.setPointerCapture) {
            button.setPointerCapture(event.pointerId);
        }

        setDirection(direction);
    });

    const release = event => {

        event.preventDefault();
        stopDirection(direction);
    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);

    button.addEventListener("lostpointercapture", () => {
        stopDirection(direction);
    });
});

// BUTTON EVENTS

$("playBtn").addEventListener("click", startGame);

$("pauseBtn").addEventListener("click", pauseGame);

$("resumeBtn").addEventListener("click", resumeGame);

$("restartBtn").addEventListener("click", restartGame);

$("menuBtn").addEventListener("click", mainMenu);

$("howBtn").addEventListener("click", () => {
    $("helpOverlay").classList.remove("hidden");
});

$("closeHelpBtn").addEventListener("click", () => {
    $("helpOverlay").classList.add("hidden");
});

$("soundBtn").addEventListener("click", () => {

    soundOn = !soundOn;

    $("soundBtn").textContent =
        soundOn ? "♫ SOUND ON" : "♫ SOUND OFF";

    if (soundOn) {
        sound(440);
    }
});

// AUTO PAUSE

window.addEventListener("blur", () => {

    if (state === "playing") {
        pauseGame();
    }
});

// INITIALIZE

generateMaze();

player = {
    x: 1.5,
    y: 1.5,
    radius: 0.23
};

render();