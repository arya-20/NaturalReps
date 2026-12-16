/* eslint-disable @next/next/no-img-element -- local object/data URL preview */
"use client";

import { useEffect, useRef, useState } from "react";

const D = 260; // on-screen circle size (px)
const OUT = 256; // saved avatar size (px)

/** Drag to position, pinch or slide to zoom, then save a square JPEG. */
export default function AvatarCropper({
  src,
  onCancel,
  onDone,
}: {
  src: string;
  onCancel: () => void;
  onDone: (dataUrl: string) => void;
}) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  useEffect(() => {
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = src;
  }, [src]);

  const base = img ? D / Math.min(img.naturalWidth, img.naturalHeight) : 1; // "cover" scale
  const scale = base * zoom;
  const w = (img?.naturalWidth ?? 0) * scale;
  const h = (img?.naturalHeight ?? 0) * scale;

  // keep the circle covered
  const clamp = (p: { x: number; y: number }, z = zoom) => {
    const sw = (img?.naturalWidth ?? 0) * base * z;
    const sh = (img?.naturalHeight ?? 0) * base * z;
    const mx = Math.max(0, (sw - D) / 2);
    const my = Math.max(0, (sh - D) / 2);
    return { x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) };
  };

  function setZoomClamped(z: number) {
    const nz = Math.min(4, Math.max(1, z));
    setZoom(nz);
    setPos((p) => clamp(p, nz));
  }

  function onDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  }
  function onMove(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      setZoomClamped(pinch.current.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.dist));
    } else if (pointers.current.size === 1) {
      setPos((p) => clamp({ x: p.x + e.clientX - prev.x, y: p.y + e.clientY - prev.y }));
    }
  }
  function onUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  }

  function save() {
    if (!img) return;
    const k = OUT / D;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = OUT;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, OUT, OUT);
    ctx.drawImage(img, (D / 2 + pos.x - w / 2) * k, (D / 2 + pos.y - h / 2) * k, w * k, h * k);
    onDone(canvas.toDataURL("image/jpeg", 0.82));
  }

  return (
    <div className="fixed inset-0 z-[60] mx-auto flex max-w-[430px] flex-col bg-black" role="dialog" aria-modal="true" aria-label="Adjust photo">
      <div className="flex items-center justify-between px-5 pt-[calc(env(safe-area-inset-top)+1rem)]">
        <button onClick={onCancel} className="h-10 px-1 text-[15px] text-muted">
          Cancel
        </button>
        <p className="text-[15px] font-semibold">Adjust photo</p>
        <button onClick={save} disabled={!img} className="h-10 px-1 text-[15px] font-semibold text-accent disabled:opacity-40">
          Done
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-8">
        <div
          className="relative touch-none overflow-hidden rounded-full ring-2 ring-white/80"
          style={{ width: D, height: D, cursor: "grab" }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onWheel={(e) => setZoomClamped(zoom * (e.deltaY < 0 ? 1.06 : 0.94))}
        >
          {img && (
            <img
              src={src}
              alt=""
              draggable={false}
              className="pointer-events-none absolute max-w-none select-none"
              style={{ width: w, height: h, left: D / 2 + pos.x - w / 2, top: D / 2 + pos.y - h / 2 }}
            />
          )}
        </div>

        <label className="flex w-64 items-center gap-3 text-muted">
          <span className="text-sm">−</span>
          <input
            type="range"
            min={1}
            max={4}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoomClamped(Number(e.target.value))}
            aria-label="Zoom"
            className="flex-1 accent-[var(--accent)]"
          />
          <span className="text-sm">+</span>
        </label>
        <p className="text-sm text-muted">Drag to move · pinch or slide to zoom</p>
      </div>
    </div>
  );
}
