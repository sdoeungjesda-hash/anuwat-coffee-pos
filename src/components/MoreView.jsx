import React from 'react';
import {
  ChefHat,
  PackageCheck,
  Coffee,
  Settings,
  RefreshCw,
  LogOut,
  Monitor,
  Smartphone,
  Clock,
  ChevronRight,
  Languages,
} from 'lucide-react';
import { useT } from '../utils/i18n';

export default function MoreView({
  activeTab,
  setActiveTab,
  settings,
  currentStaff,
  activeShift,
  pendingBaristaCount = 0,
  lowStockCount = 0,
  isUpdating = false,
  onAppUpdate,
  lang = 'km',
  setLang,
  phonePreview,
  setPhonePreview,
  hideViewToggle,
  onLogout,
}) {
  const t = useT(lang);

  const extraNavItems = [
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

  const navItems = extraNavItems.filter(
    (item) => !currentStaff || item.roles.includes(currentStaff.role)
  );

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 p-3 sm:p-4">
      {/* Staff Profile & Shift Card */}
      <section className="overflow-hidden rounded-2xl border border-[#E8DCD0] bg-white shadow-xs">
        <div className="flex items-center gap-3.5 bg-[#3B2113] px-4 py-4 text-white sm:px-5">
          <img
            src="/images/logo-avatar.png"
            alt="Logo"
            draggable={false}
            className="h-13 w-13 shrink-0 rounded-full border-2 border-[#C87D44] bg-black object-cover shadow-sm"
          />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-bold text-[#F7E5CE]">
              {currentStaff?.name || settings.shopNameKh}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="inline-block rounded-md bg-[#C87D44] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                {currentStaff?.role || 'OWNER'}
              </span>
              <span className="truncate text-xs text-[#D8B899]">{settings.shopNameKh}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleSelectTab('shift')}
          className="flex w-full items-center justify-between border-t border-[#EFE6DC] bg-[#FAF6F1]/80 px-4 py-3 text-xs font-bold text-[#5C4638] transition hover:bg-[#F3EAE0] cursor-pointer sm:px-5"
        >
          <span className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#C87D44]" />
            <span>{activeShift ? t.shiftOpenStatus : t.shiftClosedStatus}</span>
          </span>
          <ChevronRight className="h-4 w-4 text-[#B59F8A]" />
        </button>
      </section>

      {/* System Functions Card with Subtle Divider Lines */}
      <section className="overflow-hidden rounded-2xl border border-[#E8DCD0] bg-white shadow-xs">
        <div className="border-b border-[#F2E9DF] bg-[#FAF6F1]/60 px-4 py-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#8C7563]">
            {t.navigationLabel}
          </h3>
        </div>

        <div className="divide-y divide-[#F0E7DD]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex w-full items-center justify-between px-4 py-3.5 text-sm font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-[#FDF2E9] text-[#A45D28]'
                    : 'text-[#2C1A12] hover:bg-[#FAF6F1] active:bg-[#F7EFE6]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      isActive
                        ? 'bg-[#C87D44] text-white'
                        : 'bg-[#FAF6F1] text-[#8C5832]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>{item.label}</span>
                </span>

                <span className="flex items-center gap-2">
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold text-white ${
                        item.badgeAlert ? 'bg-red-600' : 'bg-[#C87D44]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-[#B59F8A]" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Preferences, Sync & Account Card with Subtle Divider Lines */}
      <section className="overflow-hidden rounded-2xl border border-[#E8DCD0] bg-white shadow-xs">
        <div className="border-b border-[#F2E9DF] bg-[#FAF6F1]/60 px-4 py-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#8C7563]">
            {t.preferencesLabel}
          </h3>
        </div>

        <div className="divide-y divide-[#F0E7DD]">
          {/* Language Switcher Row */}
          <div className="space-y-2.5 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#6E5646]">
              <Languages className="h-4 w-4 text-[#A45D28]" />
              <span>ភាសា / Language</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#FAF6F1] p-1">
              <button
                type="button"
                onClick={() => {
                  setLang('km');
                  localStorage.setItem('anuwat_lang', 'km');
                }}
                className={`rounded-lg py-2.5 text-sm font-bold transition cursor-pointer ${
                  lang === 'km'
                    ? 'bg-[#3B2113] text-white shadow-xs'
                    : 'text-[#5C4638] hover:text-[#2C1A12]'
                }`}
              >
                🇰🇭 ភាសាខ្មែរ
              </button>
              <button
                type="button"
                onClick={() => {
                  setLang('en');
                  localStorage.setItem('anuwat_lang', 'en');
                }}
                className={`rounded-lg py-2.5 text-sm font-bold transition cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[#3B2113] text-white shadow-xs'
                    : 'text-[#5C4638] hover:text-[#2C1A12]'
                }`}
              >
                🇺🇸 English
              </button>
            </div>
          </div>

          {/* Sync & Update Row */}
          <div className="p-4">
            <button
              type="button"
              onClick={onAppUpdate}
              disabled={isUpdating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C87D44] px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-[#B26A34] cursor-pointer"
            >
              <RefreshCw className={`h-5 w-5 ${isUpdating ? 'animate-spin' : ''}`} />
              <span>{isUpdating ? t.updating : t.syncAndUpdateFull}</span>
            </button>
          </div>

          {/* Desktop / Phone Preview Toggle (Desktop only) */}
          {!hideViewToggle && setPhonePreview && (
            <div className="hidden p-4 lg:block">
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#FAF6F1] p-1">
                <button
                  type="button"
                  onClick={() => setPhonePreview(false)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-bold cursor-pointer ${
                    !phonePreview ? 'bg-white text-[#2C1A12] shadow-xs' : 'text-[#7A6252]'
                  }`}
                >
                  <Monitor className="h-4 w-4" />
                  <span>{t.desktop}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhonePreview(true)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-bold cursor-pointer ${
                    phonePreview ? 'bg-white text-[#2C1A12] shadow-xs' : 'text-[#7A6252]'
                  }`}
                >
                  <Smartphone className="h-4 w-4" />
                  <span>{t.phone}</span>
                </button>
              </div>
            </div>
          )}

          {/* Logout / Switch Staff Row */}
          <div className="p-4">
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/40 py-3 text-sm font-bold text-red-600 transition hover:bg-red-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>{t.switchStaff}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
