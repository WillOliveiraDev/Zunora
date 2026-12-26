import { auth } from './config.ts';

export const KNOWN_AUTH_ERROR_CODES = [
  'auth/unauthorized-domain',
  'auth/operation-not-allowed',
  'auth/popup-blocked',
  'auth/invalid-api-key',
  'auth/network-request-failed',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/web-storage-unsupported',
  'auth/internal-error',
] as const;

export type KnownAuthErrorCode = (typeof KNOWN_AUTH_ERROR_CODES)[number];

const SAFE_ERROR_HINTS: Partial<Record<KnownAuthErrorCode, string>> = {
  'auth/unauthorized-domain':
    'Add the exact production hostname (without https:// or path) under Firebase Console → Authentication → Settings → Authorized domains.',
  'auth/operation-not-allowed':
    'Enable the Google sign-in provider under Firebase Console → Authentication → Sign-in method.',
  'auth/popup-blocked':
    'Browser blocked the Google sign-in popup window. Allow pop-ups for this site and retry.',
  'auth/invalid-api-key':
    'Check that firebaseConfig.apiKey matches the active Firebase Web app and has no blocking HTTP referrer restrictions.',
  'auth/network-request-failed':
    'Network request to Firebase Auth failed (offline, firewall, ad-blocker, or blocked Google endpoint).',
  'auth/web-storage-unsupported':
    'Browser storage/cookies required for Firebase Auth persistence are blocked or unsupported.',
  'auth/internal-error':
    'Firebase Auth returned an internal error during popup communication (check third-party cookie/popup blockers and OAuth handler reachability).',
};

export function getSafeHostname(): string {
  return typeof window !== 'undefined' ? window.location.hostname : 'unknown';
}

export function extractSafeAuthErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    const rawCode = (err as { code?: unknown }).code;
    if (typeof rawCode === 'string' && /^[a-z0-9/_-]+$/i.test(rawCode)) {
      return rawCode;
    }
  }

  // Handle wrapped Firestore error JSON thrown by handleFirestoreError without exposing email/uid
  if (err instanceof Error && err.message.startsWith('{')) {
    try {
      const parsed = JSON.parse(err.message) as { error?: unknown };
      if (typeof parsed.error === 'string') {
        const match = parsed.error.match(
          /\b(permission-denied|unavailable|failed-precondition|resource-exhausted|unauthenticated|offline|not-found)\b/i,
        );
        if (match) {
          return `firestore/${match[1].toLowerCase()}`;
        }
        return 'firestore/error';
      }
    } catch {
      return 'unknown';
    }
  }

  if (err instanceof Error) {
    const match = err.message.match(/\b(auth\/[a-z0-9-]+)\b/i);
    if (match) {
      return match[1].toLowerCase();
    }
  }

  return 'unknown';
}

function getSafeAuthContext() {
  return {
    hostname: getSafeHostname(),
    projectId: auth.app.options.projectId ?? null,
    authDomain: auth.config.authDomain ?? null,
  };
}

export function logAuthInfo(
  stage: string,
  details?: Record<string, string | number | boolean | string[] | null>,
): void {
  console.info('[Zunora Auth]', {
    stage,
    ...getSafeAuthContext(),
    ...details,
  });
}

export function logAuthError(stage: string, err: unknown): string {
  const code = extractSafeAuthErrorCode(err);
  const hint = SAFE_ERROR_HINTS[code as KnownAuthErrorCode] ?? null;
  const payload = {
    stage,
    code,
    ...getSafeAuthContext(),
    ...(hint ? { hint } : {}),
  };

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    console.info('[Zunora Auth]', payload);
  } else {
    console.error('[Zunora Auth]', payload);
  }

  return code;
}
