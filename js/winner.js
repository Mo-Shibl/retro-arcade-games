const p1Name = sessionStorage.getItem("player1Name") || "Player 1";
const p2Name = sessionStorage.getItem("player2Name") || "Player 2";

const singleView = document.getElementById("winner-single-view");
const drawView = document.getElementById("winner-draw-view");
const p1Icon = document.getElementById("winner-p1-icon");
const p2Icon = document.getElementById("winner-p2-icon");
const winnerNameEl = document.getElementById("winner-name");
const drawP1NameEl = document.getElementById("draw-p1-name");
const drawP2NameEl = document.getElementById("draw-p2-name");

const rematchBtn = document.getElementById("rematch-btn");
const homeBtn = document.getElementById("winner-home-btn");

function readScore(queryKey, storageKey) {
    const params = new URLSearchParams(window.location.search);
    let rawValue = sessionStorage.getItem(storageKey);

    if (params.has(queryKey)) {
        rawValue = params.get(queryKey);
    }

    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) {
        return 0;
    }
    return parsed;
}

// SVG elements do not reliably reflect the .hidden DOM property, so toggle the attribute directly.
function setElementHidden(element, shouldHide) {
    if (!element) {
        return;
    }
    if (shouldHide) {
        element.setAttribute("hidden", "");
    } else {
        element.removeAttribute("hidden");
    }
}

function renderMatchResult() {
    const p1Score = readScore("p1", "p1Score");
    const p2Score = readScore("p2", "p2Score");

    if (p1Score === p2Score) {
        setElementHidden(singleView, true);
        setElementHidden(drawView, false);
        if (drawP1NameEl) drawP1NameEl.textContent = p1Name;
        if (drawP2NameEl) drawP2NameEl.textContent = p2Name;
        return;
    }

    const p1Won = p1Score > p2Score;
    setElementHidden(singleView, false);
    setElementHidden(drawView, true);
    setElementHidden(p1Icon, !p1Won);
    setElementHidden(p2Icon, p1Won);

    if (winnerNameEl) {
        if (p1Won) {
            winnerNameEl.textContent = p1Name;
        } else {
            winnerNameEl.textContent = p2Name;
        }
    }
}

function rematchDuoGame() {
    sessionStorage.setItem("arcadeMode", "duo");

    const selectedGame = sessionStorage.getItem("selectedGame");
    if (selectedGame === "tic-tac-toe") {
        window.location.href = "games/Tic-Tac-Toe.html";
    } else if (selectedGame === "pong") {
        window.location.href = "games/Pong.html";
    } else if (selectedGame === "memory") {
        window.location.href = "games/Memory.html";
    } else {
        window.location.href = "game-interface.html";
    }
}

function goToDuoHome() {
    window.location.href = "multiplayer-home-page.html";
}

function handleWinnerKeyDown(event) {
    if ((event.key === "ArrowDown" || event.key === "ArrowRight") && document.activeElement === rematchBtn && homeBtn) {
        event.preventDefault();
        homeBtn.focus();
    } else if ((event.key === "ArrowUp" || event.key === "ArrowLeft") && document.activeElement === homeBtn && rematchBtn) {
        event.preventDefault();
        rematchBtn.focus();
    }
}

renderMatchResult();

if (rematchBtn) rematchBtn.addEventListener("click", rematchDuoGame);
if (homeBtn) homeBtn.addEventListener("click", goToDuoHome);
document.addEventListener("keydown", handleWinnerKeyDown);
