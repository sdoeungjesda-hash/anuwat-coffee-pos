import React from 'react';
import {
  Store,
  Wallet,
  BarChart3,
  Coffee,
  Settings,
  ChefHat,
  PackageCheck,
  Wifi,
  WifiOff,
  Menu,
  Search,
} from 'lucide-react';
import { useT } from '../utils/i18n';

export default function Navbar({
  activeTab,
  setActiveTab,
  settings,
  pendingBaristaCount,
  lowStockCount,
  currentStaff,
  isOnline = true,
  pendingSyncCount = 0,
  lang = 'km',
  searchOpen = false,
  hasSearchQuery = false,
  onToggleSearch,
  phonePreview,
  setPhonePreview,
}) {
  const t = useT(lang);

  const allTabs = [
    { id: 'pos', label: t.pos, icon: Store, roles: ['cashier', 'manager'] },
    { id: 'expenses', label: t.expensesShort, icon: Wallet, roles: ['cashier', 'manager'] },
    { id: 'reports', label: t.reports, icon: BarChart3, roles: ['cashier', 'manager'] },
    {
      id: 'shift',
      label: t.shift,
      icon: PackageCheck,
      badge: lowStockCount,
      badgeAlert: lowStockCount > 0,
      roles: ['cashier', 'manager'],
    },
    {
      id: 'barista',
      label: t.barista,
      icon: ChefHat,
      badge: pendingBaristaCount,
      roles: ['cashier', 'barista', 'manager'],
    },
    { id: 'admin', label: t.admin, icon: Coffee, roles: ['manager'] },
    { id: 'settings', label: t.settings, icon: Settings, roles: ['manager'] },
  ];

  const tabs = allTabs.filter((tab) => !currentStaff || tab.roles.includes(currentStaff.role));
  const activeTabLabel =
    activeTab === 'more'
      ? t.profileShort
      : allTabs.find((tab) => tab.id === activeTab)?.label || t.pos;

  return (
    <header className="pt-safe sticky top-0 z-30 bg-[#3B2113] text-white shadow-md">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-4">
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
            <p className="truncate text-[11px] font-medium text-[#D8B899]">
              <span className="lg:hidden">{activeTabLabel}</span>
              <span className="hidden lg:inline">
                {currentStaff ? currentStaff.name : settings.shopNameEn}
              </span>
            </p>
          </div>
        </div>

        {/* Center: Desktop Horizontal Tabs */}
        <nav className="hidden items-center gap-1 lg:flex">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (phonePreview && setPhonePreview) setPhonePreview(false);
                }}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#C87D44] text-white shadow-xs'
                    : 'text-[#EBD9C8] hover:bg-white/10'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      tab.badgeAlert ? 'bg-red-500 text-white' : 'bg-white/20 text-white'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Search Toggle (on POS) + Clean Connection Pill */}
        <div className="flex shrink-0 items-center gap-2">
          {activeTab === 'pos' && onToggleSearch && (
            <button
              type="button"
              onClick={onToggleSearch}
              aria-label="ស្វែងរកភេសជ្ជៈ"
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition cursor-pointer ${
                searchOpen || hasSearchQuery
                  ? 'bg-[#C87D44] text-white shadow-xs'
                  : 'bg-white/12 text-[#F7E5CE] hover:bg-white/20'
              }`}
            >
              <Search className="h-4 w-4" />
            </button>
          )}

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

          {/* More / Account page trigger — Desktop only (Mobile already has it in Bottom Dock) */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('more');
              if (phonePreview && setPhonePreview) setPhonePreview(false);
            }}
            aria-label={t.profileMenuTitle}
            className={`hidden h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold lg:flex cursor-pointer ${
              activeTab === 'more'
                ? 'bg-[#C87D44] text-white'
                : 'bg-white/15 text-[#F7E5CE] hover:bg-white/25'
            }`}
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
