import { supa } from "./supabase.js";
import { dashboardDataPromise } from "./data_retrieve.js"
import {
    hidePageLoading,
    showPageError
} from "./load_page.js";
import { fetchYouTubeChannel } from "./youtube_integration.js";

// ===============================
// BIOLINK BUILDER ELEMENTS
// ===============================
const dashboardData = await dashboardDataPromise;
const createBioLinkView = document.getElementById("createBioLinkView");
const userData = dashboardData
// Header
const builderAvatar = document.getElementById("builderAvatar");
const builderAvatarProfilePic = document.getElementById("builderAvatarProfilePic");

const builderAvatarPlaceholder = document.getElementById("builderAvatarPlaceholder");
const builderName = document.getElementById("builderName");
const builderBio = document.getElementById("builderBio");
const bioCharacterCount = document.getElementById("bioCharacterCount");
// Links
export const builderLinks = document.getElementById("builderLinks");

const appearanceTab = document.getElementById("appearanceTab")
const contentTab = document.getElementById("contentTab")
const contentTabBtn = document.getElementById("contentTabBtn")
const appearanceTabBtn = document.getElementById("appearanceTabBtn")
// Social Links
export const socialLinks = document.getElementById("socialLinks");
// Save
const saveBioLinkButton = document.getElementById("saveBioLinkButton");
// ===============================
// LIVE PREVIEW
// ===============================
const previewAvatar = document.getElementById("previewAvatar");
const previewAvatarPlaceholder = document.getElementById("previewAvatarPlaceholder");

const previewName = document.getElementById("previewName");
const previewUsername = document.getElementById("previewUsername");
const previewBio = document.getElementById("previewBio");
let selectedProfilePicture = null;
export const previewLinks = document.getElementById("previewLinks");
export const previewSocials = document.getElementById("previewSocials");
let isProfilePicUpdated = false
const builderNameSize = document.getElementById("builderNameSize");
const builderBioSize = document.getElementById("builderBioSize");

const builderNameSizeValue = document.getElementById("builderNameSizeValue");
const builderBioSizeValue = document.getElementById("builderBioSizeValue");

const linkModalOverlay =
    document.getElementById("linkModalOverlay");

const linkForm = document.getElementById("linkForm");
const linkTitle = document.getElementById("linkTitle");

const linkUrl = document.getElementById("linkUrl");
const cancelLinkModal = document.getElementById("cancelLinkModal");
const saveLinkButton = document.getElementById("saveLinkButton");
const addLinkHeaderButton = document.getElementById("addLinkHeaderButton")
const emptyAddLinkButton = document.getElementById("emptyAddLinkButton")
const socialAccModalOverlay = document.getElementById("socialAccModalOverlay")
const accForm = document.getElementById("accForm")
const socialAccUrl = document.getElementById("socialAccUrl")
const addSocialAccButton = document.getElementById("addSocialAccButton")
const saveSocButton = document.getElementById("saveSocButton");
const emptyAddSocialLinkButton = document.getElementById("emptyAddSocialLinkButton")
const cancelSocModal =
    document.getElementById("cancelSocModal");
const deleteModalOverlay = document.getElementById("deleteModalOverlay");
const deleteModalMessage = document.getElementById("deleteModalMessage");
const confirmDeleteButton = document.getElementById("confirmDeleteModal");
const cancelDeleteButton = document.getElementById("cancelDeleteModal");
const closeDeleteButton = document.getElementById("closeDeleteModal");
const bioLinkStatus = document.getElementById("bioLinkStatus");
bioLinkStatus.addEventListener("change", function () {
    const status = this.value;

    console.log("BioLink status changed:", status);

    if (status === "Draft") {
        showToast("BioLink set to Draft.");
    } else if (status === "Active") {
        showToast("BioLink set to Active.");
    }
});
let pendingDeleteId = null;
let pendingDeleteType = null;
let bioLinkID = null
let editingSocialId = null
let socialDBType = null
let userId = null
async function initializePage() {
    if (!userData) {
        showPageError()
    }
    userId = userData.userId;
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
    bioLinkStatus.value = userData.bioLink.status || "draft";

    console.log("User ID:", userId);
    console.log("BioLink ID:", bioLinkID);
    console.log("Social Links:", userData.links);
    console.log("Social Links:", socialLinks);
    console.log("Other Links:", otherLinks);

    hidePageLoading()
    // Render the links
    renderBioLinkData(userData.bioLink, socialLinks, otherLinks, userData.profile.profile_link)
}
function renderBioLinkData(biolinkData, socialLinks, otherLinks, profileLink) {
    previewAvatar.src = biolinkData.pfp || biolinkData.default_pfp
    previewAvatar.style.display = "block"
    previewAvatarPlaceholder.style.display = "none"
    builderAvatar.src = biolinkData.pfp || biolinkData.default_pfp
    builderAvatar.style.display = "block"
    builderAvatarPlaceholder.style.display = "none"
    builderBio.value = biolinkData.bio_description
    previewBio.textContent = biolinkData.bio_description
    previewName.textContent = biolinkData.name
    previewUsername.textContent = profileLink
    builderName.value = biolinkData.name
    renderSocialLinks(socialLinks);
    renderLinks(otherLinks);
}
export function renderSocialLinks(socialAccounts) {
    socialLinks.innerHTML = "";
    socialAccounts.forEach(social => {
        const socialItem = document.createElement("div");
        socialItem.className = "social-link-item";
        const url = social.link || "";
        const platform = detectSocialPlatform(url);
        socialItem.innerHTML = `
            <div class="builder-card">
                <div class="social-link-info">
                    <div class="social-platform-icon">
                        <i class="${platform.icon}"></i>
                    </div>
                    <div class="social-link-details">
                        <strong></strong>
                        <span></span>
                    </div>
                </div>
                <div class="link-control-button">
                    <button type="button" class="link-button edit-soc-link-button" data-id="${social.id}">Edit</button>
                    <button type="button" class="link-button delete-soc-link-button" data-id="${social.id}">Remove</button>
                </div>
            </div>
        `;
        socialItem.querySelector("strong").textContent = platform.name || "Social Account";
        socialItem.querySelector("span").textContent = url;
        socialItem.querySelector(".delete-soc-link-button").addEventListener("click", () => {
            openDeleteModal(social, "Social");
        });
        socialItem.querySelector(".edit-soc-link-button").addEventListener("click", () => {
            openEditSocialModal(social);
        });
        socialLinks.appendChild(socialItem);
    });
    previewSocials.innerHTML = "";
    socialAccounts.forEach(social => {
        const url = social.link || "";
        const platform = detectSocialPlatform(url);
        const safeUrl = url.startsWith("http") ? url : `https://${url}`;
        previewSocials.innerHTML += `
        <a class="preview-social-item" data-link-id="${social.id}" href="${safeUrl}" target="_blank" rel="noopener noreferrer" 
        title="${platform.name || "Social Account"}">
            <div class="preview-social-icon">
                <i class="${platform.icon}"></i>
            </div>
        </a>
    `;
    });
}
export function renderSingleSocialLink(social) {
    const existing = socialLinks.querySelector(`[data-id="${social.id}"]`)?.closest(".social-link-item");
    existing?.remove();
    const url = social.link || "";
    const platform = detectSocialPlatform(url);
    const socialItem = document.createElement("div");
    socialItem.className = "social-link-item";
    socialItem.innerHTML = `
        <div class="builder-card">
            <div class="social-link-info">
                <div class="social-platform-icon">
                    <i class="${platform.icon}"></i>
                </div>
                <div class="social-link-details">
                    <strong></strong>
                    <span></span>
                </div>
            </div>
            <div class="link-control-button">
                <button type="button" class="link-button edit-soc-link-button" data-id="${social.id}">Edit</button>
                <button type="button" class="link-button delete-soc-link-button" data-id="${social.id}">Remove</button>
            </div>
        </div>
    `;
    socialItem.querySelector(".social-link-details strong").textContent = platform.name || "Social Account";
    socialItem.querySelector(".social-link-details span").textContent = url;
    socialItem.querySelector(".edit-soc-link-button").addEventListener("click", () => openEditSocialModal(social));
    socialItem.querySelector(".delete-soc-link-button").addEventListener("click", () => {
        openDeleteModal(social, "Social");
    });
    socialLinks.appendChild(socialItem);
    const safeUrl = url.startsWith("http") ? url : `https://${url}`;
    previewSocials.innerHTML += `
        <a class="preview-social-item" data-link-id="${social.id}" href="${safeUrl}" target="_blank" rel="noopener noreferrer" 
        title="${platform.name || "Social Account"}">
            <div class="preview-social-icon">
                <i class="${platform.icon}"></i>
            </div>
        </a>
    `;
}

