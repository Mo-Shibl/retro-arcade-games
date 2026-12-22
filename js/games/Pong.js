const DUO_TARGET = 3;
const SOLO_TARGET = 10;

let mode = "solo";
if (sessionStorage.getItem("arcadeMode") === "duo") {
    mode = "duo";
}
if (mode !== "duo") {
    window.location.href = "../multiplayer-home-page.html";
}

const p1Name = sessionStorage.getItem("player1Name") || "Player 1";
const p2Name = sessionStorage.getItem("player2Name") || "Player 2";

const pageTitleEl = document.getElementById("game-page-title");
const soloStatsPanel = document.getElementById("solo-stats-panel");
const duoStatsPanel = document.getElementById("duo-stats-panel");
const canvas = document.getElementById("game-canvas");
const ctx = canvas ? canvas.getContext("2d") : null;
const startOverlay = document.getElementById("start-overlay");
const startMatchBtn = document.getElementById("start-match-btn");
const statusText = document.getElementById("pong-status-text");
const pongMenuCopy1 = document.getElementById("pong-menu-copy");
const pongMenuCopy2 = document.getElementById("pong-menu-copy-2");
const pausedOverlay = document.getElementById("paused-overlay");
const exitOverlay = document.getElementById("exit-confirm-overlay");
const pauseBtn = document.getElementById("pause-btn");
const exitBtn = document.getElementById("exit-btn");
const confirmExitYes = document.getElementById("confirm-exit-yes");
const confirmExitNo = document.getElementById("confirm-exit-no");

const soloStatsBar = document.getElementById("solo-stats-bar");
const duoP1NameEl = document.getElementById("duo-p1-name");
const duoP2NameEl = document.getElementById("duo-p2-name");
const duoP1Bar = document.getElementById("duo-p1-bar");
const duoP2Bar = document.getElementById("duo-p2-bar");
const duoP1Crown = document.getElementById("duo-p1-crown");
const duoP2Crown = document.getElementById("duo-p2-crown");

const targetScore = mode === "duo" ? DUO_TARGET : SOLO_TARGET;
const field = { x: 24, y: 68, width: 592, height: 320 };
const paddleWidth = 24;
const paddleHeight = 104;
const ballSize = 16;
const paddleSpeed = 420;

let state = "menu";
let p1Score = 0;
let p2Score = 0;
let soloScore = 0;
let lastTime = 0;
let resetTime = 0;
let ballSpeed = 5;
let keys = {};
let gameOverTimer = null;
let statusBeforePause = "PRESS SPACE TO START";
let resumeAfterExitCancel = false;

const paddle1 = {
    x: 44,
    y: field.y + (field.height - paddleHeight) / 2
};

const paddle2 = {
    x: field.x + field.width - 44 - paddleWidth,
    y: field.y + (field.height - paddleHeight) / 2
};

const ball = {
    x: field.x + field.width / 2 - ballSize / 2,
    y: field.y + field.height / 2 - ballSize / 2,
    vx: 5,
    vy: 2.5
};

const assets = {};

function loadAsset(name, fileName) {
    const image = new Image();
    image.src = "../assets/pong/" + fileName;
    assets[name] = image;
}

loadAsset("frame", "field-frame.svg");
loadAsset("net", "net.svg");
loadAsset("paddle1", "paddle-p1.svg");
loadAsset("paddle2", "paddle-p2.svg");
loadAsset("ball", "ball.svg");
for (let i = 0; i <= 9; i++) {
    loadAsset("digit" + i, "digit-" + i + ".svg");
}

function updateStatsBar(barElement, score, maxTarget) {
    if (!barElement) {
        return;
    }
    barElement.style.setProperty("--progress", String(score / maxTarget));
    barElement.setAttribute("aria-valuenow", String(score));
}

function setCrownVisible(crownElement, isVisible) {
    if (!crownElement) {
        return;
    }
    if (isVisible) {
        crownElement.classList.add("is-visible");
        crownElement.setAttribute("aria-hidden", "false");
    } else {
        crownElement.classList.remove("is-visible");
        crownElement.setAttribute("aria-hidden", "true");
    }
}

