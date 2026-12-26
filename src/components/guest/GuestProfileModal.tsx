import React, { useRef, useState } from 'react';
import { Camera, HardDrive, Trash2, X } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext.tsx';
import { CEFR_LEVELS, CefrLevel, FIELD_LIMITS } from '../../types/user.ts';
import { normalizeLanguageCode, SUPPORTED_LANGUAGES } from '../../utils/languages.ts';
import { readFileAsDataUrl, validateImageFile } from '../../utils/imageProcessing.ts';
import { normalizeUsername, suggestUsernameFromName, validateUsername } from '../../utils/username.ts';
import { AvatarCropModal } from '../profile/AvatarCropModal.tsx';
import { GuestProfile } from '../../utils/guestStorage.ts';

interface GuestProfileModalProps {
  open: boolean;
  initialProfile?: GuestProfile | null;
  onClose: () => void;
  onSave: (data: {
    displayName: string;
    username: string;
    avatarDataUrl: string;
    englishLevel: CefrLevel;
    nativeLanguage: string;
    hasCustomProfile: true;
  }) => Promise<void> | void;
}

const COPY = {
  pt: {
    title: 'Criar perfil sem login',
    subtitle: 'Salve seu nome, @username e foto apenas neste navegador. Não exige e-mail nem senha.',
    badge: 'Perfil local de visitante',
    avatarLabel: 'Foto de perfil',
    upload: 'Escolher foto',
    remove: 'Remover',
    nameLabel: 'Nome de exibição',
    namePlaceholder: 'Ex.: Mariana Silva',
    usernameLabel: 'Nome de usuário (@username, opcional)',
    usernamePlaceholder: 'ex.: mariana_reads',
    usernameHint: '3 a 20 caracteres: letras minúsculas, números ou _.',
    levelLabel: 'Nível de inglês',
    langLabel: 'Idioma das traduções',
    localNotice: 'Este perfil fica salvo localmente no seu dispositivo e pode ser convertido para uma conta Google quando você quiser.',
    cancel: 'Cancelar',
    submit: 'Continuar como visitante',
    errName: 'Digite um nome com pelo menos 2 caracteres.',
    errUsername: 'Use 3–20 letras minúsculas, números ou _ (não apenas _).',
    errFileType: 'Selecione uma imagem JPG, PNG ou WebP.',
    errFileSize: 'A imagem deve ter no máximo 5 MB.',
    cropTitle: 'Ajustar foto de perfil',
    cropHint: 'Arraste e use o zoom para enquadrar seu rosto.',
    cropSave: 'Usar foto',
    cropSaving: 'Aplicando...',
    creating: 'Criando perfil...',
    errAnonDisabled:
      'O acesso sem login (Anônimo) ainda não está ativado no Firebase Console. Ative em Authentication → Sign-in method → Anônimo.',
    errCreateGeneric: 'Não foi possível criar o perfil agora. Tente novamente.',
  },
  en: {
    title: 'Create local guest profile',
    subtitle: 'Save your display name, @username, and photo only in this browser. No email or password required.',
    badge: 'Local guest profile',
    avatarLabel: 'Profile photo',
    upload: 'Choose photo',
    remove: 'Remove',
    nameLabel: 'Display name',
    namePlaceholder: 'e.g., Alex Morgan',
    usernameLabel: 'Username (@username, optional)',
    usernamePlaceholder: 'e.g., alex_reads',
    usernameHint: '3 to 20 characters: lowercase letters, numbers, or _.',
    levelLabel: 'English level',
    langLabel: 'Translation language',
    localNotice: 'Saved locally on this device. You can convert it into a Google account anytime without losing your progress.',
    cancel: 'Cancel',
    submit: 'Continue as guest',
    errName: 'Please enter a name with at least 2 characters.',
    errUsername: 'Use 3–20 lowercase letters, numbers, or _ (not only _).',
    errFileType: 'Please select a JPG, PNG, or WebP image.',
    errFileSize: 'Image must be 5 MB or smaller.',
    cropTitle: 'Adjust profile photo',
    cropHint: 'Drag and zoom to frame your photo.',
    cropSave: 'Use photo',
    cropSaving: 'Applying...',
    creating: 'Creating profile...',
    errAnonDisabled:
      'Anonymous sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method → Anonymous.',
    errCreateGeneric: 'Could not create your profile right now. Please try again.',
  },
  es: {
    title: 'Crear perfil sin iniciar sesión',
    subtitle: 'Guarda tu nombre, @username y foto solo en este navegador. Sin correo ni contraseña.',
    badge: 'Perfil local de visitante',
    avatarLabel: 'Foto de perfil',
    upload: 'Elegir foto',
    remove: 'Quitar',
    nameLabel: 'Nombre para mostrar',
    namePlaceholder: 'Ej.: Lucía Torres',
    usernameLabel: 'Usuario (@username, opcional)',
    usernamePlaceholder: 'ej.: lucia_reads',
    usernameHint: '3 a 20 caracteres: letras minúsculas, números o _.',
    levelLabel: 'Nivel de inglés',
    langLabel: 'Idioma de traducción',
    localNotice: 'Se guarda localmente en este dispositivo. Podrás convertirlo en una cuenta Google cuando quieras.',
    cancel: 'Cancelar',
    submit: 'Continuar como visitante',
    errName: 'Escribe un nombre con al menos 2 caracteres.',
    errUsername: 'Usa 3–20 letras minúsculas, números o _ (no solo _).',
    errFileType: 'Selecciona una imagen JPG, PNG o WebP.',
    errFileSize: 'La imagen debe pesar como máximo 5 MB.',
    cropTitle: 'Ajustar foto de perfil',
    cropHint: 'Arrastra y usa el zoom para encuadrar tu foto.',
    cropSave: 'Usar foto',
    cropSaving: 'Aplicando...',
    creating: 'Creando perfil...',
    errAnonDisabled:
      'El inicio de sesión anónimo aún no está habilitado en Firebase Console. Actívalo en Authentication → Sign-in method → Anónimo.',
    errCreateGeneric: 'No se pudo crear el perfil ahora. Inténtalo de nuevo.',
  },
} as const;

