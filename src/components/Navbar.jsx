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
  LogOut,
  Wifi,
  WifiOff,
  RefreshCw,
} from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  settings,
  pendingBaristaCount,
  lowStockCount,
  currentStaff,
  onLogout,
  isOnline = true,
  pendingSyncCount = 0,
  phonePreview,
  setPhonePreview,
  hideViewToggle,
}) {
  const allTabs = [
    { id: 'pos', label: 'លក់ទំនិញ', icon: Store, roles: ['cashier', 'manager'] },
    {
      id: 'barista',
      label: 'អ្នកឆុង',
      icon: ChefHat,
      badge: pendingBaristaCount,
      roles: ['cashier', 'barista', 'manager'],
    },
    {
      id: 'shift',
      label: 'វេន & ស្តុក',
      icon: PackageCheck,
      badge: lowStockCount,
      badgeAlert: lowStockCount > 0,
      roles: ['cashier', 'manager'],
    },
    { id: 'reports', label: 'របាយការណ៍', icon: BarChart3, roles: ['manager', 'cashier'] },
    { id: 'admin', label: 'មុខទំនិញ', icon: Coffee, roles: ['manager'] },
    { id: 'settings', label: 'ការកំណត់', icon: Settings, roles: ['manager'] },
  ];

  const tabs = allTabs.filter((t) => !currentStaff || t.roles.includes(currentStaff.role));

  return (
    <header className="sticky top-0 z-30 bg-[#3B2113] text-white shadow-md">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-2.5">
        {/* Brand & Staff */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-black shadow-sm sm:h-10 sm:w-10">
              <img src="/images/logo-dark.png" alt="Logo" className="h-full w-full object-cover" />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight tracking-wide text-[#F7E5CE] sm:text-base">
                {settings.shopNameKh}
              </h1>
              <p className="text-[10px] font-medium tracking-wider text-[#D8B899]">
                {currentStaff ? currentStaff.name : settings.shopNameEn}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:hidden">
            <span
              className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                !isOnline
                  ? 'bg-red-500/20 text-red-200'
                  : pendingSyncCount > 0
                  ? 'bg-amber-500/20 text-amber-200'
                  : 'bg-emerald-500/20 text-emerald-200'
              }`}
            >
              {!isOnline ? <WifiOff className="h-3 w-3" /> : <Wifi className="h-3 w-3" />}
              {pendingSyncCount > 0 ? pendingSyncCount : ''}
            </span>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#F7E5CE] hover:bg-white/20 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>ចេញ</span>
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs + View Toggle */}
        <div className="flex items-center justify-between gap-2">
          <nav className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (phonePreview && setPhonePreview) setPhonePreview(false);
                  }}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer whitespace-nowrap sm:px-3 sm:py-2 ${
                    isActive
                      ? 'bg-[#C87D44] text-white shadow-sm'
                      : 'text-[#EBD9C8] hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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

          {/* Desktop / Phone Preview Toggle + Sync + Logout */}
          <div className="hidden shrink-0 items-center gap-2 md:flex">
            <span
              title={
                !isOnline
                  ? 'គ្មានអ៊ីនធឺណិត (រក្សាទុកក្នុងម៉ាស៊ីនសិន)'
                  : pendingSyncCount > 0
                  ? `កំពុង Sync ${pendingSyncCount} កុម្ម៉ង់`
                  : 'ភ្ជាប់អ៊ីនធឺណិតល្អ'
              }
              className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
                !isOnline
                  ? 'bg-red-500/20 text-red-200'
                  : pendingSyncCount > 0
                  ? 'bg-amber-500/20 text-amber-200'
                  : 'bg-emerald-500/20 text-emerald-200'
              }`}
            >
              {!isOnline ? (
                <WifiOff className="h-3.5 w-3.5" />
              ) : pendingSyncCount > 0 ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Wifi className="h-3.5 w-3.5" />
              )}
              <span>
                {!isOnline ? 'Offline' : pendingSyncCount > 0 ? `Sync (${pendingSyncCount})` : 'Online'}
              </span>
            </span>
            {!hideViewToggle && setPhonePreview && (
              <div className="flex items-center rounded-xl bg-white/10 p-1">
                <button
                  type="button"
                  onClick={() => setPhonePreview(false)}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    !phonePreview
                      ? 'bg-[#C87D44] text-white shadow-xs'
                      : 'text-[#EBD9C8] hover:text-white'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  <span>កុំព្យូទ័រ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhonePreview(true)}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    phonePreview
                      ? 'bg-[#C87D44] text-white shadow-xs'
                      : 'text-[#EBD9C8] hover:text-white'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>ទូរសព្ទ</span>
                </button>
              </div>
            )}

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title="ប្ដូរអ្នកប្រើប្រាស់ (Lock)"
                className="flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-[#F7E5CE] hover:bg-white/20 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
