import { Timestamp } from 'firebase/firestore';
import { InterfaceLanguage } from '../types/user.ts';

const COUNTRY_FLAGS: Record<string, string> = {
  Brazil: '🇧🇷',
  Portugal: '🇵🇹',
  'United States': '🇺🇸',
  Canada: '🇨🇦',
  'United Kingdom': '🇬🇧',
  Spain: '🇪🇸',
  Mexico: '🇲🇽',
  Argentina: '🇦🇷',
  Colombia: '🇨🇴',
  Chile: '🇨🇱',
  France: '🇫🇷',
  Germany: '🇩🇪',
  Italy: '🇮🇹',
  Japan: '🇯🇵',
  'South Korea': '🇰🇷',
  Australia: '🇦🇺',
  India: '🇮🇳',
  Netherlands: '🇳🇱',
  Sweden: '🇸🇪',
  Poland: '🇵🇱',
  Other: '🌍',
};

export function getCountryFlag(country?: string): string {
  if (!country) return '🌍';
  return COUNTRY_FLAGS[country] || '🌍';
}

export function isUserOnline(
  lastSeenAt?: Timestamp | null,
  showOnlineStatus = true,
): boolean {
  if (showOnlineStatus === false) return false;
  if (!lastSeenAt || typeof lastSeenAt.toMillis !== 'function') return false;
  return Date.now() - lastSeenAt.toMillis() < 2.5 * 60 * 1000;
}

export function formatJoinDate(
  ts?: Timestamp | null,
  lang: InterfaceLanguage = 'en',
): string {
  if (!ts || typeof ts.toDate !== 'function') return '—';
  const locale = lang === 'pt' ? 'pt-BR' : lang === 'es' ? 'es-ES' : 'en-US';
  return ts.toDate().toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
  });
}

export function formatTimeShort(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  const date = ts.toDate();
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatConversationTimestamp(
  ts?: Timestamp | null,
  lang: InterfaceLanguage = 'en',
): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  const date = ts.toDate();
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  if (isYesterday) {
    return lang === 'pt' ? 'Ontem' : lang === 'es' ? 'Ayer' : 'Yesterday';
  }

  return date.toLocaleDateString(lang === 'pt' ? 'pt-BR' : lang === 'es' ? 'es-ES' : 'en-US', {
    day: '2-digit',
    month: 'short',
  });
}

export function makeConversationId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}_${uidB}` : `${uidB}_${uidA}`;
}

export function makeSortedPairId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}_${uidB}` : `${uidB}_${uidA}`;
}

export function makePairId(firstUid: string, secondUid: string): string {
  return `${firstUid}_${secondUid}`;
}
