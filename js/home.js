const GRID_COLS = 3;
const GRID_ROWS = 2;

const mainEl = document.querySelector("main[data-mode]");
let mode = "solo";
if (mainEl) {
    mode = mainEl.getAttribute("data-mode");
}

const backBtn = document.getElementById("back-to-options");
const tiles = document.querySelectorAll(".game-tile");
const gameNameEl = document.getElementById("selected-game-name");
const startBtn = document.getElementById("start-game-btn");

const arrowUp = document.getElementById("arrow-up");
const arrowDown = document.getElementById("arrow-down");
const arrowLeft = document.getElementById("arrow-left");
const arrowRight = document.getElementById("arrow-right");

const p1DisplayEl = document.getElementById("p1-display-name");
const p2DisplayEl = document.getElementById("p2-display-name");

let selectedIndex = 0;

function loadDuoPlayerNames() {
    if (mode !== "duo") {
        return;
    }

    const p1Name = sessionStorage.getItem("player1Name") || "Player 1";
    const p2Name = sessionStorage.getItem("player2Name") || "Player 2";

    if (p1DisplayEl) {
        p1DisplayEl.textContent = p1Name;
    }
    if (p2DisplayEl) {
        p2DisplayEl.textContent = p2Name;
    }
}

function goToOptions() {
    window.location.href = "index.html";
}

function updateSelectedTile(newIndex) {
    selectedIndex = newIndex;

    for (let i = 0; i < tiles.length; i++) {
        const tile = tiles[i];
        const isSelected = i === selectedIndex;

        if (isSelected) {
            tile.classList.add("is-selected");
            tile.setAttribute("aria-selected", "true");
        } else {
            tile.classList.remove("is-selected");
            tile.setAttribute("aria-selected", "false");
        }
    }

    const activeTile = tiles[selectedIndex];
    let gameId = "";
    let labelText = "Soon";

    if (activeTile) {
        gameId = activeTile.getAttribute("data-game") || "";
        const labelEl = activeTile.querySelector(".tile-label");
        if (labelEl && gameId !== "") {
            labelText = labelEl.textContent;
        }
    }

    if (gameNameEl) {
        gameNameEl.textContent = labelText;
        if (gameId === "") {
            gameNameEl.classList.add("is-soon");
        } else {
            gameNameEl.classList.remove("is-soon");
        }
    }

    if (startBtn) {
        startBtn.disabled = gameId === "";
        if (gameId === "") {
            startBtn.setAttribute("aria-disabled", "true");
        } else {
            startBtn.setAttribute("aria-disabled", "false");
        }
    }
}

function moveSelection(dx, dy) {
    const col = selectedIndex % GRID_COLS;
    const row = Math.floor(selectedIndex / GRID_COLS);

    const nextCol = (col + dx + GRID_COLS) % GRID_COLS;
    const nextRow = (row + dy + GRID_ROWS) % GRID_ROWS;
    const nextIndex = nextRow * GRID_COLS + nextCol;

    updateSelectedTile(nextIndex);
}

function flashArrow(button) {
    if (!button) {
        return;
    }
    button.classList.add("is-pressed");
    window.setTimeout(function () {
        button.classList.remove("is-pressed");
    }, 120);
}

function stepFromArrow(button, dx, dy) {
    flashArrow(button);
    moveSelection(dx, dy);
}

function bindArrowButton(button, dx, dy) {
    if (!button) {
        return;
    }
    button.addEventListener("click", function () {
        stepFromArrow(button, dx, dy);
    });
}

function bindTileClicks() {
    for (let i = 0; i < tiles.length; i++) {
        const tile = tiles[i];
        tile.addEventListener("click", function () {
            if (tile.disabled) {
                return;
            }
            updateSelectedTile(i);
        });
    }
}

function startSelectedGame() {
    const activeTile = tiles[selectedIndex];
    if (!activeTile) {
        return;
    }

    const gameId = activeTile.getAttribute("data-game");
    if (!gameId) {
        return;
    }

    const customHref = activeTile.getAttribute("data-href");
    let targetPage = "game-interface.html";
    if (customHref) {
        targetPage = customHref;
    }

    sessionStorage.setItem("arcadeMode", mode);
    sessionStorage.setItem("selectedGame", gameId);
    window.location.href = targetPage;
}

function handleHomeKeyDown(event) {
    if (event.key === "ArrowUp") {
        event.preventDefault();
        stepFromArrow(arrowUp, 0, -1);
    } else if (event.key === "ArrowDown") {
        event.preventDefault();
        stepFromArrow(arrowDown, 0, 1);
    } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepFromArrow(arrowLeft, -1, 0);
    } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepFromArrow(arrowRight, 1, 0);
    } else if (event.key === "Enter" && document.activeElement === document.body) {
        startSelectedGame();
    }
}

loadDuoPlayerNames();
bindTileClicks();
bindArrowButton(arrowUp, 0, -1);
bindArrowButton(arrowDown, 0, 1);
bindArrowButton(arrowLeft, -1, 0);
bindArrowButton(arrowRight, 1, 0);

if (backBtn) {
    backBtn.addEventListener("click", goToOptions);
}
if (startBtn) {
    startBtn.addEventListener("click", startSelectedGame);
}

document.addEventListener("keydown", handleHomeKeyDown);
updateSelectedTile(0);
