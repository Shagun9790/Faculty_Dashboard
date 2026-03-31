import { Fragment, useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Brain, MessageCircle } from "lucide-react";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

const fallbackHeat = [
  { concept: "Graphs", values: [82, 76, 91, 58, 44, 72] },
];

const fallbackBkt = [
  { step: 0, p: 0.35 },
  { step: 1, p: 0.52 },
  { step: 2, p: 0.61 },
  { step: 3, p: 0.58 },
  { step: 4, p: 0.72 },
  { step: 5, p: 0.78 },
];

function heatColor(v) {
  if (v >= 80) return "bg-emerald-500";
  if (v >= 60) return "bg-amber-400";
  if (v >= 40) return "bg-orange-400";
  return "bg-rose-500";
}

export default function Insights() {
  const [bundle, setBundle] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/insights/");
        setBundle(data);
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  const heatmapData = bundle?.heatmap?.length ? bundle.heatmap : fallbackHeat;
  const students = bundle?.students?.length
    ? bundle.students
    : ["S1", "S2", "S3", "S4", "S5", "S6"];
  const bktSeries = bundle?.bkt_series?.length ? bundle.bkt_series : fallbackBkt;
  const perf = bundle?.performance || {
    quiz_avg: 76,
    assignments: 91,
    unlock_rate: 84,
  };
  const sentiment = bundle?.sentiment || {
    label: "Stable",
    detail: "No confusion spike in the last 24h.",
  };

  const cols = Math.max(students.length, heatmapData[0]?.values?.length || 1);

  return (
    <div className="p-6 lg:p-8 max-w-7xl">
      <PageHeader
        badge="Adaptive analytics"
        title="Student insights"
        subtitle="Data from /api/insights/ (ConceptMastery + demo aggregates)."
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mb-8">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 overflow-x-auto">
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Brain size={20} className="text-indigo-600" />
            Mastery heatmap
          </h2>
          <div className="min-w-[480px]">
            <div
              className="grid gap-1"
              style={{
                gridTemplateColumns: `100px repeat(${cols}, minmax(0,1fr))`,
              }}
            >
              <div />
              {students.slice(0, cols).map((s) => (
                <div
                  key={s}
                  className="text-center text-[10px] font-medium text-slate-500 pb-1 truncate"
                >
                  {s}
                </div>
              ))}
              {heatmapData.map((row) => (
                <Fragment key={row.concept}>
                  <div className="text-xs text-slate-600 flex items-center font-medium">
                    {row.concept}
                  </div>
                  {(row.values || []).slice(0, cols).map((v, j) => (
                    <div
                      key={`${row.concept}-${j}`}
                      className={`h-10 rounded ${heatColor(v)} flex items-center justify-center text-[10px] font-semibold text-white/90`}
                      title={`${v}%`}
                    >
                      {v}%
                    </div>
                  ))}
                </Fragment>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-slate-900 text-slate-100 rounded-2xl p-6">
          <h3 className="font-semibold text-white mb-2">BKT update</h3>
          <div className="rounded-lg bg-slate-950/80 p-3 text-xs font-mono text-emerald-300/90 leading-relaxed mb-4">
            P(L<sub>t</sub>|correct) — see course model for slip/guess.
          </div>
          <div className="h-40 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bktSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="step" stroke="#94a3b8" fontSize={10} />
                <YAxis domain={[0, 1]} stroke="#94a3b8" fontSize={10} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="p"
                  stroke="#818cf8"
                  strokeWidth={2}
                  dot={false}
                  name="P(know)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h2 className="font-semibold text-slate-900 mb-2">Performance</h2>
          <ul className="text-sm space-y-2 text-slate-700">
            <li className="flex justify-between border-b border-slate-100 py-2">
              <span>Quiz avg</span>
              <span className="font-medium text-emerald-600">{perf.quiz_avg}%</span>
            </li>
            <li className="flex justify-between border-b border-slate-100 py-2">
              <span>Assignments</span>
              <span className="font-medium">{perf.assignments}%</span>
            </li>
            <li className="flex justify-between py-2">
              <span>Adaptive unlock rate</span>
              <span className="font-medium">{perf.unlock_rate}%</span>
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h2 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
            <MessageCircle size={20} className="text-indigo-600" />
            Sentiment &amp; confusion
          </h2>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
            <p className="font-medium">{sentiment.label}</p>
            <p className="text-xs mt-1 text-amber-800/80">{sentiment.detail}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
