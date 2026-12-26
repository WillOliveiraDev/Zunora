/**
 * Strict American English (en-US) browser SpeechSynthesis fallback.
 * Deliberately refuses to speak using non-English voices (Portuguese, Spanish, etc.)
 * and is only used when studio/server MP3 pronunciation is unreachable.
 */

const PREFERRED_US_VOICE_PATTERNS: RegExp[] = [
  /google us english/i,
  /microsoft aria online/i,
  /microsoft jenny online/i,
  /microsoft guy online/i,
  /samantha/i,
  /ava.*(premium|enhanced|natural)?/i,
  /allison/i,
  /nicky/i,
  /alex/i,
  /natural/i,
  /enhanced/i,
  /premium/i,
  /neural/i,
];

const AVOID_VOICE_PATTERNS: RegExp[] = [
  /espeak/i,
  /compact/i,
  /novelty/i,
  /boing/i,
  /albert/i,
  /zarvox/i,
  /trinoids/i,
  /bubbles/i,
  /bad news/i,
  /good news/i,
  /bahh/i,
  /bells/i,
  /cellos/i,
  /whisper/i,
];

function scoreEnglishVoice(voice: SpeechSynthesisVoice): number {
  const lang = (voice.lang || '').toLowerCase();
  const name = voice.name || '';

  // Strictly reject non-English voices so a Portuguese/Spanish voice never reads English words
  if (!lang.startsWith('en')) return -1000;

  let score = 0;
  if (lang === 'en-us' || lang.startsWith('en-us-')) score += 100;
  else if (lang === 'en-ca') score += 60;
  else score += 25;

  for (let i = 0; i < PREFERRED_US_VOICE_PATTERNS.length; i++) {
    if (PREFERRED_US_VOICE_PATTERNS[i].test(name)) {
      score += Math.max(10, 45 - i * 3);
      break;
    }
  }

  for (const pat of AVOID_VOICE_PATTERNS) {
    if (pat.test(name)) score -= 80;
  }

  if (voice.localService) score += 4;
  return score;
}

export function getBestEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -999;
  for (const v of voices) {
    const s = scoreEnglishVoice(v);
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }
  return bestScore > -100 ? best : null;
}

export function stopEnglishSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

/**
 * Speaks a single English word strictly using an English (preferably en-US) voice.
 * Resolves `true` if spoken with an English voice, `false` if no English voice exists.
 */
export function speakStrictEnglishFallback(word: string, rate = 0.88): Promise<boolean> {
  return new Promise((resolve) => {
    const clean = word.trim();
    if (!clean || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve(false);
      return;
    }

    stopEnglishSpeech();

    const run = () => {
      const voice = getBestEnglishVoice();
      if (!voice) {
        // Never allow default non-English system voice to read English words
        resolve(false);
        return;
      }

      try {
        const utterance = new SpeechSynthesisUtterance(clean);
        utterance.voice = voice;
        utterance.lang = voice.lang?.toLowerCase().startsWith('en-us') ? voice.lang : 'en-US';
        utterance.rate = Math.min(1.1, Math.max(0.7, rate));
        utterance.pitch = 1.0;

        let settled = false;
        const done = (ok: boolean) => {
          if (settled) return;
          settled = true;
          resolve(ok);
        };

        utterance.onend = () => done(true);
        utterance.onerror = () => done(false);
        window.speechSynthesis.speak(utterance);
        window.setTimeout(() => done(true), 6000);
      } catch {
        resolve(false);
      }
    };

    const existing = window.speechSynthesis.getVoices();
    if (existing && existing.length > 0) {
      run();
      return;
    }

    let fired = false;
    const onVoices = () => {
      if (fired) return;
      fired = true;
      window.speechSynthesis.removeEventListener('voiceschanged', onVoices);
      run();
    };
    window.speechSynthesis.addEventListener('voiceschanged', onVoices);
    window.setTimeout(onVoices, 350);
  });
}
