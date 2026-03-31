import { useEffect, useState } from "react";
import { Shield, QrCode, Link as LinkIcon } from "lucide-react";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

export default function Certificates() {
  const [rows, setRows] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [students, setStudents] = useState([]);
  const [issuing, setIssuing] = useState(false);

  const load = async () => {
    try {
      const [certs, c, stu] = await Promise.all([
        api.get("/certificates/"),
        api.get("/courses/"),
        api.get("/students/"),
      ]);
      setRows(Array.isArray(certs.data) ? certs.data : []);
      setCourses(Array.isArray(c.data) ? c.data : []);
      setStudents(Array.isArray(stu.data) ? stu.data : []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const issue = async () => {
    if (!courseId || !studentId) {
      alert("Select course and student.");
      return;
    }
    setIssuing(true);
    try {
      await api.post("/certificates/", {
        course: Number(courseId),
        student: Number(studentId),
      });
      await load();
    } catch (e) {
      console.error(e);
      alert(
        e.response?.data?.detail ||
          "Issue failed (duplicate certificate or invalid ids)."
      );
    } finally {
      setIssuing(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-6xl">
      <PageHeader
        badge="Blockchain credentials"
        title="Certificates & credentials"
        subtitle="Issued records include mock on-chain hash fields from the API."
      />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8">
        <h3 className="font-semibold text-slate-900 mb-4">Issue certificate</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="text-xs text-slate-500">Course</label>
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
            <label className="text-xs text-slate-500">Student</label>
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            >
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.username} ({s.email})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={issue}
            disabled={issuing}
            className="bg-indigo-600 text-white rounded-lg py-2.5 text-sm font-medium disabled:opacity-60"
          >
            {issuing ? "Issuing…" : "Issue"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
        <div className="lg:col-span-2 bg-gradient-to-br from-slate-900 to-indigo-950 rounded-2xl p-6 text-white">
          <h2 className="font-semibold flex items-center gap-2 mb-3">
            <Shield className="text-indigo-400" size={22} />
            Issuance workflow
          </h2>
          <ol className="space-y-3 text-sm text-slate-300 list-decimal list-inside">
            <li>Student completes course rules in your LMS.</li>
            <li>Backend hashes payload and stores tx reference.</li>
            <li>Verification page compares PDF/QR with stored hash.</li>
          </ol>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col items-center justify-center text-center">
          <QrCode className="text-slate-400 mb-3" size={48} />
          <p className="text-sm font-medium text-slate-900">Verification preview</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center">
          <span className="font-semibold text-slate-900">Issuances</span>
          <span className="text-xs text-slate-500">GET /api/certificates/</span>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="text-left p-3">Student</th>
              <th className="text-left p-3">Course</th>
              <th className="text-left p-3">Tx</th>
              <th className="text-right p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="p-3 font-medium text-slate-900">{r.student_name}</td>
                <td className="p-3">{r.course_title}</td>
                <td className="p-3 font-mono text-xs text-indigo-600 truncate max-w-[180px]">
                  <span className="inline-flex items-center gap-1">
                    <LinkIcon size={12} />
                    {r.blockchain_tx || "—"}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <span
                    className={`text-xs font-medium px-2 py-1 rounded-full ${
                      r.status === "on_chain"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {r.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="p-6 text-slate-500 text-sm">No certificates yet.</p>
        )}
      </div>
    </div>
  );
}
