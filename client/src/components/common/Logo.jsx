import { Link } from 'react-router-dom';

export default function Logo({ variant = 'dark', size = 'md', to = '/' }) {
  const sizes = {
    sm: { box: 'h-8 w-8 rounded-lg', text: 'text-base', sub: 'text-[10px]' },
    md: { box: 'h-10 w-10 rounded-xl', text: 'text-lg', sub: 'text-[10px]' },
    lg: { box: 'h-12 w-12 rounded-2xl', text: 'text-xl', sub: 'text-[11px]' },
  };
  const s = sizes[size] || sizes.md;
  const isLight = variant === 'light';

  const content = (
    <div className="inline-flex items-center gap-2.5 group">
      <div
        className={`${s.box} flex items-center justify-center bg-gradient-to-br from-brand-500 to-navy-800 shadow-md ring-1 ring-white/20 transition-transform duration-200 group-hover:scale-105`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5 text-white"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 17h14v-7a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v7Z" />
          <path d="M5 12h14" />
          <circle cx="8" cy="17" r="1.5" fill="currentColor" />
          <circle cx="16" cy="17" r="1.5" fill="currentColor" />
          <path d="M9 6V4h6v2" />
        </svg>
      </div>
      <div className="leading-none">
        <span
          className={`block font-bold tracking-tight ${s.text} ${
            isLight ? 'text-white' : 'text-navy-900'
          }`}
        >
          Swift<span className={isLight ? 'text-skyaccent-400' : 'text-brand-600'}>Route</span>
        </span>
        <span
          className={`block font-semibold uppercase tracking-[0.16em] ${s.sub} ${
            isLight ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          Transit Systems
        </span>
      </div>
    </div>
  );

  if (!to) return content;
  return (
    <Link to={to} className="focus:outline-none">
      {content}
    </Link>
  );
}
