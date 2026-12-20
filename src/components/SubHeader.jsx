import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { hapticLight } from '../utils/haptics';

export default function SubHeader({ title, onBack, rightSlot }) {
  return (
    <header className="no-print pt-safe sticky top-0 z-30 bg-[#5B1321] text-white shadow-sm">
      <div className="mx-auto flex h-13 max-w-4xl items-center justify-between px-3">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={() => {
                hapticLight();
                onBack();
              }}
              className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10 active:bg-white/20 cursor-pointer"
              aria-label="Back"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}
          <h1 className="text-base font-bold tracking-wide">{title}</h1>
        </div>

        {rightSlot && <div className="flex items-center gap-2">{rightSlot}</div>}
      </div>
    </header>
  );
}
