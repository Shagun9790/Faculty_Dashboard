export default function PageHeader({ title, subtitle, badge }) {
  return (
    <div className="mb-8">
      {badge && (
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1">
          {badge}
        </p>
      )}
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      {subtitle && (
        <p className="text-slate-600 mt-1 text-sm max-w-3xl">{subtitle}</p>
      )}
    </div>
  );
}
