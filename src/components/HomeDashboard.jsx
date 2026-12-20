import React, { useState, useMemo, useRef } from 'react';
import {
  ChevronDown,
  Coffee,
  TrendingUp,
  TrendingDown,
  Wallet,
  Banknote,
  QrCode,
  Truck,
  Plus,
  Send,
  RefreshCw,
  Trash2,
  Eye,
  Edit3,
} from 'lucide-react';
import CustomMiniCalendar, { KH_MONTHS } from './CustomMiniCalendar';
import { formatRiel, formatUsd, formatDateTime } from '../utils/format';
import { hapticLight } from '../utils/haptics';
import { sendTelegramDailySummary } from '../utils/telegram';

export default function HomeDashboard({
  orders = [],
  expenses = [],
  settings,
  cashConfig,
  onUpdateCashConfig,
  onOpenPosModal,
  onOpenExpenseModal,
  onViewReceipt,
  onDeleteExpense,
  onPullRefresh,
  onToast,
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [filterMode, setFilterMode] = useState('day'); // 'day' | 'month' | 'year'
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const [showCalendar, setShowCalendar] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null); // 'month' | 'year' | 'preset' | null
  const [showGrossProfit, setShowGrossProfit] = useState(false);
  const [showOrdersList, setShowOrdersList] = useState(false);
  const [editingPayables, setEditingPayables] = useState(false);
  const [payablesInput, setPayablesInput] = useState(String(cashConfig?.supplierPayables || 0));
  const [openingCashInput, setOpeningCashInput] = useState(String(cashConfig?.openingCashKhr || 0));

  // Pull-to-refresh state
  const pullStartYRef = useRef(null);
  const [pullDist, setPullDist] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const exchangeRate = Number(settings?.exchangeRate) || 4000;

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const d = new Date(o.createdAt);
      if (filterMode === 'day') return String(o.createdAt).slice(0, 10) === selectedDate;
      if (filterMode === 'month') {
        return d.getFullYear() === selectedYear && d.getMonth() === selectedMonth;
      }
      return d.getFullYear() === selectedYear;
    });
  }, [orders, filterMode, selectedDate, selectedMonth, selectedYear]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((ex) => {
      const ts = ex.createdAt || ex.date;
      const d = new Date(ts);
      if (filterMode === 'day') return String(ts).slice(0, 10) === selectedDate;
      if (filterMode === 'month') {
        return d.getFullYear() === selectedYear && d.getMonth() === selectedMonth;
      }
      return d.getFullYear() === selectedYear;
    });
  }, [expenses, filterMode, selectedDate, selectedMonth, selectedYear]);

  const metrics = useMemo(() => {
    let totalRevenue = 0;
    let totalCups = 0;
    let cashSalesKhr = 0;
    let cashSalesUsdInKhr = 0;
    let khqrSales = 0;

    filteredOrders.forEach((o) => {
      totalRevenue += Number(o.total) || 0;
      if (o.paymentMethod === 'khqr') khqrSales += Number(o.total) || 0;
      else if (o.paymentMethod === 'cash_usd') cashSalesUsdInKhr += Number(o.total) || 0;
      else if (o.paymentMethod === 'split') {
        cashSalesKhr += Number(o.splitCashRiel) || 0;
        khqrSales += Number(o.splitKhqrRiel) || 0;
      } else {
        cashSalesKhr += Number(o.total) || 0;
      }
      (o.items || []).forEach((it) => {
        totalCups += Number(it.qty) || 1;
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

    const estCogs = Math.round(totalRevenue * 0.35);
    const grossProfit = totalRevenue - estCogs;
    const netProfit = totalRevenue - totalExpenses;

    const openingCash = Number(cashConfig?.openingCashKhr) || 0;
    const cashDrawerTotal = openingCash + cashSalesKhr + cashSalesUsdInKhr - cashExpenses;
    const abaBalance = khqrSales - khqrExpenses;
    const payables = Number(cashConfig?.supplierPayables) || 0;
    const finalNetCash = cashDrawerTotal + abaBalance - payables;

    return {
      totalRevenue,
      totalCups,
      cashSales: cashSalesKhr + cashSalesUsdInKhr,
      khqrSales,
      totalExpenses,
      cashExpenses,
      khqrExpenses,
      grossProfit,
      netProfit,
      cashDrawerTotal,
      abaBalance,
      payables,
      finalNetCash,
    };
  }, [filteredOrders, filteredExpenses, cashConfig]);

  const periodLabel =
    filterMode === 'day'
      ? selectedDate === todayStr
        ? 'ថ្ងៃនេះ'
        : selectedDate
      : filterMode === 'month'
      ? `ខែ${KH_MONTHS[selectedMonth]} ${selectedYear}`
      : `ឆ្នាំ ${selectedYear}`;

  const handleTouchStart = (e) => {
    if (window.scrollY <= 2 && e.touches.length === 1) {
      pullStartYRef.current = e.touches[0].clientY;
    } else {
      pullStartYRef.current = null;
    }
  };

  const handleTouchMove = (e) => {
    if (pullStartYRef.current === null) return;
    const dy = e.touches[0].clientY - pullStartYRef.current;
    if (dy > 0 && window.scrollY <= 2) {
      setPullDist(Math.min(72, dy * 0.5));
    }
  };

  const handleTouchEnd = async () => {
    if (pullDist >= 52 && onPullRefresh) {
      hapticLight();
      setRefreshing(true);
      await onPullRefresh();
      setRefreshing(false);
    }
    pullStartYRef.current = null;
    setPullDist(0);
  };

  const handleSendTelegram = async () => {
    hapticLight();
    const res = await sendTelegramDailySummary(
      {
        periodLabel,
        orderCount: filteredOrders.length,
        totalCups: metrics.totalCups,
        totalRevenue: metrics.totalRevenue,
        cashSales: metrics.cashSales,
        khqrSales: metrics.khqrSales,
        totalExpenses: metrics.totalExpenses,
        cashExpenses: metrics.cashExpenses,
        khqrExpenses: metrics.khqrExpenses,
      },
      settings
    );
    if (onToast) {
      onToast(res?.ok ? '✅ បានផ្ញើសង្ខេបចូល Telegram' : '⚠️ ផ្ញើមិនបានសម្រេច');
    }
  };

  const saveCashAdjustment = () => {
    hapticLight();
    onUpdateCashConfig({
      openingCashKhr: Math.max(0, Number(openingCashInput) || 0),
      supplierPayables: Math.max(0, Number(payablesInput) || 0),
    });
    setEditingPayables(false);
    if (onToast) onToast('✅ រក្សាទុកសាច់ប្រាក់ជោគជ័យ');
  };

  const yearsList = [selectedYear - 1, selectedYear, selectedYear + 1];

  return (
    <div
      className="mx-auto max-w-[920px] space-y-2.5 p-3"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Pull-to-Refresh Indicator */}
      {(pullDist > 8 || refreshing) && (
        <div
          className="flex items-center justify-center gap-2 text-xs font-bold text-accent transition-all"
          style={{ height: refreshing ? 36 : pullDist * 0.6 }}
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'កំពុងផ្ទុកទិន្នន័យ...' : 'លែងដៃដើម្បី Reload'}</span>
        </div>
      )}

      {/* Date Filter Bar */}
      <div className="relative flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            hapticLight();
            setFilterMode('day');
            setShowCalendar(true);
            setOpenDropdown(null);
          }}
          className={`flex items-center gap-1 rounded-2xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
            filterMode === 'day'
              ? 'border-accent bg-accent text-white'
              : 'ios-glass-card text-[var(--text-primary)]'
          }`}
        >
          <span className="tnum">{filterMode === 'day' ? selectedDate.slice(8, 10) : 'ថ្ងៃទី'}</span>
          <ChevronDown className="h-3.5 w-3.5" />
        </button>

        {/* Month Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setOpenDropdown((d) => (d === 'month' ? null : 'month'));
            }}
            className={`flex items-center gap-1 rounded-2xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
              filterMode === 'month'
                ? 'border-accent bg-accent text-white'
                : 'ios-glass-card text-[var(--text-primary)]'
            }`}
          >
            <span>{filterMode === 'month' ? KH_MONTHS[selectedMonth] : 'ខែ'}</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          {openDropdown === 'month' && (
            <div className="crisp-popup absolute left-0 top-11 z-40 grid w-52 grid-cols-3 gap-1 rounded-2xl p-2">
              {KH_MONTHS.map((m, idx) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setSelectedMonth(idx);
                    setFilterMode('month');
                    setOpenDropdown(null);
                  }}
                  className={`rounded-xl py-1.5 text-xs font-bold cursor-pointer ${
                    filterMode === 'month' && selectedMonth === idx
                      ? 'bg-accent text-white'
                      : 'hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Year Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setOpenDropdown((d) => (d === 'year' ? null : 'year'));
            }}
            className={`flex items-center gap-1 rounded-2xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
              filterMode === 'year'
                ? 'border-accent bg-accent text-white'
                : 'ios-glass-card text-[var(--text-primary)]'
            }`}
          >
            <span className="tnum">{filterMode === 'year' ? selectedYear : 'ឆ្នាំ'}</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          {openDropdown === 'year' && (
            <div className="crisp-popup absolute left-0 top-11 z-40 w-28 space-y-1 rounded-2xl p-1.5">
              {yearsList.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setSelectedYear(yr);
                    setFilterMode('year');
                    setOpenDropdown(null);
                  }}
                  className={`tnum w-full rounded-xl py-1.5 text-xs font-bold cursor-pointer ${
                    filterMode === 'year' && selectedYear === yr
                      ? 'bg-accent text-white'
                      : 'hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick Preset */}
        <div className="relative ml-auto">
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setOpenDropdown((d) => (d === 'preset' ? null : 'preset'));
            }}
            className="ios-glass-card flex items-center gap-1 rounded-2xl px-3 py-2 text-xs font-bold cursor-pointer"
          >
            <span>ជ្រើសរើស</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          {openDropdown === 'preset' && (
            <div className="crisp-popup absolute right-0 top-11 z-40 w-40 space-y-1 rounded-2xl p-1.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(todayStr);
                  setFilterMode('day');
                  setOpenDropdown(null);
                }}
                className="w-full rounded-xl px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                ថ្ងៃនេះ
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedMonth(new Date().getMonth());
                  setSelectedYear(new Date().getFullYear());
                  setFilterMode('month');
                  setOpenDropdown(null);
                }}
                className="w-full rounded-xl px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                ខែនេះ
              </button>
              <button
                type="button"
                onClick={handleSendTelegram}
                className="flex w-full items-center gap-1.5 rounded-xl px-3 py-2 text-left text-sky-600 hover:bg-sky-500/10 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>ផ្ញើ Telegram</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* CARD 1: Sales & Expenses Summary */}
      <section className="ios-glass-card rounded-3xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold">សង្ខេបការលក់ & ចំណាយ</h2>
            <p className="card-subtitle text-[11px] text-[var(--text-secondary)]">{periodLabel}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              hapticLight();
              onOpenPosModal();
            }}
            className="bg-accent flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-white shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>លក់ថ្មី</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* KPI 1: Cups Sold */}
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setShowOrdersList((s) => !s);
            }}
            className="flex flex-col items-start rounded-2xl bg-[var(--bg-surface-2)] p-3 text-left transition active:scale-[0.98] cursor-pointer"
          >
            <div className="flex w-full items-center justify-between text-[11px] font-bold text-[var(--text-secondary)]">
              <span>កែវលក់បាន</span>
              <Coffee className="h-3.5 w-3.5 text-accent" />
            </div>
            <div className="tnum mt-1 text-xl font-black">{metrics.totalCups}</div>
            <div className="tnum text-[10px] font-semibold text-[var(--text-muted)]">
              {filteredOrders.length} វិក្កយបត្រ • ប៉ះមើល
            </div>
          </button>

          {/* KPI 2: Revenue */}
          <div className="rounded-2xl bg-emerald-500/10 p-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              <span>ចំណូលលក់</span>
              <TrendingUp className="h-3.5 w-3.5" />
            </div>
            <div className="tnum mt-1 text-lg font-black text-emerald-700 dark:text-emerald-300">
              {formatUsd(metrics.totalRevenue, exchangeRate)}
            </div>
            <div className="tnum text-[10px] font-bold text-emerald-600/80 dark:text-emerald-400/80">
              {formatRiel(metrics.totalRevenue)}
            </div>
          </div>

          {/* KPI 3: Gross / Net Profit (Tap to toggle) */}
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setShowGrossProfit((g) => !g);
            }}
            className="flex flex-col items-start rounded-2xl bg-accent-soft p-3 text-left transition active:scale-[0.98] cursor-pointer"
          >
            <div className="flex w-full items-center justify-between text-[11px] font-bold text-accent">
              <span>{showGrossProfit ? 'ចំណេញដុល (~65%)' : 'ចំណេញសុទ្ធ'}</span>
              <Wallet className="h-3.5 w-3.5" />
            </div>
            <div className="tnum mt-1 text-lg font-black text-[var(--text-primary)]">
              {formatUsd(showGrossProfit ? metrics.grossProfit : metrics.netProfit, exchangeRate)}
            </div>
            <div className="tnum text-[10px] font-bold text-[var(--text-secondary)]">
              {formatRiel(showGrossProfit ? metrics.grossProfit : metrics.netProfit)}
            </div>
          </button>

          {/* KPI 4: Daily Expenses */}
          <button
            type="button"
            onClick={() => {
              hapticLight();
              onOpenExpenseModal();
            }}
            className="flex flex-col items-start rounded-2xl bg-rose-500/10 p-3 text-left transition active:scale-[0.98] cursor-pointer"
          >
            <div className="flex w-full items-center justify-between text-[11px] font-bold text-rose-600 dark:text-rose-400">
              <span>ចំណាយទិញចូល</span>
              <TrendingDown className="h-3.5 w-3.5" />
            </div>
            <div className="tnum mt-1 text-lg font-black text-rose-600 dark:text-rose-300">
              -{formatUsd(metrics.totalExpenses, exchangeRate)}
            </div>
            <div className="tnum text-[10px] font-bold text-rose-500/80">
              -{formatRiel(metrics.totalExpenses)}
            </div>
          </button>
        </div>

        {/* Collapsible Orders List */}
        {showOrdersList && (
          <div className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
            {filteredOrders.length === 0 ? (
              <p className="py-3 text-center text-xs text-[var(--text-muted)]">
                មិនទាន់មានវិក្កយបត្រទេ
              </p>
            ) : (
              filteredOrders.slice(0, 10).map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-surface-2)] px-3 py-2 text-xs"
                >
                  <div>
                    <span className="tnum font-extrabold">#{String(o.queueNumber || 1).padStart(3, '0')}</span>
                    <span className="ml-2 text-[var(--text-secondary)]">
                      {(o.items || []).reduce((s, i) => s + i.qty, 0)} កែវ • {formatDateTime(o.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tnum font-bold text-accent">{formatRiel(o.total)}</span>
                    <button
                      type="button"
                      onClick={() => onViewReceipt(o)}
                      className="rounded-lg bg-black/5 p-1 dark:bg-white/10 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* CARD 2: Cash Position */}
      <section className="ios-glass-card rounded-3xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold">ស្ថានភាពសាច់ប្រាក់ហាង</h2>
            <p className="card-subtitle text-[11px] text-[var(--text-secondary)]">
              សាច់ប្រាក់ក្នុងកេះ & គណនីធនាគារ
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setOpeningCashInput(String(cashConfig?.openingCashKhr || 0));
              setPayablesInput(String(cashConfig?.supplierPayables || 0));
              setEditingPayables((v) => !v);
            }}
            className="flex items-center gap-1 rounded-xl bg-[var(--bg-surface-2)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--text-secondary)] cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>កែតម្រូវ</span>
          </button>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-surface-2)] px-3 py-2.5">
            <span className="flex items-center gap-2 font-bold">
              <Banknote className="h-4 w-4 text-emerald-500" />
              សាច់ប្រាក់ក្នុងកេះ (Drawer)
            </span>
            <div className="text-right">
              <div className="tnum font-extrabold">{formatRiel(metrics.cashDrawerTotal)}</div>
              <div className="tnum text-[10px] text-[var(--text-muted)]">
                {formatUsd(metrics.cashDrawerTotal, exchangeRate)}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-surface-2)] px-3 py-2.5">
            <span className="flex items-center gap-2 font-bold">
              <QrCode className="h-4 w-4 text-rose-500" />
              គណនី ABA / KHQR
            </span>
            <div className="text-right">
              <div className="tnum font-extrabold">{formatRiel(metrics.abaBalance)}</div>
              <div className="tnum text-[10px] text-[var(--text-muted)]">
                {formatUsd(metrics.abaBalance, exchangeRate)}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-surface-2)] px-3 py-2.5">
            <span className="flex items-center gap-2 font-bold">
              <Truck className="h-4 w-4 text-amber-500" />
              ជំពាក់អ្នកផ្គត់ផ្គង់
            </span>
            <div className="text-right">
              <div className="tnum font-extrabold text-amber-600 dark:text-amber-400">
                -{formatRiel(metrics.payables)}
              </div>
            </div>
          </div>
        </div>

        {editingPayables && (
          <div className="mt-3 space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-bold text-[var(--text-secondary)]">
                  ប្រាក់ដើមក្នុងកេះ (៛)
                </label>
                <input
                  type="number"
                  step="1000"
                  value={openingCashInput}
                  onChange={(e) => setOpeningCashInput(e.target.value)}
                  className="tnum w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-bold focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold text-[var(--text-secondary)]">
                  ជំពាក់អ្នកផ្គត់ផ្គង់ (៛)
                </label>
                <input
                  type="number"
                  step="1000"
                  value={payablesInput}
                  onChange={(e) => setPayablesInput(e.target.value)}
                  className="tnum w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-bold focus:outline-none"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={saveCashAdjustment}
              className="bg-accent w-full rounded-xl py-2 font-bold text-white cursor-pointer"
            >
              រក្សាទុក
            </button>
          </div>
        )}

        {/* Final Net Cash Summary Bar */}
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#1E293B] px-4 py-3 text-white dark:bg-[#1E3A5F]">
          <span className="text-xs font-bold text-slate-200">ទឹកប្រាក់សុទ្ធពិតប្រាកដ</span>
          <div className="text-right">
            <div className="tnum text-base font-black text-emerald-400">
              {formatUsd(metrics.finalNetCash, exchangeRate)}
            </div>
            <div className="tnum text-[10px] text-slate-300">
              {formatRiel(metrics.finalNetCash)}
            </div>
          </div>
        </div>
      </section>

      {/* CARD 3: Today's Expenses */}
      <section className="ios-glass-card rounded-3xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold">ការចំណាយថ្មីៗ</h2>
            <p className="card-subtitle text-[11px] text-[var(--text-secondary)]">
              ទឹកកក • ទឹកដោះគោ • កែវ • ភ្លើង
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              hapticLight();
              onOpenExpenseModal();
            }}
            className="flex items-center gap-1 rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>កត់ចំណាយ</span>
          </button>
        </div>

        {filteredExpenses.length === 0 ? (
          <p className="py-5 text-center text-xs text-[var(--text-muted)]">
            មិនទាន់មានការចំណាយក្នុងចន្លោះពេលនេះទេ
          </p>
        ) : (
          <div className="space-y-2">
            {filteredExpenses.slice(0, 8).map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between rounded-2xl bg-[var(--bg-surface-2)] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold">{ex.title}</div>
                  <div className="text-[10px] text-[var(--text-muted)]">
                    {ex.category} • {ex.paymentMethod === 'khqr' ? 'KHQR' : 'សាច់ប្រាក់'}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="tnum text-xs font-extrabold text-rose-600 dark:text-rose-400">
                    -{formatRiel(ex.amountRiel)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(ex.id)}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {showCalendar && (
        <CustomMiniCalendar
          selectedDate={selectedDate}
          onSelect={(ymd) => {
            setSelectedDate(ymd);
            setFilterMode('day');
          }}
          onClose={() => setShowCalendar(false)}
        />
      )}
    </div>
  );
}
