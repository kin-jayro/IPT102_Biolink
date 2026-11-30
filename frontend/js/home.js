// =========================
// SUPABASE
// =========================
import { supa } from "./supabase.js";
import { updateUserUI } from "./account_settings.js";
import { renderSingleLink, renderSingleSocialLink, builderLinks, socialLinks, removeLinkFromUI, previewLinks, previewSocials } from "./biolink_edit.js";
import { dashboardDataPromise } from "./data_retrieve.js";
import { loadAppearance } from "./biolink_edit_appearance.js"
import { detectSocialPlatform } from "./biolink_edit.js"
import { loadAnalytics } from "./analytics.js";
import {
    hidePageLoading,
    showPageError
} from "./load_page.js";

// =========================
// SIDEBAR
// =========================
const dashboard = document.querySelector(".dashboard");
const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebarToggle");
const settingsLogout = document.getElementById("settingsLogoutButton");
const openSidebar = document.getElementById("openSidebar");
const logoutButton = document.getElementById("logoutButton");
const logoutToast = document.getElementById("logoutToast");
const cancelLogout = document.getElementById("cancelLogout");
const confirmLogout = document.getElementById("confirmLogout");
const viewProfileButton = document.getElementById("viewProfileButton")
const homeView = document.getElementById("homeView");
const settingsView = document.getElementById("settingsView");
const homeNav = document.querySelector('.nav-item[href="home.html"]');
const accountSettingsNav = document.getElementById("accSettings");
const dashboardLinksList = document.getElementById("dashboardLinkList")

const dashboardProfileAvatar = document.getElementById("dashboardProfileAvatar");
const dashboardProfilePlaceholder = document.getElementById("dashboardProfilePlaceholder");
const dashboardProfileName = document.getElementById("dashboardProfileName");
const dashboardProfileLink = document.getElementById("dashboardProfileLink");
// Links
export const dashboardLinkList = document.getElementById("dashboardLinkList");
const viewMoreLinksButton = document.getElementById("viewMoreLinksButton");

const userName = document.getElementById("userName");
const userEmail = document.getElementById("userEmail");
const userAvatar = document.getElementById("userAvatar");
const avatarPlaceholder = document.getElementById("avatarPlaceholder");
const copyProfileLinkButton = document.getElementById("copyProfileLinkButton");

const createBioLinkView =
    document.getElementById("createBioLinkView");

const createBioLinkNav =
    document.getElementById("createBioLink");
const dashboardData = await dashboardDataPromise;
let bioLinkID = null
let links = null
let userId = null
let result = dashboardData
await initializePage()
async function initializePage() {
    await initializeDashboard()
}
async function initializeDashboard() {
    if (!result) {
        showToast("Failed To get User Data!")
        showPageError()
        return null
    }
    links = result.links
    userId = result.userId
    bioLinkID = result.bioLink.id
    renderDashboardUser(result.profile)
    const analyticsData = await getLinkAnalytics(bioLinkID);
    await loadAnalytics(bioLinkID)
    renderLinks(links, analyticsData);
}

copyProfileLinkButton.addEventListener("click", async () => {
    const fullURL = `https://biolink-7gw.pages.dev/profile.html?id=${userId}`;

    try {
        await navigator.clipboard.writeText(fullURL);

        copyProfileLinkButton.innerHTML = `
            <i class="fa-solid fa-check"></i>
            Copied!
        `;

        setTimeout(() => {
            copyProfileLinkButton.innerHTML = `
                <i class="fa-regular fa-copy"></i>
                Copy Link
            `;
        }, 2000);

    } catch (error) {
        console.error("Failed to copy profile link:", error);
    }
});

function renderDashboardUser(profile) {
    if (!profile) return;
    userName.textContent = profile.user_name || "Your Name";
    dashboardProfileName.textContent = profile.user_name || "Your Name";
    document.getElementById("dashboardName").textContent = profile.user_name || "User";
    userEmail.textContent = profile.profile_link || "biolink.to/yourlink";
    dashboardProfileLink.textContent = profile.profile_link || "biolink.to/yourlink";
    if (profile.profile_picture) {
        userAvatar.src = profile.profile_picture;
        userAvatar.style.display = "block";
        dashboardProfileAvatar.src = profile.profile_picture;
        dashboardProfileAvatar.style.display = "block";
        dashboardProfilePlaceholder.style.display = "none";
        avatarPlaceholder.style.display = "none";
    } else {
        userAvatar.removeAttribute("src");
        userAvatar.style.display = "none";
        avatarPlaceholder.style.display = "block";
        dashboardProfileAvatar.removeAttribute("src");
        dashboardProfileAvatar.style.display = "none";
        dashboardProfilePlaceholder.style.display = "block";
    }
}

