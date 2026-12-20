import React from 'react';
import { Coffee, Wallet, BarChart3, Settings, Wifi, WifiOff } from 'lucide-react';
import { hapticLight } from '../utils/haptics';

export default function Navbar({
  activeTab,
  setActiveTab,
  settings,
  cartCount = 0,
  isOnline = true,
  pendingSyncCount = 0,
  lang = 'km',
  onHeaderScrollTop,
}) {
  const tabs = [
    { id: 'menu', label: lang === 'en' ? 'Menu' : 'មុខទំនិញ', icon: Coffee, badge: cartCount },
    { id: 'expenses', label: lang === 'en' ? 'Expenses' : 'ចំណាយ', icon: Wallet },
    { id: 'reports', label: lang === 'en' ? 'Reports' : 'របាយការណ៍', icon: BarChart3 },
    { id: 'settings', label: lang === 'en' ? 'Settings' : 'កំណត់', icon: Settings },
  ];

  const activeLabel =
    tabs.find((t) => t.id === activeTab)?.label ||
    (activeTab === 'admin' ? 'កែមុខទំនិញ' : 'មុខទំនិញ');

  return (
    <header
      onClick={onHeaderScrollTop}
      className="no-print pt-safe sticky top-0 z-30 bg-[#3B2113] text-white shadow-md"
    >
      <div className="mx-auto flex h-14 max-w-[1500px] items-center justify-between gap-2 px-3 sm:px-4">
        {/* Left: Crisp Avatar Logo + Shop Name */}
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/images/logo-avatar.png"
            alt="Logo"
            className="h-9 w-9 shrink-0 rounded-full border border-[#C87D44] bg-black object-cover sm:h-10 sm:w-10"
          />
          <div className="min-w-0">
            <h1 className="truncate text-sm font-extrabold leading-tight text-[#F7E5CE] sm:text-base">
              {lang === 'en' ? settings.shopNameEn : settings.shopNameKh}
            </h1>
            <p className="truncate text-[11px] font-medium text-[#D8B899]">{activeLabel}</p>
          </div>
        </div>

        {/* Center: Desktop 4 Tabs */}
        <nav className="hidden items-center gap-1.5 lg:flex" onClick={(e) => e.stopPropagation()}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive =
              activeTab === tab.id || (tab.id === 'settings' && activeTab === 'admin');
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  hapticLight();
                  setActiveTab(tab.id);
                }}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-[#C87D44] text-white shadow-xs'
                    : 'text-[#EBD9C8] hover:bg-white/10'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="tnum rounded-full bg-white/25 px-1.5 py-0.5 text-[10px]">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Single Clean Online Status */}
        <div className="flex shrink-0 items-center" onClick={(e) => e.stopPropagation()}>
          <span
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              !isOnline
                ? 'bg-red-500/25 text-red-200'
                : pendingSyncCount > 0
                ? 'bg-amber-500/25 text-amber-200'
                : 'bg-emerald-500/20 text-emerald-200'
            }`}
          >
            {!isOnline ? <WifiOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
            <span>
              {!isOnline ? 'Offline' : pendingSyncCount > 0 ? `Sync (${pendingSyncCount})` : 'Online'}
            </span>
          </span>
        </div>
      </div>
    </header>
  );
}