export function GuestProfileModal({
  open,
  initialProfile,
  onClose,
  onSave,
}: GuestProfileModalProps) {
  const { language } = useI18n();
  const c = COPY[language] ?? COPY.pt;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [displayName, setDisplayName] = useState(
    initialProfile?.hasCustomProfile ? initialProfile.displayName : '',
  );
  const [username, setUsername] = useState(initialProfile?.username || '');
  const [usernameTouched, setUsernameTouched] = useState(Boolean(initialProfile?.username));
  const [avatarDataUrl, setAvatarDataUrl] = useState(initialProfile?.avatarDataUrl || '');
  const [englishLevel, setEnglishLevel] = useState<CefrLevel>(
    initialProfile?.englishLevel || 'A1',
  );
  const [nativeLanguage, setNativeLanguage] = useState(
    normalizeLanguageCode(initialProfile?.nativeLanguage, language),
  );
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const initials = (displayName.trim() || 'V')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const handleNameChange = (val: string) => {
    setDisplayName(val);
    if (!usernameTouched) {
      setUsername(suggestUsernameFromName(val));
    }
    if (error) setError(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const status = validateImageFile(file);
    if (status === 'type') {
      setError(c.errFileType);
      return;
    }
    if (status === 'size') {
      setError(c.errFileSize);
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setError(null);
      setCropSource(dataUrl);
    } catch {
      setError(c.errFileType);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const cleanName = displayName.trim();
    if (cleanName.length < FIELD_LIMITS.displayNameMin) {
      setError(c.errName);
      return;
    }
    const cleanUser = normalizeUsername(username);
    if (cleanUser) {
      const check = validateUsername(cleanUser);
      if (!check.valid) {
        setError(c.errUsername);
        return;
      }
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSave({
        displayName: cleanName.slice(0, FIELD_LIMITS.displayNameMax),
        username: cleanUser,
        avatarDataUrl,
        englishLevel,
        nativeLanguage,
        hasCustomProfile: true,
      });
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
        setError(`${c.errAnonDisabled} (${code})`);
      } else {
        setError(code ? `${c.errCreateGeneric} (${code})` : c.errCreateGeneric);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="guest-profile-modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
        onClick={onClose}
      >
        <form
          onSubmit={handleSubmit}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-[#0F1629] p-5 sm:p-6 shadow-2xl space-y-5 my-auto"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                <HardDrive className="w-3 h-3" />
                {c.badge}
              </span>
              <h2
                id="guest-profile-modal-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                {c.title}
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {c.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={c.cancel}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Avatar picker */}
          <div className="flex items-center gap-4">
            {avatarDataUrl ? (
              <img
                src={avatarDataUrl}
                alt={displayName || c.avatarLabel}
                className="w-16 h-16 rounded-full object-cover border border-slate-200 dark:border-navy-700 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#315BDB]/12 dark:bg-[#713CEB]/20 border border-[#426BFF]/25 dark:border-[#9565F5]/30 text-[#315BDB] dark:text-[#C4B5FD] font-display font-bold text-lg flex items-center justify-center shrink-0">
                {initials}
              </div>
            )}
            <div className="space-y-2 min-w-0">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {c.avatarLabel}
              </p>
              <div className="flex flex-wrap items-center gap-2">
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
                  className="h-8 px-3 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 hover:bg-slate-100 dark:hover:bg-navy-700 text-xs font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{c.upload}</span>
                </button>
                {avatarDataUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarDataUrl('')}
                    className="h-8 px-2.5 rounded-lg border border-red-200 dark:border-red-900/50 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{c.remove}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-3.5">
            <div className="space-y-1">
              <label
                htmlFor="guest-display-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {c.nameLabel}
              </label>
              <input
                id="guest-display-name"
                type="text"
                value={displayName}
                onChange={(e) => handleNameChange(e.target.value)}
                maxLength={FIELD_LIMITS.displayNameMax}
                placeholder={c.namePlaceholder}
                autoFocus
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-[#090D18] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#426BFF]/40"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="guest-username"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {c.usernameLabel}
              </label>
              <div className="flex items-center h-10 px-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-[#090D18] focus-within:ring-2 focus-within:ring-[#426BFF]/40">
                <span className="text-sm text-slate-400 mr-1">@</span>
                <input
                  id="guest-username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsernameTouched(true);
                    setUsername(e.target.value.replace(/^@+/, '').toLowerCase());
                    if (error) setError(null);
                  }}
                  maxLength={20}
                  placeholder={c.usernamePlaceholder}
                  className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{c.usernameHint}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="guest-level"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {c.levelLabel}
                </label>
                <select
                  id="guest-level"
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
                  htmlFor="guest-lang"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {c.langLabel}
                </label>
                <select
                  id="guest-lang"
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
          </div>

          <p className="rounded-xl bg-slate-50 dark:bg-navy-800/70 border border-slate-200/70 dark:border-navy-700/70 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            {c.localNotice}
          </p>

          {error && (
            <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 px-4 rounded-xl border border-slate-200 dark:border-navy-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-navy-800 cursor-pointer disabled:opacity-50"
            >
              {c.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="zunora-btn-primary h-10 px-5 rounded-xl text-white text-xs font-semibold cursor-pointer active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? c.creating : c.submit}
            </button>
          </div>
        </form>
      </div>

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
          setCropSource(null);
        }}
      />
    </>
  );
}