function renderNormalLink(link, platform, container) {
    const url = link.link || "";
    const linkItem = document.createElement("a");

    linkItem.className = "preview-link";
    linkItem.dataset.id = link.id;
    linkItem.dataset.linkId = link.id;
    linkItem.dataset.featured = String(Boolean(link.is_featured));
    linkItem.dataset.featuredOrder = link.featured_order || 0;

    linkItem.href = url.startsWith("http") ? url : `https://${url}`;
    linkItem.target = "_blank";
    linkItem.rel = "noopener noreferrer";

    linkItem.innerHTML = `
        <div class="preview-link-info">
            <div class="preview-link-icon">
                <i class="${platform.icon}"></i>
            </div>
            <div class="preview-link-details">
                <strong class="link-title"></strong>
            </div>
            ${link.is_featured ? '<i class="fa-solid fa-thumbtack featured-link-icon"></i>' : ''}
            <i class="fa-solid fa-arrow-up-right-from-square preview-link-arrow"></i>
        </div>
    `;

    linkItem.querySelector(".link-title").textContent =
        link.link_title || platform.name || "Link";

    container.appendChild(linkItem);

    return linkItem;
}

export async function loadYouTubePreview(linkItem, channelUrl) {
    const channelProfile = linkItem.querySelector(".youtube-channel-profile");
    const recentVideos = linkItem.querySelector(".youtube-recent-videos");
    const errorMessage = linkItem.querySelector(".youtube-error-message");
    const errorText = linkItem.querySelector(".youtube-error-text");
    try {
        const result = await fetchYouTubeChannel(channelUrl);

        if (!result.success || !result.channel) {
            throw new Error("Unable to load YouTube channel.");
        }

        const channel = result.channel;
        const videos = result.videos || [];

        // CHANNEL INFORMATION
        const avatar = linkItem.querySelector(".youtube-channel-avatar");
        const channelTitle = linkItem.querySelector(".youtube-channel-title");
        const subscriberCount = linkItem.querySelector(".youtube-subscriber-count");

        avatar.src = channel.profile_picture || "";
        channelTitle.textContent = channel.name || "YouTube Channel";

        const subscribers = Number(channel.subscriber_count || 0);

        subscriberCount.textContent =
            subscribers.toLocaleString() + " subscribers";

        channelProfile.hidden = false;

        // RECENT VIDEOS
        const videosTrack = linkItem.querySelector(".youtube-videos-track");

        videosTrack.innerHTML = "";

        videos.forEach(video => {
            const videoCard = document.createElement("div");
            videoCard.className = "youtube-video-card";

            const videoFrame = document.createElement("iframe");
            videoFrame.className = "youtube-video-player";
            videoFrame.src =
                `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.video_id)}`;
            videoFrame.title = video.title || "YouTube video";
            videoFrame.allow =
                "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
            videoFrame.allowFullscreen = true;
            videoFrame.loading = "lazy";

            const title = document.createElement("span");
            title.className = "youtube-video-title";
            title.textContent = video.title || "Untitled video";

            videoCard.appendChild(videoFrame);
            videoCard.appendChild(title);

            videosTrack.appendChild(videoCard);
        });
        recentVideos.hidden = videos.length === 0;
        errorMessage.hidden = true;
    } catch (error) {
        console.error("YouTube Preview Error:", error);

        channelProfile.hidden = true;
        recentVideos.hidden = true;
        errorMessage.hidden = false;

        if (error.message === "YouTube channel not found.") {
            errorText.textContent = "This YouTube channel does not exist.";
        } else if (
            error.message.includes("valid YouTube channel URL")
        ) {
            errorText.textContent = "Invalid YouTube channel URL.";
        } else {
            errorText.textContent = "Unable to load this YouTube channel.";
        }
    }
}
function renderYouTubeLink(link, platform, container) {
    const url = link.link || "";
    const linkItem = document.createElement("div");

    linkItem.className = "preview-link youtube-preview-link";
    linkItem.dataset.id = link.id;
    linkItem.dataset.linkId = link.id;
    linkItem.dataset.platform = "youtube";
    linkItem.dataset.youtubeUrl = url;
    linkItem.dataset.featured = String(Boolean(link.is_featured));
    linkItem.dataset.featuredOrder = link.featured_order || 0;

    linkItem.innerHTML = `
        <div class="youtube-link-content">
            <a class="youtube-channel-header" target="_blank" rel="noopener noreferrer">
                <div class="preview-link-icon">
                    <i class="${platform.icon}"></i>
                </div>
                <div class="preview-link-details">
                    <strong class="link-title"></strong>
                    <span class="youtube-channel-name">YouTube Channel</span>
                </div>
                ${link.is_featured ? '<i class="fa-solid fa-thumbtack featured-link-icon"></i>' : ''}
                <i class="fa-solid fa-arrow-up-right-from-square preview-link-arrow"></i>
            </a>
            <div class="youtube-channel-profile" hidden>
                <img class="youtube-channel-avatar" src="" alt="Channel profile">
                <div class="youtube-channel-info">
                    <strong class="youtube-channel-title"></strong>
                    <span class="youtube-subscriber-count"></span>
                </div>
            </div>
            <div class="youtube-recent-videos" hidden>
                <div class="youtube-section-heading">
                    <strong>Recent Videos</strong>
                    <span>Latest uploads</span>
                </div>
                <div class="youtube-videos-carousel">
                    <div class="youtube-videos-track"></div>
                </div>
            </div>
            <div class="youtube-error-message" hidden>
                <i class="fa-brands fa-youtube"></i>
                <span class="youtube-error-text"></span>
            </div>
        </div>
    `;

    const channelHeader = linkItem.querySelector(".youtube-channel-header");
    channelHeader.href = url.startsWith("http") ? url : `https://${url}`;

    linkItem.querySelector(".link-title").textContent =
        link.link_title || "YouTube Channel";

    container.appendChild(linkItem);
    loadYouTubePreview(linkItem, url);
    return linkItem;
}
function renderSpotifyLink(link, platform, container) {
    const url = link.link || "";
    const linkItem = document.createElement("div");
    try {
        const parsedURL = new URL(url.startsWith("http") ? url : `https://${url}`);
        if (parsedURL.hostname !== "open.spotify.com") {
            throw new Error("Invalid Spotify URL");
        }
        const pathParts = parsedURL.pathname.split("/").filter(Boolean);
        if (pathParts[0]?.startsWith("intl-")) pathParts.shift();
        const type = pathParts[0];
        const id = pathParts[1];
        const supportedTypes = ["track", "album", "playlist", "episode", "show"];
        if (!supportedTypes.includes(type) || !id) {
            throw new Error("Unsupported Spotify URL");
        }
        const embedURL = `https://open.spotify.com/embed/${type}/${encodeURIComponent(id)}`;
        linkItem.className = "preview-link spotify-preview-link";
        linkItem.dataset.id = link.id;
        linkItem.dataset.linkId = link.id;
        linkItem.dataset.platform = "spotify";
        linkItem.dataset.featured = String(Boolean(link.is_featured));
        linkItem.dataset.featuredOrder = link.featured_order || 0;
        linkItem.style.overflow = "hidden";
        linkItem.style.boxSizing = "border-box";
        linkItem.innerHTML = `
            <div class="spotify-link-content">
                <a class="spotify-channel-header" target="_blank" rel="noopener noreferrer">
                    <div class="preview-link-icon">
                        <i class="${platform.icon}"></i>
                    </div>
                    <div class="preview-link-details">
                        <strong class="link-title"></strong>
                        <span class="spotify-content-type">Spotify ${type}</span>
                    </div>
                    ${link.is_featured ? '<i class="fa-solid fa-thumbtack featured-link-icon"></i>' : ''}
                    <i class="fa-solid fa-arrow-up-right-from-square preview-link-arrow"></i>
                </a>
                <iframe class="spotify-embed-player" loading="lazy"></iframe>
            </div>
        `;
        const header = linkItem.querySelector(".spotify-channel-header");
        header.href = url.startsWith("http") ? url : `https://${url}`;
        linkItem.querySelector(".link-title").textContent = link.link_title || `Spotify ${type}`;
        const iframe = linkItem.querySelector(".spotify-embed-player");
        iframe.src = embedURL;
        iframe.title = link.link_title || `Spotify ${type}`;
        iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
        iframe.style.display = "block";
        iframe.style.width = "100%";
        iframe.style.border = "none";
        iframe.style.boxSizing = "border-box";
        container.appendChild(linkItem);
        return linkItem;
    } catch (error) {
        console.error("Spotify Embed Error:", error);
        return renderNormalLink(link, platform, container);
    }
}
function renderTikTokLink(link, platform, container) {
    const url = link.link || "";
    const linkItem = document.createElement("div");
    try {
        const parsedURL = new URL(url.startsWith("http") ? url : `https://${url}`);
        const allowedHosts = ["tiktok.com", "www.tiktok.com", "m.tiktok.com"];
        if (!allowedHosts.includes(parsedURL.hostname)) {
            throw new Error("Invalid TikTok URL");
        }
        const pathParts = parsedURL.pathname.split("/").filter(Boolean);
        let videoID = "";
        const videoIndex = pathParts.indexOf("video");
        if (videoIndex !== -1 && pathParts[videoIndex + 1]) {
            videoID = pathParts[videoIndex + 1];
        }
        if (pathParts[0] === "player" && pathParts[1] === "v1" && pathParts[2]) {
            videoID = pathParts[2];
        }
        if (!/^\d+$/.test(videoID)) {
            throw new Error("Unsupported TikTok video URL");
        }
        const embedURL = `https://www.tiktok.com/player/v1/${videoID}?music_info=1&description=1`;
        linkItem.className = "preview-link tiktok-preview-link";
        linkItem.dataset.id = link.id;
        linkItem.dataset.linkId = link.id;
        linkItem.dataset.platform = "tiktok";
        linkItem.dataset.tiktokUrl = url;
        linkItem.dataset.featured = String(Boolean(link.is_featured));
        linkItem.dataset.featuredOrder = link.featured_order || 0;
        linkItem.style.overflow = "hidden";
        linkItem.style.boxSizing = "border-box";
        linkItem.innerHTML = `
            <div class="tiktok-link-content">
                <a class="tiktok-video-header" target="_blank" rel="noopener noreferrer">
                    <div class="preview-link-icon">
                        <i class="${platform.icon}"></i>
                    </div>
                    <div class="preview-link-details">
                        <strong class="link-title"></strong>
                        <span class="tiktok-content-type">TikTok Video</span>
                    </div>
                    ${link.is_featured ? '<i class="fa-solid fa-thumbtack featured-link-icon"></i>' : ''}
                    <i class="fa-solid fa-arrow-up-right-from-square preview-link-arrow"></i>
                </a>
                <iframe class="tiktok-embed-player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>
            </div>
        `;
        const header = linkItem.querySelector(".tiktok-video-header");
        header.href = url.startsWith("http") ? url : `https://${url}`;
        linkItem.querySelector(".link-title").textContent = link.link_title || "TikTok Video";
        const iframe = linkItem.querySelector(".tiktok-embed-player");
        iframe.src = embedURL;
        iframe.title = link.link_title || "TikTok Video";
        iframe.style.display = "block";
        iframe.style.width = "100%";
        iframe.style.border = "none";
        iframe.style.boxSizing = "border-box";
        container.appendChild(linkItem);
        return linkItem;
    } catch (error) {
        console.error("TikTok Embed Error:", error);
        return renderNormalLink(link, platform, container);
    }
}


