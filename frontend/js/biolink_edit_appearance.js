import { supa } from "./supabase.js"
import { dashboardDataPromise } from "./data_retrieve.js";
const dashboardData = await dashboardDataPromise;


const backgroundType = document.getElementById("backgroundType");
const backgroundColor = document.getElementById("backgroundColor");
const gradientColor1 = document.getElementById("gradientColor1");
const gradientColor2 = document.getElementById("gradientColor2");
const backgroundImage = document.getElementById("backgroundImage");
const backgroundImageSize = document.getElementById("backgroundImageSize");
const backgroundImagePosition = document.getElementById("backgroundImagePosition");
const solidBackgroundControl = document.getElementById("solidBackgroundControl");
const gradientBackgroundControl = document.getElementById("gradientBackgroundControl");
const imageBackgroundControl = document.getElementById("imageBackgroundControl");
const backgroundImageOptions = document.getElementById("backgroundImageOptions");
const linkBackgroundColor = document.getElementById("linkBackgroundColor");
const linkBorderColor = document.getElementById("linkBorderColor");
const linkBorderWidth = document.getElementById("linkBorderWidth");
const linkBorderRadius = document.getElementById("linkBorderRadius");
const linkTextColor = document.getElementById("linkTextColor");
const linkIconColor = document.getElementById("linkIconColor");
const appearanceFont = document.getElementById("appearanceFont");
const appearanceTextColor = document.getElementById("appearanceTextColor");
const avatarBorderColor = document.getElementById("avatarBorderColor");
const avatarBorderWidth = document.getElementById("avatarBorderWidth");
const socialIconColor = document.getElementById("socialIconColor");
const previewCard = document.getElementById("previewCard");
const backgroundOpacity = document.getElementById("backgroundOpacity");
const gradientColor1Opacity = document.getElementById("gradientColor1Opacity");
const gradientColor2Opacity = document.getElementById("gradientColor2Opacity");
const linkBackgroundOpacity = document.getElementById("linkBackgroundOpacity");
const socialIconOpacity = document.getElementById("socialIconOpacity");
const backgroundImgOpacity = document.getElementById("backgroundImgOpacity")
// CHATBOT AUTO UI ELEMENTS
const chatbotAutoUI = document.getElementById("chatbotAutoUI");
const chatbotAutoUIPrompt = document.getElementById("chatbotAutoUIPrompt");
const generateChatbotUI = document.getElementById("generateChatbotUI");
const saveAppearanceButton = document.getElementById("saveAppearance");
let bioLinkID = null

initializeOpacityControls();

function getColorWithOpacity(color, opacity) {
    const alpha = Math.max(0, Math.min(100, Number(opacity))) / 100;
    return hexToRgbaOpacity(color, alpha);
}

function hexToRgbaOpacity(hex, alpha = 1) {
    const cleanHex = hex.replace("#", "");

    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);

    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function initializeOpacityControls() {
    const opacityFields = [
        "backgroundOpacity",
        "backgroundImgOpacity",
        "gradientColor1Opacity",
        "gradientColor2Opacity",
        "linkBackgroundOpacity",
        "socialIconOpacity"
    ];
    opacityFields.forEach(id => {
        const input = document.getElementById(id);
        const valueLabel = document.getElementById(`${id}Value`);
        if (!input) return;
        // Initialize percentage label
        if (valueLabel) {
            valueLabel.textContent = `${input.value}%`;
        }
        // Update label and preview when changed
        input.addEventListener("input", () => {
            if (valueLabel) {
                valueLabel.textContent = `${input.value}%`;
            }
            switch (id) {
                case "backgroundOpacity":
                case "gradientColor1Opacity":
                case "gradientColor2Opacity":
                case "backgroundImgOpacity":
                    updateBackground();
                    break;
                case "linkBackgroundOpacity":
                    updateLinkAppearance();
                    break;
                case "socialIconOpacity":
                    updateSocialIconAppearance();
                    break;
            }
        });
    });
}

