const PAIR_COUNT = 8;
const CARD_IMAGE_COUNT = 16;
const MISMATCH_DELAY_MS = 850;
const imageSignatureCanvas = document.createElement("canvas");
const imageSignatureContext = imageSignatureCanvas.getContext("2d", { willReadFrequently: true });

const mode = sessionStorage.getItem("arcadeMode") === "duo" ? "duo" : "solo";
const p1Name = sessionStorage.getItem("player1Name") || "Player 1";
const p2Name = sessionStorage.getItem("player2Name") || "Player 2";

const boardEl = document.getElementById("memory-board");
const statusTextEl = document.getElementById("memory-status-text");
const soloPanel = document.getElementById("memory-solo-panel");
const duoPanel = document.getElementById("memory-duo-panel");
const soloBar = document.getElementById("memory-solo-bar");
const p1Row = document.getElementById("memory-p1-row");
const p2Row = document.getElementById("memory-p2-row");
const p1NameEl = document.getElementById("memory-p1-name");
const p2NameEl = document.getElementById("memory-p2-name");
const p1Bar = document.getElementById("memory-p1-bar");
const p2Bar = document.getElementById("memory-p2-bar");
const p1Crown = document.getElementById("memory-p1-crown");
const p2Crown = document.getElementById("memory-p2-crown");
const pausedOverlay = document.getElementById("memory-paused-overlay");
const exitOverlay = document.getElementById("memory-exit-overlay");
const pauseButton = document.getElementById("memory-pause-btn");
const exitButton = document.getElementById("memory-exit-btn");
const exitYesButton = document.getElementById("memory-exit-yes");
const exitNoButton = document.getElementById("memory-exit-no");

let state = "playing";
let cards = [];
let flippedCards = [];
let matchedPairs = 0;
let p1Pairs = 0;
let p2Pairs = 0;
let currentPlayer = 1;
let isResolvingMismatch = false;
let mismatchTimer = null;
let mismatchStartedAt = 0;
let mismatchRemainingMs = MISMATCH_DELAY_MS;
let gameOverTimer = null;
let statusBeforePause = "FIND ALL 8 PAIRS";
let resumeAfterExitCancel = false;

function setHidden(element, shouldHide) {
    if (!element) {
        return;
    }
    element.hidden = shouldHide;
}

function setStatus(message) {
    statusBeforePause = message;
    if (statusTextEl) {
        statusTextEl.textContent = message;
    }
}

function setCrownVisible(element, visible) {
    if (!element) {
        return;
    }
    element.classList.toggle("is-visible", visible);
    element.setAttribute("aria-hidden", String(!visible));
}

function updateHud() {
    if (soloBar) {
        soloBar.style.setProperty("--progress", String(matchedPairs / PAIR_COUNT));
        soloBar.setAttribute("aria-valuenow", String(matchedPairs));
        soloBar.setAttribute("aria-label", "Memory pairs found: " + matchedPairs + " of " + PAIR_COUNT);
    }
    if (p1Bar) {
        p1Bar.style.setProperty("--progress", String(p1Pairs / PAIR_COUNT));
        p1Bar.setAttribute("aria-valuenow", String(p1Pairs));
        p1Bar.setAttribute("aria-label", p1Name + " pairs found: " + p1Pairs + " of " + PAIR_COUNT);
    }
    if (p2Bar) {
        p2Bar.style.setProperty("--progress", String(p2Pairs / PAIR_COUNT));
        p2Bar.setAttribute("aria-valuenow", String(p2Pairs));
        p2Bar.setAttribute("aria-label", p2Name + " pairs found: " + p2Pairs + " of " + PAIR_COUNT);
    }

    setCrownVisible(p1Crown, p1Pairs > p2Pairs);
    setCrownVisible(p2Crown, p2Pairs > p1Pairs);
    if (p1Row) {
        p1Row.classList.toggle("is-active-turn", state === "playing" && currentPlayer === 1);
    }
    if (p2Row) {
        p2Row.classList.toggle("is-active-turn", state === "playing" && currentPlayer === 2);
    }
}

