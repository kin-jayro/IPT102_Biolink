from django.urls import path
from .views import *

urlpatterns = [
    path("check-profile-link/", check_profile_link, name="check_profile_link"),
    path("check-email/", check_email, name="check_email"),
    path("validate-signup/", validate_signup, name="validate_signup"),
    path("upload-profile-picture/", upload_profile_picture, name="upload_profile_picture"),
    path("update-profile/", update_profile, name="update_profile"),
    path("dashboard-user-data/", get_dashboard_user_data, name="get_dashboard_user_data"),
    path("generate-appearance/", generate_biolink_appearance, name="generate_biolink_appearance"),
    path("test-unsplash/", test_unsplash, name="test_unsplash"),
    path("youtube/channel/", get_youtube_channel, name="get_youtube_channel"),
    path("save-appearance/", save_appearance, name="save_appearance"),
    path("load-appearance/", load_appearance, name="load_appearance"),
]