// Appearance fields Gemini can modify
const appearanceFields = [
    "backgroundType",
    "backgroundColor",
    "backgroundOpacity",
    "gradientColor1",
    "gradientColor1Opacity",
    "gradientColor2",
    "gradientColor2Opacity",
    "backgroundImage",
    "backgroundImageSize",
    "backgroundImagePosition",
    "backgroundImgOpacity",
    "linkBackgroundColor",
    "linkBackgroundOpacity",
    "linkBorderColor",
    "linkBorderWidth",
    "linkBorderRadius",
    "linkTextColor",
    "linkIconColor",
    "appearanceFont",
    "appearanceTextColor",
    "avatarBorderColor",
    "avatarBorderWidth",
    "socialIconColor",
    "socialIconOpacity"
];
// Apply generated appearance to the editor
function applyGeneratedAppearance(appearance) {
    Object.entries(appearance).forEach(([field, value]) => {
        const element = document.getElementById(field);
        if (!element || value === undefined || value === null) return;
        element.value = value;
        element.dispatchEvent(new Event("input", { bubbles: true }));
        element.dispatchEvent(new Event("change", { bubbles: true }));
    });
}
// Generate design using Gemini through Django
async function generateChatbotDesign() {
    const prompt = chatbotAutoUIPrompt.value.trim();
    if (!prompt) {
        showToast("Please describe your desired design.");
        chatbotAutoUIPrompt.focus();
        return;
    }
    try {
        generateChatbotUI.disabled = true;
        chatbotAutoUIPrompt.disabled = true;
        generateChatbotUI.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin"></i>
            Generating Design...
        `;
        // Get Supabase session
        const { data: sessionData, error: sessionError } = await supa.auth.getSession();
        if (sessionError) throw new Error("Unable to retrieve your session.");
        const session = sessionData.session;
        if (!session) throw new Error("Your session has expired. Please log in again.");
        // Send prompt to Django
        const response = await fetch("https://biolink-backend-nxhq.onrender.com/api/generate-appearance/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${session.access_token}`
            },
            body: JSON.stringify({ prompt: prompt })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Failed to generate your design.");
        if (!result.success || !result.appearance) throw new Error("Invalid appearance data received.");
        // Apply generated settings
        applyGeneratedAppearance(result.appearance);
        showToast("AI Design Generated!");
    } catch (error) {
        console.error("Chatbot Auto UI Error:", error);
        showToast(error.message || "Something went wrong!");
    } finally {
        generateChatbotUI.disabled = false;
        chatbotAutoUIPrompt.disabled = false;
        generateChatbotUI.innerHTML = `
            <i class="fa-solid fa-wand-magic-sparkles"></i>
            Generate Design
        `;
    }
}
// INITIALIZE CHATBOT AUTO UI
function initializeChatbotAutoUI() {
    if (!chatbotAutoUI || !chatbotAutoUIPrompt || !generateChatbotUI) {
        console.error("Chatbot Auto UI elements not found.");
        return;
    }

    chatbotAutoUIPrompt.disabled = false;
    generateChatbotUI.disabled = false;
    generateChatbotUI.style.cursor = "pointer";
    generateChatbotUI.style.opacity = "1";
    generateChatbotUI.addEventListener("click", generateChatbotDesign);

    console.log("Chatbot Auto UI initialized.");
}

initializeChatbotAutoUI();

