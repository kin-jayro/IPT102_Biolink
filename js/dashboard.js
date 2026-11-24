
import { supa } from "./supabase.js";
import { dashboardDataPromise } from "./data_retrieve.js";

// =========================
// DASHBOARD DATA
// =========================
const dashboardData = await dashboardDataPromise;
const userData = dashboardData.user;
const bioLinkData = dashboardData.bioLink;
const linksData = dashboardData.links || [];

// =========================
// DASHBOARD ELEMENTS
// =========================
const dashboardName = document.getElementById("dashboardName");

const totalClicks = document.getElementById("totalClicks");
const clickGrowth = document.getElementById("clickGrowth");

const profileViews = document.getElementById("profileViews");
const viewGrowth = document.getElementById("viewGrowth");

const engagementRate = document.getElementById("engagementRate");
const engagementGrowth = document.getElementById("engagementGrowth");

const analyticsPeriod = document.getElementById("analyticsPeriod");
const trafficChart = document.getElementById("trafficChart");

const aiInsight = document.getElementById("aiInsight");
const viewInsightsButton = document.getElementById("viewInsightsButton");

const dashboardProfileAvatar = document.getElementById("dashboardProfileAvatar");
const dashboardProfilePlaceholder = document.getElementById("dashboardProfilePlaceholder");
const dashboardProfileName = document.getElementById("dashboardProfileName");
const dashboardProfileLink = document.getElementById("dashboardProfileLink");
const viewProfileButton = document.getElementById("viewProfileButton");

const dashboardLinkList = document.getElementById("dashboardLinkList");

// =========================
// INITIALIZATION
// =========================
async function initializeDashboard() {
    try {
        if (!dashboardData || !userData || !bioLinkData) {
            throw new Error("Dashboard data is incomplete.");
        }

        initializeDashboardProfile();
        initializeDashboardLinks();
        initializeDashboardAnalytics();
        initializeDashboardInsights();

        console.log("Dashboard initialized successfully.");

    } catch (error) {
        console.error("Dashboard Initialization Error:", error);
    }
}

// =========================
// PROFILE INITIALIZATION
// =========================
function initializeDashboardProfile() {
    const username = userData.user_name || "User";
    const profileLink = userData.profile_link || "";

    dashboardName.textContent = username;
    dashboardProfileName.textContent = bioLinkData.name || username;
    dashboardProfileLink.textContent = `biolink.to/${profileLink}`;

    if (userData.profile_picture) {
        dashboardProfileAvatar.src = userData.profile_picture;
        dashboardProfileAvatar.hidden = false;
        dashboardProfilePlaceholder.hidden = true;
    } else {
        dashboardProfileAvatar.hidden = true;
        dashboardProfilePlaceholder.hidden = false;
        dashboardProfilePlaceholder.textContent = username.charAt(0).toUpperCase();
    }

    if (profileLink) {
        const profileURL = `https://biolink.to/${profileLink}`;
        viewProfileButton.href = profileURL;
        viewProfileButton.target = "_blank";
        viewProfileButton.rel = "noopener noreferrer";
    }
}

// =========================
// ANALYTICS INITIALIZATION
// =========================
function initializeDashboardAnalytics() {
    const clicks = linksData.reduce(
        (total, link) => total + (Number(link.visit_count) || 0),
        0
    );

    const views = Number(bioLinkData.visit_count) || 0;

    const engagement = views > 0
        ? (clicks / views) * 100
        : 0;

    totalClicks.textContent = clicks.toLocaleString();
    profileViews.textContent = views.toLocaleString();
    engagementRate.textContent = `${engagement.toFixed(1)}%`;

    clickGrowth.textContent = "0%";
    viewGrowth.textContent = "0%";
    engagementGrowth.textContent = "0%";

    renderTrafficChart();
}

// =========================
// TRAFFIC CHART PLACEHOLDER
// =========================
function renderTrafficChart() {
    trafficChart.innerHTML = `
        <div class="chart-empty">
            <span>Detailed traffic analytics will appear here.</span>
        </div>
    `;
}

// =========================
// AI INSIGHTS INITIALIZATION
// =========================
function initializeDashboardInsights() {
    aiInsight.innerHTML = `
        <div class="insight-icon">✨</div>
        <div>
            <strong>Your insights will appear here</strong>
            <p>Once your BioLink collects enough analytics data, we'll generate personalized recommendations.</p>
        </div>
    `;
}

// =========================
// ANALYTICS PERIOD
// =========================
analyticsPeriod.addEventListener("change", () => {
    const selectedPeriod = Number(analyticsPeriod.value);
    console.log("Selected analytics period:", selectedPeriod);
    renderTrafficChart();
});

// =========================
// AI INSIGHTS BUTTON
// =========================
viewInsightsButton.addEventListener("click", () => {
    console.log("View all insights clicked.");
});

// =========================
// START DASHBOARD
// =========================
initializeDashboard();
