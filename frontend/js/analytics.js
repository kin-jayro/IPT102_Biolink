

import { supa } from "./supabase.js";

// =========================================
// DOM ELEMENTS
// =========================================

const totalClicksElement = document.getElementById("totalClicks");
const profileViewsElement = document.getElementById("profileViews");
const engagementRateElement = document.getElementById("engagementRate");

const clickGrowthElement = document.getElementById("clickGrowth");
const viewGrowthElement = document.getElementById("viewGrowth");
const engagementGrowthElement = document.getElementById("engagementGrowth");

const analyticsPeriod = document.getElementById("analyticsPeriod");
const trafficChart = document.getElementById("trafficChart");
const analyticsDescription = document.getElementById(
    "analyticsDescription"
);
const aiInsightElement = document.getElementById("aiInsight");
const viewInsightsButton = document.getElementById("viewInsightsButton");
// =========================================
// VISITOR IDENTIFICATION
// =========================================

async function getVisitorId() {
    // Check if there is an authenticated Supabase user
    const { data: { session }, error } = await supa.auth.getSession();

    if (error) {
        console.error("Error getting session:", error);
    }

    // Logged-in user: use their Supabase UUID
    if (session?.user?.id) {
        return session.user.id;
    }

    // Anonymous visitor: use sessionStorage
    let visitorId = sessionStorage.getItem("biolink_visitor_id");

    if (!visitorId) {
        visitorId = crypto.randomUUID();
        sessionStorage.setItem("biolink_visitor_id", visitorId);
    }

    return visitorId;
}

// =========================================
// RECORD ANALYTICS EVENT
// =========================================

async function recordAnalyticsEvent({
    bioLinkId,
    linkId = null,
    eventType
}) {
    if (!bioLinkId) return;

    try {
        const { error } = await supa
            .from("analytics_events")
            .insert({
                bio_link_id: bioLinkId,
                link_id: linkId,
                event_type: eventType,
                visitor_id: await getVisitorId()
            });

        if (error) {
            console.error("Analytics tracking error:", error);
        }

    } catch (error) {
        console.error("Analytics tracking failed:", error);
    }
}

// =========================================
// TRACK PROFILE VIEW
// =========================================

export async function trackProfileView(bioLinkId) {
    return recordAnalyticsEvent({
        bioLinkId,
        eventType: "profile_view"
    });
}

// =========================================
// ANALYTICS DATA
// =========================================

let analyticsEvents = [];
let currentBioLinkId = null;

// =========================================
// FETCH ANALYTICS
// =========================================

export async function loadAnalytics(bioLinkId) {
    console.log("[Analytics] Function called.");
    console.log("[Analytics] BioLink ID:", bioLinkId);

    if (!bioLinkId) {
        console.error("[Analytics] Missing BioLink ID.");
        return;
    }

    currentBioLinkId = bioLinkId;

    try {
        console.log("[Analytics] Sending Supabase query...");

        const { data, error, status, statusText } = await supa
            .from("analytics_events")
            .select("id, bio_link_id, link_id, event_type, created_at")
            .eq("bio_link_id", bioLinkId)
            .order("created_at", { ascending: true });

        console.log("[Analytics] HTTP Status:", status, statusText);

        if (error) {
            console.error("[Analytics] Supabase Error:", error);
            showAnalyticsError();
            return;
        }

        console.log("[Analytics] Retrieved Data:", data);
        console.log("[Analytics] Total Records:", data?.length);

        analyticsEvents = data || [];

        console.log("[Analytics] Updating dashboard...");

        updateAnalytics();

        console.log("[Analytics] Dashboard updated successfully.");

    } catch (error) {
        console.error("[Analytics] Unexpected Error:", error);
    }
}
// =========================================
// DATE HELPERS
// =========================================

function getDateRange(days) {
    const end = new Date();
    const start = new Date();

    start.setDate(start.getDate() - (days - 1));
    start.setHours(0, 0, 0, 0);

    const previousEnd = new Date(start);
    previousEnd.setMilliseconds(-1);

    const previousStart = new Date(previousEnd);
    previousStart.setDate(previousStart.getDate() - days + 1);
    previousStart.setHours(0, 0, 0, 0);

    return {
        start,
        end,
        previousStart,
        previousEnd
    };
}

// =========================================
// FILTER EVENTS
// =========================================

function getEventsInRange(start, end) {
    return analyticsEvents.filter(event => {
        const date = new Date(event.created_at);

        return date >= start && date <= end;
    });
}

// =========================================
// CALCULATE STATISTICS
// =========================================

function calculateStats(events) {
    const clicks = events.filter(
        event => event.event_type === "link_click"
    ).length;

    const views = events.filter(
        event => event.event_type === "profile_view"
    ).length;

    const engagement = views > 0
        ? (clicks / views) * 100
        : 0;

    return {
        clicks,
        views,
        engagement
    };
}

// =========================================
// CALCULATE GROWTH
// =========================================

function calculateGrowth(current, previous) {
    if (previous === 0) {
        return current > 0 ? 100 : 0;
    }

    return ((current - previous) / previous) * 100;
}

// =========================================
// FORMAT GROWTH
// =========================================

function updateGrowth(element, growth) {
    const value = Number(growth.toFixed(1));

    element.textContent =
        `${value > 0 ? "+" : ""}${value}%`;

    const container = element.closest(".stat-change");

    if (container) {
        container.classList.toggle("positive", value >= 0);
        container.classList.toggle("negative", value < 0);

        const arrow = value >= 0 ? "↑" : "↓";

        const textNode = Array.from(container.childNodes)
            .find(node => node.nodeType === Node.TEXT_NODE);

        if (textNode) {
            textNode.textContent = `${arrow} `;
        }
    }
}

