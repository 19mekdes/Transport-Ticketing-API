import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullHeight = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-slate-500 ${
        fullHeight ? 'min-h-[320px]' : 'py-10'
      }`}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
