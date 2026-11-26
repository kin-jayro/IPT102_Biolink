import { supa } from "./supabase.js";

async function fetchDashboardData() {
    const { data: sessionData, error: sessionError } =
        await supa.auth.getSession();

    if (sessionError || !sessionData.session?.user) {
        window.location.href = "login.html";
        return null;
    }
    async function testYouTubeAPI() {
        const { data: { session } } = await supa.auth.getSession();
        if (!session) {
            console.error("You are not logged in.");
            return;
        }
        const response = await fetch("https://biolink-backend-nxhq.onrender.com/api/youtube/channel/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${session.access_token}`
            },
            body: JSON.stringify({
                channel_url: "https://www.youtube.com/@PewDiePie"
            })
        });
        const result = await response.json();
        console.log("Status:", response.status);
        console.log("YouTube API:", result);
    }
    testYouTubeAPI();

    try {
        const response = await fetch(
            "https://biolink-backend-nxhq.onrender.com/api/dashboard-user-data/",
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${sessionData.session.access_token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Failed to retrieve dashboard data.");
        }

        return data;

    } catch (error) {
        console.error("Dashboard retrieval error:", error);
        return null;
    }
}

// Execute only once
export const dashboardDataPromise = fetchDashboardData();

// Export individual data
export let dashboardData = null;


// Populate exported variables
dashboardDataPromise.then(data => {
    if (!data) return;
    dashboardData = data
});