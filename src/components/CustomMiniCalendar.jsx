import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { hapticLight } from '../utils/haptics';

export const KH_MONTHS = [
  'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា',
  'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ',
];

const KH_WEEKDAYS = ['អា', 'ច', 'អ', 'ព', 'ព្រ', 'សុ', 'ស'];

export default function CustomMiniCalendar({ selectedDate, onSelect, onClose }) {
  const initial = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const todayStr = new Date().toISOString().slice(0, 10);

  const cells = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

  const prevMonth = () => {
    hapticLight();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    hapticLight();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const pickDay = (day) => {
    hapticLight();
    const ymd = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    onSelect(ymd);
    onClose();
  };

  return (
    <div
      className="ios-scrim fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="crisp-popup w-full max-w-[320px] rounded-3xl p-4"
        onClick={(e) => e.stopPropagation()}
        data-no-swipe="true"
      >
        {/* Header */}
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={prevMonth}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/5 hover:bg-black/10 dark:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="text-sm font-extrabold">
            {KH_MONTHS[viewMonth]} {viewYear}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={nextMonth}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/5 hover:bg-black/10 dark:bg-white/10 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/5 hover:bg-black/10 dark:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Weekdays */}
        <div className="mb-1.5 grid grid-cols-7 text-center text-[11px] font-bold text-[var(--text-muted)]">
          {KH_WEEKDAYS.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>

        {/* Days */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {cells.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} />;
            const ymd = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isSelected = ymd === selectedDate;
            const isToday = ymd === todayStr;
            return (
              <button
                key={ymd}
                type="button"
                onClick={() => pickDay(day)}
                className={`tnum flex h-9 w-full items-center justify-center rounded-xl text-xs font-bold transition cursor-pointer ${
                  isSelected
                    ? 'bg-accent text-white shadow-sm'
                    : isToday
                    ? 'bg-accent-soft text-accent'
                    : 'hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>

        {/* Footer Shortcut */}
        <div className="mt-3 flex justify-between border-t border-[var(--border-subtle)] pt-2.5">
          <button
            type="button"
            onClick={() => {
              hapticLight();
              onSelect(todayStr);
              onClose();
            }}
            className="rounded-xl bg-accent-soft px-3 py-1.5 text-xs font-bold text-accent cursor-pointer"
          >
            ថ្ងៃនេះ
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
          >
            បិទ
          </button>
        </div>
      </div>
    </div>
  );
}
