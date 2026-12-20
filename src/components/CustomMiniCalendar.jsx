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
    } else setViewMonth((m) => m - 1);
  };

  const nextMonth = () => {
    hapticLight();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else setViewMonth((m) => m + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[310px] rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        data-no-swipe="true"
      >
        <div className="mb-3 flex items-center justify-between text-[#2C1A12]">
          <button
            type="button"
            onClick={prevMonth}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF6F1] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="text-sm font-bold">
            {KH_MONTHS[viewMonth]} {viewYear}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={nextMonth}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF6F1] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF6F1] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-bold text-[#8C7563]">
          {KH_WEEKDAYS.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>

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
                onClick={() => {
                  hapticLight();
                  onSelect(ymd);
                  onClose();
                }}
                className={`tnum flex h-9 w-full items-center justify-center rounded-xl text-xs font-bold transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#3B2113] text-white'
                    : isToday
                    ? 'bg-[#FDF2E9] text-[#A45D28]'
                    : 'text-[#2C1A12] hover:bg-[#FAF6F1]'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