function updateDuoHud() {
    updateStatsBar(duoP1Bar, p1Score, targetScore);
    updateStatsBar(duoP2Bar, p2Score, targetScore);
    setCrownVisible(duoP1Crown, p1Score > p2Score);
    setCrownVisible(duoP2Crown, p2Score > p1Score);
}

function updateSoloHud() {
    updateStatsBar(soloStatsBar, soloScore, targetScore);
}

function setStatus(message) {
    statusBeforePause = message;
    if (statusText) {
        statusText.textContent = message;
    }
}

function setupModeUI() {
    if (mode === "duo") {
        if (pageTitleEl) pageTitleEl.textContent = "Pong - Multiplayer";
        if (soloStatsPanel) soloStatsPanel.hidden = true;
        if (duoStatsPanel) duoStatsPanel.hidden = false;
        if (duoP1NameEl) duoP1NameEl.textContent = p1Name;
        if (duoP2NameEl) duoP2NameEl.textContent = p2Name;
        if (pongMenuCopy1) pongMenuCopy1.textContent = "ARROWS  -  " + p1Name;
        if (pongMenuCopy2) pongMenuCopy2.textContent = "W / S  -  " + p2Name;
        updateDuoHud();
    } else {
        if (pageTitleEl) pageTitleEl.textContent = "Pong - Solo";
        if (soloStatsPanel) soloStatsPanel.hidden = false;
        if (duoStatsPanel) duoStatsPanel.hidden = true;
        if (pongMenuCopy1) pongMenuCopy1.textContent = "ARROWS  -  PLAYER";
        if (pongMenuCopy2) pongMenuCopy2.textContent = "VERSUS CPU";
        updateSoloHud();
    }
}

function resetBall(direction) {
    ball.x = field.x + field.width / 2 - ballSize / 2;
    ball.y = field.y + field.height / 2 - ballSize / 2;
    ballSpeed = 5;
    ball.vx = (direction || (Math.random() > 0.5 ? 1 : -1)) * ballSpeed;
    ball.vy = (Math.random() > 0.5 ? 1 : -1) * (2 + Math.random() * 1.5);
    resetTime = performance.now() + 650;
}

function startMatch() {
    if (gameOverTimer !== null) {
        window.clearTimeout(gameOverTimer);
        gameOverTimer = null;
    }
    state = "playing";
    if (startOverlay) startOverlay.hidden = true;
    if (pausedOverlay) pausedOverlay.hidden = true;
    setStatus("MATCH IN PROGRESS");
    resetBall(Math.random() > 0.5 ? 1 : -1);
}

function setPaused(nextPaused) {
    if (state === "menu" || state === "gameover") {
        return;
    }
    state = nextPaused ? "paused" : "playing";
    if (pausedOverlay) pausedOverlay.hidden = !nextPaused;
    if (statusText) {
        statusText.textContent = nextPaused ? "PAUSED" : statusBeforePause;
    }
    if (pauseBtn) {
        pauseBtn.setAttribute("aria-pressed", String(nextPaused));
        pauseBtn.setAttribute("aria-label", nextPaused ? "Resume game" : "Pause game");
        pauseBtn.setAttribute("title", nextPaused ? "Resume game" : "Pause game");
    }
}

function togglePause() {
    setPaused(state === "playing");
}

function openExitConfirm() {
    if (exitOverlay && !exitOverlay.hidden) {
        return;
    }
    resumeAfterExitCancel = state === "playing";
    if (resumeAfterExitCancel) {
        setPaused(true);
    }
    if (exitOverlay) {
        exitOverlay.hidden = false;
        if (confirmExitNo) confirmExitNo.focus();
    }
}

function closeExitConfirm() {
    if (exitOverlay) exitOverlay.hidden = true;
    if (resumeAfterExitCancel) {
        setPaused(false);
        resumeAfterExitCancel = false;
    }
    if (exitBtn) exitBtn.focus();
}

