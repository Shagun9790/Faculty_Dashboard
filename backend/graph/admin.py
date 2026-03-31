from django.contrib import admin

from .models import (
    ActivityLog,
    AITaSettings,
    Announcement,
    Assignment,
    Certificate,
    ConceptMastery,
    Content,
    Course,
    CourseVersion,
    Enrollment,
    LiveSession,
    Node,
    Profile,
    StudentProgress,
    Submission,
)


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "role", "department")


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("title", "owner", "category", "difficulty")


@admin.register(Node)
class NodeAdmin(admin.ModelAdmin):
    list_display = ("node_id", "label", "node_type", "course")


@admin.register(Content)
class ContentAdmin(admin.ModelAdmin):
    list_display = ("title", "content_type", "course", "processing_status")


@admin.register(Enrollment)
class EnrollmentAdmin(admin.ModelAdmin):
    list_display = ("course", "student", "enrolled_at")


@admin.register(Assignment)
class AssignmentAdmin(admin.ModelAdmin):
    list_display = ("title", "course", "kind", "due_at")


@admin.register(Submission)
class SubmissionAdmin(admin.ModelAdmin):
    list_display = ("assignment", "student", "status", "score", "submitted_at")


@admin.register(AITaSettings)
class AITaSettingsAdmin(admin.ModelAdmin):
    list_display = ("faculty", "tone", "updated_at")


@admin.register(LiveSession)
class LiveSessionAdmin(admin.ModelAdmin):
    list_display = ("title", "course", "starts_at", "platform")


@admin.register(Certificate)
class CertificateAdmin(admin.ModelAdmin):
    list_display = ("course", "student", "status", "blockchain_tx")


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ("action", "message", "user", "created_at")


@admin.register(Announcement)
class AnnouncementAdmin(admin.ModelAdmin):
    list_display = ("title", "course", "created_at")


@admin.register(CourseVersion)
class CourseVersionAdmin(admin.ModelAdmin):
    list_display = ("name", "course", "created_at")


@admin.register(ConceptMastery)
class ConceptMasteryAdmin(admin.ModelAdmin):
    list_display = ("student", "concept", "value")


admin.site.register(StudentProgress)