function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = items[i];
        items[i] = items[j];
        items[j] = temp;
    }
    return items;
}

function getImageSignature(image) {
    imageSignatureCanvas.width = 16;
    imageSignatureCanvas.height = 16;
    imageSignatureContext.drawImage(image, 0, 0, 16, 16);

    const pixels = imageSignatureContext.getImageData(0, 0, 16, 16).data;
    let signature = "";
    for (let i = 0; i < pixels.length; i += 4) {
        signature += Math.floor(pixels[i] / 16) + "," +
            Math.floor(pixels[i + 1] / 16) + "," +
            Math.floor(pixels[i + 2] / 16) + ";";
    }
    return signature;
}

function loadCardImage(imageNumber) {
    return new Promise(function (resolve) {
        const image = new Image();
        const src = "../assets/memory/cards/card_" + imageNumber + ".jpg";

        image.onload = function () {
            resolve({ id: imageNumber, src: src, signature: getImageSignature(image) });
        };
        image.onerror = function () {
            console.warn("Memory card image is not available yet:", src);
            resolve(null);
        };
        image.src = src;
    });
}

function createCardElement(card, index) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "memory-card";
    button.setAttribute("aria-label", "Hidden card " + (index + 1));

    const photo = document.createElement("img");
    photo.className = "memory-card-photo";
    photo.src = card.src;
    photo.alt = "";

    const frame = document.createElement("img");
    frame.className = "memory-card-frame";
    frame.src = "../assets/memory/game%20assets/card-front-frame.svg";
    frame.alt = "";

    const back = document.createElement("img");
    back.className = "memory-card-back";
    back.src = "../assets/memory/game%20assets/card-back.svg";
    back.alt = "";

    const selected = document.createElement("img");
    selected.className = "memory-card-selected";
    selected.src = "../assets/memory/game%20assets/card-selected-frame.svg";
    selected.alt = "";

    const slot = document.createElement("img");
    slot.className = "memory-card-slot";
    slot.src = "../assets/memory/game%20assets/card-slot.svg";
    slot.alt = "";

    const match = document.createElement("img");
    match.className = "memory-card-match";
    match.src = "../assets/memory/game%20assets/icon-match.svg";
    match.alt = "";

    button.appendChild(photo);
    button.appendChild(frame);
    button.appendChild(back);
    button.appendChild(selected);
    button.appendChild(slot);
    button.appendChild(match);
    button.addEventListener("click", function () {
        handleCardSelect(card);
    });

    card.button = button;
    return button;
}

function renderCards() {
    if (!boardEl) {
        return;
    }

    boardEl.textContent = "";
    cards.forEach(function (card, index) {
        boardEl.appendChild(createCardElement(card, index));
    });
}

function updateCard(card) {
    const button = card.button;
    if (!button) {
        return;
    }

    button.classList.toggle("is-face-up", card.isFaceUp || card.isMatched);
    button.classList.toggle("is-selected", card.isFaceUp && !card.isMatched);
    button.classList.toggle("is-matched", card.isMatched);
    button.disabled = card.isMatched;

    if (card.isMatched) {
        button.setAttribute("aria-label", "Matched card " + card.position);
    } else if (card.isFaceUp) {
        button.setAttribute("aria-label", "Face up card " + card.position);
    } else {
        button.setAttribute("aria-label", "Hidden card " + card.position);
    }
}

function resolveMismatch() {
    mismatchTimer = null;
    mismatchStartedAt = 0;
    mismatchRemainingMs = MISMATCH_DELAY_MS;

    const firstCard = flippedCards[0];
    const secondCard = flippedCards[1];
    firstCard.isFaceUp = false;
    secondCard.isFaceUp = false;
    updateCard(firstCard);
    updateCard(secondCard);
    flippedCards = [];
    isResolvingMismatch = false;

    if (mode === "duo") {
        switchPlayer();
        setStatus(playerName(currentPlayer) + "'s turn");
    }
}

