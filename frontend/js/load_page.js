const loadingOverlay = document.getElementById("pageLoadingOverlay");
const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");
const loadingErrorMessage = document.getElementById("loadingErrorMessage");

// Hide loading screen
export function hidePageLoading() {
    loadingOverlay.classList.add("hidden");
}

// Show full-screen error
export function showPageError(message) {
    loadingState.hidden = true;
    errorState.hidden = false;

    loadingErrorMessage.textContent =
        message || "We couldn't retrieve your data. Please try again.";

    loadingOverlay.classList.remove("hidden");
}