import { useEffect, useState } from 'react';
import { ZunoraLogo } from './ZunoraLogo.tsx';

const SESSION_KEY = 'inenglish_intro_seen';

export function LogoSplash({ onComplete }: { onComplete: () => void }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      seen = false;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (seen || reducedMotion) {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // ignore storage errors
      }
      onComplete();
      return;
    }

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 980);

    const doneTimer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // ignore storage errors
      }
      onComplete();
    }, 1320);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      aria-label="Zunora"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-50 dark:bg-[#090D18] overflow-hidden ${
        exiting ? 'animate-splash-exit pointer-events-none' : ''
      }`}
    >
      {/* Subtle ambient blue/purple halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[360px] h-[220px] rounded-full blur-3xl opacity-25 dark:opacity-35 bg-gradient-to-tr from-[#315BDB] via-[#426BFF] to-[#713CEB]"
      />

      <div className="relative flex flex-col items-center gap-5 px-6">
        <div className="animate-splash-mark">
          <ZunoraLogo size="splash" />
        </div>
        <span className="animate-splash-line zunora-accent-bar block h-[2px] w-24 rounded-full" />
      </div>
    </div>
  );
}
