import React from 'react';
import {
  Store,
  BarChart3,
  Coffee,
  Settings,
  Smartphone,
  Monitor,
  ChefHat,
  PackageCheck,
  Wifi,
  WifiOff,
  RefreshCw,
  Languages,
  Menu,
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
  isUpdating = false,
  onAppUpdate,
  lang = 'km',
  onToggleLang,
  onOpenProfile,
  phonePreview,
  setPhonePreview,
  hideViewToggle,
}) {
  const t = useT(lang);

  const allTabs = [
    { id: 'pos', label: t.pos, icon: Store, roles: ['cashier', 'manager'] },
    {
      id: 'barista',
      label: t.barista,
      icon: ChefHat,
      badge: pendingBaristaCount,
      roles: ['cashier', 'barista', 'manager'],
    },
    {
      id: 'shift',
      label: t.shift,
      icon: PackageCheck,
      badge: lowStockCount,
      badgeAlert: lowStockCount > 0,
      roles: ['cashier', 'manager'],
    },
    { id: 'reports', label: t.reports, icon: BarChart3, roles: ['manager', 'cashier'] },
    { id: 'admin', label: t.admin, icon: Coffee, roles: ['manager'] },
    { id: 'settings', label: t.settings, icon: Settings, roles: ['manager'] },
  ];

  const tabs = allTabs.filter((tab) => !currentStaff || tab.roles.includes(currentStaff.role));
  const activeTabObj = allTabs.find((tab) => tab.id === activeTab);

  return (
    <header className="pt-safe sticky top-0 z-30 bg-[#3B2113] text-white shadow-md">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-4">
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
            <p className="truncate text-[10px] font-medium text-[#D8B899]">
              <span className="lg:hidden">{activeTabObj?.label || t.pos} • </span>
              <span>{currentStaff ? currentStaff.role.toUpperCase() : settings.shopNameEn}</span>
            </p>
          </div>
        </div>

        {/* Center: Desktop Horizontal Tabs (hidden on Mobile/Portrait Tablet, handled by MobileDock + ProfileDrawer) */}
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

        {/* Right: Clean Quick Actions + Profile Drawer Button (works across ALL widths!) */}
        <div className="flex shrink-0 items-center gap-1.5">
          {/* Online / Sync Dot */}
          <span
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold sm:text-[11px] ${
              !isOnline
                ? 'bg-red-500/25 text-red-200'
                : pendingSyncCount > 0
                ? 'bg-amber-500/25 text-amber-200'
                : 'bg-emerald-500/20 text-emerald-200'
            }`}
          >
            {!isOnline ? <WifiOff className="h-3 w-3" /> : <Wifi className="h-3 w-3" />}
            <span className="hidden sm:inline">
              {!isOnline ? 'Offline' : pendingSyncCount > 0 ? pendingSyncCount : 'Online'}
            </span>
          </span>

          {/* Language Toggle */}
          <button
            type="button"
            onClick={onToggleLang}
            className="flex h-8 items-center gap-1 rounded-xl bg-white/10 px-2.5 text-[11px] font-bold text-[#F7E5CE] hover:bg-white/20 cursor-pointer"
            title="ប្ដូរភាសា / Switch Language"
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{lang === 'km' ? 'EN' : 'ខ្មែរ'}</span>
          </button>

          {/* Update / Sync Button */}
          <button
            type="button"
            onClick={onAppUpdate}
            disabled={isUpdating}
            title={t.updateBtn}
            className="flex h-8 items-center gap-1 rounded-xl bg-[#C87D44] px-2.5 text-[11px] font-bold text-white hover:bg-[#B26A34] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{isUpdating ? t.updating : t.updateBtn}</span>
          </button>

          {/* Desktop/Phone Preview Toggle (desktop only) */}
          {!hideViewToggle && setPhonePreview && (
            <div className="hidden items-center rounded-xl bg-white/10 p-0.5 xl:flex">
              <button
                type="button"
                onClick={() => setPhonePreview(false)}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                  !phonePreview ? 'bg-[#C87D44] text-white' : 'text-[#EBD9C8]'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPhonePreview(true)}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                  phonePreview ? 'bg-[#C87D44] text-white' : 'text-[#EBD9C8]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Profile / System Menu Drawer Trigger */}
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={t.profileMenuTitle}
            className="flex h-8 items-center gap-1.5 rounded-xl bg-white/15 px-2.5 text-xs font-bold text-[#F7E5CE] hover:bg-white/25 cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
