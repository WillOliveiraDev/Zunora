import React, { useRef, useState } from 'react';
import { Camera, Check } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useI18n } from '../contexts/I18nContext.tsx';
import {
  claimOrChangeUsername,
  uploadCustomAvatar,
} from '../firebase/profileService.ts';
import {
  CEFR_LEVELS,
  CefrLevel,
  COUNTRIES,
  FIELD_LIMITS,
  SUGGESTED_INTERESTS,
} from '../types/user.ts';
import { getCountryFlag } from '../utils/countries.ts';
import { normalizeLanguageCode, SUPPORTED_LANGUAGES } from '../utils/languages.ts';
import { readFileAsDataUrl, validateImageFile } from '../utils/imageProcessing.ts';
import { normalizeUsername, suggestUsernameFromName, validateUsername } from '../utils/username.ts';
import { ZunoraLogo } from '../components/brand/ZunoraLogo.tsx';
import { UserAvatar } from '../components/common/UserAvatar.tsx';
import { AvatarCropModal } from '../components/profile/AvatarCropModal.tsx';
import { UsernameField, UsernameStatus } from '../components/profile/UsernameField.tsx';

export function OnboardingPage() {
  const { profile, user, saveProfile, applyAvatarUpdate, applyUsernameUpdate } = useAuth();
  const { t, language } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [displayName, setDisplayName] = useState(
    profile?.displayName || user?.displayName || '',
  );
  const [username, setUsername] = useState(
    profile?.username || suggestUsernameFromName(profile?.displayName || user?.displayName || ''),
  );
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');
  const [country, setCountry] = useState(profile?.country || '');
  const [nativeLanguage, setNativeLanguage] = useState(() =>
    normalizeLanguageCode(profile?.nativeLanguage, language),
  );
  const [englishLevel, setEnglishLevel] = useState<CefrLevel>(
    profile?.englishLevel || 'A1',
  );
  const [interests, setInterests] = useState<string[]>(profile?.interests || []);
  const [bio, setBio] = useState(profile?.bio || '');
  const [learningGoals, setLearningGoals] = useState(profile?.learningGoals || '');
  const [patientConversations, setPatientConversations] = useState(
    profile?.patientConversations ?? true,
  );
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const status = validateImageFile(file);
    if (status === 'type') {
      setError(t.profile.photoErrorType);
      return;
    }
    if (status === 'size') {
      setError(t.profile.photoErrorSize);
      return;
    }
    setError(null);
    const dataUrl = await readFileAsDataUrl(file);
    setCropSource(dataUrl);
  };

  const handleConfirmCrop = async (croppedDataUrl: string) => {
    if (!user) return;
    try {
      const version = await uploadCustomAvatar(user.uid, croppedDataUrl);
      applyAvatarUpdate(true, version);
      setCropSource(null);
    } catch {
      setError(t.profile.photoErrorSave);
    }
  };

  const toggleInterest = (topic: string) => {
    setInterests((prev) => {
      if (prev.includes(topic)) return prev.filter((item) => item !== topic);
      if (prev.length >= FIELD_LIMITS.interestsMaxCount) return prev;
      return [...prev, topic];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (displayName.trim().length < FIELD_LIMITS.displayNameMin) {
      setError(t.onboarding.errorDisplayName);
      return;
    }

    const uCheck = validateUsername(username);
    if (!uCheck.valid) {
      setError(
        uCheck.error === 'length'
          ? t.profile.usernameInvalidLength
          : uCheck.error === 'only_underscores'
            ? t.profile.usernameInvalidUnderscores
            : t.profile.usernameInvalidChars,
      );
      return;
    }
    if (usernameStatus === 'taken') {
      setError(t.profile.usernameTaken);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const normalized = normalizeUsername(username);
      if (normalized !== profile?.usernameLower) {
        const claimed = await claimOrChangeUsername(user.uid, normalized);
        applyUsernameUpdate(claimed.usernameLower);
      }

      await saveProfile(
        {
          displayName,
          photoURL: profile?.photoURL || user?.photoURL || '',
          country,
          nativeLanguage,
          englishLevel,
          interests,
          bio,
          learningGoals,
          patientConversations,
          availability: 'open',
        },
        true,
      );
    } catch (err) {
      if (err instanceof Error && err.message === 'username_taken') {
        setError(t.profile.usernameTaken);
      } else {
        setError(t.profile.saveError);
      }
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090D18] text-slate-900 dark:text-[#F5F6FA] py-8 sm:py-14 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto animate-page-enter">
        <div className="flex items-center mb-8">
          <ZunoraLogo size="sm" />
        </div>

        <div className="mb-8 space-y-2">
          <p className="text-xs font-medium text-[#315BDB] dark:text-[#9565F5]">
            {t.onboarding.stepOf}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.onboarding.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.onboarding.subtitle}
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => void handleFilePick(e)}
          className="sr-only"
          aria-label={t.profile.changePhoto}
        />

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-2xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 p-6 sm:p-8 space-y-6"
        >
          {/* Optional Photo Upload during Onboarding */}
          <div className="flex items-center gap-4 pb-5 border-b border-slate-100 dark:border-navy-800">
            <UserAvatar
              name={displayName || 'Learner'}
              userId={user?.uid}
              photoURL={profile?.photoURL || user?.photoURL || ''}
              hasCustomAvatar={profile?.hasCustomAvatar}
              avatarUpdatedAt={profile?.avatarUpdatedAt}
              size="lg"
            />
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3.5 rounded-lg bg-blue-600/10 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-blue-600/15"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{t.profile.changePhoto}</span>
              </button>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.profile.photoHint}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="onb-name"
                className="block text-sm font-medium text-slate-900 dark:text-slate-200"
              >
                {t.onboarding.displayNameLabel}
              </label>
              <input
                id="onb-name"
                type="text"
                required
                maxLength={FIELD_LIMITS.displayNameMax}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t.onboarding.displayNamePlaceholder}
                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <UsernameField
              id="onb-username"
              value={username}
              currentUid={user?.uid}
              currentUsername={profile?.username}
              onChange={setUsername}
              onStatusChange={setUsernameStatus}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="onb-country"
                className="block text-sm font-medium text-slate-900 dark:text-slate-200"
              >
                {t.onboarding.countryLabel}
              </label>
              <select
                id="onb-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t.onboarding.selectOption}</option>
                {COUNTRIES.map((item) => (
                  <option key={item} value={item}>
                    {getCountryFlag(item)} {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="onb-native"
                className="block text-sm font-medium text-slate-900 dark:text-slate-200"
              >
                {t.onboarding.nativeLanguageLabel}
              </label>
              <select
                id="onb-native"
                value={nativeLanguage}
                onChange={(e) => setNativeLanguage(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 [color-scheme:light] dark:[color-scheme:dark]"
              >
                {SUPPORTED_LANGUAGES.map((item) => (
                  <option
                    key={item.bcp47}
                    value={item.bcp47}
                    className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100"
                  >
                    {item.nativeLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-slate-900 dark:text-slate-200">
              {t.onboarding.englishLevelLabel}
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {CEFR_LEVELS.map((level) => {
                const selected = englishLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setEnglishLevel(level)}
                    className={`h-11 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-600 dark:border-blue-500 bg-blue-600/10 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <span className="font-mono text-xs font-medium">{level}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {englishLevel} — {t.levels[englishLevel]}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-slate-900 dark:text-slate-200">
                {t.onboarding.interestsLabel}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {interests.length}/{FIELD_LIMITS.interestsMaxCount}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_INTERESTS.map((topic) => {
                const active = interests.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => toggleInterest(topic)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? 'border-blue-600 dark:border-blue-500 bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-navy-700 bg-transparent text-slate-700 dark:text-slate-300 hover:border-blue-400 dark:hover:border-blue-500/60'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{topic}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="onb-bio"
              className="block text-sm font-medium text-slate-900 dark:text-slate-200"
            >
              {t.onboarding.bioLabel}
            </label>
            <textarea
              id="onb-bio"
              rows={3}
              maxLength={FIELD_LIMITS.bioMax}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={t.onboarding.bioPlaceholder}
              className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="onb-goals"
              className="block text-sm font-medium text-slate-900 dark:text-slate-200"
            >
              {t.onboarding.goalsLabel}
            </label>
            <input
              id="onb-goals"
              type="text"
              maxLength={FIELD_LIMITS.learningGoalsMax}
              value={learningGoals}
              onChange={(e) => setLearningGoals(e.target.value)}
              placeholder={t.onboarding.goalsPlaceholder}
              className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950/60 cursor-pointer">
            <input
              type="checkbox"
              checked={patientConversations}
              onChange={(e) => setPatientConversations(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-blue-600 rounded"
            />
            <span className="space-y-0.5">
              <span className="block text-sm font-medium text-slate-900 dark:text-white">
                {t.onboarding.patientLabel}
              </span>
              <span className="block text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.onboarding.patientDesc}
              </span>
            </span>
          </label>

          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="zunora-btn-primary w-full h-12 rounded-xl active:scale-[0.99] disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
          >
            {saving ? t.onboarding.saving : t.onboarding.completeButton}
          </button>
        </form>
      </div>

      <AvatarCropModal
        sourceDataUrl={cropSource}
        title={t.profile.cropTitle}
        hint={t.profile.cropHint}
        cancelLabel={t.profile.cropCancel}
        saveLabel={t.profile.cropSave}
        savingLabel={t.profile.cropSaving}
        onCancel={() => setCropSource(null)}
        onConfirm={handleConfirmCrop}
      />
    </div>
  );
}