// =========================================
// UPDATE STAT CARDS
// =========================================

function updateStatCards(days) {
    const range = getDateRange(days);

    const currentEvents = getEventsInRange(
        range.start,
        range.end
    );

    const previousEvents = getEventsInRange(
        range.previousStart,
        range.previousEnd
    );

    const current = calculateStats(currentEvents);
    const previous = calculateStats(previousEvents);

    totalClicksElement.textContent =
        current.clicks.toLocaleString();

    profileViewsElement.textContent =
        current.views.toLocaleString();

    engagementRateElement.textContent =
        `${current.engagement.toFixed(1)}%`;

    updateGrowth(
        clickGrowthElement,
        calculateGrowth(current.clicks, previous.clicks)
    );

    updateGrowth(
        viewGrowthElement,
        calculateGrowth(current.views, previous.views)
    );

    updateGrowth(
        engagementGrowthElement,
        calculateGrowth(
            current.engagement,
            previous.engagement
        )
    );
}

// =========================================
// UPDATE ANALYTICS
// =========================================

function updateAnalytics() {
    const days = Number(analyticsPeriod.value) || 7;
    analyticsDescription.textContent =
        `Your BioLink activity over the last ${days} days.`;
    updateStatCards(days);
    renderTrafficChart(days);
    generateInsights(days)
}

// =========================================
// PERIOD SELECTOR
// =========================================

analyticsPeriod?.addEventListener("change", () => {
    updateAnalytics();
});

// =========================================
// EMPTY / ERROR STATE
// =========================================

function showAnalyticsError() {
    trafficChart.innerHTML = `
        <div class="chart-empty">
            <span>Unable to load analytics.</span>
        </div>
    `;
}

// =========================================
// INITIALIZATION
// =========================================

export function refreshAnalytics() {
    if (currentBioLinkId) {
        return loadAnalytics(currentBioLinkId);
    }
}

viewInsightsButton?.addEventListener("click", () => {
    generateInsights(Number(analyticsPeriod.value) || 7);
});
function generateInsights(days) {
    if (!aiInsightElement) return;

    const range = getDateRange(days);
    const events = getEventsInRange(range.start, range.end);
    const stats = calculateStats(events);

    let insight = "";

    if (stats.views === 0) {
        insight = "Your BioLink hasn't received any profile views during this period. Share your BioLink on your social media accounts to increase visibility.";
    } else if (stats.clicks === 0) {
        insight = "Your profile is receiving visitors, but nobody has clicked your links yet. Try improving your link titles and profile description to encourage engagement.";
    } else if (stats.engagement >= 50) {
        insight = "Excellent engagement! A large portion of your visitors are clicking your links. Keep sharing content that attracts your audience.";
    } else if (stats.engagement >= 20) {
        insight = "Your BioLink is performing well. Consider featuring your most important links to encourage even more clicks.";
    } else {
        insight = "Your profile is receiving views, but link engagement could improve. Try making your most valuable links more visible.";
    }

    aiInsightElement.innerHTML = `<p class="ai-insight-text">${insight}</p>`;
}


// =========================================
// TRACK LINK CLICK
// =========================================

export async function trackLinkClick(bioLinkId, linkId) {
    return recordAnalyticsEvent({
        bioLinkId,
        linkId,
        eventType: "link_click"
    });
}

// =========================================
// TRAFFIC CHART
// =========================================

let trafficChartInstance = null;

function renderTrafficChart(days) {
    const range = getDateRange(days);

    const currentEvents = getEventsInRange(
        range.start,
        range.end
    );

    // Prepare daily chart data
    const labels = [];
    const viewsData = [];
    const clicksData = [];

    for (let i = 0; i < days; i++) {
        const date = new Date(range.start);

        date.setDate(date.getDate() + i);

        const dateKey = date.toLocaleDateString("en-CA");

        labels.push(
            date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric"
            })
        );

        const dailyEvents = currentEvents.filter(event => {
            return new Date(event.created_at)
                .toLocaleDateString("en-CA") === dateKey;
        });

        viewsData.push(
            dailyEvents.filter(event =>
                event.event_type === "profile_view"
            ).length
        );

        clicksData.push(
            dailyEvents.filter(event =>
                event.event_type === "link_click"
            ).length
        );
    }

    // Destroy previous chart
    if (trafficChartInstance) {
        trafficChartInstance.destroy();
    }

    trafficChart.innerHTML = `
        <canvas id="trafficChartCanvas"></canvas>
    `;

    const ctx = document
        .getElementById("trafficChartCanvas")
        .getContext("2d");

    trafficChartInstance = new Chart(ctx, {
        type: "line",

        data: {
            labels,

            datasets: [
                {
                    label: "Profile Views",
                    data: viewsData,
                    borderColor: "#3B82F6",
                    backgroundColor: "rgba(59, 130, 246, 0.10)",
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 3,
                    pointHoverRadius: 6
                },
                {
                    label: "Link Clicks",
                    data: clicksData,
                    borderColor: "#10B981",
                    backgroundColor: "rgba(16, 185, 129, 0.08)",
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 3,
                    pointHoverRadius: 6
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    backgroundColor: "#172033",
                    padding: 12,
                    cornerRadius: 8
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        maxTicksLimit: 7,
                        color: "#8A94A6"
                    },
                    border: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0,
                        color: "#8A94A6"
                    },
                    grid: {
                        color: "rgba(148, 163, 184, 0.15)"
                    },
                    border: {
                        display: false
                    }
                }
            }
        }
    });
}