function renderTikTokAccount(link, platform, container) {
    const url = link.link || "";
    const linkItem = document.createElement("div");

    try {
        const parsedURL = new URL(url.startsWith("http") ? url : `https://${url}`);
        const allowedHosts = ["tiktok.com", "www.tiktok.com", "m.tiktok.com"];

        if (!allowedHosts.includes(parsedURL.hostname)) {
            throw new Error("Invalid TikTok account URL");
        }

        const pathParts = parsedURL.pathname.split("/").filter(Boolean);
        const username = pathParts[0];

        if (!username || !/^@[a-zA-Z0-9._]+$/.test(username) || pathParts.length !== 1) {
            throw new Error("Invalid TikTok account URL");
        }

        const cleanUsername = username.slice(1);

        linkItem.className = "preview-link tiktok-account-preview";
        linkItem.dataset.id = link.id;
        linkItem.dataset.linkId = link.id;
        linkItem.dataset.platform = "tiktok";
        linkItem.dataset.tiktokType = "account";
        linkItem.dataset.tiktokUrl = url;
        linkItem.dataset.featured = String(Boolean(link.is_featured));
        linkItem.dataset.featuredOrder = link.featured_order || 0;

        // Parent card styling
        linkItem.style.overflow = "hidden";
        linkItem.style.boxSizing = "border-box";

        linkItem.innerHTML = `
            <div class="tiktok-account-content">
                <a class="tiktok-account-header" target="_blank" rel="noopener noreferrer">
                    <div class="preview-link-icon">
                        <i class="${platform.icon}"></i>
                    </div>
                    <div class="preview-link-details">
                        <strong class="link-title"></strong>
                        <span class="tiktok-content-type">TikTok Account</span>
                    </div>
                    ${link.is_featured ? '<i class="fa-solid fa-thumbtack featured-link-icon"></i>' : ''}
                    <i class="fa-solid fa-arrow-up-right-from-square preview-link-arrow"></i>
                </a>
                <div class="tiktok-account-embed"></div>
            </div>
        `;

        // Header
        const header = linkItem.querySelector(".tiktok-account-header");
        header.href = url.startsWith("http") ? url : `https://${url}`;

        linkItem.querySelector(".link-title").textContent =
            link.link_title || username;

        // TikTok embed container
        const embedContainer = linkItem.querySelector(".tiktok-account-embed");
        embedContainer.style.width = "100%";
        embedContainer.style.maxWidth = "100%";
        embedContainer.style.overflow = "hidden";
        embedContainer.style.boxSizing = "border-box";
        embedContainer.style.borderRadius = "12px";
        embedContainer.style.border = "1px solid rgba(255, 255, 255, 0.15)";

        // TikTok official embed
        const blockquote = document.createElement("blockquote");
        blockquote.className = "tiktok-embed";
        blockquote.setAttribute("cite", `https://www.tiktok.com/@${cleanUsername}`);
        blockquote.setAttribute("data-unique-id", cleanUsername);
        blockquote.setAttribute("data-embed-type", "creator");

        blockquote.style.maxWidth = "100%";
        blockquote.style.minWidth = "0";
        blockquote.style.width = "100%";
        blockquote.style.display = "block";
        blockquote.style.border = "none";
        blockquote.style.borderRadius = "12px";
        blockquote.style.overflow = "hidden";
        blockquote.style.boxSizing = "border-box";
        blockquote.style.margin = "0";

        const section = document.createElement("section");
        const profileLink = document.createElement("a");

        profileLink.href = `https://www.tiktok.com/@${cleanUsername}`;
        profileLink.target = "_blank";
        profileLink.rel = "noopener noreferrer";
        profileLink.textContent = `@${cleanUsername}`;

        section.appendChild(profileLink);
        blockquote.appendChild(section);
        embedContainer.appendChild(blockquote);

        // Append card before loading TikTok's embed script
        container.appendChild(linkItem);

        const script = document.createElement("script");
        script.src = "https://www.tiktok.com/embed.js";
        script.async = true;
        embedContainer.appendChild(script);

        return linkItem;

    } catch (error) {
        console.error("TikTok Account Embed Error:", error);
        return renderNormalLink(link, platform, container);
    }
}


