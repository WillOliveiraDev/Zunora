import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext.tsx';
import { checkUsernameAvailability } from '../../firebase/profileService.ts';
import { normalizeUsername, USERNAME_MAX, validateUsername } from '../../utils/username.ts';

export type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'self' | 'invalid';

interface UsernameFieldProps {
  id: string;
  value: string;
  currentUid?: string;
  currentUsername?: string;
  onChange: (raw: string) => void;
  onStatusChange?: (status: UsernameStatus) => void;
  required?: boolean;
}

export function UsernameField({
  id,
  value,
  currentUid,
  currentUsername,
  onChange,
  onStatusChange,
  required = false,
}: UsernameFieldProps) {
  const { t } = useI18n();
  const [status, setStatus] = useState<UsernameStatus>('idle');
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  useEffect(() => {
    const normalized = normalizeUsername(value);
    if (!normalized) {
      setStatus('idle');
      setValidationMsg(null);
      onStatusChange?.('idle');
      return;
    }

    const check = validateUsername(normalized);
    if (!check.valid) {
      setStatus('invalid');
      setValidationMsg(
        check.error === 'length'
          ? t.profile.usernameInvalidLength
          : check.error === 'only_underscores'
            ? t.profile.usernameInvalidUnderscores
            : t.profile.usernameInvalidChars,
      );
      onStatusChange?.('invalid');
      return;
    }

    if (currentUsername && normalizeUsername(currentUsername) === check.normalized) {
      setStatus('self');
      setValidationMsg(null);
      onStatusChange?.('self');
      return;
    }

    setStatus('checking');
    setValidationMsg(null);
    onStatusChange?.('checking');

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void checkUsernameAvailability(check.normalized, currentUid).then((res) => {
        if (cancelled) return;
        setStatus(res);
        if (res === 'taken') {
          setValidationMsg(t.profile.usernameTaken);
        } else {
          setValidationMsg(null);
        }
        onStatusChange?.(res);
      });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [currentUid, currentUsername, onStatusChange, t, value]);

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-slate-900 dark:text-slate-200"
      >
        {t.profile.usernameLabel}
      </label>

      <div className="relative">
        <span
          aria-hidden="true"
          className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-400 select-none pointer-events-none"
        >
          @
        </span>
        <input
          id={id}
          type="text"
          required={required}
          maxLength={USERNAME_MAX + 1}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\s+/g, ''))}
          placeholder={t.profile.usernamePlaceholder}
          className={`w-full h-11 pl-8 pr-10 rounded-lg border bg-slate-50 dark:bg-navy-950 font-mono text-sm text-slate-900 dark:text-white placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
            status === 'taken' || status === 'invalid'
              ? 'border-red-400 dark:border-red-600 focus:ring-red-500'
              : status === 'available'
                ? 'border-emerald-400 dark:border-emerald-600 focus:ring-emerald-500'
                : 'border-slate-200 dark:border-navy-700 focus:ring-blue-500'
          }`}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2">
          {status === 'checking' && (
            <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
          )}
          {status === 'available' && (
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          )}
          {(status === 'taken' || status === 'invalid') && (
            <XCircle className="w-4 h-4 text-red-500" />
          )}
        </span>
      </div>

      <p className="text-[11px] leading-relaxed">
        {status === 'checking' && (
          <span className="text-slate-500 dark:text-slate-400">{t.profile.usernameChecking}</span>
        )}
        {status === 'available' && (
          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
            {t.profile.usernameAvailable}
          </span>
        )}
        {(status === 'taken' || status === 'invalid') && validationMsg && (
          <span className="text-red-600 dark:text-red-400">{validationMsg}</span>
        )}
        {(status === 'idle' || status === 'self') && (
          <span className="text-slate-500 dark:text-slate-400">{t.profile.usernameHint}</span>
        )}
      </p>
    </div>
  );
}
