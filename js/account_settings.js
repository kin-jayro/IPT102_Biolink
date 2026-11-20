// =========================
// SUPABASE
// =========================
import { supa } from "./supabase.js";
import { dashboardDataPromise } from "./data_retrieve.js";
import {
    hidePageLoading,
    showPageError
} from "./load_page.js";
const dashboardData = await dashboardDataPromise;
const userData = dashboardData

const newPasswordInput = document.getElementById("newPassword")
const confirmNewPasswordInput = document.getElementById("confirmNewPassword")
const showNewPassword = document.getElementById("showNewPassword")
const showComfirmNewPassword = document.getElementById("showConfirmNewPassword")
const settingsAvatar = document.getElementById("settingsAvatar")
const updatSettingsAvatar = document.getElementById("settingsProfilePic")

const settingsUsername = document.getElementById("settingsUsername")
const settingsEmail = document.getElementById("settingsEmail")
const sideBarName = document.getElementById("userName")
const usernameMessage = document.getElementById("usernameMessage")
const linkMessage = document.getElementById("linkMessage")

const sideBarAvatar = document.getElementById("userAvatar");
const sideBaravatarPlaceholder = document.getElementById("avatarPlaceholder");
const settingsLink = document.getElementById("settingsLink")
const settingsAvatarPH = document.getElementById("settingsAvatarPlaceholder")
const saveProfileButton = document.getElementById("saveProfileButton")
let selectedProfilePicture = null;
let isLinkValid = false
let isLinkAvailable = false
let isProfilePicUpdated = false
let currentName = null

let userId = null

// =========================
// PROFILE PICTURE PREVIEW
// =========================


if (userData) {
    userId=initializeSettings(userData);
} else {
    showPageError()
}

function initializeSettings(data) {
    renderSettings(data.profile);
    return data.userId;
}

function renderSettings(profile) {
    if (profile.profile_picture) {
        settingsAvatar.src = profile.profile_picture
        settingsAvatar.style.display = "block"
        settingsAvatarPH.style.display = "none"
    }
    else {
        settingsAvatar.style.display = "none"
        settingsAvatarPH.style.display = "block"
    }
    settingsUsername.value = profile.user_name || ""
    settingsEmail.value = profile.email || ""
    settingsLink.value = profile.user_name || ""
    currentName = profile.user_name
}

