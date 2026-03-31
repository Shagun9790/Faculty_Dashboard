import uuid
from django.conf import settings
from django.db import models


class Profile(models.Model):
    class Role(models.TextChoices):
        FACULTY = "FACULTY", "Faculty"
        STUDENT = "STUDENT", "Student"
        ADMIN = "ADMIN", "Admin"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile"
    )
    role = models.CharField(
        max_length=20, choices=Role.choices, default=Role.FACULTY
    )
    department = models.CharField(max_length=200, blank=True)

    def __str__(self):
        return f"{self.user.username} ({self.role})"


class Course(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    duration = models.CharField(max_length=80, blank=True)
    mentor = models.CharField(max_length=120, blank=True)
    organization = models.CharField(max_length=120, blank=True)
    category = models.CharField(max_length=120, blank=True)
    difficulty = models.CharField(max_length=80, blank=True)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="owned_courses",
    )
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)

    def __str__(self):
        return self.title


class Enrollment(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="enrollments")
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="enrollments",
    )
    enrolled_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [["course", "student"]]


class Node(models.Model):
    node_id = models.CharField(max_length=100, unique=True)
    label = models.CharField(max_length=255)
    node_type = models.CharField(max_length=50)
    x = models.FloatField(default=0)
    y = models.FloatField(default=0)
    course = models.ForeignKey(
        Course, on_delete=models.CASCADE, null=True, related_name="nodes"
    )
    dependencies = models.ManyToManyField(
        "self",
        symmetrical=False,
        blank=True,
        related_name="dependents",
    )

    def __str__(self):
        return self.label


class StudentProgress(models.Model):
    """Legacy integer id; kept for graph progress compatibility."""

    student_id = models.IntegerField()
    node = models.ForeignKey(Node, on_delete=models.CASCADE)
    score = models.FloatField(default=0)
    is_unlocked = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Student {self.student_id} — {self.node.label}"


class Content(models.Model):
    title = models.CharField(max_length=255)
    content_type = models.CharField(max_length=50)
    file = models.FileField(upload_to="content/", null=True, blank=True)
    url = models.URLField(null=True, blank=True)
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="contents")
    node = models.ForeignKey(Node, on_delete=models.CASCADE, related_name="contents")
    processing_status = models.CharField(max_length=40, default="queued")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class Assignment(models.Model):
    class Kind(models.TextChoices):
        STANDARD = "standard", "Standard"
        FILE = "file", "File upload"
        ESSAY = "essay", "Essay"
        CODE = "code", "Coding lab"

    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="assignments")
    title = models.CharField(max_length=255)
    kind = models.CharField(max_length=20, choices=Kind.choices, default=Kind.STANDARD)
    description = models.TextField(blank=True)
    due_at = models.DateTimeField(null=True, blank=True)
    starter_code = models.TextField(blank=True)
    language = models.CharField(max_length=40, blank=True)
    test_cases = models.JSONField(default=list, blank=True)
    rubric = models.JSONField(default=list, blank=True)
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class Submission(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        GRADED = "graded", "Graded"
        LATE = "late", "Late"

    assignment = models.ForeignKey(
        Assignment, on_delete=models.CASCADE, related_name="submissions"
    )
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="submissions",
    )
    body = models.TextField(blank=True)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.PENDING
    )
    score = models.FloatField(null=True, blank=True)
    feedback = models.TextField(blank=True)
    rubric_scores = models.JSONField(default=dict, blank=True)
    ai_suggested_total = models.FloatField(null=True, blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-submitted_at"]


class AITaSettings(models.Model):
    class Tone(models.TextChoices):
        FORMAL = "formal", "Formal"
        SUPPORTIVE = "supportive", "Supportive"
        ENCOURAGING = "encouraging", "Encouraging"

    faculty = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ai_ta_settings",
    )
    system_prompt = models.TextField(blank=True)
    tone = models.CharField(
        max_length=20, choices=Tone.choices, default=Tone.SUPPORTIVE
    )
    updated_at = models.DateTimeField(auto_now=True)


class LiveSession(models.Model):
    class Platform(models.TextChoices):
        ZOOM = "zoom", "Zoom"
        MEET = "meet", "Google Meet"

    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="sessions")
    title = models.CharField(max_length=255)
    starts_at = models.DateTimeField()
    platform = models.CharField(max_length=20, choices=Platform.choices)
    meeting_url = models.URLField(blank=True)
    attendance_mode = models.CharField(max_length=80, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="live_sessions",
    )

    class Meta:
        ordering = ["starts_at"]


class Certificate(models.Model):
    class Status(models.TextChoices):
        QUEUED = "queued", "Queued"
        ON_CHAIN = "on_chain", "On-chain"
        FAILED = "failed", "Failed"

    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="certificates")
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="certificates",
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.QUEUED
    )
    payload_hash = models.CharField(max_length=128, blank=True)
    blockchain_tx = models.CharField(max_length=128, blank=True)
    issued_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [["course", "student"]]


class ActivityLog(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="activity_logs",
    )
    action = models.CharField(max_length=80)
    message = models.CharField(max_length=500)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class Announcement(models.Model):
    course = models.ForeignKey(
        Course, on_delete=models.CASCADE, null=True, blank=True, related_name="announcements"
    )
    title = models.CharField(max_length=255)
    body = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="announcements",
    )
    created_at = models.DateTimeField(auto_now_add=True)


class CourseVersion(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="versions")
    name = models.CharField(max_length=120)
    snapshot = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)


class ConceptMastery(models.Model):
    """Per-student concept mastery for insights (0–100)."""

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="concept_masteries",
    )
    concept = models.CharField(max_length=120)
    value = models.PositiveSmallIntegerField(default=0)

    class Meta:
        unique_together = [["student", "concept"]]


def generate_node_id():
    return f"n-{uuid.uuid4().hex[:12]}"
