import React, { useRef } from 'react';
import { Home, BarChart3, Coffee, Users, Settings } from 'lucide-react';
import { hapticLight } from '../utils/haptics';
import { useT } from '../utils/i18n';

export default function MobileDock({
  activeTab,
  setActiveTab,
  cartCount = 0,
  lowStockCount = 0,
  onOpenPosModal,
  onScrollHomeTop,
  lang = 'km',
}) {
  const t = useT(lang);
  const lastHomeTapRef = useRef(0);

  const handleHomeTap = () => {
    const now = Date.now();
    if (activeTab === 'home' || now - lastHomeTapRef.current < 320) {
      if (onScrollHomeTop) onScrollHomeTop();
    } else {
      hapticLight();
      setActiveTab('home');
    }
    lastHomeTapRef.current = now;
  };

  const handleTabTap = (tabId) => {
    hapticLight();
    setActiveTab(tabId);
  };

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-40 lg:hidden">
      {/* Soft Blur Backdrop beneath the Floating Dock */}
      <div className="dock-blur-backdrop pointer-events-none absolute inset-x-0 bottom-0 h-24" />

      <div className="pb-safe relative px-3 pt-2">
        <nav
          aria-label="Floating Bottom Dock"
          className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 items-center rounded-[28px] border border-[var(--border-subtle)] px-1.5 py-1.5 shadow-xl"
          style={{
            backgroundColor: 'var(--dock-bg)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
          }}
        >
          {/* 1. Home */}
          <button
            type="button"
            onClick={handleHomeTap}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-bold transition cursor-pointer ${
              activeTab === 'home' ? 'text-accent' : 'text-[var(--text-secondary)]'
            }`}
          >
            <Home className={`h-5 w-5 ${activeTab === 'home' ? 'stroke-[2.5]' : ''}`} />
            <span className="truncate">{lang === 'en' ? 'Home' : 'ទំព័រដើម'}</span>
          </button>

          {/* 2. Analytics */}
          <button
            type="button"
            onClick={() => handleTabTap('analytics')}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-bold transition cursor-pointer ${
              activeTab === 'analytics' ? 'text-accent' : 'text-[var(--text-secondary)]'
            }`}
          >
            <BarChart3 className={`h-5 w-5 ${activeTab === 'analytics' ? 'stroke-[2.5]' : ''}`} />
            <span className="truncate">{lang === 'en' ? 'Analytics' : 'វិភាគ'}</span>
          </button>

          {/* 3. Center Elevated POS Order Button */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                hapticLight();
                onOpenPosModal();
              }}
              aria-label="POS Order"
              className="bg-accent relative -mt-5 flex h-14 w-14 flex-col items-center justify-center rounded-full text-white shadow-lg ring-4 ring-[var(--bg-page)] transition active:scale-95 cursor-pointer"
            >
              <Coffee className="h-6 w-6" />
              {cartCount > 0 && (
                <span className="tnum absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white shadow-sm">
                  {cartCount}
                </span>
              )}
            </button>
          </div>

          {/* 4. Customers & Stock */}
          <button
            type="button"
            onClick={() => handleTabTap('inventory')}
            className={`relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-bold transition cursor-pointer ${
              activeTab === 'inventory' ? 'text-accent' : 'text-[var(--text-secondary)]'
            }`}
          >
            <div className="relative">
              <Users className={`h-5 w-5 ${activeTab === 'inventory' ? 'stroke-[2.5]' : ''}`} />
              {lowStockCount > 0 && (
                <span className="tnum absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-extrabold text-white">
                  {lowStockCount}
                </span>
              )}
            </div>
            <span className="truncate">{lang === 'en' ? 'Stock' : 'ស្តុក/ភ្ញៀវ'}</span>
          </button>

          {/* 5. Settings */}
          <button
            type="button"
            onClick={() => handleTabTap('settings')}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-bold transition cursor-pointer ${
              activeTab === 'settings' ? 'text-accent' : 'text-[var(--text-secondary)]'
            }`}
          >
            <Settings className={`h-5 w-5 ${activeTab === 'settings' ? 'stroke-[2.5]' : ''}`} />
            <span className="truncate">{t.settings}</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
