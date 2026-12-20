import React from 'react';
import {
  X,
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
} from 'lucide-react';
import { useT } from '../utils/i18n';

export default function ProfileDrawer({
  open,
  onClose,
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
  if (!open) return null;
  const t = useT(lang);

  // Only secondary management pages here (POS, Expenses, Reports are already on the Bottom Dock!)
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
    if (phonePreview && setPhonePreview) setPhonePreview(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
      <div className="flex-1" onClick={onClose} />

      <aside className="flex h-full w-[84vw] max-w-[330px] flex-col bg-white shadow-2xl">
        {/* Profile Header */}
        <div className="pt-safe bg-[#3B2113] text-white">
          <div className="flex items-start justify-between px-5 pb-4 pt-4">
            <div className="flex items-center gap-3">
              <img
                src="/images/logo-avatar.png"
                alt="Logo"
                className="h-12 w-12 rounded-full border-2 border-[#C87D44] object-cover shadow-sm"
              />
              <div>
                <h3 className="text-sm font-extrabold text-[#F7E5CE]">
                  {currentStaff?.name || settings.shopNameKh}
                </h3>
                <span className="mt-0.5 inline-block rounded-md bg-[#C87D44] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  {currentStaff?.role || 'OWNER'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-white/10 p-1.5 text-[#F7E5CE] hover:bg-white/20 cursor-pointer"
              aria-label={t.close}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 border-t border-white/10 bg-black/20 px-5 py-2 text-[11px] font-semibold text-[#EBD9C8]">
            <Clock className="h-3.5 w-3.5 text-[#C87D44]" />
            <span>{activeShift ? t.shiftOpenStatus : t.shiftClosedStatus}</span>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {/* Secondary Management Screens */}
          <div>
            <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[#8C7563]">
              {t.navigationLabel}
            </p>
            <div className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                      isActive
                        ? 'bg-[#FDF2E9] text-[#A45D28]'
                        : 'text-[#3B2113] hover:bg-[#FAF6F1]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 ${isActive ? 'text-[#C87D44]' : 'text-[#7A6252]'}`}
                      />
                      <span>{item.label}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      {typeof item.badge === 'number' && item.badge > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white ${
                            item.badgeAlert ? 'bg-red-600' : 'bg-[#C87D44]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                      <ChevronRight className="h-3.5 w-3.5 text-[#B59F8A]" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preferences */}
          <div className="space-y-3 border-t border-[#EFE6DC] pt-4">
            <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-[#8C7563]">
              {t.preferencesLabel}
            </p>

            {/* Segmented Language Switcher */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#FAF6F1] p-1">
              <button
                type="button"
                onClick={() => {
                  setLang('km');
                  localStorage.setItem('anuwat_lang', 'km');
                }}
                className={`rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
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
                className={`rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[#3B2113] text-white shadow-xs'
                    : 'text-[#5C4638] hover:text-[#2C1A12]'
                }`}
              >
                🇺🇸 English
              </button>
            </div>

            {/* Manual Sync & Update */}
            <button
              type="button"
              onClick={onAppUpdate}
              disabled={isUpdating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C87D44] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#B26A34] cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isUpdating ? 'animate-spin' : ''}`} />
              <span>{isUpdating ? t.updating : t.syncAndUpdateFull}</span>
            </button>

            {/* Desktop/Phone Preview Toggle (desktop only) */}
            {!hideViewToggle && setPhonePreview && (
              <div className="hidden grid-cols-2 gap-1.5 rounded-xl bg-[#FAF6F1] p-1 lg:grid">
                <button
                  type="button"
                  onClick={() => {
                    setPhonePreview(false);
                    onClose();
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold cursor-pointer ${
                    !phonePreview ? 'bg-white text-[#2C1A12] shadow-xs' : 'text-[#7A6252]'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  <span>{t.desktop}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPhonePreview(true);
                    onClose();
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold cursor-pointer ${
                    phonePreview ? 'bg-white text-[#2C1A12] shadow-xs' : 'text-[#7A6252]'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>{t.phone}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer Logout */}
        <div className="pb-safe border-t border-[#EFE6DC] bg-[#FAF6F1] p-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>{t.switchStaff}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
