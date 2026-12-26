import { FIELD_LIMITS } from '../types/user.ts';

const SUPPORTED_RECORDER_MIMES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/ogg',
];

const ALLOWED_BASE_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/mpeg',
]);

export function isAudioRecordingSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

export function pickBestAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  for (const mime of SUPPORTED_RECORDER_MIMES) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

export function getBaseAudioMime(mime: string): string {
  const clean = (mime || '').split(';')[0].trim().toLowerCase();
  if (ALLOWED_BASE_AUDIO_MIMES.has(clean)) return clean;
  if (clean.includes('mp4') || clean.includes('aac') || clean.includes('m4a')) return 'audio/mp4';
  if (clean.includes('ogg')) return 'audio/ogg';
  if (clean.includes('mpeg') || clean.includes('mp3')) return 'audio/mpeg';
  return 'audio/webm';
}

export function formatAudioDuration(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function blobToNormalizedAudioDataUrl(blob: Blob, fallbackMime: string): Promise<{
  dataUrl: string;
  mimeType: string;
}> {
  const mimeType = getBaseAudioMime(blob.type || fallbackMime);
  if (!ALLOWED_BASE_AUDIO_MIMES.has(mimeType)) {
    return Promise.reject(new Error('audio:unsupported_format'));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('audio:encode_error'));
        return;
      }
      const base64 = result.slice(commaIdx + 1);
      const normalized = `data:${mimeType};base64,${base64}`;
      if (normalized.length > FIELD_LIMITS.chatAudioDataUrlMax) {
        reject(new Error('audio:too_large'));
        return;
      }
      resolve({ dataUrl: normalized, mimeType });
    };
    reader.onerror = () => reject(new Error('audio:encode_error'));
    reader.readAsDataURL(blob);
  });
}