async function updateProfileData() {
    const username = settingsUsername.value.trim();
    const { data: sessionData, error: sessionError } = await supa.auth.getSession();
    if (sessionError) throw sessionError;
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) throw new Error("No active session.");
    const formData = new FormData();
    formData.append("username", username);
    if (selectedProfilePicture) {
        formData.append("profile_picture", selectedProfilePicture);
    }
    showSavingToast("Updating...");
    const response = await fetch("http://127.0.0.1:8000/api/update-profile/", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${accessToken}`
        },
        body: formData
    });
    const responseText = await response.text();
    let result;
    try {
        result = JSON.parse(responseText);
    } catch {
        console.error("Non-JSON response from Django:", responseText);
        throw new Error("Django returned an HTML error page. Check the Django terminal for the actual error.");
    }
    if (!response.ok) {
        throw new Error(result.error || `Request failed (${response.status}).`);
    }
    if (result.profile_picture_url) {
        selectedProfilePicture = null;
    }
    hideSavingToast();
    showToast(result.message || "Account updated successfully.");
    return result;
}
saveProfileButton.addEventListener("click", async function () {
    if (!userId) {
        showToast("No active session.");
        return;
    }
    saveProfileButton.disabled = true;
    saveProfileButton.textContent = "Saving...";
    try {
        await updateProfileData();
    } catch (error) {
        console.error("Profile update failed:", error);
        hideSavingToast();
        showToast(error.message || "Failed to update account.");
    } finally {
        saveProfileButton.disabled = false;
        saveProfileButton.textContent = "Save Profile";
    }
});

// =========================
// TOAST
// =========================
function showToast(message) {
    const toast = document.getElementById("toast");
    const toastMessage = document.getElementById("toastMessage");

    if (!toast || !toastMessage) {
        console.error("Normal toast elements not found.");
        return;
    }

    toastMessage.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}

// =========================
// PASSWORD CHANGE
// =========================

const changePasswordButton =
    document.getElementById("changePasswordButton");

const passwordChangeMessage =
    document.getElementById("passwordChangeMessage");


changePasswordButton.addEventListener("click", async function () {
    const newPassword = newPasswordInput.value.trim();
    const confirmPassword = confirmNewPasswordInput.value.trim();
    if (!newPassword || !confirmPassword) {
        showToast("Please fill in both password fields.");
        return;
    }
    if (newPassword.length < 8) {
        showToast("Password must be at least 8 characters.");
        return;
    }
    if (newPassword !== confirmPassword) {
        showToast("Passwords do not match.");
        return;
    }
    changePasswordButton.disabled = true;
    changePasswordButton.textContent = "Changing...";
    try {
        const { data, error } = await supa.auth.updateUser({
            password: newPassword
        });
        if (error) {
            console.error("Password update error:", error);
            showToast(error.message || "Failed to change password.");
            return;
        }
        console.log("Password successfully changed:", data);
        showToast("Password changed successfully.");
        newPasswordInput.value = "";
        confirmNewPasswordInput.value = "";
    } catch (error) {
        console.error("Unexpected password update error:", error);
        showToast("Something went wrong. Please try again.");
    } finally {
        changePasswordButton.disabled = false;
        changePasswordButton.textContent = "Change Password";
    }
});

async function checkExistingProfileLink(profileLink) {
    try {
        const { data: profile, error: profileError } = await supa
            .from("users")
            .select("profile_link")
            .eq("profile_link", profileLink);
        if (profileError) {
            console.error("Profile retrieval error:", profileError);
            showToast("Something Went Wrong!");
            return false;
        }
        return profile.length === 0;
    } catch (error) {
        console.error("Username check failed:", error);
        return false;
    }
}

function showSavingToast(message) {
    const toast = document.getElementById("loadingToast");
    const toastMessage = document.getElementById("loadingToastMessage");

    if (!toast || !toastMessage) {
        console.error("Loading toast elements not found.");
        return;
    }

    toastMessage.textContent = message;
    toast.classList.add("show");
}


function hideSavingToast() {
    const toast = document.getElementById("loadingToast");

    if (!toast) {
        console.error("Loading toast element not found.");
        return;
    }

    toast.classList.remove("show");
}

export function updateUserUI(profile) {
    // =========================
    // USERNAME
    // =========================
    sideBarName.textContent = profile.user_name || "Your Name";
    sideBarName.textContent = profile.user_name || "Your Name";
    document.getElementById("userEmail") = profile.profile_link ||""
    currentName = sideBarName.textContent
    settingsUsername.value = profile.user_name || "Your Name";
    linkMessage.textContent = "Your unique profile link";
    usernameMessage.textContent = "Your unique BioLink username";
    linkMessage.style.color = "#9ca3af";
    usernameMessage.style.color = "#9ca3af";
    document.getElementById("dashboardName").textContent = profile.user_name || "User"
    // =========================
    // PROFILE PICTURE
    // =========================
    if (profile.profile_picture) {
        settingsAvatar.src = profile.profile_picture;
        sideBarAvatar.src = profile.profile_picture;
        sideBarAvatar.style.display = "block";
        sideBaravatarPlaceholder.style.display = "none"
        settingsAvatar.style.display = "block";
        settingsAvatarPH.style.display = "none";
    } else {
        settingsAvatar.src = "";
        settingsAvatar.style.display = "none";
        settingsAvatarPH.style.display = "block";
        sideBarAvatar.src = "";
        sideBarAvatar.style.display = "none";
        sideBaravatarPlaceholder.style.display = "block"
    }
}
settingsUsername.addEventListener("input", async function () {
    settingsLink.value = this.value.trim() || "";
    if (this.value.trim().length < 3) {
        linkMessage.textContent = "Link should be at least 3 characters";
        linkMessage.style.color = "#ef4444";

        usernameMessage.textContent = "Username should be at least 3 characters";
        usernameMessage.style.color = "#ef4444";

        isLinkValid = false;
        return;
    }
    if (!/^[a-z0-9_-]+$/.test(this.value.trim())) {
        linkMessage.textContent =
            "Link can only contain lowercase letters, numbers, - and _.";
        linkMessage.style.color = "#ef4444";

        usernameMessage.textContent =
            "Username can only contain lowercase letters, numbers, - and _.";
        usernameMessage.style.color = "#ef4444";

        isLinkValid = false;
        return;
    }

    if (this.value.trim().length >= 3 && /^[a-z0-9_-]+$/.test(this.value.trim())) {
        isLinkValid = true
    }

    if (currentName === settingsUsername.value.trim()) {
        linkMessage.textContent = "Your unique profile link";
        usernameMessage.textContent = "Your unique BioLink username";

        linkMessage.style.color = "#9ca3af";
        usernameMessage.style.color = "#9ca3af";

        isLinkValid = false;
        return;
    }
    if (isLinkValid) {
        isLinkAvailable = await checkExistingProfileLink(settingsUsername.value.trim())
        if (isLinkAvailable) {
            isLinkValid = true
            linkMessage.textContent = "Link is Available."
            usernameMessage.textContent = "UserName is Available."
            linkMessage.style.color =
                "#16a34a";
            usernameMessage.style.color =
                "#16a34a";
            return
        } else {
            isLinkValid = false
            linkMessage.textContent = "Link is Taken."
            linkMessage.style.color =
                "#ef4444";
            usernameMessage.textContent = "Username is Taken."
            usernameMessage.style.color =
                "#ef4444";
            return
        }
    }

});

settingsLink.addEventListener("input", async function () {
    settingsUsername.value = this.value.trim() || "";

    if (this.value.trim().length < 3) {
        linkMessage.textContent = "Link should be at least 3 characters";
        linkMessage.style.color = "#ef4444";

        usernameMessage.textContent = "Username should be at least 3 characters";
        usernameMessage.style.color = "#ef4444";

        isLinkValid = false;
        return;
    }

    if (currentName === settingsUsername.value.trim()) {
        linkMessage.textContent = "Your unique profile link";
        usernameMessage.textContent = "Your unique BioLink username";

        linkMessage.style.color = "#9ca3af";
        usernameMessage.style.color = "#9ca3af";

        isLinkValid = true;
        return;
    }

    if (!/^[a-z0-9_-]+$/.test(this.value.trim())) {
        linkMessage.textContent =
            "Link can only contain lowercase letters, numbers, - and _.";
        linkMessage.style.color = "#ef4444";

        usernameMessage.textContent =
            "Username can only contain lowercase letters, numbers, - and _.";
        usernameMessage.style.color = "#ef4444";

        isLinkValid = false;
        return;
    }
    if (this.value.trim().length >= 3 && /^[a-z0-9_-]+$/.test(this.value.trim())) {
        isLinkValid = true
    }
    if (isLinkValid) {
        isLinkAvailable = await checkExistingProfileLink(settingsUsername.value.trim())
        if (isLinkAvailable) {
            isLinkValid = true
            linkMessage.textContent = "Link is Available."
            usernameMessage.textContent = "UserName is Available."
            linkMessage.style.color =
                "#16a34a";
            usernameMessage.style.color =
                "#16a34a";
            return
        } else {
            isLinkValid = false
            linkMessage.textContent = "Link is Taken."
            linkMessage.style.color =
                "#ef4444";
            usernameMessage.textContent = "Username is Taken."
            usernameMessage.style.color =
                "#ef4444";
            return
        }
    }
});
updatSettingsAvatar.addEventListener("change", function () {
    const file = this.files[0];

    // No file selected
    if (!file) {
        selectedProfilePicture = null;
        isProfilePicUpdated = false;
        return;
    }

    // Check file type
    if (!file.type.startsWith("image/")) {
        showToast("Please select a valid image file.");

        this.value = "";
        selectedProfilePicture = null;
        isProfilePicUpdated = false;

        return;
    }

    // Check file size
    if (file.size > 5 * 1024 * 1024) {
        showToast("Profile picture must be smaller than 5MB.");

        this.value = "";
        selectedProfilePicture = null;
        isProfilePicUpdated = false;

        return;
    }

    // Valid file
    selectedProfilePicture = file;
    isProfilePicUpdated = true;

    // Preview image
    const reader = new FileReader();

    reader.onload = function (event) {
        settingsAvatar.src = event.target.result;
        settingsAvatar.style.display = "block";
        settingsAvatarPH.style.display = "none";
    };

    reader.readAsDataURL(file);
});

showNewPassword.addEventListener("click", function () {
    if (newPasswordInput.type === "password") {
        newPasswordInput.type = "text";
        showNewPassword.textContent = "Hide";
    } else {
        newPasswordInput.type = "password";
        showNewPassword.textContent = "Show";
    }
});

showComfirmNewPassword.addEventListener("click", function () {
    if (confirmNewPasswordInput.type === "password") {
        confirmNewPasswordInput.type = "text";
        showComfirmNewPassword.textContent = "Hide";
    } else {
        confirmNewPasswordInput.type = "password";
        showComfirmNewPassword.textContent = "Show";
    }
});