async function initializeBackgroundEditor() {
    if (!dashboardData) {
        showPageError()
    }
    bioLinkID = dashboardData.bioLink?.id ?? null;

    if (!bioLinkID) {
        console.error("BioLink ID not found.");
        return;
    }

    await loadAppearance(bioLinkID);

    updateBackgroundControls();
    updateBackground();
    updateLinkAppearance();
    updateTypographyAppearance();
    updateAvatarAppearance();
}
initializeBackgroundEditor();
function updateBackgroundControls() {
    const type = backgroundType.value;
    solidBackgroundControl.hidden = type !== "solid";
    gradientBackgroundControl.hidden = type !== "gradient";
    imageBackgroundControl.hidden = type !== "image";
    backgroundImageOptions.hidden = type !== "image";
}
function updateBackground() {
    const type = backgroundType.value;

    // Reset previous background styles
    previewCard.style.backgroundImage = "none";
    previewCard.style.removeProperty("--preview-bg-image");

    if (type === "solid") {
        previewCard.style.background = getColorWithOpacity(
            backgroundColor.value,
            backgroundOpacity.value
        );
    }
    else if (type === "gradient") {
        const color1 = getColorWithOpacity(
            gradientColor1.value,
            gradientColor1Opacity.value
        );
        const color2 = getColorWithOpacity(
            gradientColor2.value,
            gradientColor2Opacity.value
        );

        previewCard.style.background = `linear-gradient(135deg, ${color1}, ${color2})`;
    }
    else if (type === "image" && backgroundImage.value) {
        previewCard.style.background = "transparent";

        previewCard.style.setProperty(
            "--preview-bg-image",
            `url("${backgroundImage.value}")`
        );

        previewCard.style.setProperty(
            "--background-img-opacity",
            Number(backgroundImgOpacity.value) / 100
        );

        previewCard.style.setProperty(
            "--background-img-size",
            backgroundImageSize.value
        );

        previewCard.style.setProperty(
            "--background-img-position",
            backgroundImagePosition.value
        );
    }
}
backgroundType.addEventListener("change", () => {
    updateBackgroundControls();
    updateBackground();
});
// UPDATE TYPOGRAPHY
function updateTypographyAppearance() {
    previewCard.style.fontFamily = appearanceFont.value;
    previewCard.style.color = appearanceTextColor.value;

    // Apply color to profile text
    const profileText = previewCard.querySelectorAll(
        "#previewName, #previewUsername, #previewBio"
    );
    profileText.forEach(element => {
        element.style.color = appearanceTextColor.value;
    });
}
// UPDATE PROFILE AVATAR BORDER
function updateAvatarAppearance() {
    const avatar = document.querySelector(".preview-avatar");

    if (!avatar) return;

    avatar.style.border = `${avatarBorderWidth.value}px solid ${avatarBorderColor.value}`;
}
function updateLinkAppearance() {
    const links = previewCard.querySelectorAll(".preview-link");

    links.forEach(link => {
        link.style.backgroundColor = getColorWithOpacity(
            linkBackgroundColor.value,
            linkBackgroundOpacity.value
        );

        link.style.border = `${linkBorderWidth.value}px solid ${linkBorderColor.value}`;
        link.style.borderRadius = `${linkBorderRadius.value}px`;

        const linkTitle = link.querySelector(".link-title");
        const linkIcon = link.querySelector(".preview-link-icon");
        const linkArrow = link.querySelector(".preview-link-arrow");

        if (linkTitle) {
            linkTitle.style.color = linkTextColor.value;
        }

        if (linkIcon) {
            linkIcon.style.color = linkIconColor.value;
            linkIcon.style.backgroundColor = getColorWithOpacity(
                linkIconColor.value,
                15
            );
        }

        if (linkArrow) {
            linkArrow.style.setProperty(
                "color",
                linkIconColor.value,
                "important"
            );
        }
    });

    document.getElementById("linkBorderWidthValue").textContent =
        `${linkBorderWidth.value}px`;

    document.getElementById("linkBorderRadiusValue").textContent =
        `${linkBorderRadius.value}px`;
}
function updateSocialIconAppearance() {
    const socialIcons = previewCard.querySelectorAll(".preview-social-icon");
    socialIcons.forEach(icon => {
        icon.style.color = getColorWithOpacity(
            socialIconColor.value,
            socialIconOpacity.value
        );
    });
}
linkBackgroundColor.addEventListener("input", updateLinkAppearance);
linkBorderColor.addEventListener("input", updateLinkAppearance);
linkBorderWidth.addEventListener("input", updateLinkAppearance);
linkBorderRadius.addEventListener("input", updateLinkAppearance);
linkTextColor.addEventListener("input", updateLinkAppearance);
backgroundColor.addEventListener("input", updateBackground);
gradientColor1.addEventListener("input", updateBackground);
gradientColor2.addEventListener("input", updateBackground);
socialIconColor.addEventListener("input", updateSocialIconAppearance);
backgroundImage.addEventListener("input", updateBackground);
backgroundImageSize.addEventListener("change", updateBackground);
backgroundImagePosition.addEventListener("change", updateBackground);
linkIconColor.addEventListener("input", updateLinkAppearance);
appearanceFont.addEventListener("change", updateTypographyAppearance);
appearanceTextColor.addEventListener("input", updateTypographyAppearance);
avatarBorderColor.addEventListener("input", updateAvatarAppearance);
avatarBorderWidth.addEventListener("input", updateAvatarAppearance);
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

