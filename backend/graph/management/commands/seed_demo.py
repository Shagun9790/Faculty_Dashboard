from datetime import timedelta

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.utils import timezone

from graph.models import (
    Assignment,
    Certificate,
    ConceptMastery,
    Content,
    Course,
    Enrollment,
    LiveSession,
    Node,
    Profile,
    Submission,
    ActivityLog,
)


class Command(BaseCommand):
    help = "Seed demo faculty, students, courses, graph, assignments, submissions"

    def handle(self, *args, **options):
        faculty, _ = User.objects.get_or_create(
            username="faculty",
            defaults={"email": "faculty@demo.edu", "first_name": "Demo", "last_name": "Faculty"},
        )
        faculty.set_password("faculty123")
        faculty.save()
        Profile.objects.filter(user=faculty).update(role=Profile.Role.FACULTY, department="Computer Science")

        for i in range(1, 4):
            u, _ = User.objects.get_or_create(
                username=f"student{i}",
                defaults={"email": f"student{i}@demo.edu"},
            )
            u.set_password("student123")
            u.save()
            Profile.objects.filter(user=u).update(role=Profile.Role.STUDENT)

        course, _ = Course.objects.get_or_create(
            title="CS-401 Data Structures",
            defaults={
                "description": "Computer Science · Intermediate · Graphs and trees",
                "duration": "12 weeks",
                "mentor": faculty.get_full_name() or faculty.username,
                "organization": "Demo University",
                "category": "Computer Science",
                "difficulty": "Intermediate",
                "owner": faculty,
            },
        )
        if not course.owner_id:
            course.owner = faculty
            course.save()

        nodes_spec = [
            ("n-intro", "Introduction", "video", 80, 120),
            ("n-graph", "Graph basics", "reading", 320, 80),
            ("n-bfs", "BFS traversal", "quiz", 320, 280),
            ("n-dfs", "DFS & stacks", "coding", 560, 180),
        ]
        for nid, label, ntype, x, y in nodes_spec:
            n, _ = Node.objects.update_or_create(
                node_id=nid,
                defaults={
                    "label": label,
                    "node_type": ntype,
                    "x": x,
                    "y": y,
                    "course": course,
                },
            )
        intro = Node.objects.get(node_id="n-intro")
        g = Node.objects.get(node_id="n-graph")
        bfs = Node.objects.get(node_id="n-bfs")
        dfs = Node.objects.get(node_id="n-dfs")
        for n in (g, bfs, dfs):
            n.dependencies.clear()
        g.dependencies.add(intro)
        bfs.dependencies.add(g)
        dfs.dependencies.add(bfs)

        stu1 = User.objects.get(username="student1")
        stu2 = User.objects.get(username="student2")
        for st in (stu1, stu2):
            Enrollment.objects.get_or_create(course=course, student=st)

        assn, _ = Assignment.objects.get_or_create(
            course=course,
            title="Lab 3 · Graph traversal",
            defaults={
                "kind": Assignment.Kind.CODE,
                "description": "Implement BFS on an adjacency list.",
                "language": "Python",
                "starter_code": "def bfs(g, s):\n    pass",
                "test_cases": [{"in": "{}", "out": "[]"}],
                "rubric": [
                    {"criterion": "Correctness", "max": 40},
                    {"criterion": "Style", "max": 30},
                ],
            },
        )

        Submission.objects.get_or_create(
            assignment=assn,
            student=stu1,
            defaults={
                "body": "def dfs(adj, start):\n    visited = set()\n    ...",
                "status": Submission.Status.PENDING,
            },
        )

        # Concept labels must match graph node labels; P_class = mean(student value)/100 (BKT aggregate)
        mastery_rows = [
            ("Introduction", 85, 88),
            ("Graph basics", 82, 84),
            ("BFS traversal", 75, 76),
            ("DFS & stacks", 92, 93),
        ]
        for concept, v1, v2 in mastery_rows:
            ConceptMastery.objects.update_or_create(
                student=stu1, concept=concept, defaults={"value": v1}
            )
            ConceptMastery.objects.update_or_create(
                student=stu2, concept=concept, defaults={"value": v2}
            )

        if not LiveSession.objects.filter(
            course=course, title="Week 7 · Graph algorithms"
        ).exists():
            LiveSession.objects.create(
                course=course,
                title="Week 7 · Graph algorithms",
                starts_at=timezone.now() + timedelta(days=2),
                platform=LiveSession.Platform.ZOOM,
                meeting_url="https://zoom.us/j/0000000000",
                attendance_mode="Auto (integration)",
                created_by=faculty,
            )

        Certificate.objects.get_or_create(
            course=course,
            student=stu1,
            defaults={"status": Certificate.Status.ON_CHAIN},
        )

        if not ActivityLog.objects.exists():
            ActivityLog.objects.create(
                user=faculty,
                action="seed",
                message="Demo data loaded",
            )

        self.stdout.write(self.style.SUCCESS("Demo data ready. Login: faculty / faculty123"))
