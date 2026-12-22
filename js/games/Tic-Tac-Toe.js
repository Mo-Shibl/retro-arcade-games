const MATCH_TARGET = 3;
const ROUND_RESET_DELAY_MS = 1100;

const WIN_LINES = [
    { cells: [0, 1, 2], type: "h", pos: "15.2174%" },
    { cells: [3, 4, 5], type: "h", pos: "50%" },
    { cells: [6, 7, 8], type: "h", pos: "84.7826%" },
    { cells: [0, 3, 6], type: "v", pos: "15.2174%" },
    { cells: [1, 4, 7], type: "v", pos: "50%" },
    { cells: [2, 5, 8], type: "v", pos: "84.7826%" },
    { cells: [0, 4, 8], type: "dd", pos: "" },
    { cells: [2, 4, 6], type: "du", pos: "" }
];

const SVG_NS = "http://www.w3.org/2000/svg";

const p1Name = sessionStorage.getItem("player1Name") || "Player 1";
const p2Name = sessionStorage.getItem("player2Name") || "Player 2";

const boardEl = document.getElementById("ttt-board");
const statusTextEl = document.getElementById("ttt-status-text");
const statusIconX = document.getElementById("status-icon-x");
const statusIconO = document.getElementById("status-icon-o");
const statusIconDraw = document.getElementById("status-icon-draw");

const winLineH = document.getElementById("win-line-h");
const winLineV = document.getElementById("win-line-v");
const winLineDd = document.getElementById("win-line-dd");
const winLineDu = document.getElementById("win-line-du");

const duoP1Row = document.getElementById("duo-p1-row");
const duoP2Row = document.getElementById("duo-p2-row");
const duoP1NameEl = document.getElementById("duo-p1-name");
const duoP2NameEl = document.getElementById("duo-p2-name");
const duoP1Bar = document.getElementById("duo-p1-bar");
const duoP2Bar = document.getElementById("duo-p2-bar");
const duoP1Crown = document.getElementById("duo-p1-crown");
const duoP2Crown = document.getElementById("duo-p2-crown");

const pausedOverlay = document.getElementById("paused-overlay");
const exitOverlay = document.getElementById("exit-confirm-overlay");
const pauseBtn = document.getElementById("pause-btn");
const exitBtn = document.getElementById("exit-btn");
const confirmExitYes = document.getElementById("confirm-exit-yes");
const confirmExitNo = document.getElementById("confirm-exit-no");

const cellButtons = [];
const cellMarkX = [];
const cellMarkO = [];

let boardState = ["", "", "", "", "", "", "", "", ""];
let startingPlayer = "X";
let currentTurn = "X";
let p1Score = 0;
let p2Score = 0;
let isPaused = false;
let resumeAfterExitCancel = false;
let isRoundLocked = false;
let nextRoundTimer = null;

function setSvgHidden(svgEl, shouldHide) {
    if (!svgEl) {
        return;
    }
    if (shouldHide) {
        svgEl.setAttribute("hidden", "");
    } else {
        svgEl.removeAttribute("hidden");
    }
}

function createUseSvg(className, symbolId) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", className);
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("shape-rendering", "crispEdges");
    svg.setAttribute("aria-hidden", "true");

    const useEl = document.createElementNS(SVG_NS, "use");
    useEl.setAttribute("href", "#" + symbolId);
    svg.appendChild(useEl);

    return svg;
}

function buildBoardCells() {
    if (!boardEl) {
        return;
    }

    for (let i = 0; i < 9; i++) {
        const row = Math.floor(i / 3) + 1;
        const col = (i % 3) + 1;

        const button = document.createElement("button");
        button.type = "button";
        button.className = "ttt-cell";
        button.setAttribute("data-cell-index", String(i));
        button.setAttribute("aria-label", "Row " + row + ", Column " + col + ", empty");

        const idleSvg = createUseSvg("px-svg ttt-tile-idle", "icon-ttt-cell");
        const hoverSvg = createUseSvg("px-svg ttt-tile-hover", "icon-ttt-cell-hover");
        const xSvg = createUseSvg("px-svg ttt-mark-svg icon-mark-x", "icon-ttt-x");
        const oSvg = createUseSvg("px-svg ttt-mark-svg icon-mark-o", "icon-ttt-o");

        setSvgHidden(xSvg, true);
        setSvgHidden(oSvg, true);

        button.appendChild(idleSvg);
        button.appendChild(hoverSvg);
        button.appendChild(xSvg);
        button.appendChild(oSvg);

        button.addEventListener("click", function () {
            handleCellSelect(i);
        });

        boardEl.appendChild(button);
        cellButtons.push(button);
        cellMarkX.push(xSvg);
        cellMarkO.push(oSvg);
    }
}