function renderLinks(linksURL) {
    builderLinks.innerHTML = "";
    linksURL.forEach(link => {
        const url = link.link || "";
        const isValid = validateLinkURL(url);
        const platform = detectSocialPlatform(url);
        const linkItem = document.createElement("div");
        linkItem.className = isValid
            ? "social-link-item"
            : "social-link-item invalid-link";
        linkItem.innerHTML = `
            <div class="builder-card">
                <div class="social-link-info">
                    <div class="social-platform-icon">
                        <i class="${platform.icon}"></i>
                    </div>
                    <div class="social-link-details">
                        <strong></strong>
                        <span></span>
                    </div>
                </div>
                <div class="link-control-button">
                    <button type="button" class="link-button edit-soc-link-button" data-id="${link.id}">Edit</button>
                    <button type="button" class="link-button feature-link-button" data-id="${link.id}">${link.is_featured ? "Unpin" : "Pin"}</button>
                    <button type="button" class="link-button delete-soc-link-button" data-id="${link.id}">Remove</button>
                </div>
            </div>
        `;
        linkItem.querySelector("strong").textContent = link.link_title || platform.name || "";
        linkItem.querySelector("span").textContent = url;
        linkItem.querySelector(".edit-soc-link-button").addEventListener("click", () => {
            openEditLinkModal(link);
        });
        linkItem.querySelector(".delete-soc-link-button").addEventListener("click", () => {
            openDeleteModal(link);
        });
        linkItem.querySelector(".feature-link-button").addEventListener("click", async () => {
            const button = linkItem.querySelector(".feature-link-button");
            button.disabled = true;
            const success = await toggleFeaturedLink(link);
            if (success) {
                renderLinks(linksURL);
            } else {
                button.disabled = false;
            }
        });
        builderLinks.appendChild(linkItem);
    });

    previewLinks.innerHTML = "";

    const orderedLinks = [...linksURL].sort((a, b) => {
        if (Boolean(a.is_featured) !== Boolean(b.is_featured)) {
            return Number(b.is_featured) - Number(a.is_featured);
        }
        if (a.is_featured && b.is_featured) {
            return (a.featured_order || 0) - (b.featured_order || 0);
        }
        return 0;
    });

    orderedLinks.forEach(link => {
        renderPreviewLink(link, previewLinks);
    });
}

