import { supa } from "./supabase.js";
import {
    hidePageLoading,
    showPageError
} from "./load_page.js";
import { fetchYouTubeChannel } from "./youtube_integration.js";
import {
    trackProfileView,
    trackLinkClick
} from "./analytics.js";
// =========================
// PROFILE PREVIEW ELEMENTS
// =========================
// =========================
// PROFILE ELEMENTS
// =========================
const previewAvatar = document.getElementById("previewAvatar");
const previewAvatarPlaceholder = document.getElementById("previewAvatarPlaceholder");
const previewName = document.getElementById("previewName");
const previewUsername = document.getElementById("previewUsername");
const previewBio = document.getElementById("previewBio");
const previewSocials = document.getElementById("previewSocials");
const previewLinks = document.getElementById("previewLinks");

let appearance = null
let bioLinkID = null
function resizeProfileCard() {
    if (window.innerWidth >= 1200) {
        previewCard.style.width = "80%";
        previewCard.style.maxWidth = "650px";
    } else if (window.innerWidth >= 768) {
        previewCard.style.width = "90%";
        previewCard.style.maxWidth = "520px";
    } else {
        previewCard.style.width = "100%";
        previewCard.style.maxWidth = "100%";
    }
}
resizeProfileCard()
// =========================
// GET USER UUID
// =========================
const urlParams = new URLSearchParams(window.location.search);
const userId = urlParams.get("id");


async function initializePage() {
    try {
        if (!userId) {
            console.error("No user UUID found in URL.");
            showPageError();
            return;
        }

        // GET BIOLINK USING URL UUID
        const { data: bioLink, error: bioError } = await supa
            .from("bio_link")
            .select("*")
            .eq("owner_id", userId)
            .maybeSingle();

        if (bioError) throw bioError;

        if (!bioLink) {
            console.error("BioLink profile not found.");
            showPageError();
            return;
        }

        if (bioLink.status === "draft" || bioLink.status === "Draft") {
            console.error("BioLink profile not ready. Please try again later.")
            showPageError("This Bioink Page is not yet ready. ");
            return;
        }

        bioLinkID = bioLink.id;
        appearance = bioLink.appearance || {};
        await initializeAnalytics(bioLinkID);

        // GET USER'S LINKS
        const { data: links, error: linksError } = await supa
            .from("links")
            .select("*")
            .eq("bio_link_id", bioLinkID)
            .order("date_added", { ascending: true });

        if (linksError) throw linksError;

        // GET USERNAME / PROFILE LINK
        const { data: profileUser, error: userError } = await supa
            .from("users")
            .select("user_name, profile_link")
            .eq("id", userId)
            .maybeSingle();

        if (userError) throw userError;

        // SEPARATE SOCIAL LINKS AND NORMAL LINKS
        const socialLinks = [];
        const otherLinks = [];

        (links || []).forEach(link => {
            if (link.type === "Social") {
                socialLinks.push(link);
            } else {
                otherLinks.push(link);
            }
        });

        // RENDER PROFILE
        await loadPage(
            bioLink,
            socialLinks,
            otherLinks,
            profileUser?.profile_link || profileUser?.user_name || ""
        );

        // APPLY SAVED APPEARANCE
        applyProfileAppearance(appearance);

        hidePageLoading();

    } catch (error) {
        console.error("Public profile loading error:", error);
        showPageError();
    }
}

// =========================================
// ANALYTICS TRACKING
// =========================================

let analyticsBioLinkId = null;

export function initializeAnalytics(bioLinkId) {
    if (!bioLinkId) {
        console.error("Analytics: BioLink ID is missing.");
        return;
    }

    analyticsBioLinkId = bioLinkId;

    trackProfileView(bioLinkId);
}

function attachLinkTracking(element, linkId) {
    if (!element || !analyticsBioLinkId || !linkId) return;

    element.addEventListener("click", () => {
        trackLinkClick(analyticsBioLinkId, linkId);
    });
}

async function loadPage(biolinkData, socialLinks, otherLinks, profileLink) {
    await renderBioLinkData(biolinkData, socialLinks, otherLinks, profileLink)
}
function renderBioLinkData(biolinkData, socialLinks, otherLinks, profileLink) {
    previewAvatar.src = biolinkData.pfp || biolinkData.default_pfp
    previewAvatar.style.display = "block"
    previewAvatarPlaceholder.style.display = "none"

    previewBio.textContent = biolinkData.bio_description
    previewName.textContent = biolinkData.name
    previewUsername.textContent = profileLink
    renderSocialLinks(socialLinks);
    renderLinks(otherLinks);
}

