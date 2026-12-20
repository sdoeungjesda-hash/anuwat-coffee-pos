import React, { useState, useMemo } from 'react';
import {
  Calendar,
  TrendingUp,
  TrendingDown,
  Wallet,
  Download,
  Eye,
  Trash2,
  Send,
  BarChart3,
} from 'lucide-react';
import { formatRiel, formatUsd, formatDateTime, isSameDay, isSameMonth } from '../utils/format';
import { sendTelegramDailySummary } from '../utils/telegram';
import { hapticLight } from '../utils/haptics';
import CustomMiniCalendar from './CustomMiniCalendar';
import AnalyticsView from './AnalyticsView';

export default function ReportsView({
  orders = [],
  expenses = [],
  settings,
  onViewReceipt,
  onDeleteOrder,
  onToast,
}) {
  const [filterMode, setFilterMode] = useState('today'); // 'today' | 'month' | 'all' | 'custom'
  const [customDate, setCustomDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [showCalendar, setShowCalendar] = useState(false);
  const [showCharts, setShowCharts] = useState(false);

  const exchangeRate = Number(settings?.exchangeRate) || 4000;

  const filteredOrders = useMemo(() => {
    const now = new Date();
    return orders.filter((o) => {
      if (filterMode === 'today') return isSameDay(o.createdAt, now);
      if (filterMode === 'month') return isSameMonth(o.createdAt, now);
      if (filterMode === 'custom') {
        const target = new Date(`${customDate}T00:00:00`);
        return isSameDay(o.createdAt, target);
      }
      return true;
    });
  }, [orders, filterMode, customDate]);

  const filteredExpenses = useMemo(() => {
    const now = new Date();
    return expenses.filter((ex) => {
      const ts = ex.createdAt || ex.date;
      if (filterMode === 'today') return isSameDay(ts, now);
      if (filterMode === 'month') return isSameMonth(ts, now);
      if (filterMode === 'custom') {
        const target = new Date(`${customDate}T00:00:00`);
        return isSameDay(ts, target);
      }
      return true;
    });
  }, [expenses, filterMode, customDate]);

  const stats = useMemo(() => {
    let totalRevenue = 0;
    let totalCups = 0;
    let cashSales = 0;
    let khqrSales = 0;
    const itemMap = new Map();

    filteredOrders.forEach((o) => {
      const amt = Number(o.total) || 0;
      totalRevenue += amt;
      if (o.paymentMethod === 'khqr') khqrSales += amt;
      else if (o.paymentMethod === 'split') {
        cashSales += Number(o.splitCashRiel) || 0;
        khqrSales += Number(o.splitKhqrRiel) || 0;
      } else cashSales += amt;

      (o.items || []).forEach((entry) => {
        totalCups += entry.qty || 1;
        const prev = itemMap.get(entry.item.id) || {
          id: entry.item.id,
          name: entry.item.name,
          image: entry.item.image,
          qty: 0,
          revenue: 0,
        };
        prev.qty += entry.qty || 1;
        prev.revenue += (entry.unitPrice || 0) * (entry.qty || 1);
        itemMap.set(entry.item.id, prev);
      });
    });

    let totalExpenses = 0;
    let cashExpenses = 0;
    let khqrExpenses = 0;
    filteredExpenses.forEach((ex) => {
      const amt = Number(ex.amountRiel) || 0;
      totalExpenses += amt;
      if (ex.paymentMethod === 'khqr') khqrExpenses += amt;
      else cashExpenses += amt;
    });

    return {
      totalRevenue,
      totalCups,
      cashSales,
      khqrSales,
      totalExpenses,
      cashExpenses,
      khqrExpenses,
      netProfit: totalRevenue - totalExpenses,
      topItems: Array.from(itemMap.values())
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 8),
    };
  }, [filteredOrders, filteredExpenses]);

  const periodLabel =
    filterMode === 'today'
      ? 'ថ្ងៃនេះ'
      : filterMode === 'month'
      ? 'ខែនេះ'
      : filterMode === 'custom'
      ? customDate
      : 'ទាំងអស់';

  const handleSendTelegram = async () => {
    hapticLight();
    const res = await sendTelegramDailySummary(
      {
        periodLabel,
        orderCount: filteredOrders.length,
        totalCups: stats.totalCups,
        totalRevenue: stats.totalRevenue,
        cashSales: stats.cashSales,
        khqrSales: stats.khqrSales,
        totalExpenses: stats.totalExpenses,
        cashExpenses: stats.cashExpenses,
        khqrExpenses: stats.khqrExpenses,
      },
      settings
    );
    if (onToast) onToast(res?.ok ? '✅ បានផ្ញើសង្ខេបចូល Telegram' : '⚠️ ផ្ញើមិនបានសម្រេច');
  };

  const exportCsv = () => {
    const headers = ['OrderNumber', 'DateTime', 'Cups', 'PaymentMethod', 'Discount', 'TotalRiel'];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      o.createdAt,
      (o.items || []).reduce((s, i) => s + i.qty, 0),
      o.paymentMethod,
      o.discountAmount,
      o.total,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `coffee-sales-${filterMode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1100px] space-y-3 p-3 sm:p-4">
      {/* Filter & Actions Bar */}
      <div className="ios-glass-card flex flex-wrap items-center justify-between gap-2 rounded-3xl p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'today', label: 'ថ្ងៃនេះ' },
            { id: 'month', label: 'ខែនេះ' },
            { id: 'all', label: 'ទាំងអស់' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                hapticLight();
                setFilterMode(btn.id);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                filterMode === btn.id
                  ? 'bg-accent text-white'
                  : 'bg-[var(--bg-surface-2)] text-[var(--text-secondary)]'
              }`}
            >
              {btn.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setShowCalendar(true);
            }}
            className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
              filterMode === 'custom'
                ? 'bg-accent text-white'
                : 'bg-[var(--bg-surface-2)] text-[var(--text-secondary)]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span className="tnum">{filterMode === 'custom' ? customDate : 'រើសថ្ងៃ'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setShowCharts((s) => !s);
            }}
            className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
              showCharts ? 'bg-accent text-white' : 'bg-[var(--bg-surface-2)] text-[var(--text-secondary)]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>ក្រាហ្វិក</span>
          </button>
          <button
            type="button"
            onClick={handleSendTelegram}
            className="flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Telegram</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredOrders.length === 0}
            className="flex items-center gap-1 rounded-xl bg-[var(--bg-surface-2)] px-2.5 py-1.5 text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* 3 Clean KPI Cards: Sales, Expenses, Net Profit */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="ios-glass-card rounded-3xl p-4">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <span>ការលក់ ({stats.totalCups} កែវ)</span>
            <TrendingUp className="h-4 w-4" />
          </div>
          <div className="tnum mt-1.5 text-xl font-black text-emerald-700 dark:text-emerald-300">
            {formatRiel(stats.totalRevenue)}
          </div>
          <div className="tnum mt-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            {formatUsd(stats.totalRevenue, exchangeRate)} • {filteredOrders.length} វិក្កយបត្រ
          </div>
        </div>

        <div className="ios-glass-card rounded-3xl p-4">
          <div className="flex items-center justify-between text-xs font-bold text-rose-600 dark:text-rose-400">
            <span>ចំណាយទិញចូល</span>
            <TrendingDown className="h-4 w-4" />
          </div>
          <div className="tnum mt-1.5 text-xl font-black text-rose-600 dark:text-rose-300">
            -{formatRiel(stats.totalExpenses)}
          </div>
          <div className="tnum mt-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            -{formatUsd(stats.totalExpenses, exchangeRate)} • {filteredExpenses.length} មុខ
          </div>
        </div>

        <div className="ios-glass-card rounded-3xl border-2 border-[var(--accent)] p-4">
          <div className="flex items-center justify-between text-xs font-bold text-accent">
            <span>ចំណេញសុទ្ធ</span>
            <Wallet className="h-4 w-4" />
          </div>
          <div
            className={`tnum mt-1.5 text-xl font-black ${
              stats.netProfit >= 0 ? 'text-[var(--text-primary)]' : 'text-rose-600'
            }`}
          >
            {formatRiel(stats.netProfit)}
          </div>
          <div className="tnum mt-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            ≈ {formatUsd(stats.netProfit, exchangeRate)}
          </div>
        </div>
      </div>

      {/* Collapsible Visual Charts */}
      {showCharts && (
        <div className="-mx-3">
          <AnalyticsView orders={orders} expenses={expenses} settings={settings} />
        </div>
      )}

      {/* Top Drinks & Order History */}
      <div className="grid gap-3 lg:grid-cols-3">
        <div className="ios-glass-card rounded-3xl p-4">
          <h3 className="mb-3 text-sm font-extrabold">ភេសជ្ជៈលក់ដាច់បំផុត</h3>
          {stats.topItems.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--text-muted)]">មិនទាន់មានទិន្នន័យលក់</p>
          ) : (
            <div className="space-y-2">
              {stats.topItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-2xl bg-[var(--bg-surface-2)] p-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="tnum bg-accent flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-black text-white">
                      {idx + 1}
                    </span>
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-9 w-9 rounded-xl bg-[var(--bg-surface)] object-contain p-0.5"
                    />
                    <div>
                      <div className="text-xs font-bold">{item.name}</div>
                      <div className="tnum text-[10px] text-[var(--text-secondary)]">{item.qty} កែវ</div>
                    </div>
                  </div>
                  <div className="tnum text-xs font-extrabold text-accent">
                    {formatRiel(item.revenue)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ios-glass-card rounded-3xl p-4 lg:col-span-2">
          <h3 className="mb-3 text-sm font-extrabold">ប្រវត្តិវិក្កយបត្រ</h3>
          {filteredOrders.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-muted)]">
              មិនទាន់មានវិក្កយបត្រក្នុងចន្លោះពេលនេះទេ
            </p>
          ) : (
            <div className="space-y-2">
              {filteredOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--bg-surface-2)] px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="tnum font-extrabold">{o.orderNumber}</div>
                    <div className="text-[10px] text-[var(--text-secondary)]">
                      {formatDateTime(o.createdAt)} • {(o.items || []).reduce((s, i) => s + i.qty, 0)} កែវ
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="tnum font-extrabold text-accent">{formatRiel(o.total)}</span>
                    <button
                      type="button"
                      onClick={() => onViewReceipt(o)}
                      className="rounded-xl bg-[var(--bg-surface)] p-1.5 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteOrder(o.id)}
                      className="rounded-xl bg-[var(--bg-surface)] p-1.5 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showCalendar && (
        <CustomMiniCalendar
          selectedDate={customDate}
          onSelect={(ymd) => {
            setCustomDate(ymd);
            setFilterMode('custom');
          }}
          onClose={() => setShowCalendar(false)}
        />
      )}
    </div>
  );
}
