import React, { useState, useMemo } from 'react';
import { TrendingUp, TrendingDown, Coffee, PieChart } from 'lucide-react';
import { KH_MONTHS } from './CustomMiniCalendar';
import { formatRiel, formatUsd } from '../utils/format';
import { hapticLight } from '../utils/haptics';

const DONUT_COLORS = ['#10B981', '#F43F5E', '#F59E0B', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6'];

export default function AnalyticsView({ orders = [], expenses = [], settings }) {
  const now = new Date();
  const [subView, setSubView] = useState('overview'); // 'overview' | 'drinks' | 'expenses'
  const [rangeMode, setRangeMode] = useState('month'); // 'month' (6 days visible) | 'year' (6 months visible)
  const [year] = useState(now.getFullYear());
  const [month] = useState(now.getMonth());

  const exchangeRate = Number(settings?.exchangeRate) || 4000;

  // Build chart series (identical structure for Month View & Full Year View)
  const series = useMemo(() => {
    if (rangeMode === 'month') {
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const arr = Array.from({ length: daysInMonth }, (_, i) => ({
        key: i + 1,
        label: `${i + 1}`,
        revenue: 0,
        expense: 0,
      }));
      orders.forEach((o) => {
        const d = new Date(o.createdAt);
        if (d.getFullYear() === year && d.getMonth() === month) {
          arr[d.getDate() - 1].revenue += Number(o.total) || 0;
        }
      });
      expenses.forEach((ex) => {
        const d = new Date(ex.createdAt || ex.date);
        if (d.getFullYear() === year && d.getMonth() === month) {
          arr[d.getDate() - 1].expense += Number(ex.amountRiel) || 0;
        }
      });
      return arr;
    }

    const arr = KH_MONTHS.map((mName, idx) => ({
      key: idx,
      label: mName,
      revenue: 0,
      expense: 0,
    }));
    orders.forEach((o) => {
      const d = new Date(o.createdAt);
      if (d.getFullYear() === year) {
        arr[d.getMonth()].revenue += Number(o.total) || 0;
      }
    });
    expenses.forEach((ex) => {
      const d = new Date(ex.createdAt || ex.date);
      if (d.getFullYear() === year) {
        arr[d.getMonth()].expense += Number(ex.amountRiel) || 0;
      }
    });
    return arr;
  }, [orders, expenses, rangeMode, year, month]);

  const maxVal = useMemo(() => {
    const m = Math.max(1, ...series.map((s) => Math.max(s.revenue, s.expense)));
    return m;
  }, [series]);

  const totals = useMemo(() => {
    const rev = series.reduce((s, d) => s + d.revenue, 0);
    const exp = series.reduce((s, d) => s + d.expense, 0);
    return { rev, exp, net: rev - exp };
  }, [series]);

  // Top drinks
  const topDrinks = useMemo(() => {
    const map = new Map();
    orders.forEach((o) => {
      (o.items || []).forEach((it) => {
        const id = it.item?.id || it.item?.name;
        const cur = map.get(id) || {
          id,
          name: it.item?.name || 'Drink',
          image: it.item?.image || '/images/logo-avatar.png',
          qty: 0,
          revenue: 0,
        };
        cur.qty += it.qty || 1;
        cur.revenue += (it.unitPrice || 0) * (it.qty || 1);
        map.set(id, cur);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 8);
  }, [orders]);

  // Expense breakdown for Donut Chart
  const expenseCategories = useMemo(() => {
    const map = new Map();
    let total = 0;
    expenses.forEach((ex) => {
      const amt = Number(ex.amountRiel) || 0;
      total += amt;
      const cat = ex.category || 'ផ្សេងៗ';
      map.set(cat, (map.get(cat) || 0) + amt);
    });
    return {
      total,
      items: Array.from(map.entries())
        .map(([name, amount], idx) => ({
          name,
          amount,
          pct: total > 0 ? Math.round((amount / total) * 100) : 0,
          color: DONUT_COLORS[idx % DONUT_COLORS.length],
        }))
        .sort((a, b) => b.amount - a.amount),
    };
  }, [expenses]);

  const handleToggleRange = (next) => {
    const prevScroll = window.scrollY;
    hapticLight();
    setRangeMode(next);
    requestAnimationFrame(() => window.scrollTo(0, prevScroll));
  };

  // Build SVG Trend Line coordinates (in 0..100 viewBox)
  const trendPoints = useMemo(() => {
    if (series.length === 0) return '';
    return series
      .map((pt, idx) => {
        const x = ((idx + 0.5) / series.length) * 100;
        const y = 96 - (pt.revenue / maxVal) * 88;
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(' ');
  }, [series, maxVal]);

  return (
    <div className="mx-auto max-w-[920px] space-y-2.5 p-3">
      {/* 3-View Switcher */}
      <div className="ios-glass-card grid grid-cols-3 gap-1 rounded-2xl p-1">
        {[
          { id: 'overview', label: 'ទិដ្ឋភាពរួម' },
          { id: 'drinks', label: 'ការលក់ភេសជ្ជៈ' },
          { id: 'expenses', label: 'ចំណាយហាង' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              hapticLight();
              setSubView(tab.id);
            }}
            className={`rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
              subView === tab.id
                ? 'bg-accent text-white shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* CARD 1: Dual-View Revenue vs Expense Chart + SVG Trend Line */}
      {subView === 'overview' && (
        <section className="ios-glass-card rounded-3xl p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold">
                {rangeMode === 'month' ? `ក្រាហ្វិកខែ${KH_MONTHS[month]} ${year}` : `ក្រាហ្វិកពេញឆ្នាំ ${year}`}
              </h2>
              <p className="card-subtitle text-[11px] text-[var(--text-secondary)]">
                ចំណូល (បៃតង) vs ចំណាយ (ក្រហម)
              </p>
            </div>
            <div className="flex rounded-xl bg-[var(--bg-surface-2)] p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => handleToggleRange('month')}
                className={`rounded-lg px-2.5 py-1 cursor-pointer ${
                  rangeMode === 'month' ? 'bg-accent text-white' : 'text-[var(--text-secondary)]'
                }`}
              >
                ខែ (6 ថ្ងៃ)
              </button>
              <button
                type="button"
                onClick={() => handleToggleRange('year')}
                className={`rounded-lg px-2.5 py-1 cursor-pointer ${
                  rangeMode === 'year' ? 'bg-accent text-white' : 'text-[var(--text-secondary)]'
                }`}
              >
                ឆ្នាំ (6 ខែ)
              </button>
            </div>
          </div>

          {/* KPI Summary Strip */}
          <div className="mb-3 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-emerald-500/10 p-2.5">
              <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="h-3.5 w-3.5" /> ចំណូលសរុប
              </div>
              <div className="tnum text-sm font-black text-emerald-700 dark:text-emerald-300">
                {formatUsd(totals.rev, exchangeRate)}
              </div>
            </div>
            <div className="rounded-2xl bg-rose-500/10 p-2.5">
              <div className="flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                <TrendingDown className="h-3.5 w-3.5" /> ចំណាយសរុប
              </div>
              <div className="tnum text-sm font-black text-rose-600 dark:text-rose-300">
                -{formatUsd(totals.exp, exchangeRate)}
              </div>
            </div>
          </div>

          {/* Horizontally Scrollable 6-column full-width Chart + SVG Trend Line */}
          <div className="overflow-x-auto pb-1">
            <div
              className="relative flex h-44 items-end"
              style={{ width: `${(series.length / 6) * 100}%`, minWidth: '100%' }}
            >
              {/* Automatic SVG Trend Line */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <polyline
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={trendPoints}
                  opacity="0.7"
                />
              </svg>

              {series.map((pt) => {
                const revPct = Math.max(pt.revenue > 0 ? 6 : 2, Math.round((pt.revenue / maxVal) * 100));
                const expPct = Math.max(pt.expense > 0 ? 6 : 2, Math.round((pt.expense / maxVal) * 100));
                return (
                  <div
                    key={pt.key}
                    className="flex h-full flex-1 flex-col items-center justify-end px-1"
                  >
                    <div className="flex h-full w-full items-end justify-center gap-1">
                      <div
                        className="w-3 rounded-t-lg bg-gradient-to-t from-emerald-600 to-teal-400 transition-all duration-300"
                        style={{ height: `${revPct}%` }}
                        title={`ចំណូល: ${formatRiel(pt.revenue)}`}
                      />
                      <div
                        className="w-3 rounded-t-lg bg-gradient-to-t from-rose-600 to-rose-400 transition-all duration-300"
                        style={{ height: `${expPct}%` }}
                        title={`ចំណាយ: ${formatRiel(pt.expense)}`}
                      />
                    </div>
                    <span className="tnum mt-1.5 text-[10px] font-bold text-[var(--text-secondary)]">
                      {pt.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* TOP DRINKS */}
      {(subView === 'overview' || subView === 'drinks') && (
        <section className="ios-glass-card rounded-3xl p-4">
          <div className="mb-3 flex items-center gap-2">
            <Coffee className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-extrabold">ភេសជ្ជៈលក់ដាច់បំផុត (Top Drinks)</h2>
          </div>
          {topDrinks.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              មិនទាន់មានទិន្នន័យលក់ទេ
            </p>
          ) : (
            <div className="space-y-2.5">
              {topDrinks.map((d, idx) => {
                const maxQty = topDrinks[0]?.qty || 1;
                const pct = Math.round((d.qty / maxQty) * 100);
                return (
                  <div key={d.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-bold">
                        <span className="tnum bg-accent-soft text-accent flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black">
                          {idx + 1}
                        </span>
                        <span>{d.name}</span>
                      </span>
                      <span className="tnum font-extrabold text-accent">
                        {d.qty} កែវ • {formatRiel(d.revenue)}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-surface-2)]">
                      <div
                        className="bg-accent h-full rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* EXPENSE DONUT CHART */}
      {(subView === 'overview' || subView === 'expenses') && (
        <section className="ios-glass-card rounded-3xl p-4">
          <div className="mb-3 flex items-center gap-2">
            <PieChart className="h-4 w-4 text-rose-500" />
            <h2 className="text-sm font-extrabold">ភាគរយចំណាយតាមប្រភេទ (Donut Chart)</h2>
          </div>

          {expenseCategories.total === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              មិនទាន់មានទិន្នន័យចំណាយទេ
            </p>
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              {/* Pure SVG Donut */}
              <div className="relative h-36 w-36 shrink-0">
                <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                  {(() => {
                    let cumulative = 0;
                    return expenseCategories.items.map((item) => {
                      const dash = item.pct;
                      const offset = 100 - cumulative;
                      cumulative += dash;
                      return (
                        <circle
                          key={item.name}
                          cx="18"
                          cy="18"
                          r="15.915"
                          fill="transparent"
                          stroke={item.color}
                          strokeWidth="4.2"
                          strokeDasharray={`${dash} ${100 - dash}`}
                          strokeDashoffset={offset}
                        />
                      );
                    });
                  })()}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold text-[var(--text-muted)]">សរុប</span>
                  <span className="tnum text-xs font-black">
                    {formatUsd(expenseCategories.total, exchangeRate)}
                  </span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2">
                {expenseCategories.items.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-bold">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.name}</span>
                    </span>
                    <span className="tnum font-extrabold">
                      {item.pct}% • {formatRiel(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
