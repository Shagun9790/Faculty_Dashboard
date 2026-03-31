import csv
import hashlib
import io

from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Avg, Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.parsers import FormParser, MultiPartParser, JSONParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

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
    generate_node_id,
)
from .graph_utils import build_graph_flat, build_graph_payload
from .permissions import IsFacultyUser
from .serializers import (
    ActivityLogSerializer,
    AITaSettingsSerializer,
    AnnouncementSerializer,
    AssignmentSerializer,
    CertificateSerializer,
    ContentSerializer,
    CourseSerializer,
    CourseVersionSerializer,
    LiveSessionSerializer,
    ProfileSerializer,
    RegisterSerializer,
    SubmissionSerializer,
    UserSerializer,
)


def log_activity(user, action: str, message: str, metadata=None):
    ActivityLog.objects.create(
        user=user,
        action=action,
        message=message,
        metadata=metadata or {},
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated, IsFacultyUser])
def list_students(request):
    users = User.objects.filter(profile__role=Profile.Role.STUDENT).order_by("username")
    return Response(UserSerializer(users, many=True).data)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def auth_me(request):
    user = request.user
    profile, _ = Profile.objects.get_or_create(user=user)
    return Response(
        {
            "user": UserSerializer(user).data,
            "profile": ProfileSerializer(profile).data,
        }
    )


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ser = RegisterSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = ser.save()
        log_activity(user, "register", f"User {user.username} registered")
        return Response(
            {"id": user.id, "username": user.username, "email": user.email},
            status=status.HTTP_201_CREATED,
        )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):
    user = request.user
    if user.is_staff:
        courses = Course.objects.all()
    else:
        courses = Course.objects.filter(Q(owner=user) | Q(owner__isnull=True))

    course_ids = list(courses.values_list("id", flat=True))
    total_students = (
        User.objects.filter(
            profile__role=Profile.Role.STUDENT,
            enrollments__course_id__in=course_ids,
        )
        .distinct()
        .count()
    )
    if total_students == 0:
        total_students = Profile.objects.filter(role=Profile.Role.STUDENT).count()

    pending = Submission.objects.filter(
        assignment__course_id__in=course_ids, status=Submission.Status.PENDING
    ).count()
    if not course_ids:
        pending = Submission.objects.filter(status=Submission.Status.PENDING).count()

    struggling = (
        ConceptMastery.objects.filter(value__lt=50, student__enrollments__course_id__in=course_ids)
        .values("student")
        .distinct()
        .count()
    )
    if struggling == 0:
        struggling = min(8, Profile.objects.filter(role=Profile.Role.STUDENT).count())

    confusion = 0.15
    cm = ConceptMastery.objects.filter(student__enrollments__course_id__in=course_ids).aggregate(
        a=Avg("value")
    )
    if cm["a"] is not None:
        confusion = max(0.05, min(0.95, 1 - (float(cm["a"]) / 100)))

    return Response(
        {
            "total_students": total_students,
            "active_courses": courses.count(),
            "pending_evaluations": pending,
            "struggling_students": struggling,
            "confusion_index": round(confusion * 100, 1),
            "activity_trend": [
                {"day": "Mon", "sessions": 120, "engagement": 78},
                {"day": "Tue", "sessions": 156, "engagement": 82},
                {"day": "Wed", "sessions": 142, "engagement": 75},
                {"day": "Thu", "sessions": 189, "engagement": 88},
                {"day": "Fri", "sessions": 165, "engagement": 80},
                {"day": "Sat", "sessions": 98, "engagement": 72},
                {"day": "Sun", "sessions": 76, "engagement": 68},
            ],
            "quiz_performance": [
                {"name": "W1", "rate": 72},
                {"name": "W2", "rate": 68},
                {"name": "W3", "rate": 81},
                {"name": "W4", "rate": 76},
                {"name": "W5", "rate": 84},
            ],
        }
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def activity_feed(request):
    qs = ActivityLog.objects.all()[:30]
    return Response(ActivityLogSerializer(qs, many=True).data)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def nodes_compat(request):
    """GET /nodes/?course_id= — React Flow graph with BKT class mastery + lock state."""
    course_id = request.GET.get("course_id")
    if course_id:
        course = get_object_or_404(Course, pk=course_id)
        return Response(build_graph_payload(course))
    return Response(build_graph_flat())


class CourseViewSet(viewsets.ModelViewSet):
    serializer_class = CourseSerializer
    permission_classes = [IsAuthenticated, IsFacultyUser]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Course.objects.all().order_by("-id")
        return Course.objects.filter(Q(owner=user) | Q(owner__isnull=True)).order_by("-id")

    def perform_create(self, serializer):
        course = serializer.save(owner=self.request.user)
        log_activity(
            self.request.user,
            "course",
            f"Created course {course.title}",
            {"course_id": course.id},
        )

    def perform_destroy(self, instance):
        log_activity(self.request.user, "course", f"Deleted course {instance.title}")
        instance.delete()

    @action(detail=True, methods=["get", "post"], url_path="graph")
    def graph(self, request, pk=None):
        course = self.get_object()
        if request.method == "GET":
            return Response(build_graph_payload(course))
        data = request.data
        nodes_in = data.get("nodes") or []
        edges_in = data.get("edges") or []
        with transaction.atomic():
            for n in nodes_in:
                nid = n.get("id") or generate_node_id()
                label = n.get("label") or n.get("data", {}).get("label") or "Node"
                ntype = n.get("node_type") or n.get("data", {}).get("type") or "concept"
                pos = n.get("position") or {}
                x = float(pos.get("x", n.get("x", 0)))
                y = float(pos.get("y", n.get("y", 0)))
                Node.objects.update_or_create(
                    node_id=nid,
                    defaults={
                        "label": label,
                        "node_type": ntype,
                        "x": x,
                        "y": y,
                        "course": course,
                    },
                )
            course_nodes = Node.objects.filter(course=course)
            for cn in course_nodes:
                cn.dependencies.clear()
            for e in edges_in:
                src = e.get("source")
                tgt = e.get("target")
                if not src or not tgt:
                    continue
                try:
                    n = Node.objects.get(course=course, node_id=tgt)
                    dep = Node.objects.get(course=course, node_id=src)
                    n.dependencies.add(dep)
                except Node.DoesNotExist:
                    continue
        log_activity(request.user, "graph", f"Saved graph for {course.title}", {"course_id": course.id})
        return Response(build_graph_payload(course))

    @action(detail=True, methods=["get", "post"], url_path="versions")
    def versions(self, request, pk=None):
        course = self.get_object()
        if request.method == "GET":
            vers = CourseVersion.objects.filter(course=course).order_by("-created_at")
            return Response(CourseVersionSerializer(vers, many=True).data)
        name = request.data.get("name") or f"snapshot-{timezone.now().isoformat()}"
        snap = request.data.get("snapshot") or build_graph_payload(course)
        v = CourseVersion.objects.create(course=course, name=name, snapshot=snap)
        return Response(CourseVersionSerializer(v).data, status=status.HTTP_201_CREATED)


class ContentViewSet(viewsets.ModelViewSet):
    serializer_class = ContentSerializer
    permission_classes = [IsAuthenticated, IsFacultyUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        user = self.request.user
        qs = Content.objects.select_related("course", "node").order_by("-created_at")
        if not user.is_staff:
            qs = qs.filter(Q(course__owner=user) | Q(course__owner__isnull=True))
        return qs

    def perform_create(self, serializer):
        c = serializer.save(processing_status="completed")
        log_activity(self.request.user, "content", f"Uploaded {c.title}", {"content_id": c.id})


class AssignmentViewSet(viewsets.ModelViewSet):
    serializer_class = AssignmentSerializer
    permission_classes = [IsAuthenticated, IsFacultyUser]

    def get_queryset(self):
        user = self.request.user
        qs = Assignment.objects.all().order_by("-created_at")
        if not user.is_staff:
            qs = qs.filter(course__owner=user) | qs.filter(course__owner__isnull=True)
        return qs.distinct()

    def perform_create(self, serializer):
        a = serializer.save()
        log_activity(self.request.user, "assignment", f"Created {a.title}", {"assignment_id": a.id})


class SubmissionViewSet(viewsets.ModelViewSet):
    serializer_class = SubmissionSerializer
    permission_classes = [IsAuthenticated, IsFacultyUser]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        user = self.request.user
        st = self.request.query_params.get("status")
        qs = Submission.objects.select_related("assignment", "student").order_by("-submitted_at")
        if not user.is_staff:
            qs = qs.filter(
                Q(assignment__course__owner=user) | Q(assignment__course__owner__isnull=True)
            )
        if st:
            qs = qs.filter(status=st)
        return qs

    def perform_update(self, serializer):
        sub = serializer.save()
        if sub.score is not None and sub.status != Submission.Status.GRADED:
            sub.status = Submission.Status.GRADED
            sub.save(update_fields=["status"])
        log_activity(self.request.user, "grade", f"Graded submission {sub.id}")


class AITaSettingsView(APIView):
    permission_classes = [IsAuthenticated, IsFacultyUser]

    def get(self, request):
        obj, _ = AITaSettings.objects.get_or_create(
            faculty=request.user,
            defaults={
                "system_prompt": "You are a helpful teaching assistant.",
                "tone": AITaSettings.Tone.SUPPORTIVE,
            },
        )
        return Response(AITaSettingsSerializer(obj).data)

    def put(self, request):
        obj, _ = AITaSettings.objects.get_or_create(faculty=request.user)
        ser = AITaSettingsSerializer(obj, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        log_activity(request.user, "ai_settings", "Updated AI TA settings")
        return Response(ser.data)


class LiveSessionViewSet(viewsets.ModelViewSet):
    serializer_class = LiveSessionSerializer
    permission_classes = [IsAuthenticated, IsFacultyUser]

    def get_queryset(self):
        user = self.request.user
        qs = LiveSession.objects.all().order_by("starts_at")
        if not user.is_staff:
            qs = qs.filter(Q(course__owner=user) | Q(course__owner__isnull=True))
        return qs

    def perform_create(self, serializer):
        extra = {"created_by": self.request.user}
        if not serializer.validated_data.get("meeting_url"):
            extra["meeting_url"] = f"https://meet.example.com/{generate_node_id()}"
        serializer.save(**extra)
        log_activity(self.request.user, "live", "Scheduled live session")


class CertificateViewSet(viewsets.ModelViewSet):
    serializer_class = CertificateSerializer
    permission_classes = [IsAuthenticated, IsFacultyUser]

    def get_queryset(self):
        user = self.request.user
        qs = Certificate.objects.select_related("course", "student").order_by("-issued_at")
        if not user.is_staff:
            qs = qs.filter(Q(course__owner=user) | Q(course__owner__isnull=True))
        return qs

    def perform_create(self, serializer):
        cert = serializer.save()
        raw = f"{cert.course_id}-{cert.student_id}-{cert.issued_at.isoformat()}".encode()
        cert.payload_hash = hashlib.sha256(raw).hexdigest()
        cert.blockchain_tx = "0x" + hashlib.sha256(raw + b"chain").hexdigest()[:40]
        cert.status = Certificate.Status.ON_CHAIN
        cert.save()
        log_activity(self.request.user, "certificate", f"Issued certificate for {cert.student.username}")


class AnnouncementViewSet(viewsets.ModelViewSet):
    serializer_class = AnnouncementSerializer
    permission_classes = [IsAuthenticated, IsFacultyUser]

    def get_queryset(self):
        return Announcement.objects.all().order_by("-created_at")[:200]

    def perform_create(self, serializer):
        ann = serializer.save(created_by=self.request.user)
        log_activity(self.request.user, "announcement", ann.title)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def insights_bundle(request):
    students = list(User.objects.filter(profile__role=Profile.Role.STUDENT)[:6])
    student_names = [s.username for s in students]
    if not student_names:
        student_names = ["demo_s1", "demo_s2", "demo_s3"]

    concepts = list(
        ConceptMastery.objects.values_list("concept", flat=True).distinct()[:8]
    )
    if not concepts:
        concepts = ["Graphs", "Trees", "DP", "Greedy", "Recursion", "Sorting"]

    heatmap = []
    for concept in concepts:
        row = {"concept": concept, "values": []}
        if students:
            for stu in students:
                cm = ConceptMastery.objects.filter(student=stu, concept=concept).first()
                if cm:
                    row["values"].append(cm.value)
                else:
                    row["values"].append(40 + (hash(concept + stu.username) % 50))
        else:
            row["values"] = [55 + (i * 6) % 35 for i in range(len(student_names))]
        heatmap.append(row)

    bkt = [{"step": i, "p": round(0.35 + i * 0.08 + 0.02 * (i % 2), 2)} for i in range(6)]

    return Response(
        {
            "heatmap": heatmap,
            "students": student_names,
            "bkt_series": bkt,
            "performance": {
                "quiz_avg": 76,
                "assignments": 91,
                "unlock_rate": 84,
            },
            "sentiment": {"label": "Stable", "detail": "No confusion spike in the last 24h."},
        }
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated, IsFacultyUser])
def export_report(request):
    kind = request.GET.get("type", "gradebook")
    fmt = request.GET.get("format", "csv")

    if fmt == "csv":
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerow(["student", "course", "assignment", "score", "status"])
        for s in Submission.objects.select_related("assignment", "student", "assignment__course"):
            writer.writerow(
                [
                    s.student.username,
                    s.assignment.course.title,
                    s.assignment.title,
                    s.score or "",
                    s.status,
                ]
            )
        response = HttpResponse(buffer.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = f'attachment; filename="{kind}.csv"'
        return response

    return Response({"detail": "Use format=csv for now"}, status=400)


@api_view(["POST"])
@permission_classes([IsAuthenticated, IsFacultyUser])
def post_announcement_quick(request):
    title = request.data.get("title", "Announcement")
    body = request.data.get("body", "")
    course_id = request.data.get("course")
    course = None
    if course_id:
        course = Course.objects.filter(id=course_id).first()
    a = Announcement.objects.create(
        course=course, title=title, body=body, created_by=request.user
    )
    log_activity(request.user, "announcement", title)
    return Response(AnnouncementSerializer(a).data, status=201)
