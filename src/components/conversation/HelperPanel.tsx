import { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRightLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  GraduationCap,
  Languages,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext.tsx';
import { HelperApiError, requestHelper } from '../../services/helperService.ts';
import {
  CefrLevel,
  HelperAction,
  HelperAlternativesResult,
  HelperContextItem,
  HelperCorrectResult,
  HelperExplainResult,
  HelperLearningResult,
  HelperLevel,
  HelperPreferences,
  HelperPtToEnResult,
  HelperResultPayload,
  HelperSuggestResult,
  HelperTranslateResult,
} from '../../types/user.ts';

interface HelperPanelProps {
  open: boolean;
  onClose: () => void;
  preferences: HelperPreferences;
  onUpdatePreferences: (patch: Partial<HelperPreferences>) => void;
  userCefr: CefrLevel;
  composerDraft: string;
  recentContext: HelperContextItem[];
  seedRequest: { text: string; action: HelperAction; nonce: number } | null;
  onInsertText: (text: string) => void;
}

const TOOL_ORDER: Array<{ id: HelperAction; icon: typeof Languages }> = [
  { id: 'translate', icon: Languages },
  { id: 'explain', icon: BookOpen },
  { id: 'suggest', icon: MessageSquareText },
  { id: 'pt_to_en', icon: ArrowRightLeft },
  { id: 'correct', icon: CheckCircle2 },
  { id: 'alternatives', icon: Shuffle },
];

const LEVEL_ORDER: HelperLevel[] = ['basic', 'intermediate', 'advanced'];

function isLearningResult(
  result: HelperResultPayload,
  learningModeFlag: boolean,
): result is HelperLearningResult {
  return learningModeFlag || ('mode' in result && result.mode === 'learning');
}

export function HelperPanel({
  open,
  onClose,
  preferences,
  onUpdatePreferences,
  userCefr,
  composerDraft,
  recentContext,
  seedRequest,
  onInsertText,
}: HelperPanelProps) {
  const { t, language } = useI18n();
  const [action, setAction] = useState<HelperAction>('translate');
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    action: HelperAction;
    learningMode: boolean;
    data: HelperResultPayload;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Sync message sent from chat menu
  useEffect(() => {
    if (!seedRequest) return;
    setAction(seedRequest.action);
    setInputText(seedRequest.text);
    setResult(null);
    setError(null);
  }, [seedRequest]);

  if (!open) return null;

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((cur) => (cur === key ? null : cur));
      }, 1800);
    } catch {
      // Ignore clipboard permission errors silently
    }
  };

  const handleRun = async () => {
    const clean = inputText.trim();
    if (!clean) {
      setError(t.helper.errors.emptyInput);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await requestHelper({
        action,
        text: clean,
        helperLevel: preferences.level,
        userCefr,
        learningMode: preferences.learningMode,
        uiLanguage: language,
        recentContext,
      });
      setResult({
        action: response.action,
        learningMode: response.learningMode,
        data: response.result,
      });
    } catch (err: unknown) {
      if (err instanceof HelperApiError) {
        if (err.code === 'missing_key') setError(t.helper.errors.missingKey);
        else if (err.code === 'unauthorized') setError(t.helper.errors.unauthorized);
        else if (err.code === 'rate_limited') setError(t.helper.errors.rateLimited);
        else if (err.code === 'quota_exceeded') setError(t.helper.errors.quotaExceeded);
        else setError(err.message || t.helper.errors.generic);
      } else {
        setError(t.helper.errors.generic);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInsert = (text: string) => {
    onInsertText(text);
    // On mobile overlay, return smoothly to the conversation so user sees the draft
    if (window.innerWidth < 1024) {
      onClose();
    }
  };

  const renderActionButtons = (text: string, key: string, allowInsert = true) => (
    <div className="flex items-center gap-2 pt-1.5">
      <button
        type="button"
        onClick={() => void handleCopy(text, key)}
        className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-100 dark:hover:bg-navy-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
      >
        {copiedKey === key ? (
          <>
            <Check className="w-3 h-3 text-emerald-500" />
            <span>{t.helper.copied}</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" />
            <span>{t.helper.copy}</span>
          </>
        )}
      </button>
      {allowInsert && (
        <button
          type="button"
          onClick={() => handleInsert(text)}
          className="h-7 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-[11px] font-medium text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ArrowDownToLine className="w-3 h-3" />
          <span>{t.helper.insert}</span>
        </button>
      )}
    </div>
  );

  const renderResult = () => {
    if (!result) return null;

    if (isLearningResult(result.data, result.learningMode)) {
      const r = result.data;
      return (
        <div className="rounded-xl border border-blue-500/25 bg-blue-50/60 dark:bg-blue-500/8 p-3.5 space-y-3 animate-msg-enter">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-300">
            <GraduationCap className="w-4 h-4 shrink-0" />
            <span>{t.helper.labels.learningTitle}</span>
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.helper.labels.intent}
            </p>
            <p className="text-xs text-slate-800 dark:text-slate-100 leading-relaxed">
              {r.intentSummary}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.helper.labels.tip}
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{r.tip}</p>
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.helper.labels.structure}
            </p>
            <p className="text-xs font-mono bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-700 rounded-lg px-2.5 py-2 text-slate-900 dark:text-slate-100">
              {r.sentenceStructure}
            </p>
          </div>

          {Array.isArray(r.vocabulary) && r.vocabulary.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.helper.labels.vocabulary}
              </p>
              <ul className="space-y-1">
                {r.vocabulary.map((item, idx) => (
                  <li
                    key={`${item.term}-${idx}`}
                    className="text-xs text-slate-700 dark:text-slate-200 flex gap-1.5"
                  >
                    <span className="font-semibold text-blue-700 dark:text-blue-300 shrink-0">
                      {item.term}:
                    </span>
                    <span>{item.meaning}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {r.optionalExample && r.optionalExample.trim().length > 0 && (
            <div className="space-y-1 pt-1 border-t border-blue-200/60 dark:border-blue-500/20">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.helper.labels.optionalExample}
              </p>
              <p className="text-xs text-slate-800 dark:text-slate-100 italic leading-relaxed">
                {r.optionalExample}
              </p>
            </div>
          )}
        </div>
      );
    }

    switch (result.action) {
      case 'translate': {
        const r = result.data as HelperTranslateResult;
        return (
          <div className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950 p-3.5 space-y-3 animate-msg-enter">
            <div className="space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.helper.labels.translation}
              </p>
              <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                {r.translation}
              </p>
              {renderActionButtons(r.translation, 'translate', false)}
            </div>

            {r.contextMeaning && (
              <div className="space-y-1 pt-2 border-t border-slate-200/70 dark:border-navy-800">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.helper.labels.contextMeaning}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {r.contextMeaning}
                </p>
              </div>
            )}

            {Array.isArray(r.notes) && r.notes.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-navy-800">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.helper.labels.notes}
                </p>
                <div className="space-y-2">
                  {r.notes.map((n, idx) => (
                    <div
                      key={`${n.expression}-${idx}`}
                      className="rounded-lg bg-white dark:bg-navy-900 border border-slate-200/70 dark:border-navy-800 px-2.5 py-2"
                    >
                      <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {n.expression}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                        {n.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'explain': {
        const r = result.data as HelperExplainResult;
        return (
          <div className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950 p-3.5 space-y-3 animate-msg-enter">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">{r.target}</p>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-navy-800 text-slate-700 dark:text-slate-300 shrink-0">
                {r.register}
              </span>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.helper.labels.meaning}
              </p>
              <p className="text-xs text-slate-800 dark:text-slate-100 leading-relaxed">
                {r.meaning}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.helper.labels.usageContext}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {r.context}
              </p>
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-200/70 dark:border-navy-800">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.helper.labels.example}
              </p>
              <p className="text-xs font-medium text-slate-900 dark:text-white leading-relaxed">
                {r.example}
              </p>
              {renderActionButtons(r.example, 'explain-example')}
            </div>
          </div>
        );
      }

      case 'suggest': {
        const r = result.data as HelperSuggestResult;
        const list = Array.isArray(r.suggestions) ? r.suggestions.slice(0, 3) : [];
        return (
          <div className="space-y-2.5 animate-msg-enter">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.helper.labels.suggestionsTitle}
            </p>
            {list.map((item, idx) => (
              <div
                key={`sug-${idx}`}
                className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                    {item.tone}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                  {item.text}
                </p>
                {item.note && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {item.note}
                  </p>
                )}
                {renderActionButtons(item.text, `sug-${idx}`)}
              </div>
            ))}
          </div>
        );
      }

      case 'pt_to_en': {
        const r = result.data as HelperPtToEnResult;
        return (
          <div className="space-y-2.5 animate-msg-enter">
            <div className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950 p-3.5 space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.helper.labels.englishVersion}
              </p>
              <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                {r.english}
              </p>
              {r.note && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {r.note}
                </p>
              )}
              {renderActionButtons(r.english, 'pt-main')}
            </div>

            {r.alternative && r.alternative.trim().length > 0 && (
              <div className="rounded-xl border border-slate-200/80 dark:border-navy-800 bg-white dark:bg-navy-900 p-3 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.helper.labels.alternativeVersion}
                </p>
                <p className="text-xs font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                  {r.alternative}
                </p>
                {renderActionButtons(r.alternative, 'pt-alt')}
              </div>
            )}
          </div>
        );
      }

      case 'correct': {
        const r = result.data as HelperCorrectResult;
        return (
          <div className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950 p-3.5 space-y-3 animate-msg-enter">
            {r.isCorrect && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t.helper.labels.alreadyCorrect}</span>
              </div>
            )}

            <div className="space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.helper.labels.original}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {r.original}
              </p>
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-200/70 dark:border-navy-800">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.helper.labels.corrected}
              </p>
              <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                {r.corrected}
              </p>
              {renderActionButtons(r.corrected, 'corr-main')}
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-200/70 dark:border-navy-800">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.helper.labels.explanation}
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {r.explanation}
              </p>
            </div>

            {r.moreNatural && r.moreNatural.trim().length > 0 && r.moreNatural !== r.corrected && (
              <div className="space-y-1 pt-2 border-t border-slate-200/70 dark:border-navy-800">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  {t.helper.labels.moreNatural}
                </p>
                <p className="text-xs font-medium text-slate-900 dark:text-white leading-relaxed">
                  {r.moreNatural}
                </p>
                {renderActionButtons(r.moreNatural, 'corr-natural')}
              </div>
            )}
          </div>
        );
      }

      case 'alternatives': {
        const r = result.data as HelperAlternativesResult;
        const list = Array.isArray(r.alternatives) ? r.alternatives : [];
        return (
          <div className="space-y-2.5 animate-msg-enter">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.helper.labels.alternativesTitle}
            </p>
            {list.map((item, idx) => (
              <div
                key={`alt-${idx}`}
                className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950 p-3 space-y-1"
              >
                <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                  {item.phrase}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {item.whenToUse}
                </p>
                {renderActionButtons(item.phrase, `alt-${idx}`)}
              </div>
            ))}
          </div>
        );
      }
    }
  };

  return (
    <aside
      className="fixed inset-0 z-[60] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] lg:pt-0 lg:pb-0 lg:absolute lg:inset-y-0 lg:right-0 lg:left-auto lg:z-30 lg:w-[340px] xl:w-[380px] lg:border-l lg:shadow-2xl border-slate-200/80 dark:border-navy-700/80 bg-white dark:bg-[#0C1222] flex flex-col shrink-0 min-h-0 animate-page-enter"
      aria-label={t.helper.title}
    >
      {/* Header */}
      <div className="h-16 px-4 border-b border-slate-200/80 dark:border-navy-700/80 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#315BDB]/14 to-[#713CEB]/18 dark:from-[#426BFF]/20 dark:to-[#713CEB]/25 flex items-center justify-center text-[#315BDB] dark:text-[#9565F5] shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white leading-tight">
              {t.helper.title}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {t.helper.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={preferences.enabled}
            aria-label={t.helper.enabledLabel}
            onClick={() => onUpdatePreferences({ enabled: !preferences.enabled })}
            className={`relative w-9 h-5 rounded-full transition-colors cursor-pointer shrink-0 ${
              preferences.enabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-navy-700'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                preferences.enabled ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.helper.closeLabel}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      {!preferences.enabled ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-navy-800 flex items-center justify-center text-slate-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="space-y-1 max-w-[240px]">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.helper.disabledTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.helper.disabledDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdatePreferences({ enabled: true })}
            className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors cursor-pointer"
          >
            {t.helper.enableButton}
          </button>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4 min-h-0">
          {/* Help Level & Learning Mode Controls */}
          <div className="space-y-2.5 pb-3 border-b border-slate-100 dark:border-navy-800">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t.helper.levelLabel}
              </span>
              <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400">
                CEFR {userCefr}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-navy-950">
              {LEVEL_ORDER.map((lvl) => {
                const active = preferences.level === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdatePreferences({ level: lvl })}
                    className={`h-7 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-navy-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {t.helper.levels[lvl]}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onUpdatePreferences({ learningMode: !preferences.learningMode })}
              className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                preferences.learningMode
                  ? 'border-blue-500/40 bg-blue-50/70 dark:bg-blue-500/10'
                  : 'border-slate-200 dark:border-navy-700/80 hover:bg-slate-50 dark:hover:bg-navy-850'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <GraduationCap
                  className={`w-4 h-4 shrink-0 ${
                    preferences.learningMode
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-900 dark:text-white leading-tight">
                    {t.helper.learningModeLabel}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                    {t.helper.learningModeHint}
                  </p>
                </div>
              </div>
              <span
                className={`relative w-8 h-4.5 rounded-full transition-colors shrink-0 ${
                  preferences.learningMode ? 'bg-blue-600' : 'bg-slate-300 dark:bg-navy-700'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                    preferences.learningMode ? 'translate-x-3.5' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          </div>

          {/* 6 Tools Grid */}
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              {TOOL_ORDER.map(({ id, icon: Icon }) => {
                const active = action === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setAction(id);
                      setError(null);
                      setResult(null);
                    }}
                    className={`px-2 py-2 rounded-xl border text-center flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-500 bg-blue-600/8 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-navy-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-navy-850'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[11px] font-medium leading-tight">
                      {t.helper.tools[id]}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.helper.actionHints[action]}
            </p>
          </div>

          {/* Input Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="helper-input"
                className="text-[11px] font-medium text-slate-600 dark:text-slate-300"
              >
                {t.helper.inputLabel}
              </label>
              <div className="flex items-center gap-2">
                {composerDraft.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setInputText(composerDraft.trim());
                      setError(null);
                    }}
                    className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {t.helper.useComposerText}
                  </button>
                )}
                {inputText.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setInputText('');
                      setResult(null);
                      setError(null);
                    }}
                    className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {t.helper.clear}
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="helper-input"
              rows={3}
              maxLength={1500}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void handleRun();
                }
              }}
              placeholder={t.helper.placeholders[action]}
              className="w-full rounded-xl px-3 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 focus:border-blue-500 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none resize-none leading-relaxed transition-colors"
            />

            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 leading-tight">
                {t.helper.contextBadge}
              </span>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleRun()}
                className="h-8 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t.helper.runButton}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t.helper.runButton}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="rounded-xl border border-slate-200/80 dark:border-navy-800 bg-slate-50/70 dark:bg-navy-950 p-4 flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 text-blue-500 animate-spin shrink-0" />
              <span>{t.helper.loading}</span>
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/30 p-3 space-y-2">
              <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">{error}</p>
              <button
                type="button"
                onClick={() => void handleRun()}
                className="h-7 px-2.5 rounded-lg border border-red-200 dark:border-red-800 text-[11px] font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t.helper.retry}</span>
              </button>
            </div>
          )}

          {/* Structured AI Result */}
          {!loading && !error && renderResult()}
        </div>
      )}

      {/* Discrete Encouragement Reminder */}
      {preferences.enabled && (
        <div className="px-4 py-3 border-t border-slate-100 dark:border-navy-800 bg-slate-50/60 dark:bg-navy-950/60 shrink-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:pb-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            {t.helper.encouragement}
          </p>
        </div>
      )}
    </aside>
  );
}
