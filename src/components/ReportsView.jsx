import React, { useState, useMemo } from 'react';
import { Calendar, TrendingUp, TrendingDown, Wallet, Eye, Trash2, Send } from 'lucide-react';
import { formatRiel, formatUsd, formatDateTime, isSameDay, isSameMonth } from '../utils/format';
import { sendTelegramDailySummary } from '../utils/telegram';
import { hapticLight } from '../utils/haptics';
import CustomMiniCalendar from './CustomMiniCalendar';

export default function ReportsView({
  orders = [],
  expenses = [],
  settings,
  onViewReceipt,
  onDeleteOrder,
  onToast,
}) {
  const [filterMode, setFilterMode] = useState('today'); // 'today' | 'month' | 'custom'
  const [customDate, setCustomDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [showCalendar, setShowCalendar] = useState(false);

  const exchangeRate = Number(settings?.exchangeRate) || 4000;

  const filteredOrders = useMemo(() => {
    const now = new Date();
    return orders.filter((o) => {
      if (filterMode === 'today') return isSameDay(o.createdAt, now);
      if (filterMode === 'month') return isSameMonth(o.createdAt, now);
      const target = new Date(`${customDate}T00:00:00`);
      return isSameDay(o.createdAt, target);
    });
  }, [orders, filterMode, customDate]);

  const filteredExpenses = useMemo(() => {
    const now = new Date();
    return expenses.filter((ex) => {
      const ts = ex.createdAt || ex.date;
      if (filterMode === 'today') return isSameDay(ts, now);
      if (filterMode === 'month') return isSameMonth(ts, now);
      const target = new Date(`${customDate}T00:00:00`);
      return isSameDay(ts, target);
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
      else cashSales += amt;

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

    const totalExpenses = filteredExpenses.reduce((s, e) => s + (Number(e.amountRiel) || 0), 0);

    return {
      totalRevenue,
      totalCups,
      cashSales,
      khqrSales,
      totalExpenses,
      netProfit: totalRevenue - totalExpenses,
      topItems: Array.from(itemMap.values())
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 6),
    };
  }, [filteredOrders, filteredExpenses]);

  const periodLabel =
    filterMode === 'today' ? 'ថ្ងៃនេះ' : filterMode === 'month' ? 'ខែនេះ' : customDate;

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
        cashExpenses: stats.totalExpenses,
        khqrExpenses: 0,
      },
      settings
    );
    if (onToast) onToast(res?.ok ? '✅ បានផ្ញើចូល Telegram' : '⚠️ ផ្ញើមិនបានសម្រេច');
  };

  return (
    <div className="mx-auto max-w-[1000px] space-y-3.5 p-3 sm:p-4">
      {/* Simple Filter + Telegram Button */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E8DCD0] bg-white p-3 shadow-xs">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'today', label: 'ថ្ងៃនេះ' },
            { id: 'month', label: 'ខែនេះ' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                hapticLight();
                setFilterMode(btn.id);
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                filterMode === btn.id ? 'bg-[#3B2113] text-white' : 'bg-[#FAF6F1] text-[#5C4638]'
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
              filterMode === 'custom' ? 'bg-[#3B2113] text-white' : 'bg-[#FAF6F1] text-[#5C4638]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span className="tnum">{filterMode === 'custom' ? customDate : 'រើសថ្ងៃ'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleSendTelegram}
          className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          <span>ផ្ញើចូល Telegram</span>
        </button>
      </div>

      {/* 3 Essential Numbers: Sales - Expenses = Net */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
            <span>លក់បាន ({stats.totalCups} កែវ)</span>
            <TrendingUp className="h-4 w-4" />
          </div>
          <div className="tnum mt-1 text-xl font-extrabold text-emerald-700">
            {formatRiel(stats.totalRevenue)}
          </div>
          <div className="tnum text-[11px] font-medium text-[#7A6252]">
            {formatUsd(stats.totalRevenue, exchangeRate)} • {filteredOrders.length} វិក្កយបត្រ
          </div>
        </div>

        <div className="rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-red-600">
            <span>ចំណាយទិញចូល</span>
            <TrendingDown className="h-4 w-4" />
          </div>
          <div className="tnum mt-1 text-xl font-extrabold text-red-600">
            -{formatRiel(stats.totalExpenses)}
          </div>
          <div className="tnum text-[11px] font-medium text-[#7A6252]">
            -{formatUsd(stats.totalExpenses, exchangeRate)} • {filteredExpenses.length} មុខ
          </div>
        </div>

        <div className="rounded-2xl border-2 border-[#C87D44] bg-[#FDF7F0] p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#A45D28]">
            <span>សល់សុទ្ធ (ចំណូល − ចំណាយ)</span>
            <Wallet className="h-4 w-4" />
          </div>
          <div
            className={`tnum mt-1 text-xl font-extrabold ${
              stats.netProfit >= 0 ? 'text-[#2C1A12]' : 'text-red-600'
            }`}
          >
            {formatRiel(stats.netProfit)}
          </div>
          <div className="tnum text-[11px] font-semibold text-[#7A6252]">
            ≈ {formatUsd(stats.netProfit, exchangeRate)}
          </div>
        </div>
      </div>

      {/* Top Drinks & Invoice List */}
      <div className="grid gap-3.5 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs">
          <h3 className="mb-2.5 text-sm font-bold text-[#2C1A12]">លក់ដាច់បំផុត</h3>
          {stats.topItems.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#9A8473]">មិនទាន់មានទិន្នន័យ</p>
          ) : (
            <div className="space-y-2">
              {stats.topItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl bg-[#FAF6F1] p-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="tnum flex h-5 w-5 items-center justify-center rounded-full bg-[#C87D44] text-[10px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-bold text-[#2C1A12]">{item.name}</span>
                  </div>
                  <span className="tnum text-xs font-extrabold text-[#A45D28]">{item.qty} កែវ</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs lg:col-span-2">
          <h3 className="mb-2.5 text-sm font-bold text-[#2C1A12]">វិក្កយបត្រលក់</h3>
          {filteredOrders.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#9A8473]">មិនទាន់មានវិក្កយបត្រទេ</p>
          ) : (
            <div className="space-y-2">
              {filteredOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#F0E7DD] bg-[#FAF6F1]/60 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="tnum font-bold text-[#2C1A12]">{o.orderNumber}</div>
                    <div className="text-[10px] text-[#7A6252]">
                      {formatDateTime(o.createdAt)} • {(o.items || []).reduce((s, i) => s + i.qty, 0)} កែវ
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="tnum font-extrabold text-[#A45D28]">{formatRiel(o.total)}</span>
                    <button
                      type="button"
                      onClick={() => onViewReceipt(o)}
                      className="rounded-lg bg-white p-1.5 text-[#5C4638] shadow-2xs cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteOrder(o.id)}
                      className="rounded-lg bg-white p-1.5 text-red-600 shadow-2xs cursor-pointer"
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
