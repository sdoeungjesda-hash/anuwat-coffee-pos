import React from 'react';
import {
  ArrowLeftRight,
  Store,
  ReceiptText,
  Boxes,
  TrendingDown,
  Send,
  Layers,
  Coffee,
  Users,
  Wifi,
  WifiOff,
  LayoutGrid,
} from 'lucide-react';
import { hapticLight } from '../utils/haptics';

export default function HomeGridView({
  settings,
  isOnline = true,
  pendingSyncCount = 0,
  lang = 'km',
  onToggleLang,
  onOpenModule,
  onSendTelegramToday,
  menuCount = 54,
  ordersTodayCount = 0,
  lowStockCount = 0,
}) {
  const operations = [
    {
      id: 'purchase',
      label: lang === 'en' ? 'Purchase' : 'ទិញចូល',
      sub: lang === 'en' ? 'Stock In' : 'ទិញវត្ថុធាតុដើម',
      icon: ArrowLeftRight,
    },
    {
      id: 'sale',
      label: lang === 'en' ? 'Sale' : 'លក់ចេញ',
      sub: lang === 'en' ? 'POS Counter' : 'លក់ភេសជ្ជៈ',
      icon: Store,
      highlight: true,
    },
    {
      id: 'invoices',
      label: lang === 'en' ? 'Invoice' : 'វិក្កយបត្រ',
      sub: ordersTodayCount > 0 ? `${ordersTodayCount} ថ្ងៃនេះ` : 'បញ្ជីលក់',
      icon: ReceiptText,
      badge: ordersTodayCount > 0 ? ordersTodayCount : null,
    },
    {
      id: 'inventory',
      label: lang === 'en' ? 'Inventory' : 'ស្តុកទំនិញ',
      sub: lowStockCount > 0 ? `ជិតអស់ ${lowStockCount}` : 'គ្រប់គ្រងស្តុក',
      icon: Boxes,
      badge: lowStockCount > 0 ? lowStockCount : null,
      alertBadge: lowStockCount > 0,
    },
    {
      id: 'expense',
      label: lang === 'en' ? 'Expense' : 'ចំណាយ',
      sub: lang === 'en' ? 'Daily Costs' : 'ចំណាយប្រចាំថ្ងៃ',
      icon: TrendingDown,
    },
    {
      id: 'telegram',
      label: lang === 'en' ? 'Close Day' : 'បិទបញ្ជី',
      sub: 'ផ្ញើចូល Telegram',
      icon: Send,
      onClick: onSendTelegramToday,
    },
  ];

  const overviews = [
    {
      id: 'categories',
      label: lang === 'en' ? '1. Category' : '1. ប្រភេទម៉ឺនុយ',
      icon: Layers,
    },
    {
      id: 'products',
      label: lang === 'en' ? `2. Products (${menuCount})` : `2. មុខភេសជ្ជៈ (${menuCount})`,
      icon: Coffee,
    },
    {
      id: 'customers',
      label: lang === 'en' ? '3. Customer' : '3. អតិថិជន',
      icon: Users,
    },
  ];

  return (
    <div className="min-h-dvh bg-[#F3F4F6]">
      {/* Solid Burgundy Top Store Header (matching reference video 00:00) */}
      <header className="pt-safe sticky top-0 z-30 bg-[#5B1321] text-white shadow-sm">
        <div className="mx-auto flex h-15 max-w-4xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <img
              src="/images/logo-avatar.png"
              alt="Shop Logo"
              className="h-10 w-10 rounded-full border-2 border-white/80 bg-black object-cover"
            />
            <div>
              <h1 className="text-sm font-bold leading-tight sm:text-base">
                {lang === 'en' ? settings.shopNameEn : settings.shopNameKh}
              </h1>
              <p className="text-[11px] text-white/75">Admin • Owner</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                hapticLight();
                onToggleLang();
              }}
              className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/25 cursor-pointer"
            >
              {lang === 'km' ? 'EN' : 'ខ្មែរ'}
            </button>
            <span
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                !isOnline
                  ? 'bg-red-500/30 text-red-100'
                  : pendingSyncCount > 0
                  ? 'bg-amber-500/30 text-amber-100'
                  : 'bg-emerald-500/25 text-emerald-100'
              }`}
            >
              {!isOnline ? <WifiOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
              <span>{!isOnline ? 'Offline' : 'Online'}</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main Grid Body */}
      <div className="mx-auto max-w-4xl space-y-5 p-4">
        {/* Section 1: Operation */}
        <section>
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1F2937]">
            <LayoutGrid className="h-4 w-4 text-[#5B1321]" />
            <span>{lang === 'en' ? 'Operation' : 'ប្រតិបត្តិការ (Operation)'}</span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {operations.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => {
                    hapticLight();
                    if (tile.onClick) tile.onClick();
                    else onOpenModule(tile.id);
                  }}
                  className={`relative flex flex-col items-center justify-center rounded-xl bg-white px-2 py-5 text-center shadow-[0_1px_3px_rgba(0,0,0,0.05)] transition active:scale-95 cursor-pointer ${
                    tile.highlight
                      ? 'ring-2 ring-[#5B1321]'
                      : 'border border-gray-100 hover:border-gray-200'
                  }`}
                >
                  {tile.badge && (
                    <span
                      className={`tnum absolute right-2 top-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white ${
                        tile.alertBadge ? 'bg-red-600' : 'bg-[#5B1321]'
                      }`}
                    >
                      {tile.badge}
                    </span>
                  )}
                  <div
                    className={`mb-2 flex h-11 w-11 items-center justify-center rounded-xl ${
                      tile.highlight
                        ? 'bg-[#5B1321] text-white'
                        : 'bg-[#FDF2F4] text-[#5B1321]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-bold text-gray-900 sm:text-sm">{tile.label}</span>
                  <span className="mt-0.5 text-[10px] text-gray-500">{tile.sub}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 2: Overview */}
        <section>
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1F2937]">
            <Layers className="h-4 w-4 text-[#5B1321]" />
            <span>{lang === 'en' ? 'Overview' : 'ទិន្នន័យហាង (Overview)'}</span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {overviews.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => {
                    hapticLight();
                    onOpenModule(tile.id);
                  }}
                  className="flex flex-col items-center justify-center rounded-xl border border-gray-100 bg-white px-2 py-5 text-center shadow-[0_1px_3px_rgba(0,0,0,0.05)] transition hover:border-gray-200 active:scale-95 cursor-pointer"
                >
                  <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-[#5B1321]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-bold text-gray-800">{tile.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
