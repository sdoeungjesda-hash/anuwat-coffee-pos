import React from 'react';

export default function ToastBar({ message }) {
  if (!message) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-[70] flex justify-center px-4">
      <div className="rounded-full bg-[#1E293B] px-4 py-2 text-xs font-bold text-white shadow-xl">
        {message}
      </div>
    </div>
  );
}
