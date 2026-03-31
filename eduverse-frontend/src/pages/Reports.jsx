import { Download } from "lucide-react";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

const REPORTS = [
  { id: "gradebook", name: "Student gradebook", formats: ["csv"] },
  { id: "completion", name: "Course completion statistics", formats: ["csv"] },
  { id: "quiz", name: "Quiz attempt history", formats: ["csv"] },
  { id: "integrity", name: "Assessment integrity", formats: ["csv"] },
  { id: "progress", name: "Student progress analytics", formats: ["csv"] },
];

export default function Reports() {
  const download = async (type, format) => {
    try {
      const res = await api.get("/reports/export/", {
        params: { type, format },
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${type}.${format}`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert("Export failed");
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-5xl">
      <PageHeader
        badge="Exports"
        title="Reports & exports"
        subtitle="CSV exports are generated from submission and course data."
      />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left p-4 font-semibold text-slate-700">Report</th>
              <th className="text-right p-4 font-semibold text-slate-700">Export</th>
            </tr>
          </thead>
          <tbody>
            {REPORTS.map((r) => (
              <tr key={r.id} className="border-b border-slate-100 last:border-0">
                <td className="p-4 font-medium text-slate-900">{r.name}</td>
                <td className="p-4 text-right">
                  {r.formats.map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => download(r.id, fmt)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 ml-2"
                    >
                      <Download size={14} />
                      {fmt.toUpperCase()}
                    </button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
