export default function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = 'blue',
}) {
  const accents = {
    blue: 'bg-brand-50 text-brand-600',
    navy: 'bg-navy-900 text-white',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    sky: 'bg-sky-50 text-sky-600',
  };

  return (
    <div className="card-surface p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-navy-900">
            {value}
          </p>
          {sublabel && (
            <p className="mt-1 text-xs font-medium text-slate-500">{sublabel}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              accents[accent] || accents.blue
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
