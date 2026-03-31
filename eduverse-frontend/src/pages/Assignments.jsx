import { useEffect, useState } from "react";
import {
  Code2,
  FileUp,
  FileText,
  Terminal,
  Plus,
  Play,
  Shield,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

const TABS = [
  { id: "standard", label: "Standard", icon: FileText, kind: "standard" },
  { id: "file", label: "File upload", icon: FileUp, kind: "file" },
  { id: "essay", label: "Essay", icon: FileText, kind: "essay" },
  { id: "code", label: "Coding lab", icon: Code2, kind: "code" },
];

export default function Assignments() {
  const [tab, setTab] = useState("code");
  const [courses, setCourses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState("Python");
  const [starterCode, setStarterCode] = useState(
    "def bfs(graph, start):\n    # your code\n    pass"
  );
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [c, a] = await Promise.all([
        api.get("/courses/"),
        api.get("/assignments/"),
      ]);
      setCourses(Array.isArray(c.data) ? c.data : []);
      setAssignments(Array.isArray(a.data) ? a.data : []);
      if (!courseId && c.data?.length) {
        setCourseId(String(c.data[0].id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveAssignment = async () => {
    const kind = TABS.find((t) => t.id === tab)?.kind || "standard";
    if (!courseId || !title.trim()) {
      alert("Select a course and enter a title.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/assignments/", {
        course: Number(courseId),
        title,
        kind,
        description,
        language: tab === "code" ? language : "",
        starter_code: tab === "code" ? starterCode : "",
        test_cases: tab === "code" ? [{ stdin: "{}", expected: "[]" }] : [],
        rubric: [],
        is_published: true,
      });
      setTitle("");
      setDescription("");
      await load();
    } catch (e) {
      console.error(e);
      alert("Could not save assignment.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl">
      <PageHeader
        badge="Assessment studio"
        title="Assignments & Labs"
        subtitle="Author assessments and coding labs; items are stored via the REST API and appear in the evaluation queue when students submit."
      />

      <div className="mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="text-xs font-medium text-slate-500 block">Course</label>
          <select
            className="mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm min-w-[220px]"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
          >
            <option value="">Select course</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.id
                ? "bg-indigo-600 text-white shadow"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <t.icon size={16} />
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <input
            className="w-full rounded-lg border border-slate-300 p-2 text-sm mb-3"
            placeholder="Assignment title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className="w-full rounded-lg border border-slate-300 p-3 text-sm min-h-[80px] mb-4"
            placeholder="Instructions…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          {tab === "code" && (
            <>
              <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Terminal size={20} className="text-indigo-600" />
                Coding challenge
              </h2>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-xs font-medium text-slate-500">Language</label>
                  <select
                    className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    <option>Python</option>
                    <option>Java</option>
                    <option>C++</option>
                    <option>JavaScript</option>
                  </select>
                </div>
              </div>
              <label className="text-xs font-medium text-slate-500">Starter template</label>
              <textarea
                className="mt-1 w-full rounded-lg bg-slate-900 text-emerald-400 p-4 text-xs font-mono min-h-[100px] mb-4"
                value={starterCode}
                onChange={(e) => setStarterCode(e.target.value)}
              />
              <div className="flex flex-wrap gap-2 mb-4">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-200 text-slate-600 px-4 py-2 text-sm cursor-not-allowed"
                  disabled
                >
                  <Play size={16} />
                  Dry run (worker)
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-500"
                  disabled
                >
                  <Shield size={16} />
                  Similarity check
                </button>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={saveAssignment}
            disabled={saving}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium px-5 py-2 rounded-lg"
          >
            {saving ? "Saving…" : "Publish assignment"}
          </button>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-semibold text-slate-900 mb-3">Your assignments</h3>
            {assignments.length === 0 ? (
              <p className="text-sm text-slate-500">No assignments yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {assignments.map((a) => (
                  <li key={a.id} className="py-3 flex justify-between gap-2">
                    <span className="font-medium text-slate-800">{a.title}</span>
                    <span className="text-slate-500 shrink-0">{a.kind}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
