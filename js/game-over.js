const SOLO_TARGET = 10;

const gameoverStatsBar = document.getElementById("gameover-stats-bar");
const playAgainBtn = document.getElementById("play-again-btn");
const homeBtn = document.getElementById("home-btn");
const gameoverTitle = document.getElementById("gameover-title");
const gameoverTrophy = document.getElementById("gameover-trophy");
const gameoverBarWrap = document.getElementById("gameover-bar-wrap");
const snakeGameoverIcon = document.getElementById("snake-gameover-icon");
const snakeFinalScore = document.getElementById("snake-final-score");
const memoryFinalScore = document.getElementById("memory-final-score");
const selectedGame = sessionStorage.getItem("selectedGame");

function getSavedSoloScore() {
    const rawValue = Number(sessionStorage.getItem("soloScore"));
    if (!Number.isFinite(rawValue)) {
        return 0;
    }
    if (rawValue < 0) {
        return 0;
    }
    if (rawValue > SOLO_TARGET) {
        return SOLO_TARGET;
    }
    return rawValue;
}

function showFinalScore() {
    if (selectedGame === "memory") {
        if (gameoverTitle) gameoverTitle.textContent = "Memory complete";
        if (gameoverBarWrap) gameoverBarWrap.hidden = true;
        const pairs = Number(sessionStorage.getItem("memoryPairs") || 0);
        if (memoryFinalScore) {
            memoryFinalScore.textContent = "PAIRS FOUND: " + pairs + " / 8";
            memoryFinalScore.hidden = false;
        }
        return;
    }

    if (!gameoverStatsBar) {
        return;
    }
    const finalScore = getSavedSoloScore();
    gameoverStatsBar.style.setProperty("--progress", String(finalScore / SOLO_TARGET));
    gameoverStatsBar.setAttribute("aria-valuenow", String(finalScore));
    gameoverStatsBar.setAttribute("aria-label", "Final solo score: " + finalScore + " out of " + SOLO_TARGET);

    if (selectedGame === "snake") {
        if (gameoverTitle) gameoverTitle.textContent = "Snake game over";
        if (gameoverTrophy) gameoverTrophy.setAttribute("hidden", "");
        if (snakeGameoverIcon) snakeGameoverIcon.hidden = false;
        if (snakeFinalScore) {
            snakeFinalScore.textContent = "APPLES: " + Number(sessionStorage.getItem("soloScore") || 0);
            snakeFinalScore.hidden = false;
        }
        gameoverStatsBar.setAttribute("aria-label", "Snake score: " + Number(sessionStorage.getItem("soloScore") || 0));
    }
}

function restartSoloGame() {
    sessionStorage.setItem("arcadeMode", "solo");
    if (sessionStorage.getItem("selectedGame") === "pong") {
        window.location.href = "games/Pong.html";
    } else if (sessionStorage.getItem("selectedGame") === "snake") {
        window.location.href = "games/Snake.html";
    } else if (sessionStorage.getItem("selectedGame") === "memory") {
        window.location.href = "games/Memory.html";
    } else {
        window.location.href = "game-interface.html";
    }
}

function goToSoloHome() {
    window.location.href = "solo-home-page.html";
}

function handleGameOverKeyDown(event) {
    if (event.key === "ArrowRight" && document.activeElement === playAgainBtn && homeBtn) {
        event.preventDefault();
        homeBtn.focus();
    } else if (event.key === "ArrowLeft" && document.activeElement === homeBtn && playAgainBtn) {
        event.preventDefault();
        playAgainBtn.focus();
    }
}

showFinalScore();

if (playAgainBtn) playAgainBtn.addEventListener("click", restartSoloGame);
if (homeBtn) homeBtn.addEventListener("click", goToSoloHome);
document.addEventListener("keydown", handleGameOverKeyDown);
