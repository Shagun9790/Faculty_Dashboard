import { useEffect, useState } from "react";
import {
  UploadCloud,
  Cpu,
  FileSearch,
  Database,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

const CONTENT_TYPES = [
  { value: "video", label: "Video lecture" },
  { value: "pdf", label: "PDF notes" },
  { value: "slides", label: "Slides" },
  { value: "link", label: "External link" },
  { value: "code_lab", label: "Code lab files" },
];

const PIPELINE_STEPS = [
  { id: 1, title: "Ingest", detail: "Upload to Django media / object storage" },
  { id: 2, title: "Queue", detail: "RabbitMQ → Celery worker" },
  { id: 3, title: "Process", detail: "Transcribe, summarize, tag, extract concepts" },
  { id: 4, title: "Index", detail: "Knowledge base + embeddings for RAG" },
];

export default function ContentManager() {
  const [contents, setContents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [form, setForm] = useState({
    title: "",
    type: "video",
    course: "",
    node: "",
    url: "",
    file: null,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get("/content/");
        setContents(Array.isArray(data) ? data : []);
      } catch {
        setContents([]);
      }
      try {
        const { data } = await api.get("/courses/");
        setCourses(Array.isArray(data) ? data : data?.results ?? []);
      } catch {
        setCourses([]);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!form.course) {
      setNodes([]);
      return;
    }
    (async () => {
      try {
        const { data } = await api.get("/nodes/", {
          params: { course_id: form.course },
        });
        const list = Array.isArray(data?.nodes) ? data.nodes : [];
        setNodes(list);
      } catch {
        setNodes([]);
      }
    })();
  }, [form.course]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleFile = (e) => {
    setForm({ ...form, file: e.target.files?.[0] ?? null });
  };

  const handleSubmit = async () => {
    if (!form.title || !form.course || !form.node) {
      alert("Please fill title, course, and graph node.");
      return;
    }
    setSubmitting(true);
    const formData = new FormData();
    formData.append("title", form.title);
    formData.append("content_type", form.type);
    formData.append("course", form.course);
    formData.append("node", form.node);
    if (form.url) formData.append("url", form.url);
    if (form.file) formData.append("file", form.file);

    try {
      await api.post("/content/", formData);
      setForm({
        title: "",
        type: "video",
        course: "",
        node: "",
        url: "",
        file: null,
      });
      setNodes([]);
      const { data } = await api.get("/content/");
      setContents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      alert("Upload failed. Check API endpoint and fields.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl">
      <PageHeader
        badge="Upload & ingestion"
        title="Content Manager"
        subtitle="Upload videos, documents, slides, links, and lab files. Celery workers run transcription, summarization, topic tagging, and concept extraction into your knowledge base."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <UploadCloud className="text-indigo-600" size={20} />
              New content
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                name="title"
                value={form.title}
                placeholder="Title *"
                onChange={handleChange}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2"
              />
              <select
                name="type"
                value={form.type}
                onChange={handleChange}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {CONTENT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <select
                name="course"
                value={form.course}
                onChange={handleChange}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Select course *</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <select
                name="node"
                value={form.node}
                onChange={handleChange}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2"
              >
                <option value="">Select concept node *</option>
                {nodes.length === 0 ? (
                  <option disabled value="">
                    No nodes for this course
                  </option>
                ) : (
                  nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.data?.label ?? n.label}
                    </option>
                  ))
                )}
              </select>
              <input
                name="url"
                value={form.url}
                placeholder="External URL (optional)"
                onChange={handleChange}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2"
              />
              <div className="md:col-span-2">
                <label className="text-xs font-medium text-slate-500 block mb-1">
                  File
                </label>
                <input
                  type="file"
                  onChange={handleFile}
                  className="text-sm w-full file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="mt-4 inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium px-6 py-2.5 rounded-lg"
            >
              {submitting ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                <UploadCloud size={18} />
              )}
              Upload & queue processing
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="font-semibold text-slate-900 mb-3">Library</h2>
            {contents.length === 0 ? (
              <p className="text-slate-500 text-sm">No content items yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {contents.map((c) => (
                  <li key={c.id} className="py-3 flex justify-between gap-4 text-sm">
                    <span className="font-medium text-slate-800">{c.title}</span>
                    <span className="text-slate-500 shrink-0">{c.type || c.content_type}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div>
          <div className="bg-slate-900 text-slate-100 rounded-2xl p-6 sticky top-6">
            <h2 className="font-semibold text-white mb-1 flex items-center gap-2">
              <Cpu size={18} className="text-indigo-400" />
              Processing pipeline
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              Step 2–4 run asynchronously via Celery after upload.
            </p>
            <ol className="space-y-4">
              {PIPELINE_STEPS.map((step, i) => (
                <li key={step.id} className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold">
                    {step.id}
                  </span>
                  <div>
                    <p className="font-medium text-white text-sm">{step.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{step.detail}</p>
                    {i < PIPELINE_STEPS.length - 1 && (
                      <div className="ml-3 mt-2 border-l border-slate-700 pl-4 h-2" />
                    )}
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-6 pt-6 border-t border-slate-700 flex items-start gap-2 text-xs text-slate-400">
              <CheckCircle2 className="text-emerald-400 shrink-0 mt-0.5" size={16} />
              <span>
                Processed artifacts are stored for the AI TA, adaptive BKT updates,
                and search.
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-[10px] text-slate-300">
                <FileSearch size={12} /> Summarize
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-[10px] text-slate-300">
                <Database size={12} /> KB write
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