export function renderSocialLinks(socialAccounts) {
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
        attachLinkTracking(
            previewSocials.lastElementChild,
            social.id
        );
    });
}

function renderLinks(linksURL) {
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
    attachLinkTracking(linkItem, link.id);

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
    attachLinkTracking(
        linkItem.querySelector(".youtube-channel-header"),
        link.id
    );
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
        attachLinkTracking(
            linkItem.querySelector(".spotify-channel-header"),
            link.id
        );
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
        attachLinkTracking(
            linkItem.querySelector(".tiktok-video-header"),
            link.id
        );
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
        attachLinkTracking(
            linkItem.querySelector(".tiktok-account-header"),
            link.id
        );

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
function applyProfileAppearance(appearance = {}) {
    const card = document.getElementById("previewCard");
    if (!card) return;

    // BACKGROUND
    if (appearance.backgroundType === "gradient") {
        card.style.background = `linear-gradient(135deg, ${appearance.gradientColor1}, ${appearance.gradientColor2})`;
    } else if (appearance.backgroundType === "solid") {
        card.style.background = appearance.backgroundColor || "#ffffff";
    } else if (appearance.backgroundType === "image" && appearance.backgroundImage) {
        card.style.backgroundImage = `url("${appearance.backgroundImage}")`;
        card.style.backgroundSize = appearance.backgroundImageSize || "cover";
        card.style.backgroundPosition = appearance.backgroundImagePosition || "center";
    }

    // FONT AND TEXT COLOR
    card.style.fontFamily = `"${appearance.appearanceFont || "Inter"}", sans-serif`;
    card.style.color = appearance.appearanceTextColor || "#111827";

    ["previewName", "previewUsername", "previewBio", "previewBrand"].forEach(id => {
        const element = document.getElementById(id);
        if (element) element.style.color = appearance.appearanceTextColor || "#111827";
    });
    // PAGE BACKGROUND — BLURRED VERSION OF PROFILE BACKGROUND
    const body = document.body;
    let pageBackground = "#111827";

    if (appearance.backgroundType === "gradient") {
        pageBackground = `linear-gradient(135deg, ${appearance.gradientColor1 || "#0f172a"}, ${appearance.gradientColor2 || "#4c1d95"})`;
    } else if (appearance.backgroundType === "image" && appearance.backgroundImage) {
        pageBackground = `url("${appearance.backgroundImage}")`;
    } else {
        pageBackground = appearance.backgroundColor || "#ffffff";
    }

    body.style.setProperty("--profile-page-background", pageBackground);

    // AVATAR BORDER
    const avatar = card.querySelector(".preview-avatar");
    if (avatar) {
        avatar.style.border = `${appearance.avatarBorderWidth || 0}px solid ${appearance.avatarBorderColor || "transparent"}`;
    }

    // SOCIAL ICONS
    card.querySelectorAll(".preview-social-item, .preview-social-icon, .preview-social").forEach(icon => {
        icon.style.color = appearance.socialIconColor || "#2563eb";
        icon.style.opacity = Number(appearance.socialIconOpacity ?? 100) / 100;
    });

    // LINK CARDS
    card.querySelectorAll("#previewLinks .preview-link").forEach(link => {
        link.style.backgroundColor = appearance.linkBackgroundColor || "#ffffff";
        link.style.border = `${appearance.linkBorderWidth || 1}px solid ${appearance.linkBorderColor || "#e5e7eb"}`;
        link.style.borderRadius = `${appearance.linkBorderRadius || 13}px`;

        const title = link.querySelector(".link-title, .preview-link-details strong");
        const icon = link.querySelector(".preview-link-icon");
        const arrow = link.querySelector(".preview-link-arrow");

        if (title) title.style.color = appearance.linkTextColor || "#111827";
        if (icon) {
            icon.style.color = appearance.linkIconColor || "#2563eb";
            icon.style.backgroundColor = `${appearance.linkIconColor || "#2563eb"}26`;
        }
        if (arrow) arrow.style.color = appearance.linkIconColor || "#2563eb";
    });
}
await initializePage()