import { FIELD_LIMITS } from '../types/user.ts';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_SOURCE_FILE_BYTES = 10 * 1024 * 1024; // 10 MB before compression

export function validateImageFile(file: File): 'ok' | 'type' | 'size' {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return 'type';
  }
  if (file.size > MAX_SOURCE_FILE_BYTES) {
    return 'size';
  }
  return 'ok';
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file'));
      }
    };
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image'));
    img.src = src;
  });
}

/**
 * Renders the user-framed avatar crop (circular framing in UI) into a compact 256x256 JPEG data URL.
 */
export async function renderCroppedAvatar(params: {
  sourceDataUrl: string;
  zoom: number;
  offsetX: number; // px relative to preview size
  offsetY: number; // px relative to preview size
  previewSize: number;
}): Promise<string> {
  const img = await loadImageElement(params.sourceDataUrl);
  const outputSize = 256;
  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const coverScale = Math.max(
    params.previewSize / img.naturalWidth,
    params.previewSize / img.naturalHeight,
  );
  const drawW = img.naturalWidth * coverScale * params.zoom;
  const drawH = img.naturalHeight * coverScale * params.zoom;
  const ratio = outputSize / params.previewSize;

  const x = ((params.previewSize - drawW) / 2 + params.offsetX) * ratio;
  const y = ((params.previewSize - drawH) / 2 + params.offsetY) * ratio;

  ctx.fillStyle = '#0B1220';
  ctx.fillRect(0, 0, outputSize, outputSize);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, x, y, drawW * ratio, drawH * ratio);

  let quality = 0.84;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > FIELD_LIMITS.avatarDataUrlMax && quality > 0.4) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  return dataUrl;
}
