import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, VolumeX } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext.tsx';
import { fetchChatAudio } from '../../firebase/socialService.ts';
import { formatAudioDuration } from '../../utils/audioRecording.ts';

interface AudioMessagePlayerProps {
  audioId: string;
  durationSec?: number;
  senderName: string;
  mine: boolean;
}

export function AudioMessagePlayer({
  audioId,
  durationSec = 0,
  senderName,
  mine,
}: AudioMessagePlayerProps) {
  const { t } = useI18n();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [src, setSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(durationSec > 0 ? durationSec : 0);

  useEffect(() => {
    setSrc(null);
    setUnavailable(false);
    setPlaying(false);
    setCurrentTime(0);
    setTotalDuration(durationSec > 0 ? durationSec : 0);
  }, [audioId, durationSec]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const ensureLoadedAndPlay = async () => {
    if (unavailable) return;

    if (audioRef.current && src) {
      if (playing) {
        audioRef.current.pause();
      } else {
        try {
          await audioRef.current.play();
        } catch {
          setPlaying(false);
        }
      }
      return;
    }

    setLoading(true);
    try {
      const dataUrl = await fetchChatAudio(audioId);
      if (!dataUrl) {
        setUnavailable(true);
        return;
      }
      setSrc(dataUrl);
      // Play on next tick once audio element receives src (explicit user click!)
      requestAnimationFrame(() => {
        void audioRef.current?.play().catch(() => {
          setPlaying(false);
        });
      });
    } catch {
      setUnavailable(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrentTime(val);
    if (audioRef.current && Number.isFinite(val)) {
      audioRef.current.currentTime = val;
    }
  };

  const safeMax = totalDuration > 0 ? totalDuration : 1;
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeMax) * 100));

  return (
    <div className="min-w-[215px] sm:min-w-[250px] space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[10px]">
        <span
          className={`font-medium truncate ${
            mine ? 'text-blue-100/90' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {senderName}
        </span>
      </div>

      {src && (
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setTotalDuration(d);
            }
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime);
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setCurrentTime(0);
          }}
          onError={() => {
            setPlaying(false);
            setUnavailable(true);
          }}
          className="hidden"
        />
      )}

      {unavailable ? (
        <div
          className={`flex items-center gap-2 py-1 text-xs ${
            mine ? 'text-blue-100/80' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <VolumeX className="w-4 h-4 shrink-0" />
          <span>{t.conversation.audioUnavailable}</span>
        </div>
      ) : (
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => void ensureLoadedAndPlay()}
            aria-label={playing ? t.conversation.pauseAudioLabel : t.conversation.playAudioLabel}
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-90 cursor-pointer disabled:opacity-60 ${
              mine
                ? 'bg-white/20 hover:bg-white/30 text-white'
                : 'bg-blue-600 hover:bg-blue-500 text-white'
            }`}
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : playing ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="relative h-4 flex items-center">
              <div
                className={`w-full h-1.5 rounded-full overflow-hidden ${
                  mine ? 'bg-white/25' : 'bg-slate-200 dark:bg-navy-700'
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-100 ${
                    mine ? 'bg-white' : 'bg-blue-600 dark:bg-blue-400'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={safeMax}
                step={0.1}
                value={Math.min(currentTime, safeMax)}
                onChange={handleSeek}
                disabled={!src}
                aria-label={t.conversation.voiceMessageLabel}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"
              />
            </div>

            <div
              className={`flex items-center justify-between text-[10px] font-mono tabular-nums ${
                mine ? 'text-blue-100/85' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <span>{formatAudioDuration(currentTime)}</span>
              <span>{loading ? t.conversation.audioLoading : formatAudioDuration(totalDuration)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
