import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

interface ToastProps {
  message: string | null;
  type?: 'success' | 'error';
  onDismiss: () => void;
  durationMs?: number;
}

export function Toast({
  message,
  type = 'success',
  onDismiss,
  durationMs = 3400,
}: ToastProps) {
  const [renderedMessage, setRenderedMessage] = useState<string | null>(message);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (message) {
      setRenderedMessage(message);
      setExiting(false);
      const timer = window.setTimeout(() => {
        setExiting(true);
      }, durationMs);
      return () => window.clearTimeout(timer);
    }

    if (renderedMessage) {
      setExiting(true);
    }
  }, [durationMs, message, renderedMessage]);

  useEffect(() => {
    if (!exiting || !renderedMessage) return;
    const cleanup = window.setTimeout(() => {
      setRenderedMessage(null);
      setExiting(false);
      if (message) onDismiss();
    }, 190);
    return () => window.clearTimeout(cleanup);
  }, [exiting, message, onDismiss, renderedMessage]);

  if (!renderedMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm"
    >
      <div
        className={`flex items-center gap-3 px-4 py-3 rounded-xl border bg-white dark:bg-navy-900 shadow-lg shadow-slate-900/10 dark:shadow-black/40 ${
          type === 'success'
            ? 'border-slate-200 dark:border-navy-700'
            : 'border-red-200 dark:border-red-900/60'
        } ${exiting ? 'animate-toast-exit' : 'animate-toast-enter'}`}
      >
        {type === 'success' ? (
          <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
        )}
        <span className="text-sm text-slate-800 dark:text-slate-100 leading-snug">
          {renderedMessage}
        </span>
        <button
          type="button"
          onClick={() => setExiting(true)}
          aria-label="Dismiss"
          className="ml-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
