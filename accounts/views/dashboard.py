import os
import json
import re
import requests

from urllib.parse import urlparse
from google import genai
from google.genai import types
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from django.core.validators import validate_email
from django.core.exceptions import ValidationError
from django.views.decorators.http import require_POST
from django.views.decorators.csrf import csrf_exempt
from django.conf import settings
import uuid

from ..models import UserProfile
from dotenv import load_dotenv


@require_GET
def get_dashboard_user_data(request):
    supabase_url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

    if not supabase_url or not service_key:
        return JsonResponse({
            "error": "Supabase server configuration is missing."
        }, status=500)

    # Authenticate the user using their access token
    auth_header = request.headers.get("Authorization", "")

    if not auth_header.startswith("Bearer "):
        return JsonResponse({
            "error": "Authentication required."
        }, status=401)

    access_token = auth_header.split(" ", 1)[1]

    try:
        auth_response = requests.get(
            f"{supabase_url}/auth/v1/user",
            headers={
                "apikey": service_key,
                "Authorization": f"Bearer {access_token}"
            },
            timeout=10
        )

        auth_response.raise_for_status()
        authenticated_user = auth_response.json()
        user_id = authenticated_user["id"]

    except requests.RequestException:
        return JsonResponse({
            "error": "Invalid or expired session."
        }, status=401)

    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}"
    }

    try:
        # 1. Retrieve user profile
        profile_response = requests.get(
            f"{supabase_url}/rest/v1/users",
            params={
                "id": f"eq.{user_id}",
                "select": "id,profile_picture,user_name,profile_link,email"
            },
            headers=headers,
            timeout=15
        )

        profile_response.raise_for_status()
        profiles = profile_response.json()

        if not profiles:
            return JsonResponse({
                "error": "User profile not found."
            }, status=404)

        profile = profiles[0]

        # 2. Retrieve BioLink data
        biolink_response = requests.get(
            f"{supabase_url}/rest/v1/bio_link",
            params={
                "owner_id": f"eq.{user_id}",
                "select": "*",
                "limit": "1"
            },
            headers=headers,
            timeout=15
        )

        biolink_response.raise_for_status()
        biolinks = biolink_response.json()

        bio_link = biolinks[0] if biolinks else None
        bio_link_id = bio_link["id"] if bio_link else None

        # 3. Retrieve all links belonging to this BioLink
        links = []

        if bio_link_id:
            links_response = requests.get(
                f"{supabase_url}/rest/v1/links",
                params={
                    "bio_link_id": f"eq.{bio_link_id}",
                    "select": "*"
                },
                headers=headers,
                timeout=15
            )

            links_response.raise_for_status()
            links = links_response.json()

        # 4. Return all dashboard data
        return JsonResponse({
            "userId": user_id,
            "profile": profile,
            "bioLink": bio_link,
            "links": links
        })

    except requests.RequestException as error:
        print("Dashboard data retrieval failed:", error)

        if error.response is not None:
            print("Supabase response:", error.response.text[:1000])

        return JsonResponse({
            "error": "Failed to retrieve dashboard data."
        }, status=502)
