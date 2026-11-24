import { dashboardDataPromise } from "./data_retrieve.js"
import {
    hidePageLoading,
    showPageError
} from "./load_page.js";
import { fetchYouTubeChannel } from "./youtube_integration.js";


const userData = await dashboardDataPromise;
// =========================
// PROFILE PREVIEW ELEMENTS
// =========================
const previewCard = document.getElementById("previewCard");

const previewAvatar = document.getElementById("previewAvatar");
const previewAvatarPlaceholder = document.getElementById("previewAvatarPlaceholder");

const previewName = document.getElementById("previewName");
const previewUsername = document.getElementById("previewUsername");
const previewBio = document.getElementById("previewBio");

// =========================
// SOCIALS AND LINKS
// =========================
const previewSocials = document.getElementById("previewSocials");
const previewLinks = document.getElementById("previewLinks");
const previewBrand = document.getElementById("previewBrand");
let appearance = null
let bioLinkID = null


// =========================
// GET USER UUID
// =========================
const urlParams = new URLSearchParams(window.location.search);
const userId = urlParams.get("id");

async function initializePage() {
    if (!userData|| !userId) {
        showPageError()
    }
    appearance = userData.bioLink.appearance
    bioLinkID = userData.bioLink?.id ?? null;
    const otherLinks = [];
    const socialLinks = [];
    userData.links.forEach(link => {
        if (link.type === "Social") {
            socialLinks.push(link);
        } else {
            otherLinks.push(link);
        }
    });
    console.log(appearance)
    hidePageLoading()
}

await initializePage()