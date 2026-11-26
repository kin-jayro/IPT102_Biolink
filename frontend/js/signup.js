import { supa, checkUserSession } from "./supabase.js";
const form = document.getElementById("signupForm");
const usernameInput = document.getElementById("username");
const usernameMessage = document.getElementById("usernameMessage");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");
const passwordMessage = document.getElementById("passwordMessage");
const linkMessage = document.getElementById("linkMessage");
const strengthFill = document.getElementById("strengthFill");
const strengthText = document.getElementById("strengthText");
const profilePic = document.getElementById("profilePic");
const avatarImage = document.getElementById("avatarImage");
const avatarPlaceholder = document.getElementById("avatarPlaceholder");
const profileLink = document.getElementById("link")
let selectedProfilePicture = null;
let isLinkAvailable = true
let isLinkValid = true
// =========================
// PROFILE PICTURE PREVIEW
// =========================
profilePic.addEventListener("change", function () {
    const file = this.files[0];
    if (!file) {
        selectedProfilePicture = null;
        return;
    }
    // Check file type
    if (!file.type.startsWith("image/")) {
        showToast("Please select a valid image file.");
        this.value = "";
        selectedProfilePicture = null;
        return;
    }
    // Check file size
    if (file.size > 5 * 1024 * 1024) {
        showToast("Profile picture must be smaller than 5MB.");
        this.value = "";
        selectedProfilePicture = null;
        return;
    }
    // Store the actual file for Supabase upload
    selectedProfilePicture = file;
    // Preview image
    const reader = new FileReader();
    reader.onload = function (event) {
        avatarImage.src = event.target.result;
        avatarImage.style.display = "block";
        avatarPlaceholder.style.display = "none";
    };
    reader.readAsDataURL(file);
});
async function validateProfileLink() {
    const profileLinkData = this.value.trim();
    if (profileLinkData.length < 3) {
        isLinkValid = false;
        linkMessage.textContent = "Link should be at least 3 characters";
        linkMessage.style.color = "#ef4444";
        usernameMessage.textContent = "Username should be at least 3 characters";
        usernameMessage.style.color = "#ef4444";
        return;
    }
    if (!/^[a-z0-9_-]+$/.test(profileLinkData)) {
        linkMessage.textContent = "Link can only contain lowercase letters, numbers, - and _.";
        linkMessage.style.color = "#ef4444";
        usernameMessage.textContent = "Username can only contain lowercase letters, numbers, - and _.";
        usernameMessage.style.color = "#ef4444";
        isLinkValid = false;
        return;
    }
    if (profileLinkData.length >= 3 && /^[a-z0-9_-]+$/.test(profileLinkData)) {
        isLinkValid = true;
    }
    if (isLinkValid) {
        isLinkAvailable = await checkExistingProfileLink(profileLinkData);
        if (isLinkAvailable) {
            isLinkValid = true;
            linkMessage.textContent = "Link is Available.";
            usernameMessage.textContent = "UserName is Available.";
            linkMessage.style.color = "#16a34a";
            usernameMessage.style.color = "#16a34a";
            return;
        } else {
            isLinkValid = false;
            linkMessage.textContent = "Link is Taken.";
            linkMessage.style.color = "#ef4444";
            usernameMessage.textContent = "Username is Taken.";
            usernameMessage.style.color = "#ef4444";
            return;
        }
    }
}
profileLink.addEventListener("input", validateProfileLink);
usernameInput.addEventListener("input", validateProfileLink);
// =========================
// PASSWORD STRENGTH
// =========================
passwordInput.addEventListener("input", function () {
    const password = this.value;
    let strength = 0;
    if (password.length >= 8)
        strength++;
    if (/[A-Z]/.test(password))
        strength++;
    if (/[0-9]/.test(password))
        strength++;
    if (/[^A-Za-z0-9]/.test(password))
        strength++;
    const widths = [
        "0%",
        "25%",
        "50%",
        "75%",
        "100%"
    ];
    strengthFill.style.width = widths[strength];
    if (password.length === 0) {
        strengthText.textContent =
            "Use at least 8 characters";
    } else if (strength <= 1) {
        strengthText.textContent =
            "Weak password";
    } else if (strength === 2) {
        strengthText.textContent =
            "Fair password";
    } else if (strength === 3) {
        strengthText.textContent =
            "Good password";
    } else {
        strengthText.textContent =
            "Strong password";
    }
    checkPasswords();
});
// =========================
// CONFIRM PASSWORD
// =========================
confirmPasswordInput.addEventListener(
    "input",
    checkPasswords
);
function checkPasswords() {
    const password = passwordInput.value;
    const confirm = confirmPasswordInput.value;
    if (!confirm) {
        passwordMessage.textContent = "";
        return;
    }
    if (password !== confirm) {
        passwordMessage.textContent =
            "Passwords do not match.";
        passwordMessage.style.color =
            "#ef4444";
    } else {
        passwordMessage.textContent =
            "Passwords match.";
        passwordMessage.style.color =
            "#16a34a";
    }
}
// =========================
// SHOW / HIDE PASSWORD
// =========================
document.querySelectorAll(".show-password")
    .forEach(button => {
        button.addEventListener("click", function () {
            const target =
                document.getElementById(
                    this.dataset.target
                );
            if (target.type === "password") {
                target.type = "text";
                this.textContent = "Hide";
            } else {
                target.type = "password";
                this.textContent = "Show";
            }
        });
    });

// =========================
// FORM SUBMISSION
// =========================