function updateStatsBar(barElement, score) {
    if (!barElement) {
        return;
    }
    const progress = score / MATCH_TARGET;
    barElement.style.setProperty("--progress", String(progress));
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
    updateStatsBar(duoP1Bar, p1Score);
    updateStatsBar(duoP2Bar, p2Score);

    setCrownVisible(duoP1Crown, p1Score > p2Score);
    setCrownVisible(duoP2Crown, p2Score > p1Score);

    if (duoP1Row) {
        duoP1Row.classList.toggle("is-active-turn", !isRoundLocked && currentTurn === "X");
    }
    if (duoP2Row) {
        duoP2Row.classList.toggle("is-active-turn", !isRoundLocked && currentTurn === "O");
    }
}

function updateStatusBanner(iconMode, message) {
    setSvgHidden(statusIconX, iconMode !== "X");
    setSvgHidden(statusIconO, iconMode !== "O");
    setSvgHidden(statusIconDraw, iconMode !== "draw");

    if (statusTextEl) {
        statusTextEl.textContent = message;
    }
}

function hideAllWinLines() {
    setSvgHidden(winLineH, true);
    setSvgHidden(winLineV, true);
    setSvgHidden(winLineDd, true);
    setSvgHidden(winLineDu, true);
}

function showWinLine(line) {
    hideAllWinLines();

    if (line.type === "h" && winLineH) {
        winLineH.style.top = line.pos;
        setSvgHidden(winLineH, false);
    } else if (line.type === "v" && winLineV) {
        winLineV.style.left = line.pos;
        setSvgHidden(winLineV, false);
    } else if (line.type === "dd" && winLineDd) {
        setSvgHidden(winLineDd, false);
    } else if (line.type === "du" && winLineDu) {
        setSvgHidden(winLineDu, false);
    }
}

function renderBoardCells() {
    for (let i = 0; i < 9; i++) {
        const mark = boardState[i];
        const btn = cellButtons[i];
        const row = Math.floor(i / 3) + 1;
        const col = (i % 3) + 1;

        setSvgHidden(cellMarkX[i], mark !== "X");
        setSvgHidden(cellMarkO[i], mark !== "O");

        if (mark === "") {
            btn.classList.remove("is-claimed");
            btn.disabled = isRoundLocked;
            btn.setAttribute("aria-label", "Row " + row + ", Column " + col + ", empty");
        } else {
            btn.classList.add("is-claimed");
            btn.disabled = true;
            btn.setAttribute("aria-label", "Row " + row + ", Column " + col + ", " + mark);
        }
    }
}

function findWinningLine() {
    for (let i = 0; i < WIN_LINES.length; i++) {
        const line = WIN_LINES[i];
        const a = boardState[line.cells[0]];
        const b = boardState[line.cells[1]];
        const c = boardState[line.cells[2]];

        if (a !== "" && a === b && b === c) {
            return line;
        }
    }
    return null;
}

function isBoardFull() {
    for (let i = 0; i < 9; i++) {
        if (boardState[i] === "") {
            return false;
        }
    }
    return true;
}

function finishMatch() {
    sessionStorage.setItem("arcadeMode", "duo");
    sessionStorage.setItem("selectedGame", "tic-tac-toe");
    sessionStorage.setItem("p1Score", String(p1Score));
    sessionStorage.setItem("p2Score", String(p2Score));
    window.location.href = "../winner.html";
}

function startNextRound() {
    if (startingPlayer === "X") {
        startingPlayer = "O";
    } else {
        startingPlayer = "X";
    }

    boardState = ["", "", "", "", "", "", "", "", ""];
    currentTurn = startingPlayer;
    isRoundLocked = false;

    for (let i = 0; i < cellButtons.length; i++) {
        cellButtons[i].classList.remove("is-winning-cell");
    }

    hideAllWinLines();
    renderBoardCells();
    updateDuoHud();

    const activeName = currentTurn === "X" ? p1Name : p2Name;
    updateStatusBanner(currentTurn, activeName + "'s turn");
}

function scheduleRoundAdvance(shouldEndMatch) {
    if (nextRoundTimer !== null) {
        window.clearTimeout(nextRoundTimer);
    }

    nextRoundTimer = window.setTimeout(function () {
        nextRoundTimer = null;
        if (shouldEndMatch) {
            finishMatch();
        } else {
            startNextRound();
        }
    }, ROUND_RESET_DELAY_MS);
}

