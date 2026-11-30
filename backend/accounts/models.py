
from django.db import models


class UserProfile(models.Model):
    id = models.UUIDField(primary_key=True)
    profile_picture = models.TextField(null=True, blank=True)
    user_name = models.TextField(null=True, blank=True)
    profile_link = models.TextField(null=True, blank=True)
    email = models.TextField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "users"


class BioLink(models.Model):
    id = models.UUIDField(primary_key=True)
    visit_count = models.BigIntegerField(default=0)
    owner_id = models.UUIDField()
    name = models.TextField(null=True, blank=True)
    bio_description = models.TextField(null=True, blank=True)
    lastUpdated = models.DateTimeField(null=True, blank=True)
    link = models.TextField(null=True, blank=True)
    default_pfp = models.TextField(null=True, blank=True)
    pfp = models.TextField(null=True, blank=True)
    status = models.CharField(
        max_length=10,
        choices=[
            ("draft", "Draft"),
            ("active", "Active"),
        ],
        default="draft"
    )
    class Meta:
        managed = False
        db_table = "bio_link"


class BioLinkItem(models.Model):
    id = models.UUIDField(primary_key=True)
    bio_link_id = models.UUIDField()
    link = models.TextField()
    link_title = models.TextField(null=True, blank=True)
    visit_count = models.BigIntegerField(default=0)
    type = models.TextField(null=True, blank=True)
    date_added = models.DateTimeField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "links"
