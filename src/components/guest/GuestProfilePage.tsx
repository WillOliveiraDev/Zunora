import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Camera,
  CheckCircle2,
  HardDrive,
  Heart,
  LogOut,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useI18n } from '../../contexts/I18nContext.tsx';
import { extractSafeAuthErrorCode } from '../../firebase/authDiagnostics.ts';
import { CEFR_LEVELS, CefrLevel, FIELD_LIMITS } from '../../types/user.ts';
import { normalizeLanguageCode, SUPPORTED_LANGUAGES } from '../../utils/languages.ts';
import { readFileAsDataUrl, validateImageFile } from '../../utils/imageProcessing.ts';
import {
  getGuestFavoriteIds,
  getGuestReadingProgressList,
  getGuestVocabulary,
  subscribeGuestData,
} from '../../utils/guestStorage.ts';
import {
  formatUsernameDisplay,
  normalizeUsername,
  validateUsername,
} from '../../utils/username.ts';
import { AvatarCropModal } from '../profile/AvatarCropModal.tsx';
import { Toast } from '../common/Toast.tsx';

const COPY = {
  pt: {
    badge: 'Perfil local de visitante',
    subtitle: 'Salvo apenas neste dispositivo. Não possui e-mail, senha ou sincronização em nuvem.',
    convertTitle: 'Salvar seu perfil e progresso para sempre',
    convertDesc:
      'Crie ou conecte uma conta Google para desbloquear amigos, conversas, sincronização entre dispositivos e link público /@username. Seus dados locais serão transferidos com segurança.',
    convertBtn: 'Criar conta com Google e transferir dados',
    converting: 'Conectando...',
    statsReading: 'em leitura',
    statsCompleted: 'concluídos',
    statsFavs: 'favoritos',
    statsVocab: 'palavras',
    editTitle: 'Editar perfil local',
    avatarLabel: 'Foto de perfil',
    changePhoto: 'Alterar foto',
    removePhoto: 'Remover',
    nameLabel: 'Nome de exibição',
    usernameLabel: 'Nome de usuário local (@username)',
    usernameHint: '3–20 letras minúsculas, números ou _. Ao criar conta, verificaremos disponibilidade.',
    levelLabel: 'Nível de inglês',
    langLabel: 'Idioma das traduções',
    bioLabel: 'Sobre você (opcional)',
    bioPlaceholder: 'Ex.: Aprendendo inglês lendo clássicos todos os dias.',
    saveBtn: 'Salvar alterações locais',
    savedToast: 'Perfil local atualizado neste navegador.',
    errName: 'Digite um nome com pelo menos 2 caracteres.',
    errUsername: 'Use 3–20 letras minúsculas, números ou _ (não apenas _).',
    errFileType: 'Selecione uma imagem JPG, PNG ou WebP.',
    errFileSize: 'A imagem deve ter no máximo 5 MB.',
    exitKeep: 'Voltar ao login (manter dados locais)',
    exitClear: 'Apagar perfil local e sair',
    confirmClearTitle: 'Apagar dados locais?',
    confirmClearDesc:
      'Isso removerá seu perfil local, progresso, favoritos e vocabulário salvos neste navegador.',
    confirmClearCancel: 'Cancelar',
    confirmClearBtn: 'Apagar tudo',
    cropTitle: 'Ajustar foto de perfil',
    cropHint: 'Arraste e use o zoom para enquadrar sua foto.',
    cropSave: 'Usar foto',
    cropSaving: 'Aplicando...',
    cancel: 'Cancelar',
  },
  en: {
    badge: 'Local guest profile',
    subtitle: 'Stored only on this device. No email, password, or cloud sync.',
    convertTitle: 'Save your profile and progress permanently',
    convertDesc:
      'Create or connect a Google account to unlock friends, conversations, cross-device sync, and your public /@username link. Your local data transfers safely.',
    convertBtn: 'Create Google account & transfer data',
    converting: 'Connecting...',
    statsReading: 'in progress',
    statsCompleted: 'completed',
    statsFavs: 'favorites',
    statsVocab: 'words',
    editTitle: 'Edit local profile',
    avatarLabel: 'Profile photo',
    changePhoto: 'Change photo',
    removePhoto: 'Remove',
    nameLabel: 'Display name',
    usernameLabel: 'Local username (@username)',
    usernameHint: '3–20 lowercase letters, numbers, or _. Availability is checked when you convert.',
    levelLabel: 'English level',
    langLabel: 'Translation language',
    bioLabel: 'About you (optional)',
    bioPlaceholder: 'e.g., Learning English by reading classics every day.',
    saveBtn: 'Save local changes',
    savedToast: 'Local profile updated in this browser.',
    errName: 'Enter a name with at least 2 characters.',
    errUsername: 'Use 3–20 lowercase letters, numbers, or _ (not only _).',
    errFileType: 'Select a JPG, PNG, or WebP image.',
    errFileSize: 'Image must be 5 MB or smaller.',
    exitKeep: 'Back to login (keep local data)',
    exitClear: 'Erase local profile & exit',
    confirmClearTitle: 'Erase local data?',
    confirmClearDesc:
      'This removes your local profile, reading progress, favorites, and vocabulary saved in this browser.',
    confirmClearCancel: 'Cancel',
    confirmClearBtn: 'Erase all',
    cropTitle: 'Adjust profile photo',
    cropHint: 'Drag and zoom to frame your photo.',
    cropSave: 'Use photo',
    cropSaving: 'Applying...',
    cancel: 'Cancel',
  },
  es: {
    badge: 'Perfil local de visitante',
    subtitle: 'Guardado solo en este dispositivo. Sin correo, contraseña ni sincronización en la nube.',
    convertTitle: 'Guarda tu perfil y progreso para siempre',
    convertDesc:
      'Crea o conecta una cuenta Google para desbloquear amigos, conversaciones, sincronización y tu enlace público /@username. Tus datos locales se transfieren de forma segura.',
    convertBtn: 'Crear cuenta Google y transferir datos',
    converting: 'Conectando...',
    statsReading: 'en lectura',
    statsCompleted: 'completados',
    statsFavs: 'favoritos',
    statsVocab: 'palabras',
    editTitle: 'Editar perfil local',
    avatarLabel: 'Foto de perfil',
    changePhoto: 'Cambiar foto',
    removePhoto: 'Quitar',
    nameLabel: 'Nombre para mostrar',
    usernameLabel: 'Usuario local (@username)',
    usernameHint: '3–20 letras minúsculas, números o _. Verificaremos disponibilidad al convertir.',
    levelLabel: 'Nivel de inglés',
    langLabel: 'Idioma de traducción',
    bioLabel: 'Sobre ti (opcional)',
    bioPlaceholder: 'Ej.: Aprendiendo inglés leyendo clásicos cada día.',
    saveBtn: 'Guardar cambios locales',
    savedToast: 'Perfil local actualizado en este navegador.',
    errName: 'Escribe un nombre con al menos 2 caracteres.',
    errUsername: 'Usa 3–20 letras minúsculas, números o _ (no solo _).',
    errFileType: 'Selecciona una imagen JPG, PNG o WebP.',
    errFileSize: 'La imagen debe pesar como máximo 5 MB.',
    exitKeep: 'Volver al inicio (conservar datos locales)',
    exitClear: 'Borrar perfil local y salir',
    confirmClearTitle: '¿Borrar datos locales?',
    confirmClearDesc:
      'Esto eliminará tu perfil local, progreso, favoritos y vocabulario guardados en este navegador.',
    confirmClearCancel: 'Cancelar',
    confirmClearBtn: 'Borrar todo',
    cropTitle: 'Ajustar foto de perfil',
    cropHint: 'Arrastra y usa el zoom para encuadrar tu foto.',
    cropSave: 'Usar foto',
    cropSaving: 'Aplicando...',
    cancel: 'Cancelar',
  },
} as const;

