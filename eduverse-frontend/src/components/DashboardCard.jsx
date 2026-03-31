export default function DashboardCard({
  title,
  value,
  subtitle,
  accent = "indigo",
}) {
  const accents = {
    indigo: "from-indigo-500/20 to-indigo-600/5 border-indigo-500/30 text-indigo-300",
    emerald: "from-emerald-500/20 to-emerald-600/5 border-emerald-500/30 text-emerald-300",
    amber: "from-amber-500/20 to-amber-600/5 border-amber-500/30 text-amber-300",
    rose: "from-rose-500/20 to-rose-600/5 border-rose-500/30 text-rose-300",
    cyan: "from-cyan-500/20 to-cyan-600/5 border-cyan-500/30 text-cyan-300",
  };
  return (
    <div
      className={`rounded-xl border bg-gradient-to-br p-5 shadow-lg backdrop-blur-sm ${accents[accent] || accents.indigo}`}
    >
      <h2 className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {title}
      </h2>
      <p className="mt-2 text-3xl font-bold text-white tabular-nums">{value}</p>
      {subtitle && (
        <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
      )}
    </div>
  );
}
