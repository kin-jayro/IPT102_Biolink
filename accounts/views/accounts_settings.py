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
def check_profile_link(request):
    profile_link = request.GET.get("profile_link", "").strip().lower()
    current_link = profile_link
    # Validate the username format.
    if not re.fullmatch(r"[a-z0-9_-]{3,}", profile_link):
        return JsonResponse({
            "available": False,
            "valid": False,
            "message": (
                "Use at least 3 characters: lowercase letters, "
                "numbers, hyphens, or underscores."
            ),
        })
    existing_user = UserProfile.objects.filter(
        profile_link__iexact=f"biolink.to/{profile_link}"
    ).first()
    
    if existing_user:         
        return JsonResponse({
            "available": False,
            "valid": True,
            "message": "Your unique BioLink username.",
        })

    # Check the existing Supabase users table.
    exists = UserProfile.objects.filter(
        profile_link__iexact="biolink.to/"+profile_link
    ).exists()
    
    

    if exists:
        return JsonResponse({
            "available": False,
            "valid": True,
            "message": "This username is already taken.",
        })

    return JsonResponse({
        "available": True,
        "valid": True,
        "message": "This username is available!",
    })

@require_GET
def check_email(request):
    email = request.GET.get("email", "").strip().lower()

    # Validate the email format.
    try:
        validate_email(email)
    except ValidationError:
        return JsonResponse({
            "available": False,
            "valid": False,
            "message": "Please enter a valid email address.",
        })

    # Check whether the email already exists.
    exists = UserProfile.objects.filter(
        email__iexact=email
    ).exists()

    if exists:
        return JsonResponse({
            "available": False,
            "valid": True,
            "message": "This email is already registered.",
        })

    return JsonResponse({
        "available": True,
        "valid": True,
        "message": "This email is available!",
    })
    
EMAIL_REGEX = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'

def validate_syntax_only(email_address):
    if re.match(EMAIL_REGEX, email_address):
        return True
    return False


@require_GET
def validate_signup(request):
    username = request.GET.get("username", "").strip()
    profile_slug = request.GET.get("profile_link", "").strip().lower()
    email = request.GET.get("email", "").strip().lower()

    # Validate username
    if len(username) < 3:
        return JsonResponse({
            "valid": False,
            "field": "username",
            "message": "Username must contain at least 3 characters."
        })

    # Validate profile link slug
    if not re.fullmatch(r"[a-z0-9_-]{3,}", profile_slug):
        return JsonResponse({
            "valid": False,
            "field": "profile_link",
            "message": "Use at least 3 lowercase letters, numbers, hyphens, or underscores."
        })

    # Validate email format
    try:
        validate_email(email)
    except ValidationError:
        return JsonResponse({
            "valid": False,
            "field": "email",
            "message": "Please enter a valid email address."
        })

    # Check email availability
    if UserProfile.objects.filter(email__iexact=email).exists():
        return JsonResponse({
            "valid": False,
            "field": "email",
            "message": "This email is already registered."
        })

    # Database stores the full BioLink URL
    full_link = f"biolink.to/{profile_slug}"

    if UserProfile.objects.filter(
        profile_link__iexact=full_link
    ).exists():
        return JsonResponse({
            "valid": False,
            "field": "profile_link",
            "message": "This BioLink is already taken."
        })

    return JsonResponse({
        "valid": True,
        "message": "Signup details are valid.",
        "profile_link": full_link
    })

@csrf_exempt
@require_POST
def upload_profile_picture(request):
    supabase_url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not supabase_url or not service_key:
        return JsonResponse({"error": "Supabase server configuration is missing."}, status=500)
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return JsonResponse({"error": "Authentication required."}, status=401)
    access_token = auth_header.split(" ", 1)[1]
    try:
        auth_response = requests.get(
            f"{supabase_url}/auth/v1/user",
            headers={
                "apikey": service_key,
                "Authorization": f"Bearer {access_token}",
            },
            timeout=10,
        )
        auth_response.raise_for_status()
        authenticated_user = auth_response.json()
        user_id = authenticated_user["id"]
    except (requests.RequestException, KeyError):
        return JsonResponse({"error": "Invalid or expired session."}, status=401)
    uploaded_file = request.FILES.get("profile_picture")
    if not uploaded_file:
        return JsonResponse({"error": "No image was provided."}, status=400)
    if uploaded_file.size > 5 * 1024 * 1024:
        return JsonResponse({"error": "Image must be 5 MB or smaller."}, status=400)
    allowed_types = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
    }
    extension = allowed_types.get(uploaded_file.content_type)
    if not extension:
        return JsonResponse({"error": "Only JPEG, PNG, and WebP images are allowed."}, status=400)
    file_path = f"{user_id}/profile-picture.{extension}"
    try:
        upload_response = requests.post(
            f"{supabase_url}/storage/v1/object/profile-pictures/{file_path}",
            headers={
                "apikey": service_key,
                "Authorization": f"Bearer {service_key}",
                "Content-Type": uploaded_file.content_type,
                "x-upsert": "true",
            },
            data=uploaded_file.read(),
            timeout=30,
        )
        upload_response.raise_for_status()
    except requests.RequestException as error:
        print("Storage upload failed:", error)
        if error.response is not None:
            print("Storage response:", error.response.text[:1000])
        return JsonResponse({"error": "Profile picture upload failed."}, status=502)
    public_url = f"{supabase_url}/storage/v1/object/public/profile-pictures/{file_path}"
    try:
        users_response = requests.patch(
            f"{supabase_url}/rest/v1/users",
            params={"id": f"eq.{user_id}"},
            headers={
                "apikey": service_key,
                "Authorization": f"Bearer {service_key}",
                "Content-Type": "application/json",
                "Prefer": "return=representation",
            },
            json={"profile_picture": public_url},
            timeout=15,
        )
        users_response.raise_for_status()
        if not users_response.json():
            return JsonResponse({
                "error": "Picture uploaded, but no users record was found to update.",
                "profile_picture_url": public_url,
            }, status=409)
        bio_response = requests.patch(
            f"{supabase_url}/rest/v1/bio_link",
            params={"owner_id": f"eq.{user_id}"},
            headers={
                "apikey": service_key,
                "Authorization": f"Bearer {service_key}",
                "Content-Type": "application/json",
                "Prefer": "return=representation",
            },
            json={"default_pfp": public_url},
            timeout=15,
        )
        bio_response.raise_for_status()
        if not bio_response.json():
            return JsonResponse({
                "error": "Picture saved to users, but no BioLink record was found to update.",
                "profile_picture_url": public_url,
            }, status=409)
    except requests.RequestException as error:
        print("Database update failed:", error)
        if error.response is not None:
            print("Database response:", error.response.text[:1000])
        return JsonResponse({
            "error": "Picture uploaded, but updating the database failed.",
            "profile_picture_url": public_url,
        }, status=502)
    return JsonResponse({
        "success": True,
        "profile_picture_url": public_url,
        "message": "Profile picture uploaded and both tables updated.",
    })
    
