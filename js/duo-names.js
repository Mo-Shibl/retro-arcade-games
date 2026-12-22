const backButton = document.getElementById("back-to-options");
const namesForm = document.getElementById("duo-names-form");
const player1Input = document.getElementById("player1-name");
const player2Input = document.getElementById("player2-name");

function goToOptions() {
    window.location.href = "index.html";
}

function restoreSavedNames() {
    const savedP1 = sessionStorage.getItem("player1Name");
    const savedP2 = sessionStorage.getItem("player2Name");

    if (savedP1 && savedP1 !== "Player 1") {
        player1Input.value = savedP1;
    }
    if (savedP2 && savedP2 !== "Player 2") {
        player2Input.value = savedP2;
    }
}

function getInputName(input, fallbackName) {
    const trimmed = input.value.trim();
    if (trimmed === "") {
        return fallbackName;
    }
    return trimmed;
}

function handleNamesSubmit(event) {
    event.preventDefault();

    const p1Name = getInputName(player1Input, "Player 1");
    const p2Name = getInputName(player2Input, "Player 2");

    sessionStorage.setItem("arcadeMode", "duo");
    sessionStorage.setItem("player1Name", p1Name);
    sessionStorage.setItem("player2Name", p2Name);

    window.location.href = "multiplayer-home-page.html";
}

if (backButton) {
    backButton.addEventListener("click", goToOptions);
}

if (namesForm) {
    restoreSavedNames();
    namesForm.addEventListener("submit", handleNamesSubmit);
}
