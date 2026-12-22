const TILE_SIZE = 20;
const COLUMNS = 32;
const ROWS = 20;
const START_SPEED_MS = 150;
const MIN_SPEED_MS = 70;

const canvas = document.getElementById("snake-canvas");
const ctx = canvas ? canvas.getContext("2d") : null;
const pausedOverlay = document.getElementById("snake-paused-overlay");
const exitOverlay = document.getElementById("snake-exit-overlay");
const exitButton = document.getElementById("snake-exit-btn");
const exitYesButton = document.getElementById("snake-exit-yes");
const exitNoButton = document.getElementById("snake-exit-no");
const pauseButton = document.getElementById("snake-pause-btn");
const applesCountEl = document.getElementById("snake-apples-count");
const statusText = document.getElementById("snake-status-text");

const images = {};
const directions = {
    ArrowUp: { x: 0, y: -1, name: "up" },
    ArrowDown: { x: 0, y: 1, name: "down" },
    ArrowLeft: { x: -1, y: 0, name: "left" },
    ArrowRight: { x: 1, y: 0, name: "right" },
    w: { x: 0, y: -1, name: "up" },
    s: { x: 0, y: 1, name: "down" },
    a: { x: -1, y: 0, name: "left" },
    d: { x: 1, y: 0, name: "right" }
};

let snake = [];
let direction = directions.ArrowRight;
let nextDirection = direction;
let food = null;
let bonusFood = null;
let bonusExpiresAt = 0;
let score = 0;
let state = "menu";
let resumeAfterExitCancel = false;
let lastStep = 0;
let lastBonusAt = 0;
let gameOverTimer = null;

function loadImage(name, file) {
    const image = new Image();
    image.src = "../assets/snake/" + file;
    images[name] = image;
}

loadImage("floorA", "tile-floor-a.svg");
loadImage("floorB", "tile-floor-b.svg");
loadImage("wall", "tile-wall-brick.svg");
loadImage("body", "snake-body.svg");
loadImage("apple", "food-apple.svg");
loadImage("bonus", "food-bonus-star.svg");
loadImage("skull", "icon-skull.svg");

for (const name of ["up", "down", "left", "right"]) {
    loadImage("head-" + name, "snake-head-" + name + ".svg");
    loadImage("tail-" + name, "snake-tail-" + name + ".svg");
}

function updateAppleCount() {
    if (applesCountEl) {
        applesCountEl.textContent = "APPLES: " + score;
    }
}

function randomEmptyCell() {
    let cell;
    let occupied;

    do {
        cell = {
            x: 1 + Math.floor(Math.random() * (COLUMNS - 2)),
            y: 1 + Math.floor(Math.random() * (ROWS - 2))
        };
        occupied = snake.some(function (part) {
            return part.x === cell.x && part.y === cell.y;
        });
        if (food && cell.x === food.x && cell.y === food.y) occupied = true;
        if (bonusFood && cell.x === bonusFood.x && cell.y === bonusFood.y) occupied = true;
    } while (occupied);

    return cell;
}

function resetGame(startDirection) {
    const centerX = Math.floor(COLUMNS / 2);
    const centerY = Math.floor(ROWS / 2);
    direction = startDirection || directions.ArrowRight;
    snake = [];
    for (let i = 0; i < 4; i++) {
        snake.push({
            x: centerX - direction.x * i,
            y: centerY - direction.y * i
        });
    }
    nextDirection = direction;
    score = 0;
    bonusFood = null;
    bonusExpiresAt = 0;
    lastBonusAt = performance.now();
    food = randomEmptyCell();
    updateAppleCount();
}

function startGame(startDirection) {
    resetGame(startDirection);
    state = "playing";
    lastStep = performance.now();
    if (statusText) statusText.textContent = "ARROWS / WASD TO MOVE";
    if (pausedOverlay) pausedOverlay.hidden = true;
    if (pauseButton) pauseButton.setAttribute("aria-pressed", "false");
}

function setPaused(paused) {
    if (state !== "playing" && state !== "paused") return;
    state = paused ? "paused" : "playing";
    if (pausedOverlay) pausedOverlay.hidden = !paused;
    if (pauseButton) {
        pauseButton.setAttribute("aria-pressed", String(paused));
        pauseButton.setAttribute("aria-label", paused ? "Resume game" : "Pause game");
        pauseButton.setAttribute("title", paused ? "Resume game" : "Pause game");
    }
}

function togglePause() {
    if (state === "playing") setPaused(true);
    else if (state === "paused") setPaused(false);
}

function openExitConfirm() {
    if (!exitOverlay) return;
    if (!exitOverlay.hidden) return;
    resumeAfterExitCancel = state === "playing";
    if (resumeAfterExitCancel) {
        setPaused(true);
    }
    exitOverlay.hidden = false;
    if (exitNoButton) exitNoButton.focus();
}

function closeExitConfirm() {
    if (exitOverlay) exitOverlay.hidden = true;
    if (resumeAfterExitCancel) {
        setPaused(false);
        resumeAfterExitCancel = false;
    }
    if (exitButton) exitButton.focus();
}

function leaveGame() {
    window.location.href = "../solo-home-page.html";
}

function finishGame() {
    state = "gameover";
    if (statusText) statusText.textContent = "GAME OVER";
    sessionStorage.setItem("arcadeMode", "solo");
    sessionStorage.setItem("selectedGame", "snake");
    sessionStorage.setItem("soloScore", String(score));
    sessionStorage.setItem("snakeApples", String(score));
    gameOverTimer = window.setTimeout(function () {
        gameOverTimer = null;
        window.location.href = "../game-over.html";
    }, 1100);
}

