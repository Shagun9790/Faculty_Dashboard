import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Upload,
  PenSquare,
  ClipboardList,
  Megaphone,
  Activity,
  AlertTriangle,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import DashboardCard from "../components/DashboardCard";
import api from "../api/client";

const defaultTrend = [
  { day: "Mon", sessions: 120, engagement: 78 },
  { day: "Tue", sessions: 156, engagement: 82 },
  { day: "Wed", sessions: 142, engagement: 75 },
  { day: "Thu", sessions: 189, engagement: 88 },
  { day: "Fri", sessions: 165, engagement: 80 },
  { day: "Sat", sessions: 98, engagement: 72 },
  { day: "Sun", sessions: 76, engagement: 68 },
];

const defaultQuiz = [
  { name: "W1", rate: 72 },
  { name: "W2", rate: 68 },
  { name: "W3", rate: 81 },
  { name: "W4", rate: 76 },
  { name: "W5", rate: 84 },
];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [announceOpen, setAnnounceOpen] = useState(false);
  const [announceTitle, setAnnounceTitle] = useState("Course update");
  const [announceBody, setAnnounceBody] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [s, a] = await Promise.all([
          api.get("/dashboard/stats/"),
          api.get("/activity/"),
        ]);
        if (!cancelled) {
          setStats(s.data);
          setActivity(Array.isArray(a.data) ? a.data : []);
        }
      } catch (e) {
        console.error(e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const trend = stats?.activity_trend || defaultTrend;
  const quiz = stats?.quiz_performance || defaultQuiz;

  const sendAnnouncement = async () => {
    setSending(true);
    try {
      await api.post("/announcements/quick/", {
        title: announceTitle,
        body: announceBody,
      });
      setAnnounceOpen(false);
      setAnnounceBody("");
      const { data } = await api.get("/activity/");
      setActivity(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      alert("Could not send announcement.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">
      <div className="max-w-[1600px] mx-auto p-6 lg:p-8">
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-indigo-400 text-xs font-semibold uppercase tracking-widest">
              Command Center
            </p>
            <h1 className="text-3xl font-bold mt-1">Faculty Dashboard</h1>
            <p className="text-slate-400 mt-2 text-sm max-w-xl">
              Real-time course activity, adaptive signals, and quick actions for
              your teaching workflow.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 text-emerald-400 px-3 py-1 border border-emerald-500/20">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Live analytics
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-8">
          <DashboardCard
            title="Total Students Enrolled"
            value={stats ? String(stats.total_students) : "—"}
            subtitle="Across your courses"
            accent="indigo"
          />
          <DashboardCard
            title="Active Courses"
            value={stats ? String(stats.active_courses) : "—"}
            subtitle="Visible to you"
            accent="emerald"
          />
          <DashboardCard
            title="Pending Evaluations"
            value={stats ? String(stats.pending_evaluations) : "—"}
            subtitle="In grading queue"
            accent="amber"
          />
          <DashboardCard
            title="Struggling Students"
            value={stats ? String(stats.struggling_students) : "—"}
            subtitle="Flagged by adaptive rules"
            accent="rose"
          />
          <DashboardCard
            title="Confusion Index"
            value={stats ? `${stats.confusion_index}%` : "—"}
            subtitle="Derived from mastery / forum signals"
            accent="cyan"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">
          <div className="xl:col-span-2 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg flex items-center gap-2">
                <Activity size={20} className="text-indigo-400" />
                Engagement &amp; sessions
              </h2>
              <span className="text-xs text-slate-500">Last 7 days</span>
            </div>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend}>
                  <defs>
                    <linearGradient id="colorSessions" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#818cf8" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      border: "1px solid #475569",
                      borderRadius: "8px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sessions"
                    stroke="#818cf8"
                    fillOpacity={1}
                    fill="url(#colorSessions)"
                    name="Sessions"
                  />
                  <Area
                    type="monotone"
                    dataKey="engagement"
                    stroke="#34d399"
                    fill="none"
                    name="Engagement %"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-6 shadow-xl">
            <h2 className="font-semibold text-lg mb-4">Quiz success rate</h2>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={quiz}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      border: "1px solid #475569",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar dataKey="rate" fill="#6366f1" radius={[4, 4, 0, 0]} name="%" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Aggregated from student attempt logs (Celery analytics workers).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6">
            <h2 className="font-semibold flex items-center gap-2 text-amber-200 mb-4">
              <AlertTriangle size={20} />
              Adaptive signals
            </h2>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex justify-between border-b border-white/5 pb-2">
                <span>Pending evaluations</span>
                <span className="text-emerald-400">
                  {stats ? stats.pending_evaluations : "—"}
                </span>
              </li>
              <li className="flex justify-between border-b border-white/5 pb-2">
                <span>Confusion index</span>
                <span className="text-slate-400">
                  {stats ? `${stats.confusion_index}%` : "—"}
                </span>
              </li>
              <li className="flex justify-between">
                <span>Active courses</span>
                <span className="text-indigo-400">
                  {stats ? stats.active_courses : "—"}
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-6">
            <h2 className="font-semibold mb-4">Recent activity</h2>
            <ul className="space-y-4 max-h-80 overflow-y-auto">
              {(activity.length ? activity : []).map((item) => (
                <li
                  key={item.id}
                  className="flex gap-3 text-sm border-b border-white/5 last:border-0 pb-3 last:pb-0"
                >
                  <span className="mt-0.5 h-8 w-8 shrink-0 rounded-lg flex items-center justify-center bg-slate-700/50 text-slate-400">
                    <Activity size={16} />
                  </span>
                  <div>
                    <p className="text-slate-200">{item.message}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.action} ·{" "}
                      {item.created_at
                        ? new Date(item.created_at).toLocaleString()
                        : ""}
                    </p>
                  </div>
                </li>
              ))}
              {!activity.length && (
                <li className="text-slate-500 text-sm">No activity yet.</li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8">
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-4">
            Quick actions
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/content"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-3 text-sm font-medium shadow-lg transition-colors"
            >
              <Upload size={18} />
              Upload lecture
            </Link>
            <Link
              to="/assignments"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 px-4 py-3 text-sm font-medium transition-colors"
            >
              <PenSquare size={18} />
              Create quiz
            </Link>
            <Link
              to="/assignments"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 px-4 py-3 text-sm font-medium transition-colors"
            >
              <ClipboardList size={18} />
              Create assignment
            </Link>
            <button
              type="button"
              onClick={() => setAnnounceOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 px-4 py-3 text-sm font-medium transition-colors"
            >
              <Megaphone size={18} />
              Send announcement
            </button>
          </div>
        </div>

        {announceOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="bg-slate-900 border border-slate-600 rounded-xl p-6 max-w-md w-full text-white">
              <h3 className="font-semibold text-lg mb-3">New announcement</h3>
              <input
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm mb-3"
                value={announceTitle}
                onChange={(e) => setAnnounceTitle(e.target.value)}
                placeholder="Title"
              />
              <textarea
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm min-h-[100px]"
                value={announceBody}
                onChange={(e) => setAnnounceBody(e.target.value)}
                placeholder="Message to students…"
              />
              <div className="flex justify-end gap-2 mt-4">
                <button
                  type="button"
                  className="px-4 py-2 text-sm text-slate-300"
                  onClick={() => setAnnounceOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={sending}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-sm font-medium disabled:opacity-60"
                  onClick={sendAnnouncement}
                >
                  {sending ? "Sending…" : "Send"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