function renderPreviewLink(link, container) {
    const platform = detectSocialPlatform(link.link || "");

    if (platform.name === "YouTube") {
        return renderYouTubeLink(link, platform, container);
    }
    if (platform.name === "Spotify") {
        return renderSpotifyLink(link, platform, container);
    }
    if (platform.name === "TikTok") {
        const url = link.link || "";
        const parsedURL = new URL(
            url.startsWith("http") ? url : `https://${url}`
        );
        const pathParts = parsedURL.pathname.split("/").filter(Boolean);
        if (pathParts[0]?.startsWith("@") && pathParts.length === 1) {
            return renderTikTokAccount(link, platform, container);
        }
        return renderTikTokLink(link, platform, container);
    }
    return renderNormalLink(link, platform, container);
}

async function toggleFeaturedLink(link) {
    const shouldFeature = !link.is_featured;
    let featuredOrder = 0;
    if (shouldFeature) {
        const { data: lastFeatured, error: orderError } = await supa
            .from("links")
            .select("featured_order")
            .eq("bio_link_id", link.bio_link_id)
            .eq("is_featured", true)
            .order("featured_order", { ascending: false })
            .limit(1)
            .maybeSingle();
        if (orderError) {
            console.error("Could not retrieve featured link order:", orderError);
            return false;
        }
        featuredOrder = (lastFeatured?.featured_order || 0) + 1;
    }
    const { error } = await supa
        .from("links")
        .update({
            is_featured: shouldFeature,
            featured_order: featuredOrder
        })
        .eq("id", link.id);
    if (error) {
        console.error("Could not update featured link:", error);
        return false;
    }
    link.is_featured = shouldFeature;
    link.featured_order = featuredOrder;
    return true;
}
export async function renderSingleLink(link) {
    const url = link.link || "";
    const platform = detectSocialPlatform(url);
    const isYouTube = platform.name === "YouTube";
    // Remove the existing builder card.
    const existing = builderLinks.querySelector(`[data-id="${link.id}"]`)?.closest(".social-link-item");
    existing?.remove();
    // Create builder card.
    const linkItem = document.createElement("div");
    linkItem.className = validateLinkURL(url)
        ? "social-link-item"
        : "social-link-item invalid-link";
    linkItem.innerHTML = `
        <div class="builder-card">
            <div class="social-link-info">
                <div class="social-platform-icon">
                    <i class="${platform.icon}"></i>
                </div>
                <div class="social-link-details">
                    <strong></strong>
                    <span></span>
                </div>
            </div>
            <div class="link-control-button">
                <button type="button" class="link-button edit-soc-link-button" data-id="${link.id}">Edit</button>
<button type="button" class="link-button feature-link-button ${link.is_featured ? "is-featured" : ""}" data-id="${link.id}">
    <i class="fa-solid fa-thumbtack"></i>
    <span>${link.is_featured ? "Unpin" : "Pin"}</span>
</button>                <button type="button" class="link-button delete-soc-link-button" data-id="${link.id}">Remove</button>
            </div>
        </div>
    `;
    linkItem.querySelector(".feature-link-button").addEventListener("click", async () => {
        const button = linkItem.querySelector(".feature-link-button");
        button.disabled = true;
        const success = await toggleFeaturedLink(link);
        if (success) {
            renderLinks(linksURL);
        } else {
            button.disabled = false;
        }
    });
    linkItem.querySelector("strong").textContent = link.link_title || platform.name || "";
    linkItem.querySelector("span").textContent = url;
    linkItem.querySelector(".edit-soc-link-button").addEventListener("click", () => openEditLinkModal(link));
    linkItem.querySelector(".delete-soc-link-button").addEventListener("click", () => openDeleteModal(link));
    builderLinks.appendChild(linkItem);
    // Remove existing preview.
    const existingPreview = previewLinks.querySelector(`[data-id="${link.id}"]`);
    existingPreview?.remove();
    // Create preview using the same element type as renderLinks().
    const previewLinkItem = document.createElement(isYouTube ? "div" : "a");
    previewLinkItem.className = isYouTube
        ? "preview-link youtube-preview-link"
        : "preview-link";
    previewLinkItem.dataset.id = link.id;
    previewLinkItem.dataset.linkId = link.id;
    if (!isYouTube) {
        previewLinkItem.href = url.startsWith("http") ? url : `https://${url}`;
        previewLinkItem.target = "_blank";
        previewLinkItem.rel = "noopener noreferrer";
    }
    if (isYouTube) {
        previewLinkItem.dataset.platform = "youtube";
        previewLinkItem.dataset.youtubeUrl = url;
        previewLinkItem.innerHTML = `
            <div class="youtube-link-content">
                <a class="youtube-channel-header" target="_blank" rel="noopener noreferrer">
                    <div class="preview-link-icon">
                        <i class="${platform.icon}"></i>
                    </div>
                    <div class="preview-link-details">
                        <strong class="link-title"></strong>
                        <span class="youtube-channel-name">YouTube Channel</span>
                    </div>
                    <i class="fa-solid fa-arrow-up-right-from-square preview-link-arrow"></i>
                </a>
                <div class="youtube-channel-profile" hidden>
                    <img class="youtube-channel-avatar" src="" alt="Channel profile">
                    <div class="youtube-channel-info">
                        <strong class="youtube-channel-title"></strong>
                        <span class="youtube-subscriber-count"></span>
                    </div>
                </div>
                <div class="youtube-recent-videos" hidden>
                    <div class="youtube-section-heading">
                        <strong>Recent Videos</strong>
                        <span>Latest uploads</span>
                    </div>
                    <div class="youtube-videos-carousel">
                        <div class="youtube-videos-track"></div>
                    </div>
                </div>
                <div class="youtube-error-message" hidden>
                    <i class="fa-brands fa-youtube"></i>
                    <span class="youtube-error-text"></span>
                </div>
            </div>
        `;
        const channelHeader = previewLinkItem.querySelector(".youtube-channel-header");
        channelHeader.href = url.startsWith("http") ? url : `https://${url}`;
        previewLinkItem.querySelector(".link-title").textContent = link.link_title || "YouTube Channel";
    } else {
        previewLinkItem.innerHTML = `
            <div class="preview-link-info">
                <div class="preview-link-icon">
                    <i class="${platform.icon}"></i>
                </div>
                <div class="preview-link-details">
                    <strong class="link-title"></strong>
                </div>
                <i class="fa-solid fa-arrow-up-right-from-square preview-link-arrow"></i>
            </div>
        `;
        previewLinkItem.querySelector(".link-title").textContent =
            link.link_title || platform.name || "Link";
    }
    previewLinks.appendChild(previewLinkItem);
    if (isYouTube) {
        await loadYouTubePreview(previewLinkItem, url);
    }
}
function validateLinkURL(url) {
    try {
        const normalizedURL = url.startsWith("http")
            ? url
            : `https://${url}`;

        const parsedURL = new URL(normalizedURL);

        if (!["http:", "https:"].includes(parsedURL.protocol)) {
            return false;
        }

        if (!parsedURL.hostname.includes(".")) {
            return false;
        }

        return true;

    } catch {
        return false;
    }
}
await initializePage();
async function updateSocialAccount() {
    const newUrl = socialAccUrl.value.trim();
    if (!editingSocialId) {
        throw new Error("No social account selected for editing.");
    }
    const { data, error } = await supa
        .from("links")
        .update({ link: newUrl })
        .eq("id", editingSocialId)
        .select();
    if (error) {
        console.error("Social account update error:", error);
        throw error;
    }
    if (!data || data.length === 0) {
        throw new Error("No record was updated. Check your account permissions and row-level security policies.");
    }
    return data[0];
}
async function updateLink() {
    console.log(editingSocialId);
    const newUrl = linkUrl.value.trim();
    const newLinkTitle = linkTitle.value.trim();
    if (!editingSocialId) {
        throw new Error("No social account selected for editing.");
    }
    const { data, error } = await supa
        .from("links")
        .update({
            link: newUrl,
            link_title: newLinkTitle
        })
        .eq("id", editingSocialId)
        .select();
    if (error) {
        console.error("Social account update error:", error);
        throw error;
    }
    if (!data || data.length === 0) {
        throw new Error("No record was updated. Check your account permissions and row-level security policies.");
    }
    return data[0];
}
async function updateBiolink(userId) {
    saveBioLinkButton.disabled = true;
    saveBioLinkButton.textContent = "Updating...";
    try {
        const bioLinkUserName = builderName.value.trim();
        const bioLinkDescription = builderBio.value.trim();
        const updateData = {
            name: bioLinkUserName,
            bio_description: bioLinkDescription,
            lastUpdated: new Date().toISOString(),
            status: bioLinkStatus.value
        };
        if (selectedProfilePicture !== null) {
            const biolinkPfp = await uploadUpdatedProfilePicture(userId);
            if (!biolinkPfp) {
                throw new Error("Failed to upload the profile picture.");
            }
            updateData.pfp = biolinkPfp;
        }
        const { data, error } = await supa
            .from("bio_link")
            .update(updateData)
            .eq("owner_id", userId)
            .select()
            .single();
        if (error) {
            throw error;
        }
        console.log("BioLink updated successfully:", data);
        selectedProfilePicture = null;
    } catch (error) {
        console.error("Error updating BioLink:", error);
    } finally {
        saveBioLinkButton.disabled = false;
        saveBioLinkButton.textContent = "Save Changes";
        hideSavingToast()
        showToast("Bio Link Updated");
    }
}
async function insertDataToDB(type) {
    const url = socialAccUrl.value.trim() || linkUrl.value.trim();
    let title = null;
    if (type !== "Social") {
        title = linkTitle.value.trim();
    }
    const { data, error } = await supa
        .from("links")
        .insert({
            link: url,
            link_title: title,
            bio_link_id: bioLinkID,
            type: type,
        })
        .select();
    if (error) {
        console.error("Insert failed:", error.message);
    } else {
        console.log("Inserted BioLink ID:", data[0].bio_link_id);
        console.log("Current BioLink ID:", bioLinkID);
        console.log("Inserted type:", data[0].type);
        console.log("Inserted data:", data);
    }
}
async function uploadUpdatedProfilePicture(userId) {
    const newUsername = settingsUsername.value.trim();
    console.log("User ID:", userId);
    console.log("New username:", newUsername);
    if (!selectedProfilePicture) {
        console.log("No profile picture selected.");
        return null;
    }
    showSavingToast("Updating...");
    const fileExtension = selectedProfilePicture.name.split(".").pop();
    const filePath = `${userId}/biolink/biolink-picture-${Date.now()}.${fileExtension}`;
    console.log("Uploading profile picture...");
    console.log("User ID:", userId);
    console.log("File:", selectedProfilePicture);
    console.log("Path:", filePath);
    const { data, error } = await supa.storage
        .from("profile-pictures")
        .upload(filePath, selectedProfilePicture, {
            cacheControl: "3600",
            upsert: true,
            contentType: selectedProfilePicture.type
        });
    if (error) {
        console.error("Supabase Storage error:", error);
        hideSavingToast()
        showToast("Error Updating.");
        return null;
    }
    console.log("Upload successful:", data);
    const { data: publicUrlData } = supa.storage
        .from("profile-pictures")
        .getPublicUrl(filePath);
    console.log("Public URL:", publicUrlData.publicUrl);
    return publicUrlData.publicUrl;
}
accForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const url = socialAccUrl.value.trim();

    // Validate the URL field
    if (!url || !socialAccUrl.checkValidity()) {
        socialAccUrl.reportValidity();
        return;
    }

    saveSocButton.disabled = true;
    saveSocButton.textContent = editingSocialId
        ? "Updating..."
        : "Saving...";

    try {
        if (editingSocialId) {
            // Update the existing database row
            await updateSocialAccount();
        } else {
            // Insert a new social account
            await insertDataToDB(socialDBType);
        }
        // Close and reset the modal
        closeSocialModal();
    } catch (error) {
        console.error("Unable to save social account:", error);
        // Show your existing error toast here if available.
    } finally {
        saveSocButton.disabled = false;
        saveSocButton.textContent = "Save Link";
        editingSocialId = null
    }
});
linkForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    saveLinkButton.disabled = true;
    saveLinkButton.textContent = editingSocialId
        ? "Updating..."
        : "Saving...";

    try {
        if (editingSocialId) {
            // Update the existing database row
            await updateLink();
        } else {
            // Insert a new social account
            await insertDataToDB(socialDBType);
        }
        // Close and reset the modal
        closeLinkModal();
    } catch (error) {
        console.error("Unable to save social account:", error);
        // Show your existing error toast here if available.
    } finally {
        saveLinkButton.disabled = false;
        saveLinkButton.textContent = "Save Link";
        editingSocialId = null
    }
});
saveBioLinkButton.addEventListener("click", async function () {
    await updateBiolink(userId)
})