function scheduleMismatchResolution(delay) {
    mismatchStartedAt = performance.now();
    mismatchTimer = window.setTimeout(resolveMismatch, delay);
}

function playerName(playerNumber) {
    return playerNumber === 1 ? p1Name : p2Name;
}

function switchPlayer() {
    currentPlayer = currentPlayer === 1 ? 2 : 1;
    updateHud();
}

function saveSoloResult() {
    sessionStorage.setItem("arcadeMode", "solo");
    sessionStorage.setItem("selectedGame", "memory");
    sessionStorage.setItem("soloScore", String(matchedPairs));
    sessionStorage.setItem("memoryPairs", String(matchedPairs));
}

function finishGame() {
    state = "gameover";
    updateHud();
    setStatus("ALL PAIRS FOUND!");

    if (mode === "duo") {
        sessionStorage.setItem("arcadeMode", "duo");
        sessionStorage.setItem("selectedGame", "memory");
        sessionStorage.setItem("p1Score", String(p1Pairs));
        sessionStorage.setItem("p2Score", String(p2Pairs));
    } else {
        saveSoloResult();
    }

    gameOverTimer = window.setTimeout(function () {
        gameOverTimer = null;
        window.location.href = mode === "duo" ? "../winner.html" : "../game-over.html";
    }, MISMATCH_DELAY_MS);
}

function handleCardSelect(card) {
    if (state !== "playing" || isResolvingMismatch || card.isFaceUp || card.isMatched) {
        return;
    }

    card.isFaceUp = true;
    flippedCards.push(card);
    updateCard(card);

    if (flippedCards.length < 2) {
        return;
    }

    const firstCard = flippedCards[0];
    const secondCard = flippedCards[1];
    if (firstCard.pairId === secondCard.pairId) {
        firstCard.isMatched = true;
        secondCard.isMatched = true;
        updateCard(firstCard);
        updateCard(secondCard);
        matchedPairs += 1;

        if (mode === "duo") {
            if (currentPlayer === 1) {
                p1Pairs += 1;
            } else {
                p2Pairs += 1;
            }
        }

        flippedCards = [];
        if (mode === "duo" && matchedPairs < cards.length / 2) {
            switchPlayer();
        } else {
            updateHud();
        }
        if (matchedPairs === cards.length / 2) {
            finishGame();
        } else if (mode === "duo") {
            setStatus(playerName(currentPlayer) + "'s turn");
        } else {
            setStatus("PAIR FOUND! KEEP GOING.");
        }
        return;
    }

    isResolvingMismatch = true;
    mismatchRemainingMs = MISMATCH_DELAY_MS;
    if (mode === "duo") {
        setStatus("NO MATCH - " + playerName(currentPlayer) + " loses the turn.");
    } else {
        setStatus("NO MATCH - TRY AGAIN.");
    }
    scheduleMismatchResolution(mismatchRemainingMs);
}

function setPaused(shouldPause) {
    if (state !== "playing" && state !== "paused") {
        return;
    }
    if (shouldPause === (state === "paused")) {
        return;
    }

    if (shouldPause) {
        state = "paused";
        if (mismatchTimer !== null) {
            window.clearTimeout(mismatchTimer);
            mismatchTimer = null;
            mismatchRemainingMs = Math.max(0, mismatchRemainingMs - (performance.now() - mismatchStartedAt));
            mismatchStartedAt = 0;
        }
        setHidden(pausedOverlay, false);
        if (statusTextEl) {
            statusTextEl.textContent = "PAUSED";
        }
    } else {
        state = "playing";
        setHidden(pausedOverlay, true);
        if (isResolvingMismatch) {
            scheduleMismatchResolution(mismatchRemainingMs);
        }
        if (statusTextEl) {
            statusTextEl.textContent = statusBeforePause;
        }
    }

    if (pauseButton) {
        pauseButton.setAttribute("aria-pressed", String(shouldPause));
        pauseButton.setAttribute("aria-label", shouldPause ? "Resume game" : "Pause game");
        pauseButton.setAttribute("title", shouldPause ? "Resume game" : "Pause game");
    }
    updateHud();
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
    setHidden(exitOverlay, false);
    if (exitNoButton) {
        exitNoButton.focus();
    }
}