export function GuestProfilePage() {
  const {
    guestProfile,
    updateGuestProfile,
    exitGuestMode,
    signInWithGoogle,
    syncNativeLanguagePreference,
  } = useAuth();
  const { t, language } = useI18n();
  const c = COPY[language] ?? COPY.pt;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [displayName, setDisplayName] = useState(guestProfile?.displayName || 'Visitante');
  const [username, setUsername] = useState(guestProfile?.username || '');
  const [avatarDataUrl, setAvatarDataUrl] = useState(guestProfile?.avatarDataUrl || '');
  const [englishLevel, setEnglishLevel] = useState<CefrLevel>(guestProfile?.englishLevel || 'A1');
  const [nativeLanguage, setNativeLanguage] = useState(
    normalizeLanguageCode(guestProfile?.nativeLanguage, language),
  );
  const [bio, setBio] = useState(guestProfile?.bio || '');

  const [cropSource, setCropSource] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [stats, setStats] = useState(() => {
    const prog = getGuestReadingProgressList();
    return {
      reading: prog.filter((p) => !p.completed).length,
      completed: prog.filter((p) => p.completed).length,
      favs: getGuestFavoriteIds().size,
      vocab: getGuestVocabulary().length,
    };
  });

  useEffect(() => {
    return subscribeGuestData(() => {
      const prog = getGuestReadingProgressList();
      setStats({
        reading: prog.filter((p) => !p.completed).length,
        completed: prog.filter((p) => p.completed).length,
        favs: getGuestFavoriteIds().size,
        vocab: getGuestVocabulary().length,
      });
    });
  }, []);

  const initials = (displayName.trim() || 'V')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const status = validateImageFile(file);
    if (status === 'type') {
      setToast({ message: c.errFileType, type: 'error' });
      return;
    }
    if (status === 'size') {
      setToast({ message: c.errFileSize, type: 'error' });
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setCropSource(dataUrl);
    } catch {
      setToast({ message: c.errFileType, type: 'error' });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    if (cleanName.length < FIELD_LIMITS.displayNameMin) {
      setError(c.errName);
      return;
    }
    const cleanUser = normalizeUsername(username);
    if (cleanUser && !validateUsername(cleanUser).valid) {
      setError(c.errUsername);
      return;
    }
    setError(null);
    try {
      updateGuestProfile({
        displayName: cleanName.slice(0, FIELD_LIMITS.displayNameMax),
        username: cleanUser,
        avatarDataUrl,
        englishLevel,
        nativeLanguage,
        bio: bio.trim().slice(0, FIELD_LIMITS.bioMax),
        hasCustomProfile: true,
      });
      await syncNativeLanguagePreference(nativeLanguage);
      setToast({ message: c.savedToast, type: 'success' });
    } catch {
      setToast({ message: t.auth.errorGeneric, type: 'error' });
    }
  };

  const handleConvert = async () => {
    setConverting(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = extractSafeAuthErrorCode(err);
      if (code === 'auth/popup-blocked') {
        setError(`${t.auth.errorPopupBlocked} (${code})`);
      } else if (code === 'auth/unauthorized-domain') {
        setError(`${t.auth.errorUnauthorizedDomain} (${code})`);
      } else if (code === 'auth/network-request-failed') {
        setError(`${t.auth.errorNetwork} (${code})`);
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setError(code !== 'unknown' ? `${t.auth.errorGeneric} (${code})` : t.auth.errorGeneric);
      }
    } finally {
      setConverting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header Summary Card */}
      <section className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          {avatarDataUrl ? (
            <img
              src={avatarDataUrl}
              alt={displayName}
              className="w-20 h-20 rounded-full object-cover border border-slate-200 dark:border-navy-700 shrink-0"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-[#315BDB]/12 dark:bg-[#713CEB]/20 border border-[#426BFF]/25 dark:border-[#9565F5]/30 text-[#315BDB] dark:text-[#C4B5FD] font-display font-bold text-2xl flex items-center justify-center shrink-0">
              {initials}
            </div>
          )}

          <div className="space-y-1.5 min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25">
              <HardDrive className="w-3 h-3" />
              {c.badge}
            </span>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white truncate">
              {displayName}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              {username && (
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {formatUsernameDisplay(username)}
                </span>
              )}
              <span>· {englishLevel}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{c.subtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-200/80 dark:border-navy-700/70">
          <div className="rounded-xl bg-slate-50 dark:bg-[#090D18]/70 px-3 py-2.5 flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-[#315BDB] dark:text-[#9565F5] shrink-0" />
            <div>
              <p className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                {stats.reading}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{c.statsReading}</p>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-[#090D18]/70 px-3 py-2.5 flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <div>
              <p className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                {stats.completed}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{c.statsCompleted}</p>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-[#090D18]/70 px-3 py-2.5 flex items-center gap-2.5">
            <Heart className="w-4 h-4 text-rose-500 shrink-0" />
            <div>
              <p className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                {stats.favs}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{c.statsFavs}</p>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-[#090D18]/70 px-3 py-2.5 flex items-center gap-2.5">
            <Bookmark className="w-4 h-4 text-[#713CEB] dark:text-[#A78BFA] shrink-0" />
            <div>
              <p className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                {stats.vocab}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{c.statsVocab}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Conversion Banner */}
      <section className="rounded-2xl border border-[#426BFF]/30 dark:border-[#9565F5]/30 bg-gradient-to-br from-[#315BDB]/8 via-white to-[#713CEB]/8 dark:from-[#315BDB]/15 dark:via-navy-900 dark:to-[#713CEB]/15 p-5 sm:p-6 space-y-3">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#315BDB] dark:text-[#9565F5] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {c.convertTitle}
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {c.convertDesc}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleConvert()}
          disabled={converting}
          className="zunora-btn-primary h-10 px-5 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.98]"
        >
          <span>{converting ? c.converting : c.convertBtn}</span>
        </button>
        {error && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </section>

      {/* Edit Form */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-5 sm:p-7 space-y-5"
      >
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {c.editTitle}
        </h2>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 hover:bg-slate-100 dark:hover:bg-navy-700 text-xs font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{c.changePhoto}</span>
          </button>
          {avatarDataUrl && (
            <button
              type="button"
              onClick={() => setAvatarDataUrl('')}
              className="h-9 px-3 rounded-lg border border-red-200 dark:border-red-900/50 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{c.removePhoto}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label
              htmlFor="guest-edit-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {c.nameLabel}
            </label>
            <input
              id="guest-edit-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={FIELD_LIMITS.displayNameMax}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-[#090D18] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#426BFF]/40"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="guest-edit-username"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {c.usernameLabel}
            </label>
            <div className="flex items-center h-10 px-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-[#090D18] focus-within:ring-2 focus-within:ring-[#426BFF]/40">
              <span className="text-sm text-slate-400 mr-1">@</span>
              <input
                id="guest-edit-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/^@+/, '').toLowerCase())}
                maxLength={20}
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{c.usernameHint}</p>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="guest-edit-level"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {c.levelLabel}
            </label>
            <select
              id="guest-edit-level"
              value={englishLevel}
              onChange={(e) => setEnglishLevel(e.target.value as CefrLevel)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-[#090D18] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#426BFF]/40"
            >
              {CEFR_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="guest-edit-lang"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {c.langLabel}
            </label>
            <select
              id="guest-edit-lang"
              value={nativeLanguage}
              onChange={(e) => setNativeLanguage(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-[#090D18] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#426BFF]/40"
            >
              {SUPPORTED_LANGUAGES.map((opt) => (
                <option key={opt.bcp47} value={opt.bcp47}>
                  {opt.nativeLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="guest-edit-bio"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            {c.bioLabel}
          </label>
          <textarea
            id="guest-edit-bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={FIELD_LIMITS.bioMax}
            rows={3}
            placeholder={c.bioPlaceholder}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-[#090D18] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#426BFF]/40 resize-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="submit"
            className="zunora-btn-primary h-10 px-5 rounded-xl text-white text-xs font-semibold cursor-pointer active:scale-[0.98]"
          >
            {c.saveBtn}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exitGuestMode(false)}
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-navy-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-navy-800 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{c.exitKeep}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="h-9 px-3 rounded-lg border border-red-200 dark:border-red-900/50 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{c.exitClear}</span>
            </button>
          </div>
        </div>
      </form>

      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setConfirmClearOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-sm w-full rounded-2xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 p-6 space-y-4"
          >
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {c.confirmClearTitle}
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {c.confirmClearDesc}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 dark:border-navy-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                {c.confirmClearCancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmClearOpen(false);
                  exitGuestMode(true);
                }}
                className="h-9 px-4 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold cursor-pointer"
              >
                {c.confirmClearBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      <AvatarCropModal
        sourceDataUrl={cropSource}
        title={c.cropTitle}
        hint={c.cropHint}
        cancelLabel={c.cancel}
        saveLabel={c.cropSave}
        savingLabel={c.cropSaving}
        onCancel={() => setCropSource(null)}
        onConfirm={async (cropped) => {
          setAvatarDataUrl(cropped);
          updateGuestProfile({ avatarDataUrl: cropped, hasCustomProfile: true });
          setCropSource(null);
          setToast({ message: c.savedToast, type: 'success' });
        }}
      />

      <Toast
        message={toast?.message ?? null}
        type={toast?.type ?? 'success'}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