function renderLinks(links, analyticsData = []) {
    dashboardLinkList.innerHTML = "";

    links.forEach(link => {
        const linkItem = document.createElement("div");
        const title = link.link_title || "Social Account";

        // Get analytics clicks for this specific link
        const totalClicks = analyticsData.filter(event =>
            event.link_id === link.id &&
            event.event_type === "link_click"
        ).length;

        linkItem.className = "dashboard-link-item";
        linkItem.dataset.id = link.id;

        linkItem.innerHTML = `
            <div class="dashboard-link-info">
                <strong class="dashboard-link-title"></strong>
                <span class="dashboard-link-url"></span>
            </div>

            <div class="dashboard-link-stats">
                <span class="visit-count">
                    <strong>${totalClicks}</strong>
                    visits
                </span>
            </div>
        `;

        linkItem.querySelector(".dashboard-link-title").textContent = title;
        linkItem.querySelector(".dashboard-link-url").textContent = link.link || "";

        dashboardLinkList.appendChild(linkItem);
    });
}
function updateDashboardLinkList(payload) {
    // INSERT
    if (payload.eventType === "INSERT") {
        const link = payload.new;
        const linkItem = document.createElement("div");

        linkItem.className = "dashboard-link-item";
        linkItem.dataset.id = link.id;

        linkItem.innerHTML = `
            <div class="dashboard-link-info">
                <strong class="dashboard-link-title"></strong>
                <span class="dashboard-link-url"></span>
            </div>
            <div class="dashboard-link-stats">
                <span class="visit-count">
                    <strong>0</strong>
                    visits
                </span>
            </div>
        `;

        linkItem.querySelector(".dashboard-link-title").textContent =
            link.link_title || "Social Account";

        linkItem.querySelector(".dashboard-link-url").textContent =
            link.link || "";

        dashboardLinkList.appendChild(linkItem);
    }

    // UPDATE
    else if (payload.eventType === "UPDATE") {
        const link = payload.new;

        const linkItem = dashboardLinkList.querySelector(
            `[data-id="${link.id}"]`
        );

        if (!linkItem) return;

        linkItem.querySelector(".dashboard-link-title").textContent =
            link.link_title || "Social Account";

        linkItem.querySelector(".dashboard-link-url").textContent =
            link.link || "";
    }

    // DELETE
    else if (payload.eventType === "DELETE") {
        const link = payload.old;

        const linkItem = dashboardLinkList.querySelector(
            `[data-id="${link.id}"]`
        );

        linkItem?.remove();
    }
}
async function getLinkAnalytics(bioLinkId) {
    const { data, error } = await supa
        .from("analytics_events")
        .select("link_id, event_type, created_at")
        .eq("bio_link_id", bioLinkId)
        .eq("event_type", "link_click");

    if (error) {
        console.error("Unable to retrieve link analytics:", error);
        return [];
    }

    return data || [];
}
function showView(view) {

    const currentView =
        document.querySelector(".page-view.active");

    let nextView;

    if (view === "settings") {
        nextView = settingsView;
    } else if (view === "create") {
        nextView = createBioLinkView;
    } else {
        nextView = homeView;
    }

    // Don't animate if already on this page
    if (currentView === nextView) {
        return;
    }

    // Fade current page out
    if (currentView) {
        currentView.classList.remove("active");
        currentView.classList.add("fade-out");

        currentView.addEventListener(
            "animationend",
            () => {
                currentView.classList.remove("fade-out");
            },
            { once: true }
        );
    }

    // Activate new page
    nextView.classList.add("active");

    // Update sidebar active state
    document.querySelectorAll(".sidebar-nav .nav-item")
        .forEach(item => item.classList.remove("active"));

    if (view === "settings") {
        accountSettingsNav.classList.add("active");
    } else if (view === "create") {
        createBioLinkNav.classList.add("active");
    } else {
        homeNav.classList.add("active");
    }
}
accountSettingsNav.addEventListener("click", function (event) {
    event.preventDefault();
    showView("settings");
});

