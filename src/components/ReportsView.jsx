import React, { useState, useMemo } from 'react';
import {
  Calendar,
  TrendingUp,
  TrendingDown,
  Wallet,
  Coffee,
  Download,
  Eye,
  Trash2,
  Send,
  Banknote,
  QrCode,
} from 'lucide-react';
import { formatRiel, formatUsd, formatDateTime, isSameDay, isSameMonth } from '../utils/format';
import { sendTelegramDailySummary } from '../utils/telegram';

export default function ReportsView({
  orders = [],
  expenses = [],
  settings,
  onViewReceipt,
  onDeleteOrder,
}) {
  const [filterMode, setFilterMode] = useState('today'); // 'today' | 'month' | 'all' | 'custom'
  const [customDate, setCustomDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [tgToast, setTgToast] = useState('');

  const filteredOrders = useMemo(() => {
    const now = new Date();
    return orders.filter((o) => {
      if (filterMode === 'today') return isSameDay(o.createdAt, now);
      if (filterMode === 'month') return isSameMonth(o.createdAt, now);
      if (filterMode === 'custom') {
        const target = new Date(customDate + 'T00:00:00');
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
        const target = new Date(customDate + 'T00:00:00');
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
      totalRevenue += o.total;
      if (o.paymentMethod === 'khqr') khqrSales += o.total;
      else if (o.paymentMethod === 'split') {
        cashSales += o.splitCashRiel || 0;
        khqrSales += o.splitKhqrRiel || 0;
      } else cashSales += o.total;

      o.items.forEach((entry) => {
        totalCups += entry.qty;
        const prev = itemMap.get(entry.item.id) || {
          id: entry.item.id,
          name: entry.item.name,
          image: entry.item.image,
          qty: 0,
          revenue: 0,
        };
        prev.qty += entry.qty;
        prev.revenue += entry.unitPrice * entry.qty;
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

    const netProfit = totalRevenue - totalExpenses;
    const cashInHand = cashSales - cashExpenses;

    const topItems = Array.from(itemMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 8);

    return {
      totalRevenue,
      totalCups,
      cashSales,
      khqrSales,
      totalExpenses,
      cashExpenses,
      khqrExpenses,
      netProfit,
      cashInHand,
      topItems,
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
    setTgToast(res?.ok ? 'បានផ្ញើសង្ខេបចូល Telegram ជោគជ័យ!' : 'ផ្ញើមិនបានសម្រេច!');
    setTimeout(() => setTgToast(''), 3000);
  };

  const exportCsv = () => {
    const headers = ['OrderNumber', 'DateTime', 'ItemsCount', 'PaymentMethod', 'Discount', 'TotalRiel'];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      o.createdAt,
      o.items.reduce((s, i) => s + i.qty, 0),
      o.paymentMethod,
      o.discountAmount,
      o.total,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anuwat-coffee-sales-${filterMode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-5 p-3 sm:p-5">
      {/* Top Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-[#2C1A12] sm:text-lg">
            របាយការណ៍ ចំណូល − ចំណាយ = ចំណេញសុទ្ធ
          </h2>
          {tgToast && <p className="mt-0.5 text-xs font-bold text-sky-700">{tgToast}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'today', label: 'ថ្ងៃនេះ' },
            { id: 'month', label: 'ខែនេះ' },
            { id: 'all', label: 'ទាំងអស់' },
            { id: 'custom', label: 'រើសថ្ងៃ' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setFilterMode(btn.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                filterMode === btn.id
                  ? 'bg-[#C87D44] text-white'
                  : 'bg-[#FAF6F1] text-[#5C4638] hover:bg-[#EFE6DC]'
              }`}
            >
              {btn.label}
            </button>
          ))}
          {filterMode === 'custom' && (
            <div className="flex items-center gap-1 rounded-xl border border-[#DFD2C3] px-2 py-1 text-xs">
              <Calendar className="h-3.5 w-3.5 text-[#7A6252]" />
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="bg-transparent focus:outline-none"
              />
            </div>
          )}
          <button
            type="button"
            onClick={handleSendTelegram}
            className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            <span>ផ្ញើចូល Telegram</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredOrders.length === 0}
            className="flex items-center gap-1 rounded-xl border border-[#DFD2C3] bg-white px-3 py-1.5 text-xs font-bold text-[#3B2113] hover:bg-[#FAF6F1] disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Profit & Loss KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. Total Revenue */}
        <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
            <span>ចំណូលលក់សរុប</span>
            <TrendingUp className="h-4 w-4" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-700">
            {formatRiel(stats.totalRevenue)}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-[#7A6252]">
            <span>{filteredOrders.length} វិក្កយបត្រ • {stats.totalCups} កែវ</span>
            <span>{formatUsd(stats.totalRevenue, settings.exchangeRate)}</span>
          </div>
        </div>

        {/* 2. Total Expenses */}
        <div className="rounded-2xl border border-red-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-red-600">
            <span>ចំណាយទិញចូល</span>
            <TrendingDown className="h-4 w-4" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-red-600">
            -{formatRiel(stats.totalExpenses)}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-[#7A6252]">
            <span>{filteredExpenses.length} មុខចំណាយ</span>
            <span>{formatUsd(stats.totalExpenses, settings.exchangeRate)}</span>
          </div>
        </div>

        {/* 3. Net Profit */}
        <div className="rounded-2xl border border-[#C87D44] bg-[#FDF7F0] p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#A45D28]">
            <span>ចំណេញសុទ្ធ (Net Profit)</span>
            <Wallet className="h-4 w-4" />
          </div>
          <div
            className={`mt-1.5 text-2xl font-extrabold ${
              stats.netProfit >= 0 ? 'text-[#2C1A12]' : 'text-red-600'
            }`}
          >
            {formatRiel(stats.netProfit)}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] font-semibold text-[#7A6252]">
            <span>សាច់ប្រាក់ក្នុងដៃ: {formatRiel(stats.cashInHand)}</span>
            <span>{formatUsd(stats.netProfit, settings.exchangeRate)}</span>
          </div>
        </div>

        {/* 4. Payment Split */}
        <div className="rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#7A6252]">
            <span>ប្រភេទទូទាត់ (ចំណូល)</span>
            <Coffee className="h-4 w-4 text-[#C87D44]" />
          </div>
          <div className="mt-2 space-y-1.5 text-xs">
            <div className="flex items-center justify-between font-bold text-[#2C1A12]">
              <span className="flex items-center gap-1">
                <Banknote className="h-3.5 w-3.5 text-emerald-600" /> សាច់ប្រាក់:
              </span>
              <span>{formatRiel(stats.cashSales)}</span>
            </div>
            <div className="flex items-center justify-between font-bold text-[#2C1A12]">
              <span className="flex items-center gap-1">
                <QrCode className="h-3.5 w-3.5 text-red-600" /> KHQR:
              </span>
              <span>{formatRiel(stats.khqrSales)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Top Selling Drinks */}
        <div className="rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs">
          <h3 className="mb-3 text-sm font-bold text-[#2C1A12]">ភេសជ្ជៈលក់ដាច់បំផុត</h3>
          {stats.topItems.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#9A8473]">មិនទាន់មានទិន្នន័យលក់</p>
          ) : (
            <div className="space-y-2">
              {stats.topItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl bg-[#FAF6F1] p-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C87D44] text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-9 w-9 rounded-lg bg-white object-contain p-0.5"
                    />
                    <div>
                      <div className="text-xs font-bold text-[#2C1A12]">{item.name}</div>
                      <div className="text-[11px] text-[#7A6252]">{item.qty} កែវ</div>
                    </div>
                  </div>
                  <div className="text-xs font-bold text-[#A45D28]">{formatRiel(item.revenue)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Orders Table */}
        <div className="rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs lg:col-span-2">
          <h3 className="mb-3 text-sm font-bold text-[#2C1A12]">ប្រវត្តិវិក្កយបត្រលក់</h3>
          {filteredOrders.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#9A8473]">
              មិនទាន់មានវិក្កយបត្រក្នុងចន្លោះពេលនេះទេ
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EFE6DC] text-[#7A6252]">
                    <th className="pb-2.5 font-semibold">លេខវិក្កយបត្រ</th>
                    <th className="pb-2.5 font-semibold">ម៉ោង</th>
                    <th className="pb-2.5 font-semibold">ចំនួន</th>
                    <th className="pb-2.5 font-semibold">ទូទាត់</th>
                    <th className="pb-2.5 text-right font-semibold">សរុប</th>
                    <th className="pb-2.5 text-right font-semibold">សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4EDE5]">
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#FAF6F1]">
                      <td className="py-2.5 font-bold text-[#2C1A12]">{o.orderNumber}</td>
                      <td className="py-2.5 text-[#7A6252]">{formatDateTime(o.createdAt)}</td>
                      <td className="py-2.5">{o.items.reduce((s, i) => s + i.qty, 0)} កែវ</td>
                      <td className="py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            o.paymentMethod === 'khqr'
                              ? 'bg-red-50 text-red-700'
                              : o.paymentMethod === 'split'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {o.paymentMethod === 'khqr'
                            ? 'KHQR'
                            : o.paymentMethod === 'split'
                            ? 'បំបែក'
                            : 'សាច់ប្រាក់'}
                        </span>
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#A45D28]">
                        {formatRiel(o.total)}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onViewReceipt(o)}
                            title="មើលវិក្កយបត្រ"
                            className="rounded-lg p-1.5 text-[#5C4638] hover:bg-[#EDE3D8] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteOrder(o.id)}
                            title="លុបវិក្កយបត្រ"
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
