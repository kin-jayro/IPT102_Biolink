import { supa, checkUserSession } from "./supabase.js";
const loginForm = document.getElementById("loginForm");
const passwordInput = document.getElementById("password");
const showPassword = document.getElementById("showPassword");
const emailInput = document.getElementById("email");
const otpSection = document.getElementById("otpSection");
const otpEmail = document.getElementById("otpEmail");
const otpInputs = document.querySelectorAll(".otp-input");
const verifyOtpBtn = document.getElementById("verifyOtpBtn");
const resendOtpBtn = document.getElementById("resendOtpBtn");
const otpMessage = document.getElementById("otpMessage");

checkUserSession()
// =========================
// SHOW / HIDE PASSWORD
// =========================
showPassword.addEventListener("click", function () {
    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        showPassword.textContent = "Hide";
    } else {
        passwordInput.type = "password";
        showPassword.textContent = "Show";
    }
});
// =========================
// OTP INPUTS
// =========================
otpInputs.forEach((input, index) => {
    input.addEventListener("input", function () {
        this.value = this.value.replace(/\D/g, "");
        if (this.value && index < otpInputs.length - 1) {
            otpInputs[index + 1].focus();
        }
    });
    input.addEventListener("keydown", function (event) {
        if (
            event.key === "Backspace" &&
            !this.value &&
            index > 0
        ) {
            otpInputs[index - 1].focus();
        }
    });
});
// =========================
// LOGIN
// =========================
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    if (!email || !password) {
        showToast("Please enter your email and password.");
        return;
    }
    const loginButton = loginForm.querySelector(".login-button");
    const loginButtonText = loginButton.querySelector("span");
    const originalButtonText = loginButtonText.textContent;
    loginButton.disabled = true;
    loginButtonText.textContent = "Logging in...";
    try {
        const {
            data,
            error
        } = await supa.auth.signInWithPassword({
            email: email,
            password: password
        });
        if (error) {
            console.error("Login error:", error);
            if (
                error.message
                    .toLowerCase()
                    .includes("email not confirmed")
            ) {
                await sendVerificationCode(email);
                loginForm.style.display = "none";
                document.getElementById("login-header").style.display = "none";
                otpSection.style.display = "block";
                otpEmail.textContent = email;
                otpInputs[0].focus();
                return;
            }
            showToast("Invalid email or password.");
            return;
        }
        if (data.user) {
            console.log("Logged in user:", data.user.id);
            await checkUserAndRedirect(data.user.id);
        }
    } catch (error) {
        console.error(error);
        showToast("Something went wrong. Please try again.");
    } finally {
        loginButton.disabled = false;
        loginButtonText.textContent = originalButtonText;
    }
});
// =========================
// SEND VERIFICATION CODE
// =========================
async function sendVerificationCode(email) {
    const {
        error
    } = await supa.auth.resend({
        type: "signup",
        email: email
    });
    if (error) {
        console.error("Verification resend error:", error);
        showToast(error.message);
        return;
    }
    otpSection.style.display = "block";
    otpMessage.textContent = "A new verification code has been sent to your email.";
    otpInputs[0].focus();
}
// =========================
// VERIFY OTP
// =========================
verifyOtpBtn.addEventListener("click", async function () {
    const email = emailInput.value.trim().toLowerCase();
    const otp = Array.from(otpInputs)
        .map(input => input.value)
        .join("");
    if (otp.length !== 8) {
        otpMessage.textContent = "Please enter the 8-digit verification code.";
        return;
    }
    verifyOtpBtn.disabled = true;
    verifyOtpBtn.textContent = "Verifying...";
    try {
        const {
            data,
            error
        } = await supa.auth.verifyOtp({
            email: email,
            token: otp,
            type: "signup"
        });
        if (error) {
            console.error("OTP verification error:", error);
            otpMessage.textContent = error.message;
            return;
        }
        if (!data.user) {
            otpMessage.textContent = "Verification failed. Please try again.";
            return;
        }
        console.log("Verified user:", data.user.id);
        await checkUserAndRedirect(data.user.id);
    } catch (error) {
        console.error(error);
        otpMessage.textContent = "Unable to verify the code. Please try again.";
    } finally {
        verifyOtpBtn.disabled = false;
        verifyOtpBtn.textContent = "Verify email";
    }
});
// =========================
// RESEND OTP
// =========================
resendOtpBtn.addEventListener("click", async function () {
    const email = emailInput.value.trim().toLowerCase();
    if (!email) {
        showToast("Please enter your email address.");
        return;
    }
    resendOtpBtn.disabled = true;
    resendOtpBtn.textContent = "Sending...";
    try {
        const {
            error
        } = await supa.auth.resend({
            type: "signup",
            email: email
        });
        if (error) {
            console.error(error);
            otpMessage.textContent = error.message;
            return;
        }
        otpMessage.textContent = "A new verification code has been sent.";
    } finally {
        resendOtpBtn.disabled = false;
        resendOtpBtn.textContent = "Resend code";
    }
});
// =========================
// CHECK USER PROFILE
// =========================
async function checkUserAndRedirect(userId) {
    console.log("Checking public.users for:", userId);
    const {
        data: profile,
        error
    } = await supa
        .from("users")
        .select("id, user_name, email")
        .eq("id", userId)
        .maybeSingle();
    if (error) {
        console.error("Profile check error:", error);
        showToast("Unable to load your account.");
        return;
    }
    if (!profile) {
        console.warn("User does not exist in public.users.");
        await supa.auth.signOut();
        showToast("Your account profile could not be found.");
        setTimeout(() => {
            window.location.href = "signup.html";
        }, 1500);
        return;
    }
    console.log("Profile found:", profile);
    window.location.href = "home.html";
}
// =========================
// TOAST
// =========================
function showToast(message) {
    const toast = document.getElementById("toast");
    const toastMessage = document.getElementById("toastMessage");
    toastMessage.textContent = message;
    toast.classList.add("show");
    setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}