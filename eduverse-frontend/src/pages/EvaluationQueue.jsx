import { useEffect, useState } from "react";
import { Filter, Sparkles, Mic } from "lucide-react";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

const RUBRIC = [
  { criterion: "Correctness", max: 40, key: "correctness" },
  { criterion: "Complexity / style", max: 30, key: "style" },
  { criterion: "Test coverage mindset", max: 30, key: "tests" },
];

export default function EvaluationQueue() {
  const [filter, setFilter] = useState("pending");
  const [submissions, setSubmissions] = useState([]);
  const [current, setCurrent] = useState(null);
  const [scores, setScores] = useState({});
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/submissions/", { params: { status: filter } });
      const list = Array.isArray(data) ? data : [];
      setSubmissions(list);
      if (list.length) {
        setCurrent(list[0]);
        setFeedback(list[0].feedback || "");
        setScores(list[0].rubric_scores || {});
      } else {
        setCurrent(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    load();
  }, [filter]);

  const saveGrade = async () => {
    if (!current) return;
    setSaving(true);
    try {
      const total =
        (Number(scores.correctness) || 0) +
        (Number(scores.style) || 0) +
        (Number(scores.tests) || 0);
      await api.patch(`/submissions/${current.id}/`, {
        score: total,
        feedback,
        rubric_scores: scores,
        status: "graded",
      });
      await load();
    } catch (e) {
      console.error(e);
      alert("Could not save grade.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1600px] min-h-screen flex flex-col">
      <PageHeader
        badge="Grading workflow"
        title="Evaluation queue"
        subtitle="Split-view grading backed by live submissions from the API."
      />

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Filter size={16} />
          <span>Status:</span>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <option value="pending">Pending</option>
            <option value="graded">Graded</option>
            <option value="late">Late</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {submissions.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setCurrent(s);
              setFeedback(s.feedback || "");
              setScores(s.rubric_scores || {});
            }}
            className={`text-xs px-3 py-1.5 rounded-full border ${
              current?.id === s.id
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white border-slate-300"
            }`}
          >
            {s.assignment_title || "Assignment"} · {s.student_name}
          </button>
        ))}
      </div>

      {!current ? (
        <p className="text-slate-500">No submissions in this filter.</p>
      ) : (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-0">
          <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
              <p className="text-xs text-slate-500">{current.assignment_title}</p>
              <p className="font-semibold text-slate-900">{current.student_name}</p>
            </div>
            <div className="flex-1 overflow-auto p-4">
              <pre className="text-xs bg-slate-900 text-slate-100 rounded-lg p-4 overflow-x-auto whitespace-pre-wrap font-mono">
                {current.body || "(no text)"}
              </pre>
            </div>
          </section>

          <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 bg-indigo-50 flex items-center gap-2">
              <Sparkles className="text-indigo-600" size={18} />
              <span className="font-semibold text-slate-900">Rubric &amp; feedback</span>
            </div>
            <div className="flex-1 overflow-auto p-4 space-y-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b">
                    <th className="pb-2">Criterion</th>
                    <th className="pb-2">Max</th>
                    <th className="pb-2">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {RUBRIC.map((r) => (
                    <tr key={r.key} className="border-b border-slate-100">
                      <td className="py-2 pr-2">{r.criterion}</td>
                      <td className="py-2">{r.max}</td>
                      <td className="py-2">
                        <input
                          type="number"
                          className="w-16 rounded border border-slate-300 px-2 py-1 text-xs"
                          value={scores[r.key] ?? ""}
                          onChange={(e) =>
                            setScores({ ...scores, [r.key]: e.target.value })
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <textarea
                className="w-full rounded-lg border border-slate-300 p-3 text-sm min-h-[80px]"
                placeholder="Feedback…"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-400"
                  disabled
                >
                  <Mic size={16} />
                  Audio (optional)
                </button>
                <button
                  type="button"
                  onClick={saveGrade}
                  disabled={saving}
                  className="ml-auto rounded-lg bg-indigo-600 text-white px-5 py-2 text-sm font-medium disabled:opacity-60"
                >
                  {saving ? "Saving…" : "Save grade"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
