const soloCard = document.getElementById("solo");
const duoCard = document.getElementById("duo");

function openSoloMode() {
    sessionStorage.setItem("arcadeMode", "solo");
    window.location.href = "solo-home-page.html";
}

function openDuoMode() {
    sessionStorage.setItem("arcadeMode", "duo");
    window.location.href = "duo-names.html";
}

function handleModeKeyDown(event) {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        if (document.activeElement === soloCard) {
            event.preventDefault();
            duoCard.focus();
        }
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        if (document.activeElement === duoCard) {
            event.preventDefault();
            soloCard.focus();
        }
    }
}

if (soloCard && duoCard) {
    soloCard.addEventListener("click", openSoloMode);
    duoCard.addEventListener("click", openDuoMode);
    document.addEventListener("keydown", handleModeKeyDown);
}