function leaveGame() {
    window.location.href = mode === "duo" ? "../multiplayer-home-page.html" : "../solo-home-page.html";
}

function finishMatch(winnerNumber) {
    state = "gameover";
    setStatus((winnerNumber === 1 ? p1Name : p2Name) + " WINS!");
    sessionStorage.setItem("arcadeMode", mode);
    sessionStorage.setItem("selectedGame", "pong");

    if (mode === "duo") {
        sessionStorage.setItem("p1Score", String(p1Score));
        sessionStorage.setItem("p2Score", String(p2Score));
    } else {
        sessionStorage.setItem("soloScore", String(soloScore));
        sessionStorage.setItem("p1Score", String(soloScore));
        sessionStorage.setItem("p2Score", String(p2Score));
    }

    gameOverTimer = window.setTimeout(function () {
        gameOverTimer = null;
        if (mode === "duo") {
            window.location.href = "../winner.html";
        } else {
            window.location.href = "../game-over.html";
        }
    }, 900);
}

function awardPoint(playerNumber) {
    if (mode === "duo") {
        if (playerNumber === 1) {
            p1Score += 1;
        } else {
            p2Score += 1;
        }
        updateDuoHud();
        if (p1Score >= targetScore || p2Score >= targetScore) {
            finishMatch(p1Score >= targetScore ? 1 : 2);
            return;
        }
    } else {
        if (playerNumber === 1) {
            soloScore += 1;
            updateSoloHud();
            if (soloScore >= targetScore) {
                finishMatch(1);
                return;
            }
        } else {
            p2Score += 1;
            if (p2Score >= targetScore) {
                finishMatch(2);
                return;
            }
        }
    }
    resetBall(playerNumber === 1 ? -1 : 1);
}

function movePaddle(paddle, deltaY) {
    paddle.y += deltaY;
    if (paddle.y < field.y + 8) paddle.y = field.y + 8;
    if (paddle.y + paddleHeight > field.y + field.height - 8) {
        paddle.y = field.y + field.height - paddleHeight - 8;
    }
}

function update(deltaSeconds) {
    if (state !== "playing") return;

    if (keys.ArrowUp) movePaddle(paddle1, -paddleSpeed * deltaSeconds);
    if (keys.ArrowDown) movePaddle(paddle1, paddleSpeed * deltaSeconds);

    if (mode === "duo") {
        if (keys.w || keys.W) movePaddle(paddle2, -paddleSpeed * deltaSeconds);
        if (keys.s || keys.S) movePaddle(paddle2, paddleSpeed * deltaSeconds);
    } else {
        const paddleCenter = paddle2.y + paddleHeight / 2;
        const ballCenter = ball.y + ballSize / 2;
        if (paddleCenter < ballCenter - 18) movePaddle(paddle2, paddleSpeed * 0.78 * deltaSeconds);
        if (paddleCenter > ballCenter + 18) movePaddle(paddle2, -paddleSpeed * 0.78 * deltaSeconds);
    }

    if (performance.now() < resetTime) return;

    ball.x += ball.vx * 60 * deltaSeconds;
    ball.y += ball.vy * 60 * deltaSeconds;

    if (ball.y <= field.y + 8) {
        ball.y = field.y + 8;
        ball.vy = Math.abs(ball.vy);
    }
    if (ball.y + ballSize >= field.y + field.height - 8) {
        ball.y = field.y + field.height - ballSize - 8;
        ball.vy = -Math.abs(ball.vy);
    }

    if (ball.vx < 0 &&
        ball.x <= paddle1.x + paddleWidth &&
        ball.x + ballSize >= paddle1.x &&
        ball.y + ballSize >= paddle1.y &&
        ball.y <= paddle1.y + paddleHeight) {
        ball.x = paddle1.x + paddleWidth;
        hitPaddle(paddle1);
    }

    if (ball.vx > 0 &&
        ball.x + ballSize >= paddle2.x &&
        ball.x <= paddle2.x + paddleWidth &&
        ball.y + ballSize >= paddle2.y &&
        ball.y <= paddle2.y + paddleHeight) {
        ball.x = paddle2.x - ballSize;
        hitPaddle(paddle2);
    }

    if (ball.x + ballSize < field.x) {
        awardPoint(2);
    } else if (ball.x > field.x + field.width) {
        awardPoint(1);
    }
}