viewProfileButton.addEventListener("click", function (event) {
    event.preventDefault();
    showView("create");
});

createBioLinkNav.addEventListener("click", function (event) {
    event.preventDefault();
    showView("create");
});

homeNav.addEventListener("click", function (event) {
    event.preventDefault();
    showView("home");
});

function closeSidebar() {
    dashboard.classList.add("sidebar-closed");
    sidebarToggle.setAttribute("aria-label", "Open sidebar");
    sidebarToggle.setAttribute("title", "Open sidebar");
}
function openSidebarMenu() {
    dashboard.classList.remove("sidebar-closed");
    sidebarToggle.setAttribute("aria-label", "Close sidebar");
    sidebarToggle.setAttribute("title", "Close sidebar");
}
sidebarToggle.addEventListener("click", function () {
    if (dashboard.classList.contains("sidebar-closed")) {
        openSidebarMenu();
    } else {
        closeSidebar();
    }
});
openSidebar.addEventListener("click", function () {
    openSidebarMenu();
});
// =========================
// CURRENT USER
// =========================


// =========================
// LOGOUT
// =========================
// Show confirmation
logoutButton.addEventListener("click", function () {
    logoutToast.classList.add("show");
});

// Cancel
cancelLogout.addEventListener("click", function () {
    logoutToast.classList.remove("show");
});

settingsLogout.addEventListener("click", function () {
    logoutToast.classList.add("show");
});

// Confirm logout
confirmLogout.addEventListener("click", async function () {
    logoutToast.classList.remove("show");

    const {
        error
    } = await supa.auth.signOut();
    if (error) {
        console.error("Logout error:", error);
        showToast("Unable to log out. Please try again.");
        return;
    }

    window.location.href = "login.html";
});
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