function openEditSocialModal(social) {
    // Remember which database row is being edited
    editingSocialId = social.id;

    // Fill the form with the existing URL
    socialAccUrl.value = social.link || "";

    // Change the modal title and button text
    socialAccModalTitle.textContent = "Edit Social Account";
    saveSocButton.textContent = "Update Link";

    // Open the modal
    socialAccModalOverlay.classList.add("active");

    socialAccUrl.focus();
}

function openEditLinkModal(link) {
    // Remember which database row is being edited
    editingSocialId = link.id;
    linkTitle.value = link.link_title || link.link;

    // Fill the form with the existing URL
    linkUrl.value = link.link || "";

    // Change the modal title and button text
    saveLinkButton.textContent = "Update Link";

    // Open the modal
    linkModalOverlay.classList.add("active");

    linkUrl.focus();
}

function openDeleteModal(link, type) {
    pendingDeleteId = link.id;
    pendingDeleteType = type || link.type || "Link";

    const url = link.link || "";
    const platform = detectSocialPlatform(url);
    const label = link.link_title || platform.name || url || "this link";

    deleteModalMessage.textContent =
        `Remove "${label}" from your BioLink? This action cannot be undone.`;

    deleteModalOverlay.classList.add("active");
}

function closeDeleteModal() {
    pendingDeleteId = null;
    pendingDeleteType = null;
    deleteModalOverlay.classList.remove("active");
}

