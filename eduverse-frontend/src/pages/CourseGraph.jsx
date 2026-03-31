import { Link, useParams } from "react-router-dom";
import { ArrowLeft, History } from "lucide-react";
import KnowledgeGraph from "../components/KnowledgeGraph";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

export default function CourseGraph() {
  const { id } = useParams();

  const saveVersion = async () => {
    try {
      const { data } = await api.get(`/courses/${id}/graph/`);
      await api.post(`/courses/${id}/versions/`, {
        name: `snapshot-${new Date().toISOString().slice(0, 16)}`,
        snapshot: data,
      });
      alert("Version snapshot saved.");
    } catch (e) {
      console.error(e);
      alert("Could not save version.");
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1600px]">
      <Link
        to="/courses"
        className="inline-flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 mb-4"
      >
        <ArrowLeft size={16} />
        Back to courses
      </Link>

      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-6">
        <PageHeader
          badge="Concept graph builder"
          title={`Course graph · ID ${id}`}
          subtitle="Drag nodes, then Save graph. Snapshots store curriculum versions."
        />
        <button
          type="button"
          onClick={saveVersion}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 shrink-0"
        >
          <History size={16} />
          Save version snapshot
        </button>
      </div>

      <KnowledgeGraph courseId={id} showSave />
    </div>
  );
}