let bioLinkRealtimeChannel = null;
async function subscribeToBioLinkRealtime(bioLinkID, userId) {
    console.log("Realtime filter:", `bio_link_id=eq.${bioLinkID}`);
    if (bioLinkRealtimeChannel) {
        await supa.removeChannel(bioLinkRealtimeChannel);
        bioLinkRealtimeChannel = null;
    }
    bioLinkRealtimeChannel = supa
        .channel(`biolink-realtime-${bioLinkID}`)
        .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "bio_link",
            filter: `id=eq.${bioLinkID}`
        }, (payload) => {
            console.log("BioLink profile changed:", payload);
            if (payload.eventType === "UPDATE") {
                const updatedBioLink = payload.new;
                if (updatedBioLink.name !== undefined) {
                    document.getElementById("builderName").value = updatedBioLink.name || "";
                }
                if (updatedBioLink.bio_description !== undefined) {
                    document.getElementById("builderBio").value = updatedBioLink.bio_description || "";
                }
                if (updatedBioLink.pfp !== undefined) {
                    const avatar = document.getElementById("previewAvatar");
                    const builderAvatar = document.getElementById("builderAvatar");
                    if (updatedBioLink.pfp) {
                        if (avatar) avatar.src = updatedBioLink.pfp;
                        if (builderAvatar) builderAvatar.src = updatedBioLink.pfp;
                    }
                }
                if (updatedBioLink.appearance !== undefined) {
                    if (typeof loadAppearance === "function") {
                        loadAppearance(bioLinkID);
                    }
                }
                showToast("BioLink Updated!");
            }
        })
        .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "links",
            filter: `bio_link_id=eq.${bioLinkID}`
        }, (payload) => {
            console.log("Link changed:", payload);
            updateDashboardLinkList(payload);
            if (payload.eventType === "INSERT") {
                const newLink = payload.new;
                if (newLink.type === "Social") {
                    renderSingleSocialLink(newLink);

                } else {
                    renderSingleLink(newLink);
                }
                
                showToast("Link Added!");
            }
            if (payload.eventType === "UPDATE") {
                const updatedLink = payload.new;
                const id = updatedLink.id;
                const selector = `[data-id="${id}"]`;
                const url = updatedLink.link || "";
                const safeUrl = url.startsWith("http") ? url : `https://${url}`;
                const platform = detectSocialPlatform(url);
                console.log("UPDATE EVENT RECEIVED");
                console.log("Updated URL:", url);
                console.log("Detected platform:", platform);
                console.log("Link ID:", id);
                console.log("Builder social:", socialLinks.querySelector(selector));
                console.log("Builder normal:", builderLinks.querySelector(selector));
                console.log("Preview social:", previewSocials.querySelector(`[data-link-id="${id}"]`));
                console.log("Preview normal:", previewLinks.querySelector(`[data-link-id="${id}"]`));
                if (updatedLink.type === "Social") {
                    const socialButton = socialLinks.querySelector(selector);
                    const socialItem = socialButton?.closest(".social-link-item");
                    if (socialItem) {
                        const icon = socialItem.querySelector(".social-platform-icon i, .social-platform-icon svg");
                        const title = socialItem.querySelector(".social-link-details strong");
                        const linkUrl = socialItem.querySelector(".social-link-details span");
                        if (icon) {
                            const newIcon = document.createElement("i");
                            newIcon.className = platform.icon;
                            icon.replaceWith(newIcon);
                        }
                        if (title) title.textContent = platform.name || "Social Account";
                        if (linkUrl) linkUrl.textContent = url;
                    }
                    const previewItem = previewSocials.querySelector(`[data-link-id="${id}"]`);
                    if (previewItem) {
                        previewItem.href = safeUrl;
                        previewItem.title = platform.name || "Social Account";

                        const previewIcon = previewItem.querySelector(".preview-social-icon i, .preview-social-icon svg");

                        if (previewIcon) {
                            const newIcon = document.createElement("i");
                            newIcon.className = platform.icon;
                            previewIcon.replaceWith(newIcon);
                        }
                    }
                }
                else {
                    // Update builder normal link
                    const linkButton = builderLinks.querySelector(selector);
                    const link = linkButton?.closest(".social-link-item");
                    if (link) {
                        const icon = link.querySelector(".social-platform-icon i, .social-platform-icon svg");
                        const title = link.querySelector(".social-link-details strong");
                        const linkUrl = link.querySelector(".social-link-details span");
                        if (icon) {
                            const newIcon = document.createElement("i");
                            newIcon.className = platform.icon;
                            icon.replaceWith(newIcon);
                        }
                        if (title) {
                            title.textContent = updatedLink.link_title || platform.name || "Link";
                        }
                        if (linkUrl) {
                            linkUrl.textContent = url;
                        }
                    }
                    // Update live preview
                    const previewItem = previewLinks.querySelector(`[data-id="${id}"]`);
                    if (previewItem) {
                        previewItem.href = safeUrl;
                        const previewIcon = previewItem.querySelector(".preview-link-icon i, .preview-link-icon svg");
                        const previewTitle = previewItem.querySelector(".link-title");
                        if (previewIcon) {
                            const newIcon = document.createElement("i");
                            newIcon.className = platform.icon;
                            previewIcon.replaceWith(newIcon);
                        }
                        if (previewTitle) {
                            previewTitle.textContent = updatedLink.link_title || platform.name || "Link";
                        }
                    }
                }
                showToast("Link Updated!");
            }

            if (payload.eventType === "DELETE") {
                console.log("DELETE EVENT RECEIVED:", payload);
                const deletedLink = payload.old;
                if (!deletedLink?.id) {
                    console.error("Deleted link ID is missing:", payload.old);
                    return;
                }
                const id = deletedLink.id;
                const selector = `[data-id="${id}"]`;
                socialLinks.querySelector(selector)?.closest(".social-link-item")?.remove();
                builderLinks.querySelector(selector)?.closest(".social-link-item")?.remove();
                dashboardLinkList.querySelector(selector)?.closest(".dashboard-link-item")?.remove();
                removeLinkFromUI(id);
                showToast("Link Removed!");
            }
            if (typeof loadAppearance === "function") {
                loadAppearance(bioLinkID);
            }
        })
        .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "users",
            filter: `id=eq.${userId}`
        }, (payload) => {
            console.log("User changed:", payload);
            if (payload.eventType === "UPDATE") {
                updateUserUI(payload.new);
            }
        })
        .subscribe((status, error) => {
            console.log("BioLink Realtime status:", status);
            if (error) {
                console.error("Realtime subscription error:", error);
            }
        });
    return bioLinkRealtimeChannel;
}
bioLinkRealtimeChannel = await subscribeToBioLinkRealtime(bioLinkID, userId);