async function deleteLinkFromDB() {
    if (!pendingDeleteId) {
        throw new Error("No link selected for deletion.");
    }

    const { data, error } = await supa
        .from("links")
        .delete()
        .eq("id", pendingDeleteId)
        .select();

    if (error) {
        console.error("Link delete error:", error);
        throw error;
    }
    if (!data || data.length === 0) {
        throw new Error("No record was deleted. Check your account permissions and row-level security policies.");
    }
    return data[0];
}

export function removeLinkFromUI(id) {
    previewSocials.querySelector(`[data-link-id="${id}"]`)?.remove();
    previewLinks.querySelector(`[data-link-id="${id}"]`)?.remove();
}

confirmDeleteButton.addEventListener("click", async function () {
    const id = pendingDeleteId;

    confirmDeleteButton.disabled = true;
    confirmDeleteButton.textContent = "Removing...";

    try {
        await deleteLinkFromDB();
        closeDeleteModal();

    } catch (error) {
        console.error("Unable to remove link:", error);
        showToast("Unable to remove link. Please try again.");
    } finally {
        confirmDeleteButton.disabled = false;
        confirmDeleteButton.textContent = "Remove";
    }
});

cancelDeleteButton.addEventListener("click", closeDeleteModal);
closeDeleteButton.addEventListener("click", closeDeleteModal);
deleteModalOverlay.addEventListener("click", function (event) {
    if (event.target === deleteModalOverlay) {
        closeDeleteModal();
    }
});

export function detectSocialPlatform(link) {
    try {
        const input = (link || "").trim();
        if (!input) {
            return { name: "Website", icon: "fa-solid fa-link" };
        }
        const url = new URL(
            /^https?:\/\//i.test(input) ? input : `https://${input}`
        );
        const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
        const platforms = {
            "facebook.com": { name: "Facebook", icon: "fa-brands fa-facebook" },
            "fb.com": { name: "Facebook", icon: "fa-brands fa-facebook" },
            "instagram.com": { name: "Instagram", icon: "fa-brands fa-instagram" },
            "x.com": { name: "X", icon: "fa-brands fa-x-twitter" },
            "twitter.com": { name: "X (Twitter)", icon: "fa-brands fa-x-twitter" },
            "threads.net": { name: "Threads", icon: "fa-brands fa-threads" },
            "threads.com": { name: "Threads", icon: "fa-brands fa-threads" },
            "tiktok.com": { name: "TikTok", icon: "fa-brands fa-tiktok" },
            "snapchat.com": { name: "Snapchat", icon: "fa-brands fa-snapchat" },
            "linkedin.com": { name: "LinkedIn", icon: "fa-brands fa-linkedin" },
            "pinterest.com": { name: "Pinterest", icon: "fa-brands fa-pinterest" },
            "reddit.com": { name: "Reddit", icon: "fa-brands fa-reddit" },
            "tumblr.com": { name: "Tumblr", icon: "fa-brands fa-tumblr" },
            "mastodon.social": { name: "Mastodon", icon: "fa-brands fa-mastodon" },
            "bsky.app": { name: "Bluesky", icon: "fa-brands fa-bluesky" },
            "vk.com": { name: "VK", icon: "fa-brands fa-vk" },
            "weibo.com": { name: "Weibo", icon: "fa-brands fa-weibo" },
            "discord.com": { name: "Discord", icon: "fa-brands fa-discord" },
            "telegram.org": { name: "Telegram", icon: "fa-brands fa-telegram" },
            "t.me": { name: "Telegram", icon: "fa-brands fa-telegram" },
            "whatsapp.com": { name: "WhatsApp", icon: "fa-brands fa-whatsapp" },
            "wa.me": { name: "WhatsApp", icon: "fa-brands fa-whatsapp" },
            "line.me": { name: "LINE", icon: "fa-brands fa-line" },
            "wechat.com": { name: "WeChat", icon: "fa-brands fa-weixin" },
            "youtube.com": { name: "YouTube", icon: "fa-brands fa-youtube" },
            "youtu.be": { name: "YouTube", icon: "fa-brands fa-youtube" },
            "twitch.tv": { name: "Twitch", icon: "fa-brands fa-twitch" },
            "kick.com": { name: "Kick", icon: "fa-solid fa-video" },
            "vimeo.com": { name: "Vimeo", icon: "fa-brands fa-vimeo" },
            "dailymotion.com": { name: "Dailymotion", icon: "fa-solid fa-play" },
            "rumble.com": { name: "Rumble", icon: "fa-solid fa-play" },
            "bilibili.com": { name: "Bilibili", icon: "fa-solid fa-tv" },
            "spotify.com": { name: "Spotify", icon: "fa-brands fa-spotify" },
            "soundcloud.com": { name: "SoundCloud", icon: "fa-brands fa-soundcloud" },
            "music.apple.com": { name: "Apple Music", icon: "fa-brands fa-apple" },
            "bandcamp.com": { name: "Bandcamp", icon: "fa-brands fa-bandcamp" },
            "mixcloud.com": { name: "Mixcloud", icon: "fa-solid fa-music" },
            "audiomack.com": { name: "Audiomack", icon: "fa-solid fa-music" },
            "patreon.com": { name: "Patreon", icon: "fa-brands fa-patreon" },
            "ko-fi.com": { name: "Ko-fi", icon: "fa-solid fa-mug-hot" },
            "buymeacoffee.com": { name: "Buy Me a Coffee", icon: "fa-solid fa-mug-hot" },
            "substack.com": { name: "Substack", icon: "fa-solid fa-envelope" },
            "medium.com": { name: "Medium", icon: "fa-brands fa-medium" },
            "behance.net": { name: "Behance", icon: "fa-brands fa-behance" },
            "dribbble.com": { name: "Dribbble", icon: "fa-brands fa-dribbble" },
            "deviantart.com": { name: "DeviantArt", icon: "fa-brands fa-deviantart" },
            "artstation.com": { name: "ArtStation", icon: "fa-solid fa-palette" },
            "github.com": { name: "GitHub", icon: "fa-brands fa-github" },
            "gitlab.com": { name: "GitLab", icon: "fa-brands fa-gitlab" },
            "stackoverflow.com": { name: "Stack Overflow", icon: "fa-brands fa-stack-overflow" },
            "itch.io": { name: "itch.io", icon: "fa-solid fa-gamepad" },
            "roblox.com": { name: "Roblox", icon: "fa-solid fa-gamepad" },
            "steamcommunity.com": { name: "Steam", icon: "fa-brands fa-steam" },
            "steam.com": { name: "Steam", icon: "fa-brands fa-steam" },
            "op.gg": { name: "OP.GG", icon: "fa-solid fa-gamepad" },
            "linktr.ee": { name: "Linktree", icon: "fa-solid fa-link" },
            "flickr.com": { name: "Flickr", icon: "fa-brands fa-flickr" },
            "500px.com": { name: "500px", icon: "fa-brands fa-500px" }
        };
        const platformKey = Object.keys(platforms).find(
            domain => hostname === domain || hostname.endsWith(`.${domain}`)
        );
        return platformKey ? platforms[platformKey] : {
            name: "Website",
            icon: "fa-solid fa-link"
        };
    } catch (error) {
        console.error("Platform detection error:", error, link);
        return { name: "Website", icon: "fa-solid fa-link" };
    }
}

