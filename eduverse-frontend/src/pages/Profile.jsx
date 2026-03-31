import { useEffect, useState } from "react";
import { Mail, Building2, Shield } from "lucide-react";
import PageHeader from "../components/PageHeader";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { refreshMe } = useAuth();
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/auth/me/");
        setEmail(data.user?.email || "");
        setDepartment(data.profile?.department || "");
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="p-6 lg:p-8 max-w-2xl">
      <PageHeader
        badge="Account"
        title="Profile"
        subtitle="Loaded from GET /api/auth/me/ (JWT)."
      />

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex gap-3">
            <Shield className="text-slate-500 shrink-0" size={20} />
            <p className="text-xs text-slate-600">
              Profile updates can be extended with PATCH /users/me when you add that
              endpoint.
            </p>
          </div>

          <div className="grid gap-4">
            <div>
              <label className="text-xs font-medium text-slate-500 flex items-center gap-1">
                <Mail size={12} /> Email
              </label>
              <input
                type="email"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                readOnly
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 flex items-center gap-1">
                <Building2 size={12} /> Department
              </label>
              <input
                type="text"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                readOnly
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => refreshMe()}
            className="text-sm text-indigo-600 font-medium"
          >
            Refresh session
          </button>
        </div>
      )}
    </div>
  );
}
