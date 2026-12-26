export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;

export type UsernameErrorCode =
  | 'empty'
  | 'length'
  | 'chars'
  | 'only_underscores';

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase();
}

export function formatUsernameDisplay(username?: string): string {
  if (!username) return '';
  const clean = normalizeUsername(username);
  return clean ? `@${clean}` : '';
}

export function validateUsername(raw: string): {
  valid: boolean;
  normalized: string;
  error?: UsernameErrorCode;
} {
  const normalized = normalizeUsername(raw);
  if (!normalized) {
    return { valid: false, normalized, error: 'empty' };
  }
  if (normalized.length < USERNAME_MIN || normalized.length > USERNAME_MAX) {
    return { valid: false, normalized, error: 'length' };
  }
  if (!/^[a-z0-9_]+$/.test(normalized)) {
    return { valid: false, normalized, error: 'chars' };
  }
  if (/^_+$/.test(normalized)) {
    return { valid: false, normalized, error: 'only_underscores' };
  }
  return { valid: true, normalized };
}

export function getProfileShareUrl(username?: string): string {
  const clean = normalizeUsername(username || '');
  if (!clean) return '';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://zunora.app';
  return `${origin}/@${clean}`;
}

export function parseUsernameFromPathname(pathname: string): string | null {
  const match = pathname.match(/^\/@([a-zA-Z0-9_]{1,40})\/?$/);
  if (!match) return null;
  const check = validateUsername(match[1]);
  return check.valid ? check.normalized : null;
}

export function suggestUsernameFromName(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, USERNAME_MAX);
  return base.length >= USERNAME_MIN && !/^_+$/.test(base) ? base : '';
}