@csrf_exempt
@require_POST
def update_profile(request):
    supabase_url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not supabase_url or not service_key:
        return JsonResponse({"error": "Supabase server configuration is missing."}, status=500)
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return JsonResponse({"error": "Authentication required."}, status=401)
    access_token = auth_header.split(" ", 1)[1]
    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json"
    }
    try:
        auth_response = requests.get(
            f"{supabase_url}/auth/v1/user",
            headers={"apikey": service_key, "Authorization": f"Bearer {access_token}"},
            timeout=10
        )
        auth_response.raise_for_status()
        user_id = auth_response.json()["id"]
    except (requests.RequestException, KeyError, ValueError):
        return JsonResponse({"error": "Invalid or expired session."}, status=401)
    username = request.POST.get("username", "").strip()
    if len(username) < 3 or not re.fullmatch(r"[a-zA-Z0-9_-]+", username):
        return JsonResponse({"error": "Username must be at least 3 characters and contain only letters, numbers, hyphens, or underscores."}, status=400)
    profile_link = f"biolink.to/{username}"
    uploaded_file = request.FILES.get("profile_picture")
    profile_pic_url = None
    if uploaded_file:
        if uploaded_file.size > 5 * 1024 * 1024:
            return JsonResponse({"error": "Image must be 5 MB or smaller."}, status=400)
        allowed_types = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}
        extension = allowed_types.get(uploaded_file.content_type)
        if not extension:
            return JsonResponse({"error": "Only JPEG, PNG, and WebP images are allowed."}, status=400)
        file_path = f"{user_id}/profile-picture-{uuid.uuid4().hex}.{extension}"
        try:
            upload_response = requests.post(
                f"{supabase_url}/storage/v1/object/profile-pictures/{file_path}",
                headers={
                    "apikey": service_key,
                    "Authorization": f"Bearer {service_key}",
                    "Content-Type": uploaded_file.content_type,
                    "x-upsert": "true"
                },
                data=uploaded_file.read(),
                timeout=30
            )
            upload_response.raise_for_status()
            profile_pic_url = f"{supabase_url}/storage/v1/object/public/profile-pictures/{file_path}"
        except requests.RequestException as error:
            print("Profile picture upload failed:", error)
            if error.response is not None:
                print("Storage response:", error.response.text[:1000])
            return JsonResponse({"error": "Profile picture upload failed."}, status=502)
    user_updates = {"user_name": username, "profile_link": profile_link}
    if profile_pic_url:
        user_updates["profile_picture"] = profile_pic_url
    try:
        user_response = requests.patch(
            f"{supabase_url}/rest/v1/users",
            params={"id": f"eq.{user_id}"},
            headers={**headers, "Prefer": "return=representation"},
            json=user_updates,
            timeout=15
        )
        user_response.raise_for_status()
        if not user_response.json():
            return JsonResponse({"error": "No user record was found to update."}, status=404)
        if profile_pic_url:
            bio_response = requests.patch(
                f"{supabase_url}/rest/v1/bio_link",
                params={"owner_id": f"eq.{user_id}"},
                headers={**headers, "Prefer": "return=representation"},
                json={"default_pfp": profile_pic_url},
                timeout=15
            )
            bio_response.raise_for_status()
            if not bio_response.json():
                return JsonResponse({
                    "error": "User updated, but no BioLink record was found.",
                    "profile_picture_url": profile_pic_url
                }, status=409)
    except requests.RequestException as error:
        print("Profile database update failed:", error)
        if error.response is not None:
            print("Database response:", error.response.text[:1000])
        return JsonResponse({"error": "Profile uploaded, but the database update failed."}, status=502)
    return JsonResponse({
        "success": True,
        "message": "Profile updated successfully.",
        "profile_picture_url": profile_pic_url
    })
