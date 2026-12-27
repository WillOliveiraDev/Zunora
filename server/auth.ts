import crypto from 'node:crypto';
import { getFirebaseProjectId } from './config.ts';

interface GoogleJwk extends crypto.JsonWebKey {
  kid: string;
  alg?: string;
  use?: string;
}

const JWK_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

let cachedJwks: { keys: Map<string, GoogleJwk>; expiresAt: number } | null = null;

async function getFirebasePublicKey(kid: string): Promise<crypto.KeyObject | null> {
  const now = Date.now();
  if (!cachedJwks || cachedJwks.expiresAt <= now || !cachedJwks.keys.has(kid)) {
    const res = await fetch(JWK_URL, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      throw new Error('Unable to fetch auth certificates');
    }
    const cacheControl = res.headers.get('cache-control') || '';
    const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
    const maxAgeSec = maxAgeMatch ? Math.min(Math.max(Number(maxAgeMatch[1]), 60), 3600) : 3600;
    const body = (await res.json()) as { keys?: GoogleJwk[] };
    const keyMap = new Map<string, GoogleJwk>();
    if (Array.isArray(body.keys)) {
      for (const k of body.keys) {
        if (k && typeof k.kid === 'string') {
          keyMap.set(k.kid, k);
        }
      }
    }
    cachedJwks = {
      keys: keyMap,
      expiresAt: now + maxAgeSec * 1000,
    };
  }

  const jwk = cachedJwks.keys.get(kid);
  if (!jwk) return null;
  return crypto.createPublicKey({ key: jwk, format: 'jwk' });
}

function base64UrlDecode(segment: string): Buffer {
  return Buffer.from(segment, 'base64url');
}

/**
 * Verifies a Firebase ID token (RS256) against Google's public JWKs.
 * Returns the authenticated UID (`sub`) or `null` when invalid/expired.
 */
export async function verifyFirebaseIdToken(authHeader: string | undefined): Promise<string | null> {
  const projectId = getFirebaseProjectId();
  if (!projectId || !authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  let header: { alg?: string; kid?: string };
  let payload: {
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
  };

  try {
    header = JSON.parse(base64UrlDecode(headerB64).toString('utf-8')) as typeof header;
    payload = JSON.parse(base64UrlDecode(payloadB64).toString('utf-8')) as typeof payload;
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIss = `https://securetoken.google.com/${projectId}`;
  if (
    payload.iss !== expectedIss ||
    payload.aud !== projectId ||
    typeof payload.sub !== 'string' ||
    payload.sub.length === 0 ||
    payload.sub.length > 128 ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 60 ||
    (typeof payload.auth_time === 'number' && payload.auth_time > nowSec + 60)
  ) {
    return null;
  }

  const publicKey = await getFirebasePublicKey(header.kid);
  if (!publicKey) return null;

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signature = base64UrlDecode(sigB64);
  if (!verifier.verify(publicKey, signature)) {
    return null;
  }

  return payload.sub;
}