function closeExitConfirm() {
    setHidden(exitOverlay, true);
    if (resumeAfterExitCancel) {
        setPaused(false);
        resumeAfterExitCancel = false;
    }
    if (exitButton) {
        exitButton.focus();
    }
}

function leaveGame() {
    window.location.href = mode === "duo" ? "../multiplayer-home-page.html" : "../solo-home-page.html";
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
    if (dialogOpen) {
        return;
    }

    const targetIsButton = event.target.closest("button") !== null;
    if ((event.key === "p" || event.key === "P") ||
        (event.code === "Space" && !targetIsButton)) {
        event.preventDefault();
        togglePause();
    }
}

function setupMode() {
    setHidden(soloPanel, mode !== "solo");
    setHidden(duoPanel, mode !== "duo");

    const title = document.getElementById("memory-page-title");
    if (title) {
        title.textContent = mode === "duo" ? "Memory - Multiplayer" : "Memory";
    }
    if (p1NameEl) {
        p1NameEl.textContent = p1Name;
    }
    if (p2NameEl) {
        p2NameEl.textContent = p2Name;
    }
}

function startGame(availableImages) {
    const uniqueImages = [];
    const imageSignatures = new Set();
    availableImages.forEach(function (image) {
        if (!imageSignatures.has(image.signature)) {
            imageSignatures.add(image.signature);
            uniqueImages.push(image);
        }
    });

    if (uniqueImages.length < PAIR_COUNT) {
        setStatus("NEED 8 CARD IMAGES TO PLAY.");
        if (boardEl) {
            boardEl.textContent = "";
        }
        return;
    }

    const selectedImages = shuffle(uniqueImages.slice()).slice(0, PAIR_COUNT);
    cards = [];
    selectedImages.forEach(function (image) {
        cards.push({ pairId: image.id, src: image.src, isFaceUp: false, isMatched: false });
        cards.push({ pairId: image.id, src: image.src, isFaceUp: false, isMatched: false });
    });
    shuffle(cards);
    cards.forEach(function (card, index) {
        card.position = index + 1;
    });
    renderCards();
    updateHud();

    if (availableImages.length < CARD_IMAGE_COUNT) {
        setStatus("FIND ALL 8 PAIRS - " + availableImages.length + "/16 IMAGES READY.");
        console.info("Memory is using the available card images; add the remaining files card_1.jpg through card_16.jpg to complete the set.");
    } else {
        setStatus("FIND ALL 8 PAIRS");
    }
}

async function loadCards() {
    const imageLoads = [];
    for (let imageNumber = 1; imageNumber <= CARD_IMAGE_COUNT; imageNumber++) {
        imageLoads.push(loadCardImage(imageNumber));
    }

    const loadedImages = (await Promise.all(imageLoads)).filter(function (image) {
        return image !== null;
    });
    startGame(loadedImages);
}

setupMode();
updateHud();
if (pauseButton) pauseButton.addEventListener("click", togglePause);
if (exitButton) exitButton.addEventListener("click", openExitConfirm);
if (exitYesButton) exitYesButton.addEventListener("click", leaveGame);
if (exitNoButton) exitNoButton.addEventListener("click", closeExitConfirm);
document.addEventListener("keydown", handleGameKeyDown);
loadCards();
