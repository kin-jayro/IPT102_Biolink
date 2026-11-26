
import { supa } from "./supabase.js";

export async function fetchYouTubeChannel(channelUrl) {
    try {
        const { data: { session }, error: sessionError } =
            await supa.auth.getSession();

        if (sessionError || !session) {
            throw new Error("Please log in again.");
        }

        const response = await fetch(
            "https://biolink-backend-nxhq.onrender.com/api/youtube/channel/",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                    channel_url: channelUrl
                })
            }
        );
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to retrieve YouTube channel.");
        }

        return result;

    } catch (error) {
        console.error("YouTube Integration Error:", error);
        throw error;
    }
}
