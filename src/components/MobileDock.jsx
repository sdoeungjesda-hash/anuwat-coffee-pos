import React from 'react';
import {
  Store,
  Wallet,
  CupSoda,
  BarChart3,
  LayoutGrid,
  ChefHat,
  ChevronRight,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { useT } from '../utils/i18n';
import { formatRiel } from '../utils/format';

export default function MobileDock({
  activeTab,
  setActiveTab,
  currentStaff,
  cartCount = 0,
  cartTotal = 0,
  lowStockCount = 0,
  onOpenCart,
  hasNewVersion = false,
  isUpdating = false,
  onAppUpdate,
  lang = 'km',
}) {
  const t = useT(lang);
  const role = currentStaff?.role || 'manager';
  const canSell = role === 'cashier' || role === 'manager';

  // Tapping any dock tab shows the top of that page
  const go = (tab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isMoreActive = ['more', 'barista', 'shift', 'admin', 'settings'].includes(activeTab);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
      {/* Bottom One-Tap Update Banner (thumb-reachable right above Dock) */}
      {hasNewVersion && onAppUpdate && (
        <div className="px-3 pb-2">
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#C87D44] px-3.5 py-2 text-white shadow-lg ring-1 ring-white/20">
            <span className="flex items-center gap-1.5 text-xs font-bold">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>{t.updateAvailable}</span>
            </span>
            <button
              type="button"
              onClick={onAppUpdate}
              disabled={isUpdating}
              className="flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#3B2113] shadow-xs active:scale-95 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`} />
              <span>{t.updateNow}</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Cart Summary Strip (only on POS tab when cart has items) */}
      {canSell && activeTab === 'pos' && cartCount > 0 && (
        <div className="px-3 pb-2">
          <button
            type="button"
            onClick={onOpenCart}
            className="flex w-full items-center justify-between rounded-2xl bg-[#3B2113] px-4 py-2.5 text-white shadow-lg ring-1 ring-[#6B4229] active:scale-[0.99] cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#C87D44] px-1.5 text-xs font-extrabold">
                {cartCount}
              </span>
              <span className="text-xs font-bold">
                {cartCount} {t.cupsInCart}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#F7E5CE]">
              <span>{formatRiel(cartTotal)}</span>
              <ChevronRight className="h-4 w-4 text-[#C87D44]" />
            </div>
          </button>
        </div>
      )}

      {/* Clean 5-Button Coffee-Brown Bottom Dock */}
      <nav
        aria-label="Mobile Navigation Dock"
        className="pb-dock border-t border-[#55331F] bg-[#3B2113] px-2 pt-1 shadow-[0_-4px_20px_rgba(44,26,18,0.25)]"
      >
        {canSell ? (
          <div className="mx-auto grid max-w-md grid-cols-5 items-center gap-1">
            {/* 1. POS */}
            <button
              type="button"
              onClick={() => go('pos')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-xs font-bold transition cursor-pointer ${
                activeTab === 'pos' ? 'text-[#F5B36E]' : 'text-[#CDB8A5]'
              }`}
            >
              <span className="flex h-6 items-center justify-center">
                <Store className={`h-5 w-5 ${activeTab === 'pos' ? 'stroke-[2.4]' : ''}`} />
              </span>
              <span className="truncate">{t.posShort}</span>
            </button>

            {/* 2. Expenses */}
            <button
              type="button"
              onClick={() => go('expenses')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-xs font-bold transition cursor-pointer ${
                activeTab === 'expenses' ? 'text-[#F5B36E]' : 'text-[#CDB8A5]'
              }`}
            >
              <span className="flex h-6 items-center justify-center">
                <Wallet className={`h-5 w-5 ${activeTab === 'expenses' ? 'stroke-[2.4]' : ''}`} />
              </span>
              <span className="truncate">{t.expensesShort}</span>
            </button>

            {/* 3. Center Order Button — Distinct Caramel Capsule Icon, Same Baseline */}
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={t.cartShort}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-xs font-bold transition active:scale-95 cursor-pointer ${
                cartCount > 0 ? 'text-[#F5B36E]' : 'text-[#EBD9C8]'
              }`}
            >
              <span className="relative flex h-6 w-11 items-center justify-center rounded-full bg-gradient-to-r from-[#DA8A4B] to-[#B56528] text-white shadow-sm ring-1 ring-[#F5B36E]/55">
                <CupSoda className="h-4 w-4 stroke-[2.3]" />
                {cartCount > 0 && (
                  <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-extrabold text-white ring-1 ring-[#3B2113]">
                    {cartCount}
                  </span>
                )}
              </span>
              <span className="truncate">{t.cartShort}</span>
            </button>

            {/* 4. Reports */}
            <button
              type="button"
              onClick={() => go('reports')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-xs font-bold transition cursor-pointer ${
                activeTab === 'reports' ? 'text-[#F5B36E]' : 'text-[#CDB8A5]'
              }`}
            >
              <span className="flex h-6 items-center justify-center">
                <BarChart3
                  className={`h-5 w-5 ${activeTab === 'reports' ? 'stroke-[2.4]' : ''}`}
                />
              </span>
              <span className="truncate">{t.reportsShort}</span>
            </button>

            {/* 5. More (Full Page) */}
            <button
              type="button"
              onClick={() => go('more')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-xs font-bold transition cursor-pointer ${
                isMoreActive ? 'text-[#F5B36E]' : 'text-[#CDB8A5]'
              }`}
            >
              <span className="relative flex h-6 items-center justify-center">
                <LayoutGrid className={`h-5 w-5 ${isMoreActive ? 'stroke-[2.4]' : ''}`} />
                {lowStockCount > 0 && (
                  <span className="absolute -right-2 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-red-600 px-0.5 text-[9px] font-extrabold text-white">
                    {lowStockCount}
                  </span>
                )}
              </span>
              <span className="truncate">{t.profileShort}</span>
            </button>
          </div>
        ) : (
          <div className="mx-auto grid max-w-xs grid-cols-2 items-center gap-2">
            <button
              type="button"
              onClick={() => go('barista')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-xs font-bold cursor-pointer ${
                activeTab === 'barista' ? 'text-[#F5B36E]' : 'text-[#CDB8A5]'
              }`}
            >
              <span className="flex h-6 items-center justify-center">
                <ChefHat className="h-5 w-5" />
              </span>
              <span>{t.barista}</span>
            </button>
            <button
              type="button"
              onClick={() => go('more')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-xs font-bold cursor-pointer ${
                isMoreActive ? 'text-[#F5B36E]' : 'text-[#CDB8A5]'
              }`}
            >
              <span className="flex h-6 items-center justify-center">
                <LayoutGrid className="h-5 w-5" />
              </span>
              <span>{t.profileShort}</span>
            </button>
          </div>
        )}
      </nav>
    </div>
  );
}
