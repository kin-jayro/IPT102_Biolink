const SUPABASE_URL = "https://dossifdsvqljzixhatww.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRvc3NpZmRzdnFsanppeGhhdHd3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2NDQ5NjEsImV4cCI6MjEwNTIyMDk2MX0._VbvqPVrPuzK6HZxNS0EzOiSkVFtzqUuC9xVlKLNY-A";

// Initialize client
export const supa = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

export async function checkUserSession() {
    const currentPage =
        window.location.pathname.split("/").pop() || "index.html";

    const isHomePage = currentPage === "home.html";

    // Get current authentication session
    const {
        data: sessionData,
        error: sessionError
    } = await supa.auth.getSession();

    if (sessionError) {
        console.error("Session error:", sessionError);

        if (!isHomePage) {
            return;
        }

        await supa.auth.signOut();
        window.location.href = "login.html";
        return;
    }

    const session = sessionData.session;

    // No logged-in user
    if (!session || !session.user) {
        if (isHomePage) {
            window.location.href = "landing.html";
        }

        return;
    }

    const userId = session.user.id;

    console.log("Current user ID:", userId);

    // Check if the authenticated user exists in public.users
    const {
        data: profile,
        error: profileError
    } = await supa
        .from("users")
        .select("id")
        .eq("id", userId)
        .maybeSingle();

    // Database error
    if (profileError) {
        console.error("User profile check error:", profileError);
        return;
    }

    // Auth user exists, but public.users record does not
    if (!profile) {
        console.warn(
            "Authenticated user does not exist in public.users. Logging out..."
        );

        await supa.auth.signOut();

        if (isHomePage) {
            window.location.href = "login.html";
        }

        return;
    }

    // User exists in both auth.users and public.users
    console.log("User exists in public.users:", profile.id);

    // If the user is authenticated and is not already on home.html,
    // redirect them to home.html.
    if (!isHomePage) {
        window.location.href = "home.html";
    }

    return profile;
}