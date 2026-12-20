import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Check,
  ChevronRight,
  ArrowUp,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  Download,
  Send,
} from 'lucide-react';
import { CATEGORIES } from '../data/menuData';
import { formatRiel, formatUsd, isSameDay } from '../utils/format';
import { sendTelegramDailySummary } from '../utils/telegram';
import { hapticLight } from '../utils/haptics';
import SubHeader from './SubHeader';
import CustomMiniCalendar from './CustomMiniCalendar';

const CAT_COLORS = ['#2563EB', '#D97706', '#059669', '#7C3AED', '#DC2626', '#0891B2', '#4F46E5', '#BE123C'];

export default function ReportsView({
  orders = [],
  expenses = [],
  settings,
  onOpenInvoices,
  onToast,
}) {
  const [range, setRange] = useState('today'); // 'today' | '7d' | '30d' | 'custom'
  const [customDate, setCustomDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [showCalendar, setShowCalendar] = useState(false);

  const exchangeRate = Number(settings?.exchangeRate) || 4000;

  const inRange = (isoStr) => {
    if (!isoStr) return false;
    const d = new Date(isoStr);
    const now = new Date();
    if (range === 'today') return isSameDay(isoStr, now);
    if (range === 'custom') return isSameDay(isoStr, new Date(`${customDate}T00:00:00`));
    const days = range === '7d' ? 7 : 30;
    const cutoff = new Date(now.getTime() - days * 86400000);
    return d >= cutoff && d <= now;
  };

  const filteredOrders = useMemo(() => orders.filter((o) => inRange(o.createdAt)), [orders, range, customDate]);
  const filteredRecords = useMemo(
    () => expenses.filter((e) => inRange(e.createdAt || e.date)),
    [expenses, range, customDate]
  );

  const analytics = useMemo(() => {
    let sales = 0;
    let totalCups = 0;
    let cashSales = 0;
    let khqrSales = 0;
    const catMap = new Map();
    const prodMap = new Map();
    const hourlySlots = [
      { label: '6-9 AM', minH: 6, maxH: 9, amount: 0 },
      { label: '9-12 PM', minH: 9, maxH: 12, amount: 0 },
      { label: '12-3 PM', minH: 12, maxH: 15, amount: 0 },
      { label: '3-6 PM', minH: 15, maxH: 18, amount: 0 },
      { label: '6-9 PM', minH: 18, maxH: 22, amount: 0 },
    ];

    filteredOrders.forEach((o) => {
      const total = Number(o.total) || 0;
      sales += total;
      if (o.paymentMethod === 'khqr') khqrSales += total;
      else cashSales += total;

      const hr = new Date(o.createdAt).getHours();
      const slot = hourlySlots.find((s) => hr >= s.minH && hr < s.maxH);
      if (slot) slot.amount += total;

      (o.items || []).forEach((it) => {
        const qty = Number(it.qty) || 1;
        const line = (Number(it.unitPrice) || 0) * qty;
        totalCups += qty;

        const cid = it.item?.categoryId || 'other';
        catMap.set(cid, (catMap.get(cid) || 0) + line);

        const pid = it.item?.id || it.item?.name;
        const prev = prodMap.get(pid) || { name: it.item?.name || 'Drink', qty: 0 };
        prev.qty += qty;
        prodMap.set(pid, prev);
      });
    });

    let purchases = 0;
    let generalExpenses = 0;
    filteredRecords.forEach((r) => {
      const amt = Number(r.amountRiel) || 0;
      if (r.recordType === 'purchase' || String(r.category || '').startsWith('[ទិញចូល]')) {
        purchases += amt;
      } else {
        generalExpenses += amt;
      }
    });

    const profit = sales - purchases - generalExpenses;

    const realCats = CATEGORIES.filter((c) => c.id !== 'all' && c.id !== 'bestseller');
    const byCategory = realCats
      .map((c, idx) => ({
        id: c.id,
        name: c.name,
        amount: catMap.get(c.id) || 0,
        color: CAT_COLORS[idx % CAT_COLORS.length],
      }))
      .filter((c) => c.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    const bestSellers = Array.from(prodMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);

    return {
      sales,
      totalCups,
      cashSales,
      khqrSales,
      purchases,
      generalExpenses,
      profit,
      byCategory,
      hourlySlots,
      bestSellers,
    };
  }, [filteredOrders, filteredRecords]);

  // Donut segments (Sales Blue, Purchase Orange, Expense Red, Profit Green)
  const donutSegments = useMemo(() => {
    const posProfit = Math.max(0, analytics.profit);
    const parts = [
      { color: '#1D4ED8', val: analytics.sales },
      { color: '#F59E0B', val: analytics.purchases },
      { color: '#EF4444', val: analytics.generalExpenses },
      { color: '#16A34A', val: posProfit },
    ];
    const sum = parts.reduce((s, p) => s + p.val, 0);
    if (sum === 0) return [{ color: '#E5E7EB', dash: 100, offset: 0 }];
    let acc = 0;
    return parts
      .filter((p) => p.val > 0)
      .map((p) => {
        const dash = (p.val / sum) * 100;
        const seg = { color: p.color, dash, offset: 100 - acc };
        acc += dash;
        return seg;
      });
  }, [analytics]);

  const handleSendTelegram = async () => {
    hapticLight();
    const label =
      range === 'today' ? 'ថ្ងៃនេះ' : range === '7d' ? '7 ថ្ងៃចុងក្រោយ' : range === '30d' ? '30 ថ្ងៃចុងក្រោយ' : customDate;
    const res = await sendTelegramDailySummary(
      {
        periodLabel: label,
        orderCount: filteredOrders.length,
        totalCups: analytics.totalCups,
        totalRevenue: analytics.sales,
        cashSales: analytics.cashSales,
        khqrSales: analytics.khqrSales,
        totalExpenses: analytics.purchases + analytics.generalExpenses,
        cashExpenses: analytics.purchases + analytics.generalExpenses,
        khqrExpenses: 0,
      },
      settings
    );
    if (onToast) onToast(res?.ok ? '✅ បានផ្ញើរបាយការណ៍ចូល Telegram' : '⚠️ ផ្ញើមិនបានសម្រេច');
  };

  const handleDownloadCsv = () => {
    const headers = ['OrderNumber', 'DateTime', 'Customer', 'Cups', 'PaymentMethod', 'TotalRiel'];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      o.createdAt,
      o.customerName || 'General',
      (o.items || []).reduce((s, i) => s + i.qty, 0),
      o.paymentMethod,
      o.total,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anuwat-coffee-report-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxHourVal = Math.max(1, ...analytics.hourlySlots.map((s) => s.amount));
  const maxBestQty = analytics.bestSellers[0]?.qty || 1;

  return (
    <div className="min-h-dvh bg-[#F3F4F6]">
      <SubHeader
        title="Reports (របាយការណ៍)"
        rightSlot={
          <button
            type="button"
            onClick={handleSendTelegram}
            className="flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Telegram</span>
          </button>
        }
      />

      <div className="mx-auto max-w-2xl space-y-3.5 p-3.5">
        {/* 1. Date Filter Card matching video 00:18 */}
        <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-gray-700">ថ្ងៃលក់ (Sale on)</span>
            <button
              type="button"
              onClick={() => setShowCalendar(true)}
              className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-800 cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5 text-[#5B1321]" />
              <span className="tnum">{customDate}</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'today', label: 'ថ្ងៃនេះ (Today)' },
              { id: '7d', label: '7 ថ្ងៃមុន' },
              { id: '30d', label: '30 ថ្ងៃមុន' },
            ].map((b) => {
              const active = range === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setRange(b.id);
                  }}
                  className={`flex items-center justify-center gap-1 rounded-lg border py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'border-[#5B1321] bg-[#5B1321] text-white'
                      : 'border-gray-300 bg-white text-gray-700'
                  }`}
                >
                  {active && <Check className="h-3.5 w-3.5" />}
                  <span>{b.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Donut Summary Card matching video 00:18–00:19 */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-2xs">
          <div className="relative mx-auto h-44 w-44">
            <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
              {donutSegments.map((seg, idx) => (
                <circle
                  key={idx}
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth="3.8"
                  strokeDasharray={`${seg.dash} ${100 - seg.dash}`}
                  strokeDashoffset={seg.offset}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-semibold text-gray-500">ការលក់សរុប</span>
              <span className="tnum text-lg font-black text-gray-900">
                {formatRiel(analytics.sales)}
              </span>
              <span className="tnum text-xs font-bold text-emerald-700">
                {formatUsd(analytics.sales, exchangeRate)}
              </span>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-gray-700">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1D4ED8]" />
              លក់: {formatRiel(analytics.sales)}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
              ទិញចូល: {formatRiel(analytics.purchases)}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" />
              ចំណាយ: {formatRiel(analytics.generalExpenses)}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
              ចំណេញ: {formatRiel(analytics.profit)}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenInvoices}
            className="mt-4 flex w-full items-center justify-between border-t border-gray-100 pt-3 text-xs font-bold text-gray-700 hover:text-[#5B1321] cursor-pointer"
          >
            <span>មើលវិក្កយបត្រលម្អិត (View Detail)</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* 3. 2x2 Summary Tiles matching video 00:19–00:21 */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-2xs">
            <div className="flex items-start justify-between">
              <span className="text-xs font-bold text-gray-700">វិក្កយបត្រសរុប</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-purple-700">
                <ArrowUp className="h-4 w-4" />
              </span>
            </div>
            <div className="tnum mt-3 text-base font-extrabold text-gray-900">
              {filteredOrders.length}{' '}
              <span className="text-xs font-semibold text-gray-500">
                ({analytics.totalCups} កែវ)
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-2xs">
            <div className="flex items-start justify-between">
              <span className="text-xs font-bold text-gray-700">ទិញចូលសរុប</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-pink-100 text-pink-600">
                <ShoppingCart className="h-4 w-4" />
              </span>
            </div>
            <div className="tnum mt-3 text-base font-extrabold text-gray-900">
              {formatRiel(analytics.purchases)}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-2xs">
            <div className="flex items-start justify-between">
              <span className="text-xs font-bold text-gray-700">ចំណាយសរុប</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <DollarSign className="h-4 w-4" />
              </span>
            </div>
            <div className="tnum mt-3 text-base font-extrabold text-gray-900">
              {formatRiel(analytics.generalExpenses)}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-2xs">
            <div className="flex items-start justify-between">
              <span className="text-xs font-bold text-gray-700">ចំណេញសុទ្ធ</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>
            <div
              className={`tnum mt-3 text-base font-extrabold ${
                analytics.profit >= 0 ? 'text-emerald-700' : 'text-red-600'
              }`}
            >
              {formatRiel(analytics.profit)}
            </div>
          </div>
        </div>

        {/* 4. Sales by Category matching video 00:21 */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-2xs">
          <h3 className="mb-3 text-sm font-bold text-gray-900">ការលក់តាមប្រភេទ (Sales by Category)</h3>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="w-32 truncate font-semibold text-gray-700">ទាំងអស់ (All)</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-blue-600"
                  style={{ width: analytics.sales > 0 ? '100%' : '0%' }}
                />
              </div>
              <span className="tnum w-24 text-right font-bold">{formatRiel(analytics.sales)}</span>
            </div>

            {analytics.byCategory.map((cat) => {
              const pct = analytics.sales > 0 ? Math.round((cat.amount / analytics.sales) * 100) : 0;
              return (
                <div key={cat.id} className="flex items-center justify-between gap-3">
                  <span className="w-32 truncate text-gray-600">{cat.name}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                    />
                  </div>
                  <span className="tnum w-24 text-right font-bold">{formatRiel(cat.amount)}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5. Hourly Sales Bar Chart matching video 00:22 */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-2xs">
          <h3 className="mb-3 text-sm font-bold text-gray-900">ម៉ោងលក់ដាច់ (Hourly Sales)</h3>
          <div className="flex h-40 items-end justify-between gap-2 border-b border-gray-200 px-2 pb-1">
            {analytics.hourlySlots.map((slot) => {
              const hPct = Math.round((slot.amount / maxHourVal) * 82);
              return (
                <div key={slot.label} className="flex h-full flex-1 flex-col items-center justify-end">
                  {slot.amount > 0 && (
                    <span className="tnum mb-1 text-[9px] font-bold text-blue-700">
                      {formatUsd(slot.amount, exchangeRate)}
                    </span>
                  )}
                  <div
                    className="w-7 rounded-t bg-blue-600 transition-all"
                    style={{ height: `${slot.amount > 0 ? Math.max(8, hPct) : 2}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 flex justify-between px-1 text-[10px] font-semibold text-gray-500">
            {analytics.hourlySlots.map((slot) => (
              <span key={slot.label} className="flex-1 text-center">
                {slot.label}
              </span>
            ))}
          </div>
        </div>

        {/* 6. Best Selling Product matching video 00:23 */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-2xs">
          <h3 className="mb-3 text-sm font-bold text-gray-900">
            ភេសជ្ជៈលក់ដាច់បំផុត (Best Selling Product)
          </h3>
          {analytics.bestSellers.length === 0 ? (
            <p className="py-6 text-center text-xs text-gray-400">មិនទាន់មានទិន្នន័យលក់</p>
          ) : (
            <div className="space-y-3">
              {analytics.bestSellers.map((prod) => {
                const wPct = Math.max(22, Math.round((prod.qty / maxBestQty) * 100));
                return (
                  <div key={prod.name} className="space-y-1">
                    <div className="text-xs font-semibold text-gray-700">{prod.name}</div>
                    <div className="w-full rounded-full bg-gray-100">
                      <div
                        className="tnum flex h-5 items-center justify-center rounded-full bg-[#5B1321] text-[10px] font-bold text-white"
                        style={{ width: `${wPct}%` }}
                      >
                        {prod.qty}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={filteredOrders.length === 0}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 py-2.5 text-xs font-bold text-gray-800 hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
          >
            <span>Download Report</span>
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showCalendar && (
        <CustomMiniCalendar
          selectedDate={customDate}
          onSelect={(ymd) => {
            setCustomDate(ymd);
            setRange('custom');
          }}
          onClose={() => setShowCalendar(false)}
        />
      )}
    </div>
  );
}
