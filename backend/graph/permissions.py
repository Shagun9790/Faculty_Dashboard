from rest_framework import permissions

from .models import Profile


class IsFacultyUser(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff:
            return True
        profile = getattr(request.user, "profile", None)
        return bool(profile and profile.role == Profile.Role.FACULTY)