form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const submitButton = form.querySelector('button[type="submit"]');
    const username = usernameInput.value.trim();
    const profileSlug = profileLink.value.trim().toLowerCase();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    if (password.length < 8) {
        showToast("Password must contain at least 8 characters.");
        return;
    }
    if (password !== confirmPassword) {
        showToast("Passwords do not match.");
        return;
    }
    submitButton.disabled = true;
    submitButton.textContent = "Creating Account...";
    try {
        const validation = await validateSignup(username, profileSlug, email);
        if (!validation.valid) {
            showToast(validation.message);
            return;
        }
        const link = validation.profile_link;
        const { data, error } = await supa.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    user_name: username,
                    display_name: username,
                    profile_link: link
                }
            }
        });
        if (error) {
            console.error("Signup failed:", error);
            showToast(error.message);
            return;
        }
        if (data.user && data.user.identities && data.user.identities.length === 0) {
            showToast("An account with this email already exists. Please log in instead.");
            return;
        }
        if (!data.user) {
            throw new Error("Supabase did not return a user.");
        }

        document.getElementById("signupForm").style.display = "none";
        document.getElementById("otpSection").style.display = "block";
        document.getElementById("otpEmail").textContent = email;
        otpInputs[0].focus();
        showToast("Verification code sent to your email.");
    } catch (error) {
        console.error("Signup error:", error);
        showToast(error.message || "Something went wrong. Please try again.");
    } finally {
        const otpSection = document.getElementById("otpSection");
        if (otpSection.style.display !== "block") {
            submitButton.disabled = false;
            submitButton.textContent = "Create Account";
        }
    }
});

async function validateSignup(username, profileSlug, email) {
    isLinkAvailable = await checkExistingProfileLink(profileLink.value.trim())
    if (!isLinkAvailable) return

    const params = new URLSearchParams({
        username,
        profile_link: profileSlug,
        email
    });

    const response = await fetch(
        `https://biolink-backend-nxhq.onrender.com/api/validate-signup/?${params}`
    );

    if (!response.ok) {
        throw new Error("Could not validate signup details.");
    }

    return await response.json();
}
const otpInputs = document.querySelectorAll(".otp-input");
otpInputs.forEach((input, index) => {
    input.addEventListener("input", () => {
        input.value = input.value.replace(/\D/g, "");
        if (input.value && index < otpInputs.length - 1) {
            otpInputs[index + 1].focus();
        }
    });
    input.addEventListener("keydown", (e) => {
        if (
            e.key === "Backspace" &&
            !input.value &&
            index > 0
        ) {
            otpInputs[index - 1].focus();
        }
    });
});


document.getElementById("verifyOtpBtn").addEventListener("click", async () => {
    const verifyOtpBtn = document.getElementById("verifyOtpBtn");
    const otp = Array.from(otpInputs).map(input => input.value).join("");
    const otpMessage = document.getElementById("otpMessage");
    if (otp.length !== 8) {
        otpMessage.textContent = "Please enter the 8-digit verification code.";
        return;
    }
    const email = document.getElementById("email").value.trim().toLowerCase();
    verifyOtpBtn.disabled = true;
    verifyOtpBtn.textContent = "Verifying...";
    try {
        const { data, error } = await supa.auth.verifyOtp({
            email: email,
            token: otp,
            type: "signup"
        });
        if (error) {
            throw error;
        }
        const user = data.user;
        if (!user) {
            throw new Error("Verified user information was not returned.");
        }
        if (selectedProfilePicture) {
            verifyOtpBtn.textContent = "Uploading Picture...";
            const { data: sessionData, error: sessionError } = await supa.auth.getSession();
            if (sessionError) throw sessionError;
            const accessToken = sessionData.session?.access_token;
            if (!accessToken) {
                throw new Error("No authenticated session is available after verification.");
            }
            const profilePictureUrl = await uploadProfilePicture(accessToken);
            if (!profilePictureUrl) {
                throw new Error("Profile picture URL was not returned.");
            }
            const { error: metadataError } = await supa.auth.updateUser({
                data: {
                    profile_picture: profilePictureUrl
                }
            });
            if (metadataError) throw metadataError;
        }
        showToast("Account Verified");
        window.location.href = "home.html";
    } catch (error) {
        console.error("OTP verification or profile picture upload failed:", error);
        otpMessage.textContent = error.message || "Something went wrong.";
        showToast("Verification or profile picture upload failed.");
        verifyOtpBtn.disabled = false;
        verifyOtpBtn.textContent = "Verify Code";
    }
});


document.getElementById("resendOtpBtn").addEventListener("click", async () => {
    const email = document.getElementById("email").value.trim();
    const { error } = await supa.auth.resend({
        type: "signup",
        email: email
    });
    const message = document.getElementById("otpMessage");
    if (error) {
        message.textContent = error.message;
        return;
    }
    message.textContent = "A new verification code has been sent.";
});
// =========================
// UPLOAD PROFILE PICTURE
// =========================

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
async function uploadProfilePicture(accessToken) {
    if (!selectedProfilePicture) return null;
    const formData = new FormData();
    formData.append("profile_picture", selectedProfilePicture);
    const response = await fetch(
        "https://biolink-backend-nxhq.onrender.com/api/upload-profile-picture/",
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`
            },
            body: formData
        }
    );
    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.error || "Profile picture upload failed.");
    }
    return result.profile_picture_url;
}


function showToast(message) {
    const toast = document.getElementById("toast");
    const toastMessage = document.getElementById("toastMessage");
    toastMessage.textContent = message;
    toast.classList.add("show");
    setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}

usernameInput.addEventListener("input", function () {
    profileLink.value = this.value.trim() || "";
});

profileLink.addEventListener("input", function () {
    usernameInput.value = this.value.trim() || "";
});