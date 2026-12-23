const BADGE_STYLES = {
  // Trip statuses
  SCHEDULED: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CANCELLED: 'bg-rose-50 text-rose-700 ring-rose-600/20',

  // Booking statuses
  RESERVED: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  CHECKED_IN: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  EXPIRED: 'bg-slate-100 text-slate-600 ring-slate-400/20',

  // Booking types
  RESERVATION: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  WALK_IN: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',

  // Payment statuses
  PAID: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  REFUNDED: 'bg-purple-50 text-purple-700 ring-purple-600/20',

  // User roles
  ADMIN: 'bg-navy-900 text-white ring-navy-900/20',
  AGENT: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  PASSENGER: 'bg-slate-100 text-slate-700 ring-slate-400/20',

  // Generic booleans
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  INACTIVE: 'bg-slate-100 text-slate-600 ring-slate-400/20',
};

const LABELS = {
  CHECKED_IN: 'Checked In',
  WALK_IN: 'Walk-In',
  RESERVATION: 'Online',
};

export default function Badge({ status, children, className = '' }) {
  const key = String(status || '').toUpperCase();
  const style = BADGE_STYLES[key] || 'bg-slate-100 text-slate-700 ring-slate-300/40';
  const label = children || LABELS[key] || key.replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style} ${className}`}
    >
      {label}
    </span>
  );
}
