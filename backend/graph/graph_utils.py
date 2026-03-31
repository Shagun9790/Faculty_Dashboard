"""
Class-level mastery and unlock rules for the concept graph.

We treat ConceptMastery.value (0–100) as a student-specific posterior P(know)×100
from Bayesian Knowledge Tracing (BKT). For the faculty graph view we aggregate
across all students enrolled in the course:

    P_class(c) = (1/N) Σ_i P_i(c)   where P_i = value_i / 100

Unlock rule (80% threshold):
  • A node is shown as *unlocked* iff P_class(node) ≥ 0.8 AND every prerequisite
    node d has P_class(d) ≥ 0.8 (dependencies are directed: dep → node).
  • Otherwise the node is *locked*.

If no mastery rows exist for a concept, P_class = 0 (locked until data exists).
"""

from __future__ import annotations

from django.contrib.auth.models import User
from django.db.models import Avg

from .models import ConceptMastery, Course, Enrollment, Node, Profile

# Adaptive unlock threshold (Bayesian aggregate must meet this on node + prereqs)
MASTERY_THRESHOLD = 0.8


def _enrolled_student_ids(course: Course) -> list[int]:
    ids = list(Enrollment.objects.filter(course=course).values_list("student_id", flat=True))
    if ids:
        return ids
    # Demo fallback: any students in DB
    return list(
        User.objects.filter(profile__role=Profile.Role.STUDENT).values_list("id", flat=True)
    )


def class_p_know_for_nodes(course: Course, nodes: list[Node]) -> dict[str, float]:
    """
    Map node_id -> P_class in [0, 1] from mean student mastery for matching concept label.
    """
    student_ids = _enrolled_student_ids(course)
    out: dict[str, float] = {}
    for node in nodes:
        label = (node.label or "").strip()
        if not label or not student_ids:
            out[node.node_id] = 0.0
            continue
        qs = ConceptMastery.objects.filter(
            student_id__in=student_ids,
            concept__iexact=label,
        )
        if not qs.exists():
            out[node.node_id] = 0.0
            continue
        avg = qs.aggregate(a=Avg("value"))["a"]
        out[node.node_id] = max(0.0, min(1.0, float(avg or 0) / 100.0))
    return out


def compute_unlock_state(course: Course, nodes: list[Node], p_map: dict[str, float]) -> dict[str, dict]:
    """
    For each node_id return p_class, prereqs_met, unlocked, locked.
    """
    meta: dict[str, dict] = {}

    for node in nodes:
        nid = node.node_id
        p = p_map.get(nid, 0.0)
        deps = list(node.dependencies.all())
        prereqs_met = True
        for d in deps:
            if p_map.get(d.node_id, 0.0) < MASTERY_THRESHOLD:
                prereqs_met = False
                break
        unlocked = (p >= MASTERY_THRESHOLD) and prereqs_met
        meta[nid] = {
            "p_class": round(p, 4),
            "p_class_percent": round(p * 100, 1),
            "prereqs_met": prereqs_met,
            "unlocked": unlocked,
            "locked": not unlocked,
            "threshold_percent": round(MASTERY_THRESHOLD * 100, 0),
        }
    return meta


def build_graph_payload(course: Course) -> dict:
    nodes = list(Node.objects.filter(course=course).prefetch_related("dependencies"))
    p_map = class_p_know_for_nodes(course, nodes)
    unlock_meta = compute_unlock_state(course, nodes, p_map)

    node_list = []
    edge_list = []

    for node in nodes:
        um = unlock_meta[node.node_id]
        node_list.append(
            {
                "id": node.node_id,
                "data": {
                    "label": node.label,
                    "type": node.node_type,
                    "p_class": um["p_class"],
                    "p_class_percent": um["p_class_percent"],
                    "prereqs_met": um["prereqs_met"],
                    "unlocked": um["unlocked"],
                    "locked": um["locked"],
                    "threshold_percent": um["threshold_percent"],
                    "bkt_note": "P_class = mean student P(know) from ConceptMastery",
                },
                "position": {"x": node.x, "y": node.y},
            }
        )
        for dep in node.dependencies.all():
            edge_list.append(
                {
                    "id": f"{dep.node_id}-{node.node_id}",
                    "source": dep.node_id,
                    "target": node.node_id,
                }
            )

    return {"nodes": node_list, "edges": edge_list, "mastery_threshold": MASTERY_THRESHOLD}


def build_graph_flat() -> dict:
    """All nodes (no course filter) — mastery fields zeroed (use when course_id omitted)."""
    nodes = list(Node.objects.all().prefetch_related("dependencies"))
    node_list = []
    edge_list = []
    for node in nodes:
        node_list.append(
            {
                "id": node.node_id,
                "data": {
                    "label": node.label,
                    "type": node.node_type,
                    "p_class": 0.0,
                    "p_class_percent": 0.0,
                    "prereqs_met": True,
                    "unlocked": False,
                    "locked": True,
                    "threshold_percent": MASTERY_THRESHOLD * 100,
                    "bkt_note": "Select a course to see class P(know)",
                },
                "position": {"x": node.x, "y": node.y},
            }
        )
        for dep in node.dependencies.all():
            edge_list.append(
                {
                    "id": f"{dep.node_id}-{node.node_id}",
                    "source": dep.node_id,
                    "target": node.node_id,
                }
            )
    return {"nodes": node_list, "edges": edge_list, "mastery_threshold": MASTERY_THRESHOLD}
