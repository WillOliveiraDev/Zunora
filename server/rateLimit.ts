const DEFAULT_LIMIT_MINUTE = 20;
const DEFAULT_LIMIT_HOUR = 120;
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const requestTimestamps = new Map<string, number[]>();
const simpleRateMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limits: { perMinute?: number; perHour?: number } = {},
): { allowed: boolean; retryAfterSec?: number } {
  const maxMinute = limits.perMinute ?? DEFAULT_LIMIT_MINUTE;
  const maxHour = limits.perHour ?? DEFAULT_LIMIT_HOUR;
  const now = Date.now();
  const prev = requestTimestamps.get(key) ?? [];
  const recentHour = prev.filter((ts) => now - ts < HOUR_MS);

  if (recentHour.length >= maxHour) {
    const oldest = recentHour[0];
    return { allowed: false, retryAfterSec: Math.ceil((oldest + HOUR_MS - now) / 1000) };
  }

  const recentMinute = recentHour.filter((ts) => now - ts < MINUTE_MS);
  if (recentMinute.length >= maxMinute) {
    const oldest = recentMinute[0];
    return { allowed: false, retryAfterSec: Math.ceil((oldest + MINUTE_MS - now) / 1000) };
  }

  recentHour.push(now);
  requestTimestamps.set(key, recentHour);

  if (requestTimestamps.size > 2000) {
    for (const [k, list] of requestTimestamps.entries()) {
      const kept = list.filter((ts) => now - ts < HOUR_MS);
      if (kept.length === 0) {
        requestTimestamps.delete(k);
      } else {
        requestTimestamps.set(k, kept);
      }
    }
  }

  return { allowed: true };
}

export function checkSimplePerMinuteLimit(key: string, maxPerMinute = 60): boolean {
  const now = Date.now();
  const entry = simpleRateMap.get(key);
  if (!entry || now >= entry.resetAt) {
    if (simpleRateMap.size > 500) {
      simpleRateMap.clear();
    }
    simpleRateMap.set(key, { count: 1, resetAt: now + MINUTE_MS });
    return true;
  }
  if (entry.count >= maxPerMinute) return false;
  entry.count += 1;
  return true;
}
