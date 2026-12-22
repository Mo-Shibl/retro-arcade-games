const SOLO_TARGET = 10;

const gameoverStatsBar = document.getElementById("gameover-stats-bar");
const playAgainBtn = document.getElementById("play-again-btn");
const homeBtn = document.getElementById("home-btn");
const gameoverTrophy = document.getElementById("gameover-trophy");
const gameoverBarWrap = document.getElementById("gameover-bar-wrap");
const snakeGameoverApple = document.getElementById("snake-gameover-apple");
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
        if (gameoverBarWrap) gameoverBarWrap.hidden = true;
        const pairs = Number(sessionStorage.getItem("memoryPairs") || 0);
        if (memoryFinalScore) {
            memoryFinalScore.textContent = "PAIRS FOUND: " + pairs + " / 8";
            memoryFinalScore.hidden = false;
        }
        return;
    }

    if (selectedGame === "snake") {
        if (gameoverTrophy) gameoverTrophy.setAttribute("hidden", "");
        if (snakeGameoverApple) snakeGameoverApple.hidden = false;
        if (gameoverBarWrap) gameoverBarWrap.hidden = true;
        if (snakeFinalScore) {
            const appleScore = Number(sessionStorage.getItem("snakeApples") || 0);
            snakeFinalScore.textContent = "APPLES: " + appleScore;
            snakeFinalScore.hidden = false;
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
