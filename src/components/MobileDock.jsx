import React from 'react';
import {
  Store,
  ChefHat,
  ShoppingBag,
  PackageCheck,
  UserCircle2,
  ChevronRight,
} from 'lucide-react';
import { useT } from '../utils/i18n';
import { formatRiel } from '../utils/format';

export default function MobileDock({
  activeTab,
  setActiveTab,
  currentStaff,
  cartCount = 0,
  cartTotal = 0,
  pendingBaristaCount = 0,
  lowStockCount = 0,
  onOpenCart,
  onOpenProfile,
  lang = 'km',
}) {
  const t = useT(lang);
  const role = currentStaff?.role || 'manager';
  const canSell = role === 'cashier' || role === 'manager';

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
      {/* Floating Cart Summary Strip (only on POS tab when cart has items) */}
      {canSell && activeTab === 'pos' && cartCount > 0 && (
        <div className="px-3 pb-2">
          <button
            type="button"
            onClick={onOpenCart}
            className="flex w-full items-center justify-between rounded-2xl bg-[#3B2113] px-4 py-2.5 text-white shadow-lg active:scale-[0.99] cursor-pointer"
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

      {/* Native-style Bottom Dock */}
      <nav
        aria-label="Mobile Navigation Dock"
        className="pb-safe border-t border-[#E5D8C9] bg-white px-2 pt-1.5 shadow-[0_-4px_20px_rgba(44,26,18,0.07)]"
      >
        {canSell ? (
          <div className="mx-auto grid max-w-md grid-cols-5 items-center gap-1">
            {/* 1. POS */}
            <button
              type="button"
              onClick={() => setActiveTab('pos')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition cursor-pointer ${
                activeTab === 'pos' ? 'text-[#C87D44]' : 'text-[#6E5646]'
              }`}
            >
              <Store className={`h-5 w-5 ${activeTab === 'pos' ? 'stroke-[2.5]' : ''}`} />
              <span className="truncate">{t.posShort}</span>
            </button>

            {/* 2. Barista KDS */}
            <button
              type="button"
              onClick={() => setActiveTab('barista')}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition cursor-pointer ${
                activeTab === 'barista' ? 'text-[#C87D44]' : 'text-[#6E5646]'
              }`}
            >
              <div className="relative">
                <ChefHat className={`h-5 w-5 ${activeTab === 'barista' ? 'stroke-[2.5]' : ''}`} />
                {pendingBaristaCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C87D44] px-1 text-[9px] font-extrabold text-white">
                    {pendingBaristaCount}
                  </span>
                )}
              </div>
              <span className="truncate">{t.barista}</span>
            </button>

            {/* 3. Center Cart Button */}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={onOpenCart}
                className="relative -mt-4 flex h-13 w-13 flex-col items-center justify-center rounded-2xl bg-[#3B2113] text-white shadow-md ring-4 ring-white transition active:scale-95 cursor-pointer"
                aria-label={t.cartShort}
              >
                <ShoppingBag className="h-5 w-5 text-[#F7E5CE]" />
                <span className="text-[9px] font-bold text-[#EBD9C8]">{t.cartShort}</span>
                {cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C87D44] px-1 text-[10px] font-extrabold text-white shadow-xs">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>

            {/* 4. Shift & Stock */}
            <button
              type="button"
              onClick={() => setActiveTab('shift')}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition cursor-pointer ${
                activeTab === 'shift' ? 'text-[#C87D44]' : 'text-[#6E5646]'
              }`}
            >
              <div className="relative">
                <PackageCheck
                  className={`h-5 w-5 ${activeTab === 'shift' ? 'stroke-[2.5]' : ''}`}
                />
                {lowStockCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-extrabold text-white">
                    {lowStockCount}
                  </span>
                )}
              </div>
              <span className="truncate">{t.shiftShort}</span>
            </button>

            {/* 5. Profile / More Drawer */}
            <button
              type="button"
              onClick={onOpenProfile}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition cursor-pointer ${
                ['reports', 'admin', 'settings'].includes(activeTab)
                  ? 'text-[#C87D44]'
                  : 'text-[#6E5646]'
              }`}
            >
              <UserCircle2
                className={`h-5 w-5 ${
                  ['reports', 'admin', 'settings'].includes(activeTab) ? 'stroke-[2.5]' : ''
                }`}
              />
              <span className="truncate">{t.profileShort}</span>
            </button>
          </div>
        ) : (
          /* Barista-only simplified 2-item dock */
          <div className="mx-auto grid max-w-xs grid-cols-2 items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('barista')}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-xs font-bold cursor-pointer ${
                activeTab === 'barista' ? 'text-[#C87D44]' : 'text-[#6E5646]'
              }`}
            >
              <ChefHat className="h-5 w-5" />
              <span>{t.barista}</span>
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-xs font-bold text-[#6E5646] cursor-pointer"
            >
              <UserCircle2 className="h-5 w-5" />
              <span>{t.profileShort}</span>
            </button>
          </div>
        )}
      </nav>
    </div>
  );
}
