from django.contrib.auth.models import User
from rest_framework import serializers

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
    Submission,
)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "email", "first_name", "last_name")


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = ("role", "department")


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=6)
    role = serializers.ChoiceField(
        choices=[Profile.Role.FACULTY, Profile.Role.STUDENT], default=Profile.Role.FACULTY
    )
    department = serializers.CharField(required=False, allow_blank=True)

    def create(self, validated_data):
        role = validated_data.pop("role")
        department = validated_data.pop("department", "")
        password = validated_data.pop("password")
        user = User.objects.create_user(**validated_data, password=password)
        profile, _ = Profile.objects.get_or_create(user=user)
        profile.role = role
        profile.department = department
        profile.save()
        return user


class CourseSerializer(serializers.ModelSerializer):
    owner = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Course
        fields = (
            "id",
            "title",
            "description",
            "duration",
            "mentor",
            "organization",
            "category",
            "difficulty",
            "owner",
            "created_at",
        )
        read_only_fields = ("id", "owner", "created_at")


class NodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Node
        fields = ("node_id", "label", "node_type", "x", "y", "course")


class ContentSerializer(serializers.ModelSerializer):
    """Accept `node` as concept node_id string (matches React Flow graph)."""

    node = serializers.SlugRelatedField(slug_field="node_id", queryset=Node.objects.all())
    course = serializers.PrimaryKeyRelatedField(queryset=Course.objects.all())

    class Meta:
        model = Content
        fields = (
            "id",
            "title",
            "content_type",
            "file",
            "url",
            "course",
            "node",
            "processing_status",
            "created_at",
        )
        read_only_fields = ("id", "processing_status", "created_at")


class AssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Assignment
        fields = (
            "id",
            "course",
            "title",
            "kind",
            "description",
            "due_at",
            "starter_code",
            "language",
            "test_cases",
            "rubric",
            "is_published",
            "created_at",
        )
        read_only_fields = ("id", "created_at")


class SubmissionSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.username", read_only=True)
    assignment_title = serializers.CharField(source="assignment.title", read_only=True)

    class Meta:
        model = Submission
        fields = (
            "id",
            "assignment",
            "assignment_title",
            "student",
            "student_name",
            "body",
            "status",
            "score",
            "feedback",
            "rubric_scores",
            "ai_suggested_total",
            "submitted_at",
        )
        read_only_fields = ("id", "submitted_at")


class AITaSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = AITaSettings
        fields = ("system_prompt", "tone", "updated_at")
        read_only_fields = ("updated_at",)


class LiveSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = LiveSession
        fields = (
            "id",
            "course",
            "title",
            "starts_at",
            "platform",
            "meeting_url",
            "attendance_mode",
            "created_by",
        )
        read_only_fields = ("id", "created_by")


class CertificateSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.username", read_only=True)
    course_title = serializers.CharField(source="course.title", read_only=True)

    class Meta:
        model = Certificate
        fields = (
            "id",
            "course",
            "course_title",
            "student",
            "student_name",
            "status",
            "payload_hash",
            "blockchain_tx",
            "issued_at",
        )
        read_only_fields = ("id", "issued_at", "payload_hash", "blockchain_tx")


class ActivityLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = ActivityLog
        fields = ("id", "action", "message", "metadata", "created_at")


class AnnouncementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Announcement
        fields = ("id", "course", "title", "body", "created_by", "created_at")
        read_only_fields = ("id", "created_by", "created_at")


class CourseVersionSerializer(serializers.ModelSerializer):
    class Meta:
        model = CourseVersion
        fields = ("id", "course", "name", "snapshot", "created_at")
        read_only_fields = ("id", "created_at")


class ConceptMasterySerializer(serializers.ModelSerializer):
    class Meta:
        model = ConceptMastery
        fields = ("concept", "value")