function hitPaddle(paddle) {
    const hitPosition = (ball.y + ballSize / 2 - paddle.y) / paddleHeight;
    const angle = (hitPosition - 0.5) * 1.5;
    ballSpeed = Math.min(ballSpeed + 0.35, 11);
    ball.vx = (paddle === paddle1 ? 1 : -1) * ballSpeed * Math.cos(angle);
    ball.vy = ballSpeed * Math.sin(angle);
}

function drawDigitPair(score, centerX) {
    const value = String(score).padStart(2, "0");
    const digitWidth = 32;
    const digitHeight = 44;
    const gap = 8;

    for (let i = 0; i < value.length; i++) {
        const image = assets["digit" + value[i]];
        if (image && image.complete) {
            ctx.drawImage(image, centerX - digitWidth - gap / 2 + i * (digitWidth + gap), 14, digitWidth, digitHeight);
        }
    }
}

function draw() {
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#0B1026";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (assets.frame && assets.frame.complete) {
        ctx.drawImage(assets.frame, field.x, field.y, field.width, field.height);
    } else {
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 4;
        ctx.strokeRect(field.x, field.y, field.width, field.height);
    }

    if (assets.net && assets.net.complete) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(field.x + 8, field.y + 8, field.width - 16, field.height - 16);
        ctx.clip();
        ctx.drawImage(
            assets.net,
            canvas.width / 2 - 8,
            field.y + 8,
            16,
            field.height - 16
        );
        ctx.restore();
    }

    if (assets.paddle1 && assets.paddle1.complete) {
        ctx.drawImage(assets.paddle1, paddle1.x, paddle1.y, paddleWidth, paddleHeight);
    }
    if (assets.paddle2 && assets.paddle2.complete) {
        ctx.drawImage(assets.paddle2, paddle2.x, paddle2.y, paddleWidth, paddleHeight);
    }
    if (assets.ball && assets.ball.complete) {
        ctx.drawImage(assets.ball, ball.x, ball.y, ballSize, ballSize);
    }

    if (mode === "duo") {
        drawDigitPair(p1Score, 250);
        drawDigitPair(p2Score, 390);
    } else {
        drawDigitPair(soloScore, 250);
        drawDigitPair(p2Score, 390);
    }
}

function gameLoop(time) {
    if (!lastTime) lastTime = time;
    const deltaSeconds = Math.min((time - lastTime) / 1000, 0.033);
    lastTime = time;
    update(deltaSeconds);
    draw();
    requestAnimationFrame(gameLoop);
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
        if (state === "menu") startMatch();
        else if (state === "playing" || state === "paused") togglePause();
        return;
    }

    if (event.key === "p" || event.key === "P") {
        event.preventDefault();
        togglePause();
        return;
    }

    keys[event.key] = true;
}

function handleKeyUp(event) {
    keys[event.key] = false;
}

if (startMatchBtn) startMatchBtn.addEventListener("click", startMatch);
if (pauseBtn) pauseBtn.addEventListener("click", togglePause);
if (exitBtn) exitBtn.addEventListener("click", openExitConfirm);
if (confirmExitYes) confirmExitYes.addEventListener("click", leaveGame);
if (confirmExitNo) confirmExitNo.addEventListener("click", closeExitConfirm);

document.addEventListener("keydown", handleKeyDown);
document.addEventListener("keyup", handleKeyUp);

const tempGameOverBtn = document.getElementById("temp-gameover-btn");
const tempWinnerBtn = document.getElementById("temp-winner-btn");
if (tempGameOverBtn) tempGameOverBtn.hidden = true;
if (tempWinnerBtn) tempWinnerBtn.hidden = true;

setupModeUI();
resetBall(1);
resetTime = performance.now() + 650;
requestAnimationFrame(gameLoop);
