import React from 'react';
import {
  X,
  ChefHat,
  Coffee,
  Printer,
  RefreshCw,
  LogOut,
  Sun,
  Moon,
  ChevronRight,
} from 'lucide-react';
import { hapticLight } from '../utils/haptics';

export default function ProfileDrawer({
  open,
  onClose,
  activeTab,
  setActiveTab,
  settings,
  currentStaff,
  pendingBaristaCount = 0,
  isUpdating = false,
  onAppUpdate,
  uiPrefs,
  onUpdateUiPrefs,
  onLogout,
}) {
  if (!open) return null;

  const isDark =
    uiPrefs.theme === 'dark' ||
    (uiPrefs.theme === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  const items = [
    { id: 'barista', label: 'អេក្រង់អ្នកឆុង (Barista KDS)', icon: ChefHat, badge: pendingBaristaCount },
    { id: 'admin', label: 'គ្រប់គ្រងម៉ឺនុយភេសជ្ជៈ (54 មុខ)', icon: Coffee },
  ];

  return (
    <div className="ios-scrim fixed inset-0 z-50 flex justify-start">
      <aside className="crisp-popup flex h-full w-[82vw] max-w-[320px] flex-col">
        {/* Safe Area Header */}
        <div className="modal-header-safe border-b border-[var(--border-subtle)] px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/images/logo-avatar.png"
                alt="Logo"
                className="border-accent h-11 w-11 rounded-full border-2 object-cover"
              />
              <div>
                <h3 className="text-sm font-extrabold">{settings.shopNameKh}</h3>
                <span className="bg-accent-soft text-accent inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold">
                  {currentStaff?.name || 'ម្ចាស់ហាង (Owner)'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                hapticLight();
                onClose();
              }}
              className="rounded-xl bg-black/5 p-1.5 dark:bg-white/10 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation & Quick Controls */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div className="space-y-1.5">
            <p className="px-1 text-[11px] font-bold text-[var(--text-muted)]">មុខងារបន្ថែម</p>
            {items.map((it) => {
              const Icon = it.icon;
              const active = activeTab === it.id;
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setActiveTab(it.id);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                    active ? 'bg-accent-soft text-accent' : 'bg-[var(--bg-surface-2)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    <span>{it.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    {it.badge > 0 && (
                      <span className="tnum bg-accent rounded-full px-2 py-0.5 text-[10px] text-white">
                        {it.badge}
                      </span>
                    )}
                    <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                hapticLight();
                onClose();
                setTimeout(() => window.print(), 150);
              }}
              className="flex w-full items-center justify-between rounded-2xl bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-xs font-bold cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Printer className="h-4 w-4 text-sky-500" />
                <span>ទាញយករបាយការណ៍ PDF</span>
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            </button>
          </div>

          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={() => {
                hapticLight();
                onUpdateUiPrefs({ theme: isDark ? 'light' : 'dark' });
              }}
              className="flex w-full items-center justify-between rounded-2xl bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-xs font-bold cursor-pointer"
            >
              <span className="flex items-center gap-2">
                {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
                <span>{isDark ? 'ប្ដូរទៅ Crisp Light Mode' : 'ប្ដូរទៅ Dark Mode'}</span>
              </span>
            </button>

            <button
              type="button"
              onClick={onAppUpdate}
              disabled={isUpdating}
              className="bg-accent flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-extrabold text-white cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isUpdating ? 'animate-spin' : ''}`} />
              <span>{isUpdating ? 'កំពុងអាប់ដេត...' : 'Sync & អាប់ដេតកម្មវិធី'}</span>
            </button>
          </div>
        </div>

        {/* Footer Lock */}
        <div className="pb-safe border-t border-[var(--border-subtle)] p-4">
          <button
            type="button"
            onClick={() => {
              hapticLight();
              onClose();
              onLogout();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-500/10 py-2.5 text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>ចាក់សោ / ប្ដូរ PIN</span>
          </button>
        </div>
      </aside>

      <div className="flex-1" onClick={onClose} />
    </div>
  );
}