function changeDirection(event) {
    const chosenDirection = directions[event.key] || directions[event.key.toLowerCase()];
    if (!chosenDirection) return;
    event.preventDefault();

    if (chosenDirection.x + direction.x === 0 && chosenDirection.y + direction.y === 0) {
        return;
    }
    nextDirection = chosenDirection;
}

function stepGame(now) {
    if (state !== "playing") return;

    const speed = Math.max(MIN_SPEED_MS, START_SPEED_MS - score * 3);
    if (now - lastStep < speed) return;
    lastStep = now;
    if (bonusFood && now >= bonusExpiresAt) bonusFood = null;
    direction = nextDirection;

    const head = snake[0];
    const nextHead = {
        x: head.x + direction.x,
        y: head.y + direction.y
    };
    const eatsApple = nextHead.x === food.x && nextHead.y === food.y;
    const eatsBonus = bonusFood && nextHead.x === bonusFood.x && nextHead.y === bonusFood.y;
    const bodyToCheck = eatsApple || eatsBonus ? snake : snake.slice(0, -1);
    const hitBody = bodyToCheck.some(function (part) {
        return part.x === nextHead.x && part.y === nextHead.y;
    });

    if (nextHead.x <= 0 || nextHead.x >= COLUMNS - 1 ||
        nextHead.y <= 0 || nextHead.y >= ROWS - 1 || hitBody) {
        finishGame();
        return;
    }

    snake.unshift(nextHead);
    if (eatsApple) {
        score += 1;
        food = randomEmptyCell();
        updateAppleCount();
    } else if (eatsBonus) {
        score += 3;
        bonusFood = null;
        updateAppleCount();
    } else {
        snake.pop();
    }

    if (!bonusFood && now - lastBonusAt >= 9000) {
        if (Math.random() < 0.6) {
            bonusFood = randomEmptyCell();
            bonusExpiresAt = now + 4500;
        }
        lastBonusAt = now;
    }
}

function drawImage(name, x, y) {
    const image = images[name];
    if (image && image.complete && image.naturalWidth > 0) {
        ctx.drawImage(image, x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    }
}

function drawBoard() {
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLUMNS; x++) {
            const isWall = x === 0 || y === 0 || x === COLUMNS - 1 || y === ROWS - 1;
            if (isWall) {
                drawImage("wall", x, y);
            } else {
                drawImage((x + y) % 2 === 0 ? "floorA" : "floorB", x, y);
            }
        }
    }
}

function drawSnake() {
    for (let i = snake.length - 1; i >= 1; i--) {
        const part = snake[i];
        if (i === snake.length - 1) {
            const previous = snake[i - 1];
            const tailDirection = {
                x: part.x - previous.x,
                y: part.y - previous.y
            };
            let tailName = "right";
            if (tailDirection.x < 0) tailName = "left";
            else if (tailDirection.y < 0) tailName = "up";
            else if (tailDirection.y > 0) tailName = "down";
            drawImage("tail-" + tailName, part.x, part.y);
        } else {
            drawImage("body", part.x, part.y);
        }
    }

    if (snake.length > 0) {
        drawImage("head-" + direction.name, snake[0].x, snake[0].y);
    }
}

function drawGameOver() {
    const skull = images.skull;
    if (skull && skull.complete && skull.naturalWidth > 0) {
        ctx.drawImage(skull, canvas.width / 2 - 40, canvas.height / 2 - 70, 80, 80);
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.font = '18px "Press Start 2P", monospace';
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 + 38);
}

function draw() {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    drawBoard();
    if (food) drawImage("apple", food.x, food.y);
    if (bonusFood) drawImage("bonus", bonusFood.x, bonusFood.y);
    drawSnake();
    if (state === "gameover") drawGameOver();
}

function gameLoop(now) {
    if (state === "playing") stepGame(now);
    draw();
    window.requestAnimationFrame(gameLoop);
}

function handleKeyDown(event) {
    const dialogOpen = exitOverlay && !exitOverlay.hidden;

    if (event.key === "Escape") {
        event.preventDefault();
        if (dialogOpen) closeExitConfirm();
        else openExitConfirm();
        return;
    }
    if (dialogOpen) return;

    if (event.code === "Space") {
        event.preventDefault();
        if (state === "menu") startGame();
        else togglePause();
        return;
    }
    if (event.key === "p" || event.key === "P") {
        event.preventDefault();
        togglePause();
        return;
    }
    if (state === "menu") {
        const startDirection = directions[event.key] || directions[event.key.toLowerCase()];
        if (startDirection) {
            startGame(startDirection);
            event.preventDefault();
        }
    } else if (state === "playing") {
        changeDirection(event);
    }
}

if (canvas) {
    canvas.addEventListener("click", function () {
        if (state === "menu") startGame();
    });
}
if (pauseButton) pauseButton.addEventListener("click", togglePause);
if (exitButton) exitButton.addEventListener("click", openExitConfirm);
if (exitYesButton) exitYesButton.addEventListener("click", leaveGame);
if (exitNoButton) exitNoButton.addEventListener("click", closeExitConfirm);
document.addEventListener("keydown", handleKeyDown);

resetGame();
draw();
window.requestAnimationFrame(gameLoop);