function openSocModal() {
    accForm.reset();
    socialAccModalOverlay.classList.add("active");
    socialAccUrl.focus();
}

function openLinkModal() {
    linkForm.reset();
    linkModalOverlay.classList.add("active");
    linkTitle.focus();
}
cancelLinkModal.addEventListener("click", closeLinkModal);
document.getElementById("closeLinkModal").addEventListener("click", closeLinkModal)
document.getElementById("closeSocialAccModal").addEventListener("click", closeSocialModal)
emptyAddLinkButton
    .addEventListener("click", openLinkModal);


addLinkHeaderButton
    .addEventListener("click", openLinkModal);

addSocialAccButton.addEventListener("click", function (event) {
    event.preventDefault();
    socialDBType = "Social"
    openSocModal();
});

// OPEN SOCIAL MODAL — EMPTY STATE BUTTON
emptyAddSocialLinkButton.addEventListener("click", function (event) {
    event.preventDefault();
    socialDBType = "Social"
    openSocModal();
});


function closeSocialModal() {
    socialDBType = null
    socialAccModalOverlay.classList.remove("active");
}

function closeLinkModal() {
    linkForm.reset()
    linkModalOverlay.classList.remove("active");
}


document
    .getElementById("closeLinkModal")
    .addEventListener("click", closeLinkModal);
cancelSocModal?.addEventListener("click", closeSocialModal);
document
    .getElementById("cancelLinkModal")
    .addEventListener("click", closeLinkModal);

// Close when clicking the overlay itself
linkModalOverlay.addEventListener("click", function (event) {
    if (event.target === linkModalOverlay) {
        closeLinkModal();
    }
});

// Close with Escape
document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") {
        return;
    }
    if (linkModalOverlay.classList.contains("active")) {
        closeLinkModal();
    }
    if (deleteModalOverlay.classList.contains("active")) {
        closeDeleteModal();
    }
});
// ===============================
// PROFILE PICTURE PREVIEW
// ===============================
builderAvatarProfilePic.addEventListener("change", function () {

    const file = this.files[0];

    // No file selected
    if (!file) {
        return;
    }

    // Validate image type
    if (!file.type.startsWith("image/")) {

        showToast("Please select a valid image file.");

        this.value = "";
        return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {

        showToast("Profile picture must be smaller than 5MB.");

        this.value = "";
        return;
    }

    // Store selected file
    selectedProfilePicture = file;
    isProfilePicUpdated = true;

    // Display image preview
    const reader = new FileReader();

    reader.onload = function (event) {

        builderAvatar.src = event.target.result;
        previewAvatar.src = event.target.result;

        builderAvatar.style.display = "block";
        builderAvatarPlaceholder.style.display = "none";

    };

    reader.onerror = function () {

        showToast("Unable to preview this image.");

        selectedProfilePicture = null;
        isProfilePicUpdated = false;
        builderAvatarProfilePic.value = "";

    };

    reader.readAsDataURL(file);

});

builderName.addEventListener("input", function () {
    previewName.textContent = this.value.trim() || "Your Name";
});

builderBio.addEventListener("input", function () {
    const currentValue = this.value;
    previewBio.textContent = this.value.trim() || "Your bio will appear here.";
    bioCharacterCount.textContent = `${this.value.length}`;

    if (this.value.length === 160) {
        showToast("Max Characters Exceeded")
        currentValue.slice(0, -1);
        return
    }
});

appearanceTabBtn.addEventListener("click", () => {
    appearanceTabBtn.classList.add("active");
    appearanceTab.classList.add("active")
    contentTab.classList.remove("active")
    contentTabBtn.classList.remove("active");

});

contentTabBtn.addEventListener("click", () => {
    appearanceTabBtn.classList.remove("active");
    contentTabBtn.classList.add("active");
    contentTab.classList.add("active")
    appearanceTab.classList.remove("active")
});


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