function showToast(message) {
    const toast = document.getElementById("toast");
    const toastMessage = document.getElementById("toastMessage");
    toastMessage.textContent = message;
    toast.classList.add("show");
    setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}

function getAppearanceSettings() {
    const appearance = {};

    appearanceFields.forEach(field => {
        const element = document.getElementById(field);

        if (element) {
            appearance[field] = element.value;
        }
    });

    return appearance;
}
async function saveAppearance(bioLinkId) {
    try {
        const appearance = getAppearanceSettings();

        // Get authenticated Supabase session
        const { data: { session }, error: sessionError } =
            await supa.auth.getSession();

        if (sessionError || !session) {
            throw new Error("Authentication required.");
        }

        // Send appearance settings to Django
        const response = await fetch("https://biolink-backend-nxhq.onrender.com/api/save-appearance/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${session.access_token}`
            },
            body: JSON.stringify({
                bioLinkId: bioLinkId,
                appearance: appearance
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Failed to save appearance.");
        }

        console.log("Appearance saved:", result.appearance);

        showToast("Appearance saved successfully!");

        return true;

    } catch (error) {
        console.error("Save Appearance Error:", error);

        showToast(error.message || "Failed to save appearance.");

        return false;
    }
}

export async function loadAppearance(bioLinkID) {
    try {
        console.log("Loading appearance for:", bioLinkID);

        // Get authenticated Supabase session
        const { data: { session }, error: sessionError } =
            await supa.auth.getSession();

        if (sessionError || !session) {
            throw new Error("Authentication required.");
        }

        // Request appearance from Django
        const response = await fetch(
            `https://biolink-backend-nxhq.onrender.com/api/load-appearance/?bioLinkId=${encodeURIComponent(bioLinkID)}`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${session.access_token}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load appearance.");
        }

        const appearance = result.appearance;

        if (!appearance || Object.keys(appearance).length === 0) {
            console.log("No saved appearance. Using defaults.");
            return;
        }

        // Restore control values
        appearanceFields.forEach(field => {
            const element = document.getElementById(field);

            if (
                element &&
                appearance[field] !== undefined &&
                appearance[field] !== null
            ) {
                element.value = appearance[field];

                element.dispatchEvent(new Event("input", {
                    bubbles: true
                }));
            }
        });

        // Update opacity labels
        [
            "backgroundOpacity",
            "backgroundImgOpacity",
            "gradientColor1Opacity",
            "gradientColor2Opacity",
            "linkBackgroundOpacity",
            "socialIconOpacity"
        ].forEach(id => {
            const input = document.getElementById(id);
            const label = document.getElementById(`${id}Value`);

            if (input && label) {
                label.textContent = `${input.value}%`;
            }
        });

        // Update border labels
        const borderWidthLabel =
            document.getElementById("linkBorderWidthValue");

        const borderRadiusLabel =
            document.getElementById("linkBorderRadiusValue");

        if (borderWidthLabel) {
            borderWidthLabel.textContent =
                `${linkBorderWidth.value}px`;
        }

        if (borderRadiusLabel) {
            borderRadiusLabel.textContent =
                `${linkBorderRadius.value}px`;
        }

        console.log("Appearance loaded successfully:", appearance);

    } catch (error) {
        console.error("Load Appearance Error:", error);

        showToast(error.message || "Unable to load saved appearance.");
    }
}
saveAppearanceButton.addEventListener("click", async () => {
    await saveAppearance(bioLinkID);
});