import { useEffect, useState } from "react";
import { Calendar, Video, Users, Link2 } from "lucide-react";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

export default function LiveClassroom() {
  const [sessions, setSessions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [when, setWhen] = useState("");
  const [platform, setPlatform] = useState("zoom");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [s, c] = await Promise.all([
        api.get("/sessions/"),
        api.get("/courses/"),
      ]);
      setSessions(Array.isArray(s.data) ? s.data : []);
      setCourses(Array.isArray(c.data) ? c.data : []);
      if (!courseId && c.data?.length) setCourseId(String(c.data[0].id));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createSession = async () => {
    if (!courseId || !title.trim() || !when) {
      alert("Course, title, and start time required.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/sessions/", {
        course: Number(courseId),
        title,
        starts_at: new Date(when).toISOString(),
        platform,
        meeting_url: "",
        attendance_mode: "Auto",
      });
      setTitle("");
      await load();
    } catch (e) {
      console.error(e);
      alert("Could not create session.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-6xl">
      <PageHeader
        badge="Synchronous teaching"
        title="Live classroom"
        subtitle="Sessions stored in the database; meeting URLs can be filled by Zoom/Meet integrations."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
            <Calendar className="text-indigo-600" size={20} />
            Schedule session
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-500">Course</label>
              <select
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
              >
                <option value="">Select</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Lecture title"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Start</label>
              <input
                type="datetime-local"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="zoom">Zoom</option>
                <option value="meet">Google Meet</option>
              </select>
            </div>
            <button
              type="button"
              onClick={createSession}
              disabled={saving}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-medium px-5 py-2.5 text-sm disabled:opacity-60"
            >
              <Video size={18} />
              {saving ? "Saving…" : "Create meeting & save"}
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">
            Scheduled
          </h2>
          {sessions.length === 0 ? (
            <p className="text-slate-500 text-sm">No sessions yet.</p>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div>
                  <p className="font-semibold text-slate-900">{s.title}</p>
                  <p className="text-sm text-slate-500 mt-1">
                    {s.starts_at ? new Date(s.starts_at).toLocaleString() : ""}
                  </p>
                  <p className="text-xs text-slate-400 mt-2 flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Video size={12} />
                      {s.platform}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users size={12} />
                      {s.attendance_mode || "—"}
                    </span>
                  </p>
                </div>
                {s.meeting_url && (
                  <a
                    href={s.meeting_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600"
                  >
                    <Link2 size={16} />
                    Open link
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
