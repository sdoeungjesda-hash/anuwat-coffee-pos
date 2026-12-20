import React, { useState, useRef } from 'react';
import { ChevronsRight, Check } from 'lucide-react';
import { hapticMedium, hapticSuccess } from '../utils/haptics';

export default function SlideToConfirm({
  label = 'អូសដើម្បីបញ្ជាក់ការលក់',
  confirmedLabel = '✓ បានបញ្ជាក់ការលក់',
  disabled = false,
  onConfirm,
}) {
  const trackRef = useRef(null);
  const [progress, setProgress] = useState(0); // 0..1
  const [dragging, setDragging] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const updateFromClientX = (clientX) => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const knobSize = 46;
    const maxTravel = Math.max(1, rect.width - knobSize - 8);
    const offset = Math.min(maxTravel, Math.max(0, clientX - rect.left - knobSize / 2 - 4));
    const ratio = offset / maxTravel;
    setProgress(ratio);
    return ratio;
  };

  const handlePointerDown = (e) => {
    if (disabled || confirmed) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    hapticMedium();
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e) => {
    if (!dragging || disabled || confirmed) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e) => {
    if (!dragging) return;
    setDragging(false);
    const finalRatio = updateFromClientX(e.clientX);
    if (finalRatio >= 0.85) {
      setProgress(1);
      setConfirmed(true);
      hapticSuccess();
      if (onConfirm) onConfirm();
      setTimeout(() => {
        setConfirmed(false);
        setProgress(0);
      }, 1200);
    } else {
      setProgress(0);
    }
  };

  return (
    <div
      ref={trackRef}
      data-no-swipe="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        setDragging(false);
        setProgress(0);
      }}
      className={`relative flex h-13 select-none items-center overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-1 transition ${
        disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Dynamic Fill Track */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 rounded-full transition-[width] duration-75"
        style={{
          width: `${Math.max(14, progress * 100)}%`,
          backgroundColor: confirmed ? '#10B981' : 'var(--accent)',
          opacity: confirmed ? 0.95 : 0.25 + progress * 0.55,
        }}
      />

      {/* Centered Label */}
      <div className="pointer-events-none relative z-10 w-full text-center text-xs font-extrabold tracking-wide">
        <span className={confirmed || progress > 0.55 ? 'text-white' : 'text-[var(--text-primary)]'}>
          {confirmed ? confirmedLabel : label}
        </span>
      </div>

      {/* Sliding Thumb */}
      <div
        className="pointer-events-none absolute left-1 top-1 z-20 flex h-11 w-11 items-center justify-center rounded-full text-white shadow-md transition-transform duration-75"
        style={{
          backgroundColor: confirmed ? '#10B981' : 'var(--accent)',
          transform: `translateX(${progress * ((trackRef.current?.clientWidth || 300) - 54)}px)`,
        }}
      >
        {confirmed ? <Check className="h-5 w-5" /> : <ChevronsRight className="h-5 w-5" />}
      </div>
    </div>
  );
}
