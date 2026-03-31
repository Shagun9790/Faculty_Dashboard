from django.urls import path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import (
    AITaSettingsView,
    AnnouncementViewSet,
    AssignmentViewSet,
    CertificateViewSet,
    ContentViewSet,
    CourseViewSet,
    LiveSessionViewSet,
    RegisterView,
    SubmissionViewSet,
    activity_feed,
    auth_me,
    dashboard_stats,
    export_report,
    insights_bundle,
    list_students,
    nodes_compat,
    post_announcement_quick,
)

router = DefaultRouter()
router.register(r"courses", CourseViewSet, basename="course")
router.register(r"content", ContentViewSet, basename="content")
router.register(r"assignments", AssignmentViewSet, basename="assignment")
router.register(r"submissions", SubmissionViewSet, basename="submission")
router.register(r"sessions", LiveSessionViewSet, basename="session")
router.register(r"certificates", CertificateViewSet, basename="certificate")
router.register(r"announcements", AnnouncementViewSet, basename="announcement")

urlpatterns = [
    path("auth/register/", RegisterView.as_view()),
    path("auth/me/", auth_me),
    path("students/", list_students),
    path("auth/token/", TokenObtainPairView.as_view()),
    path("auth/token/refresh/", TokenRefreshView.as_view()),
    path("dashboard/stats/", dashboard_stats),
    path("activity/", activity_feed),
    path("nodes/", nodes_compat),
    path("insights/", insights_bundle),
    path("reports/export/", export_report),
    path("announcements/quick/", post_announcement_quick),
    path("ai-settings/", AITaSettingsView.as_view()),
] + router.urls
