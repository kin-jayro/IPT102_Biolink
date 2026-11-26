
import os
import re
import requests
from urllib.parse import urlparse
from django.http import JsonResponse
from django.views.decorators.http import require_POST
from django.views.decorators.csrf import csrf_exempt

YOUTUBE_API_URL = "https://www.googleapis.com/youtube/v3"
def verify_supabase_user(request):
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    access_token = auth_header.split(" ", 1)[1]
    try:
        response = requests.get(
            f"{os.getenv('SUPABASE_URL')}/auth/v1/user",
            headers={
                "apikey": os.getenv("SUPABASE_SERVICE_ROLE_KEY"),
                "Authorization": f"Bearer {access_token}"
            },
            timeout=10
        )
        if response.status_code != 200:
            return None
        return response.json()
    except requests.RequestException:
        return None

def extract_youtube_channel(url):
    url = url.strip()
    if not url:
        return None, None
    if "://" not in url:
        url = "https://" + url
    try:
        parsed = urlparse(url)
        if parsed.hostname not in (
            "youtube.com", "www.youtube.com", "m.youtube.com",
            "music.youtube.com"
        ):
            return None, None
        parts = [part for part in parsed.path.split("/") if part]
        if not parts:
            return None, None
        if parts[0] == "channel" and len(parts) > 1:
            return "id", parts[1]
        if parts[0].startswith("@"):
            return "forHandle", parts[0]
        if parts[0] == "user" and len(parts) > 1:
            return "forUsername", parts[1]
        return None, None
    except (ValueError, AttributeError):
        return None, None

@csrf_exempt
@require_POST
def get_youtube_channel(request):
    user = verify_supabase_user(request)
    if not user:
        return JsonResponse({"error": "Unauthorized."}, status=401)

    try:
        import json
        body = json.loads(request.body)
        channel_url = body.get("channel_url", "")
        lookup_type, lookup_value = extract_youtube_channel(channel_url)

        if not lookup_type:
            return JsonResponse({
                "error": "Please provide a valid YouTube channel URL, such as youtube.com/@Google."
            }, status=400)

        api_key = os.getenv("YOUTUBE_API_KEY")
        if not api_key:
            return JsonResponse({
                "error": "YouTube API key is not configured."
            }, status=500)

        params = {
            "part": "snippet,statistics,contentDetails",
            "key": api_key,
            lookup_type: lookup_value
        }

        channel_response = requests.get(
            f"{YOUTUBE_API_URL}/channels",
            params=params,
            timeout=15
        )
        channel_response.raise_for_status()
        channel_data = channel_response.json()

        if not channel_data.get("items"):
            return JsonResponse({
                "error": "YouTube channel not found."
            }, status=404)

        channel = channel_data["items"][0]
        snippet = channel.get("snippet", {})
        statistics = channel.get("statistics", {})
        thumbnails = snippet.get("thumbnails", {})
        content_details = channel.get("contentDetails", {})
        uploads_playlist = (
            content_details.get("relatedPlaylists", {}).get("uploads")
        )

        videos = []

        if uploads_playlist:
            videos_response = requests.get(
                f"{YOUTUBE_API_URL}/playlistItems",
                params={
                    "part": "snippet,contentDetails",
                    "playlistId": uploads_playlist,
                    "maxResults": 6,
                    "key": api_key
                },
                timeout=15
            )
            videos_response.raise_for_status()

            for item in videos_response.json().get("items", []):
                video_snippet = item.get("snippet", {})
                video_id = item.get("contentDetails", {}).get("videoId")

                if not video_id:
                    continue

                videos.append({
                    "video_id": video_id,
                    "title": video_snippet.get("title", ""),
                    "description": video_snippet.get("description", ""),
                    "thumbnail": (
                        video_snippet.get("thumbnails", {})
                        .get("high", {})
                        .get("url")
                    ),
                    "published_at": video_snippet.get("publishedAt"),
                    "url": f"https://www.youtube.com/watch?v={video_id}"
                })

        return JsonResponse({
            "success": True,
            "channel": {
                "channel_id": channel.get("id"),
                "name": snippet.get("title"),
                "description": snippet.get("description"),
                "custom_url": snippet.get("customUrl"),
                "profile_picture": (
                    thumbnails.get("high", {}).get("url")
                    or thumbnails.get("medium", {}).get("url")
                    or thumbnails.get("default", {}).get("url")
                ),
                "subscriber_count": statistics.get("subscriberCount"),
                "video_count": statistics.get("videoCount"),
                "view_count": statistics.get("viewCount"),
                "channel_url": f"https://www.youtube.com/channel/{channel.get('id')}"
            },
            "videos": videos
        })

    except requests.HTTPError as error:
        print("YouTube API HTTP Error:", error)
        return JsonResponse({
            "error": "YouTube API request failed. Check your API key and quota."
        }, status=502)

    except requests.RequestException as error:
        print("YouTube API Connection Error:", error)
        return JsonResponse({
            "error": "Unable to connect to YouTube."
        }, status=502)

    except Exception as error:
        print("YouTube Integration Error:", error)
        return JsonResponse({
            "error": "Unable to retrieve YouTube channel information."
        }, status=500)
