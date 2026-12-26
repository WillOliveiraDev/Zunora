import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, X } from 'lucide-react';
import { renderCroppedAvatar } from '../../utils/imageProcessing.ts';

interface AvatarCropModalProps {
  sourceDataUrl: string | null;
  title: string;
  hint: string;
  cancelLabel: string;
  saveLabel: string;
  savingLabel: string;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => Promise<void>;
}

const PREVIEW_SIZE = 240;

export function AvatarCropModal({
  sourceDataUrl,
  title,
  hint,
  cancelLabel,
  saveLabel,
  savingLabel,
  onCancel,
  onConfirm,
}: AvatarCropModalProps) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const draggingRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null,
  );

  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setClosing(false);
    setSaving(false);
  }, [sourceDataUrl]);

  useEffect(() => {
    if (!closing) return;
    const t = window.setTimeout(() => {
      onCancel();
      setClosing(false);
    }, 170);
    return () => window.clearTimeout(t);
  }, [closing, onCancel]);

  if (!sourceDataUrl) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - draggingRef.current.startX;
    const dy = e.clientY - draggingRef.current.startY;
    const maxShift = PREVIEW_SIZE * 0.45 * zoom;
    setOffset({
      x: Math.max(-maxShift, Math.min(maxShift, draggingRef.current.origX + dx)),
      y: Math.max(-maxShift, Math.min(maxShift, draggingRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const cropped = await renderCroppedAvatar({
        sourceDataUrl,
        zoom,
        offsetX: offset.x,
        offsetY: offset.y,
        previewSize: PREVIEW_SIZE,
      });
      await onConfirm(cropped);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm ${
        closing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
      }`}
      onClick={() => !saving && setClosing(true)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-sm rounded-2xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 p-6 space-y-5 ${
          closing ? 'animate-modal-exit' : 'animate-modal-enter'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => setClosing(true)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Circular Interactive Crop Area */}
        <div className="flex justify-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}
            className="relative rounded-full overflow-hidden border-2 border-blue-500/70 bg-navy-950 touch-none cursor-grab active:cursor-grabbing select-none"
          >
            <img
              src={sourceDataUrl}
              alt="Crop preview"
              draggable={false}
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
              }}
              className="w-full h-full object-cover pointer-events-none select-none"
            />
          </div>
        </div>

        {/* Zoom Slider */}
        <div className="flex items-center gap-3 px-1">
          <ZoomOut className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="range"
            min="1"
            max="2.6"
            step="0.05"
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
            className="flex-1 accent-blue-600 cursor-pointer"
          />
          <ZoomIn className="w-4 h-4 text-slate-400 shrink-0" />
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={() => setClosing(true)}
            className="h-11 rounded-xl border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="h-11 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] disabled:opacity-60 text-sm font-medium text-white transition-all cursor-pointer"
          >
            {saving ? savingLabel : saveLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
