import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GitBranch, Network, Plus } from "lucide-react";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

const CATEGORIES = [
  "Computer Science",
  "Data Science",
  "Mathematics",
  "Engineering",
  "Other",
];
const DIFFICULTY = ["Introductory", "Intermediate", "Advanced"];

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: CATEGORIES[0],
    difficulty: DIFFICULTY[1],
    duration: "",
    mentor: "",
    organization: "",
  });

  const fetchCourses = async () => {
    try {
      const { data } = await api.get("/courses/");
      setCourses(Array.isArray(data) ? data : data?.results ?? []);
    } catch {
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  const addCourse = async () => {
    if (!form.title.trim()) return;
    try {
      await api.post("/courses/", {
        title: form.title,
        description: form.description,
        duration: form.duration,
        mentor: form.mentor,
        organization: form.organization,
        category: form.category,
        difficulty: form.difficulty,
      });
      setForm({
        title: "",
        description: "",
        category: CATEGORIES[0],
        difficulty: DIFFICULTY[1],
        duration: "",
        mentor: "",
        organization: "",
      });
      fetchCourses();
    } catch (e) {
      console.error(e);
      alert("Could not create course. Check API / auth.");
    }
  };

  const deleteCourse = async (id) => {
    if (!window.confirm("Delete this course?")) return;
    try {
      await api.delete(`/courses/${id}/`);
      fetchCourses();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl">
      <PageHeader
        badge="Graph Architect Studio"
        title="My Courses"
        subtitle="Create courses, attach metadata, and open the concept graph builder to define prerequisites and adaptive paths."
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <Plus size={18} className="text-indigo-600" />
              New course
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                placeholder="Title *"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <select
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={form.difficulty}
                onChange={(e) =>
                  setForm({ ...form, difficulty: e.target.value })
                }
              >
                {DIFFICULTY.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Duration (e.g. 12 weeks)"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
              />
              <input
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2"
                placeholder="Short description"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
              <input
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Lead faculty"
                value={form.mentor}
                onChange={(e) => setForm({ ...form, mentor: e.target.value })}
              />
              <input
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Organization"
                value={form.organization}
                onChange={(e) =>
                  setForm({ ...form, organization: e.target.value })
                }
              />
            </div>
            <button
              type="button"
              onClick={addCourse}
              className="mt-4 w-full md:w-auto bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-6 py-2.5 rounded-lg transition-colors"
            >
              Create course
            </button>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">
              Your courses
            </h2>
            {loading ? (
              <p className="text-slate-500 text-sm">Loading…</p>
            ) : courses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center text-slate-500 text-sm">
                No courses yet. Create one above or connect your Django API at{" "}
                <code className="text-indigo-600">REACT_APP_API_URL</code>.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {courses.map((course) => (
                  <div
                    key={course.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col"
                  >
                    <div className="flex justify-between gap-2 items-start">
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {course.title}
                        </h3>
                        <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                          {course.description}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-medium px-2 py-1 rounded-full bg-indigo-50 text-indigo-700">
                        {course.difficulty || course.category || "Course"}
                      </span>
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500">
                      <div>
                        <dt className="text-slate-400">Duration</dt>
                        <dd>{course.duration || "—"}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Faculty</dt>
                        <dd>{course.mentor || "—"}</dd>
                      </div>
                    </dl>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        to={`/course/${course.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 px-3 py-2 rounded-lg"
                      >
                        <Network size={16} />
                        Open graph
                      </Link>
                      <button
                        type="button"
                        onClick={() => deleteCourse(course.id)}
                        className="text-sm text-rose-600 hover:underline px-2 py-2"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-2">
              <GitBranch size={18} className="text-indigo-600" />
              Curriculum version control
            </h2>
            <p className="text-sm text-slate-600 mb-4">
              Snapshot course structures, roll back, or fork alternate learning
              paths for A/B testing (wired to your backend).
            </p>
            <ul className="text-sm space-y-3 border-t border-slate-100 pt-4">
              <li className="flex justify-between">
                <span className="text-slate-700">v1.2 — Spring pilot</span>
                <span className="text-emerald-600 text-xs font-medium">
                  Active
                </span>
              </li>
              <li className="flex justify-between text-slate-500">
                <span>v1.1 — Baseline</span>
                <button
                  type="button"
                  className="text-indigo-600 hover:underline text-xs"
                >
                  Roll back
                </button>
              </li>
              <li className="flex justify-between text-slate-500">
                <span>v1.0 — Initial import</span>
                <span className="text-xs">Archived</span>
              </li>
            </ul>
            <button
              type="button"
              className="mt-4 w-full border border-slate-300 rounded-lg py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Save new version snapshot
            </button>
          </div>

          <div className="rounded-2xl bg-indigo-950 text-indigo-100 p-6 text-sm">
            <p className="font-semibold text-white mb-2">Concept graph nodes</p>
            <p className="text-indigo-200/90 mb-3">
              Video, reading, quiz, coding challenge, and assignment nodes connect
              via prerequisite edges in the graph editor.
            </p>
            <Link
              to="/courses"
              className="text-white font-medium underline underline-offset-2"
            >
              Create a course first →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