function handleCellSelect(index) {
    if (isPaused || isRoundLocked) {
        return;
    }
    if (boardState[index] !== "") {
        return;
    }

    boardState[index] = currentTurn;

    const winningLine = findWinningLine();
    if (winningLine) {
        isRoundLocked = true;
        for (let i = 0; i < winningLine.cells.length; i++) {
            cellButtons[winningLine.cells[i]].classList.add("is-winning-cell");
        }

        if (currentTurn === "X") {
            p1Score += 1;
        } else {
            p2Score += 1;
        }

        renderBoardCells();
        showWinLine(winningLine);
        updateDuoHud();

        const roundWinner = currentTurn === "X" ? p1Name : p2Name;
        updateStatusBanner(currentTurn, roundWinner + " wins the round!");

        const matchOver = p1Score >= MATCH_TARGET || p2Score >= MATCH_TARGET;
        scheduleRoundAdvance(matchOver);
        return;
    }

    if (isBoardFull()) {
        isRoundLocked = true;
        renderBoardCells();
        updateDuoHud();
        updateStatusBanner("draw", "Round draw!");
        scheduleRoundAdvance(false);
        return;
    }

    if (currentTurn === "X") {
        currentTurn = "O";
    } else {
        currentTurn = "X";
    }

    renderBoardCells();
    updateDuoHud();

    const nextName = currentTurn === "X" ? p1Name : p2Name;
    updateStatusBanner(currentTurn, nextName + "'s turn");
}

function setPaused(nextPaused) {
    isPaused = nextPaused;

    if (pausedOverlay) {
        pausedOverlay.hidden = !isPaused;
    }

    if (pauseBtn) {
        if (isPaused) {
            pauseBtn.setAttribute("aria-pressed", "true");
            pauseBtn.setAttribute("aria-label", "Resume game");
            pauseBtn.setAttribute("title", "Resume game");
        } else {
            pauseBtn.setAttribute("aria-pressed", "false");
            pauseBtn.setAttribute("aria-label", "Pause game");
            pauseBtn.setAttribute("title", "Pause game");
        }
    }
}

function togglePause() {
    setPaused(!isPaused);
}

function openExitConfirm() {
    if (exitOverlay && !exitOverlay.hidden) {
        return;
    }
    resumeAfterExitCancel = !isPaused;
    if (resumeAfterExitCancel) {
        setPaused(true);
    }
    if (exitOverlay) {
        exitOverlay.hidden = false;
    }
    if (confirmExitNo) {
        confirmExitNo.focus();
    }
}

function closeExitConfirm() {
    if (exitOverlay) {
        exitOverlay.hidden = true;
    }
    if (resumeAfterExitCancel) {
        setPaused(false);
        resumeAfterExitCancel = false;
    }
    if (exitBtn) {
        exitBtn.focus();
    }
}

function leaveGame() {
    window.location.href = "../multiplayer-home-page.html";
}

function moveBoardFocus(currentIndex, dx, dy) {
    const col = currentIndex % 3;
    const row = Math.floor(currentIndex / 3);
    const nextCol = (col + dx + 3) % 3;
    const nextRow = (row + dy + 3) % 3;
    const nextIndex = nextRow * 3 + nextCol;

    if (cellButtons[nextIndex]) {
        cellButtons[nextIndex].focus();
    }
}

function handleGameKeyDown(event) {
    const dialogOpen = exitOverlay && !exitOverlay.hidden;

    if (event.key === "Escape") {
        event.preventDefault();
        if (dialogOpen) {
            closeExitConfirm();
        } else {
            openExitConfirm();
        }
        return;
    }

    if ((event.key === "p" || event.key === "P") && !dialogOpen) {
        event.preventDefault();
        togglePause();
        return;
    }

    const activeEl = document.activeElement;
    if (activeEl && activeEl.classList.contains("ttt-cell")) {
        const idx = Number(activeEl.getAttribute("data-cell-index"));
        if (event.key === "ArrowUp") {
            event.preventDefault();
            moveBoardFocus(idx, 0, -1);
        } else if (event.key === "ArrowDown") {
            event.preventDefault();
            moveBoardFocus(idx, 0, 1);
        } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            moveBoardFocus(idx, -1, 0);
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            moveBoardFocus(idx, 1, 0);
        }
    }
}

function initGame() {
    sessionStorage.setItem("arcadeMode", "duo");
    sessionStorage.setItem("selectedGame", "tic-tac-toe");

    if (duoP1NameEl) duoP1NameEl.textContent = p1Name;
    if (duoP2NameEl) duoP2NameEl.textContent = p2Name;

    buildBoardCells();
    hideAllWinLines();
    renderBoardCells();
    updateDuoHud();
    updateStatusBanner("X", p1Name + "'s turn");
    setPaused(false);

    if (pauseBtn) pauseBtn.addEventListener("click", togglePause);
    if (exitBtn) exitBtn.addEventListener("click", openExitConfirm);
    if (confirmExitYes) confirmExitYes.addEventListener("click", leaveGame);
    if (confirmExitNo) confirmExitNo.addEventListener("click", closeExitConfirm);
    document.addEventListener("keydown", handleGameKeyDown);
}

initGame();
