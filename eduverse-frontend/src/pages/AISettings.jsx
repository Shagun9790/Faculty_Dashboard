import { useEffect, useState } from "react";
import { Bot, BookOpen, Sliders } from "lucide-react";
import PageHeader from "../components/PageHeader";
import api from "../api/client";

const TONES = [
  { id: "formal", label: "Formal", hint: "Precise academic tone" },
  { id: "supportive", label: "Supportive", hint: "Patient, step-by-step" },
  { id: "encouraging", label: "Encouraging", hint: "Positive reinforcement" },
];

export default function AISettings() {
  const [tone, setTone] = useState("supportive");
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/ai-settings/");
        setPrompt(data.system_prompt || "");
        setTone(data.tone || "supportive");
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api.put("/ai-settings/", { system_prompt: prompt, tone });
    } catch (e) {
      console.error(e);
      alert("Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl">
      <PageHeader
        badge="Intelligent assistant"
        title="AI TA Settings"
        subtitle="Configure system prompt and tone; stored per faculty account on the server."
      />

      {loading ? (
        <p className="text-slate-500 text-sm">Loading…</p>
      ) : (
        <div className="space-y-8">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-2">
              <Bot className="text-indigo-600" size={20} />
              System prompt
            </h2>
            <textarea
              className="w-full rounded-xl border border-slate-300 p-4 text-sm min-h-[140px] focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-2">
              <BookOpen className="text-indigo-600" size={20} />
              Knowledge base (RAG)
            </h2>
            <p className="text-sm text-slate-600 mb-4">
              File upload for embeddings can be wired to a Celery task; placeholder UI only.
            </p>
            <input type="file" className="text-sm" disabled />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <Sliders className="text-indigo-600" size={20} />
              Tone
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {TONES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTone(t.id)}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    tone === t.id
                      ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <p className="font-medium text-slate-900">{t.label}</p>
                  <p className="text-xs text-slate-500 mt-1">{t.hint}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="px-6 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save settings"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
