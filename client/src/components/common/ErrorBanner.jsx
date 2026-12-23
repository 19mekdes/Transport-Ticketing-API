import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button';

export default function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-3.5 text-rose-900">
      <div className="flex items-start sm:items-center gap-3">
        <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5 sm:mt-0" />
        <p className="text-sm font-medium">{message}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="shrink-0">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
}
