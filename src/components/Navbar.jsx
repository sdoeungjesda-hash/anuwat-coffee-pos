import React from 'react';
import { Home, BarChart3, Coffee, Users, Settings, Wifi, WifiOff } from 'lucide-react';
import { hapticLight } from '../utils/haptics';

export default function Navbar({
  activeTab,
  setActiveTab,
  settings,
  cartCount = 0,
  lowStockCount = 0,
  isOnline = true,
  pendingSyncCount = 0,
  lang = 'km',
  onOpenPosModal,
  onOpenProfile,
  onHeaderScrollTop,
}) {
  const desktopTabs = [
    { id: 'home', label: lang === 'en' ? 'Home' : 'ទំព័រដើម', icon: Home },
    { id: 'analytics', label: lang === 'en' ? 'Analytics' : 'វិភាគ', icon: BarChart3 },
    { id: 'inventory', label: lang === 'en' ? 'Stock & VIP' : 'ស្តុក & ភ្ញៀវ', icon: Users, badge: lowStockCount },
    { id: 'settings', label: lang === 'en' ? 'Settings' : 'កំណត់', icon: Settings },
  ];

  const activeLabel =
    desktopTabs.find((t) => t.id === activeTab)?.label ||
    (activeTab === 'barista' ? 'អ្នកឆុង KDS' : activeTab === 'admin' ? 'ម៉ឺនុយភេសជ្ជៈ' : 'ទំព័រដើម');

  return (
    <header
      onClick={onHeaderScrollTop}
      className="no-print modal-header-safe sticky top-0 z-30 border-b border-[var(--border-subtle)] px-3 shadow-2xs"
      style={{
        backgroundColor: 'var(--header-bg)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
      }}
    >
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-2">
        {/* Left: Avatar (tap to open Profile Drawer) + Shop Title */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            hapticLight();
            onOpenProfile();
          }}
          className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer"
        >
          <img
            src="/images/logo-avatar.png"
            alt="Logo"
            className="border-accent h-9 w-9 shrink-0 rounded-full border-2 bg-black object-cover"
          />
          <div className="min-w-0">
            <h1 className="truncate text-sm font-extrabold leading-tight">
              {lang === 'en' ? settings.shopNameEn : settings.shopNameKh}
            </h1>
            <p className="card-subtitle truncate text-[11px] font-medium text-[var(--text-secondary)]">
              {activeLabel}
            </p>
          </div>
        </button>

        {/* Center: Desktop Tabs */}
        <nav
          className="hidden items-center gap-1 lg:flex"
          onClick={(e) => e.stopPropagation()}
        >
          {desktopTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  hapticLight();
                  setActiveTab(tab.id);
                }}
                className={`flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="tnum rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] text-white">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              hapticLight();
              onOpenPosModal();
            }}
            className="bg-accent ml-1 flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold text-white shadow-sm cursor-pointer"
          >
            <Coffee className="h-4 w-4" />
            <span>{lang === 'en' ? 'POS Order' : 'លក់ / POS'}</span>
            {cartCount > 0 && (
              <span className="tnum rounded-full bg-white/25 px-1.5 py-0.5 text-[10px]">
                {cartCount}
              </span>
            )}
          </button>
        </nav>

        {/* Right: Single Clean Online / Sync Pill */}
        <div className="flex shrink-0 items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <span
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              !isOnline
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : pendingSyncCount > 0
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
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
