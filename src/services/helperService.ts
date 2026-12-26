import { auth } from '../firebase/config.ts';
import {
  CefrLevel,
  HelperAction,
  HelperApiResponse,
  HelperContextItem,
  HelperLevel,
  HelperPreferences,
  InterfaceLanguage,
} from '../types/user.ts';

export const DEFAULT_HELPER_PREFERENCES: HelperPreferences = {
  enabled: true,
  level: 'intermediate',
  learningMode: false,
};

const STORAGE_PREFIX = 'inenglish_helper_prefs_';

function isValidLevel(value: unknown): value is HelperLevel {
  return value === 'basic' || value === 'intermediate' || value === 'advanced';
}

export function loadHelperPreferences(uid: string): HelperPreferences {
  if (!uid) return { ...DEFAULT_HELPER_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${uid}`);
    if (!raw) return { ...DEFAULT_HELPER_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<HelperPreferences>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      level: isValidLevel(parsed.level) ? parsed.level : 'intermediate',
      learningMode: typeof parsed.learningMode === 'boolean' ? parsed.learningMode : false,
    };
  } catch {
    return { ...DEFAULT_HELPER_PREFERENCES };
  }
}

export function saveHelperPreferences(uid: string, prefs: HelperPreferences): void {
  if (!uid) return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${uid}`, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export class HelperApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = 'HelperApiError';
    this.code = code;
    this.status = status;
  }
}

export interface RequestHelperInput {
  action: HelperAction;
  text: string;
  helperLevel: HelperLevel;
  userCefr: CefrLevel;
  learningMode: boolean;
  uiLanguage: InterfaceLanguage;
  recentContext: HelperContextItem[];
}

export async function requestHelper(input: RequestHelperInput): Promise<HelperApiResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new HelperApiError('Sessão expirada. Faça login novamente.', 'unauthorized', 401);
  }

  const idToken = await user.getIdToken();

  const res = await fetch('/api/helper', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      action: input.action,
      text: input.text.trim().slice(0, 1500),
      helperLevel: input.helperLevel,
      userCefr: input.userCefr,
      learningMode: input.learningMode,
      uiLanguage: input.uiLanguage,
      recentContext: input.recentContext.slice(-6).map((item) => ({
        role: item.role,
        text: item.text.slice(0, 400),
      })),
    }),
  });

  let data: { ok?: boolean; code?: string; error?: string } & Partial<HelperApiResponse>;
  try {
    data = (await res.json()) as typeof data;
  } catch {
    throw new HelperApiError('Resposta inesperada do servidor.', 'invalid_response', res.status);
  }

  if (!res.ok || !data.ok || !data.result) {
    throw new HelperApiError(
      data.error || 'Não foi possível consultar o Helper agora.',
      data.code || 'request_failed',
      res.status,
    );
  }

  return data as HelperApiResponse;
}
