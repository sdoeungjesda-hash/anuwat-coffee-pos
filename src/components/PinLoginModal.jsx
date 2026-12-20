import React, { useState } from 'react';
import { Delete, Lock, UserCheck, Languages } from 'lucide-react';
import { useT } from '../utils/i18n';

export const STAFF_ACCOUNTS = [
  { pin: '1111', name: 'អ្នកគិតលុយ (Cashier)', role: 'cashier', defaultTab: 'pos' },
  { pin: '2222', name: 'អ្នកឆុង (Barista)', role: 'barista', defaultTab: 'barista' },
  { pin: '9999', name: 'ម្ចាស់ហាង (Manager)', role: 'manager', defaultTab: 'pos' },
];

export default function PinLoginModal({ settings, lang = 'km', onToggleLang, onLogin }) {
  const t = useT(lang);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleDigit = (d) => {
    if (pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    setError('');
    if (next.length === 4) {
      const match = STAFF_ACCOUNTS.find((a) => a.pin === next);
      if (match) {
        onLogin(match);
      } else {
        setError(t.wrongPin);
        setTimeout(() => setPin(''), 450);
      }
    }
  };

  const handleBackspace = () => {
    setPin((p) => p.slice(0, -1));
    setError('');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#3B2113] via-[#512F1C] to-[#2C180D] p-4">
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-white/95 p-6 shadow-2xl backdrop-blur-md">
        {onToggleLang && (
          <button
            type="button"
            onClick={onToggleLang}
            className="absolute right-4 top-4 flex items-center gap-1 rounded-xl bg-[#FAF6F1] px-2.5 py-1.5 text-xs font-bold text-[#3B2113] hover:bg-[#EFE6DC] cursor-pointer"
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{lang === 'km' ? 'EN' : 'ខ្មែរ'}</span>
          </button>
        )}
        {/* Brand */}
        <div className="mb-5 text-center">
          <img
            src="/images/logo-cream.png"
            alt="Logo"
            className="mx-auto mb-2 h-24 w-24 rounded-2xl object-contain shadow-xs"
          />
          <h1 className="text-xl font-extrabold text-[#2C1A12]">{settings.shopNameKh}</h1>
          <p className="text-xs font-semibold tracking-widest text-[#A45D28]">
            {settings.shopNameEn} • POS SYSTEM
          </p>
        </div>

        {/* PIN Dots */}
        <div className="mb-3 flex items-center justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-4 w-4 rounded-full border-2 transition-all ${
                pin.length > i
                  ? 'scale-110 border-[#C87D44] bg-[#C87D44]'
                  : 'border-[#D6C7B8] bg-[#FAF6F1]'
              }`}
            />
          ))}
        </div>

        <div className="mb-4 h-5 text-center text-xs font-semibold text-red-600">
          {error || <span className="text-[#7A6252]">{t.enterPin}</span>}
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="rounded-2xl bg-[#FAF6F1] py-3.5 text-lg font-bold text-[#2C1A12] shadow-2xs transition hover:bg-[#EFE6DC] active:scale-95 cursor-pointer"
            >
              {d}
            </button>
          ))}
          <div className="flex items-center justify-center text-[#9A8473]">
            <Lock className="h-4 w-4" />
          </div>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="rounded-2xl bg-[#FAF6F1] py-3.5 text-lg font-bold text-[#2C1A12] shadow-2xs transition hover:bg-[#EFE6DC] active:scale-95 cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className="flex items-center justify-center rounded-2xl bg-[#FAF6F1] py-3.5 text-[#5C4638] transition hover:bg-[#EFE6DC] active:scale-95 cursor-pointer"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Demo Role Buttons */}
        <div className="mt-5 border-t border-[#EFE6DC] pt-4">
          <p className="mb-2 text-center text-[11px] font-semibold text-[#7A6252]">
            {t.demoPin}
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {STAFF_ACCOUNTS.map((acc) => (
              <button
                key={acc.pin}
                type="button"
                onClick={() => onLogin(acc)}
                className="flex flex-col items-center rounded-xl border border-[#E5D8C9] bg-[#FAF6F1] px-2 py-2 text-[10px] font-bold text-[#3B2113] hover:border-[#C87D44] hover:bg-[#FDF2E9] cursor-pointer"
              >
                <UserCheck className="mb-0.5 h-3.5 w-3.5 text-[#C87D44]" />
                <span>{acc.role.toUpperCase()}</span>
                <span className="text-[9px] text-[#7A6252]">{acc.pin}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
