import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, RotateCcw, Send, Square, Trash2 } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext.tsx';
import { FIELD_LIMITS } from '../../types/user.ts';
import {
  blobToNormalizedAudioDataUrl,
  formatAudioDuration,
  isAudioRecordingSupported,
  pickBestAudioMimeType,
} from '../../utils/audioRecording.ts';

interface VoiceRecorderBarProps {
  onSend: (payload: { dataUrl: string; mimeType: string; durationSec: number }) => Promise<void>;
  onCancel: () => void;
  onError: (message: string) => void;
}

export function VoiceRecorderBar({ onSend, onCancel, onError }: VoiceRecorderBarProps) {
  const { t } = useI18n();

  const [mode, setMode] = useState<'recording' | 'preview' | 'sending'>('recording');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [previewTime, setPreviewTime] = useState(0);
  const [sendFailed, setSendFailed] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const mimeRef = useRef<string>('audio/webm');
  const blobRef = useRef<Blob | null>(null);
  const durationRef = useRef<number>(0);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const cancelledRef = useRef(false);
  const startedRef = useRef(false);

  const stopTracks = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const start = async () => {
      if (!isAudioRecordingSupported()) {
        onError(t.conversation.micUnsupportedError);
        onCancel();
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelledRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        const mimeType = pickBestAudioMimeType();
        mimeRef.current = mimeType || 'audio/webm';

        const recorder = new MediaRecorder(stream, {
          ...(mimeType ? { mimeType } : {}),
          audioBitsPerSecond: 16000,
        });
        recorderRef.current = recorder;
        chunksRef.current = [];
        durationRef.current = 0;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = () => {
          stopTracks();
          if (cancelledRef.current) return;

          const finalMime = recorder.mimeType || mimeRef.current || 'audio/webm';
          const blob = new Blob(chunksRef.current, { type: finalMime });
          if (blob.size === 0) {
            onCancel();
            return;
          }
          blobRef.current = blob;
          mimeRef.current = finalMime;
          const url = URL.createObjectURL(blob);
          setPreviewUrl(url);
          setMode('preview');
        };

        recorder.start(250);

        timerRef.current = window.setInterval(() => {
          durationRef.current += 1;
          setElapsedSec(durationRef.current);
          if (durationRef.current >= FIELD_LIMITS.audioMaxDurationSec) {
            if (recorder.state === 'recording') {
              recorder.stop();
            }
          }
        }, 1000);
      } catch (err) {
        stopTracks();
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          onError(t.conversation.micDeniedError);
        } else {
          onError(t.conversation.micUnsupportedError);
        }
        onCancel();
      }
    };

    void start();

    return () => {
      cancelledRef.current = true;
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        recorderRef.current.stop();
      }
      stopTracks();
    };
  }, [onCancel, onError, t.conversation.micDeniedError, t.conversation.micUnsupportedError]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleStopToPreview = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  const handleCancel = () => {
    cancelledRef.current = true;
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
    stopTracks();
    onCancel();
  };

  const handleSend = async () => {
    const blob = blobRef.current;
    if (!blob) return;

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    setMode('sending');
    setSendFailed(false);

    try {
      const encoded = await blobToNormalizedAudioDataUrl(blob, mimeRef.current);
      await onSend({
        dataUrl: encoded.dataUrl,
        mimeType: encoded.mimeType,
        durationSec: Math.max(1, durationRef.current),
      });
      onCancel();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('audio:too_large')) {
        onError(t.conversation.audioTooLargeError);
      } else {
        onError(t.conversation.audioSendError);
      }
      setSendFailed(true);
      setMode('preview');
    }
  };

  const togglePreviewPlay = () => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    if (previewPlaying) {
      audio.pause();
    } else {
      void audio.play().catch(() => setPreviewPlaying(false));
    }
  };

  const totalSec = Math.max(1, durationRef.current || elapsedSec);
  const progressPct = Math.min(100, Math.max(0, (previewTime / totalSec) * 100));

  return (
    <div className="flex items-center gap-2 animate-msg-enter">
      <button
        type="button"
        onClick={handleCancel}
        aria-label={t.conversation.cancelRecording}
        title={t.conversation.cancelRecording}
        className="w-10 h-10 rounded-full flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer shrink-0"
      >
        <Trash2 className="w-4 h-4" />
      </button>

      {mode === 'recording' ? (
        <div className="flex-1 h-10 px-4 rounded-full bg-red-50 dark:bg-red-950/25 border border-red-200 dark:border-red-900/50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
            <span className="text-xs font-medium text-red-700 dark:text-red-300 truncate">
              {t.conversation.recordingLabel}
            </span>
          </div>
          <span className="font-mono text-xs font-medium text-red-700 dark:text-red-300 tabular-nums shrink-0">
            {formatAudioDuration(elapsedSec)} / {formatAudioDuration(FIELD_LIMITS.audioMaxDurationSec)}
          </span>
        </div>
      ) : (
        <div className="flex-1 h-10 px-3 rounded-full bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 flex items-center gap-2.5">
          {previewUrl && (
            <audio
              ref={previewAudioRef}
              src={previewUrl}
              preload="metadata"
              onPlay={() => setPreviewPlaying(true)}
              onPause={() => setPreviewPlaying(false)}
              onTimeUpdate={(e) => setPreviewTime(e.currentTarget.currentTime)}
              onEnded={() => {
                setPreviewPlaying(false);
                setPreviewTime(0);
              }}
              className="hidden"
            />
          )}
          <button
            type="button"
            onClick={togglePreviewPlay}
            aria-label={previewPlaying ? t.conversation.pauseAudioLabel : t.conversation.previewAudioLabel}
            className="w-7 h-7 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            {previewPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            )}
          </button>
          <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-navy-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-600 dark:bg-blue-400 transition-all duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
            {formatAudioDuration(previewPlaying ? previewTime : totalSec)}
          </span>
        </div>
      )}

      {mode === 'recording' ? (
        <button
          type="button"
          onClick={handleStopToPreview}
          aria-label={t.conversation.stopRecording}
          title={t.conversation.stopRecording}
          className="w-10 h-10 rounded-full bg-red-600 hover:bg-red-500 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
        >
          <Square className="w-4 h-4 fill-current" />
        </button>
      ) : (
        <button
          type="button"
          disabled={mode === 'sending'}
          onClick={() => void handleSend()}
          aria-label={sendFailed ? t.conversation.retrySend : t.conversation.sendAudioLabel}
          title={sendFailed ? t.conversation.retrySend : t.conversation.sendAudioLabel}
          className="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-500 active:scale-95 disabled:opacity-60 text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
        >
          {mode === 'sending' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : sendFailed ? (
            <RotateCcw className="w-4 h-4" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      )}
    </div>
  );
}
