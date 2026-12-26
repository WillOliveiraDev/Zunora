import { Trash2 } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext.tsx';

interface ConfirmDeleteModalProps {
  mode: 'me' | 'everyone' | null;
  deleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDeleteModal({
  mode,
  deleting,
  onConfirm,
  onCancel,
}: ConfirmDeleteModalProps) {
  const { t } = useI18n();

  if (!mode) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-backdrop-enter"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 p-6 space-y-4 shadow-xl animate-modal-enter"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {t.conversation.confirmDeleteTitle}
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {mode === 'everyone'
                ? t.conversation.confirmDeleteEveryoneDesc
                : t.conversation.confirmDeleteMeDesc}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="h-9 px-4 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-700 dark:text-slate-300 disabled:opacity-50 cursor-pointer"
          >
            {t.conversation.cancelButton}
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="h-9 px-4 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
          >
            {t.conversation.confirmDeleteButton}
          </button>
        </div>
      </div>
    </div>
  );
}
