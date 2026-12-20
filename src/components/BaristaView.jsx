import React, { useState, useEffect, useRef } from 'react';
import {
  Clock,
  ChefHat,
  CheckCircle2,
  ArrowRight,
  Check,
  Volume2,
  VolumeX,
  Tv,
} from 'lucide-react';
import { formatDateTime } from '../utils/format';

const ORDER_TYPE_LABEL = {
  takeaway: 'ខ្ចប់',
  dine_in: 'នៅហាង',
  delivery: 'ដឹកជញ្ជូន',
};

function playDingSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1318.5, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // ignore audio autoplay restrictions
  }
}

function formatWaitDuration(isoDate, nowMs) {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(isoDate).getTime()) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return {
    mins,
    label: `${mins}:${String(secs).padStart(2, '0')}`,
  };
}

export default function BaristaView({ orders, onUpdateStatus }) {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [queueTvMode, setQueueTvMode] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const preparingOrders = orders.filter((o) => o.status === 'preparing');
  const readyOrders = orders.filter((o) => o.status === 'ready').slice(0, 12);

  const prevPendingIdsRef = useRef(new Set(pendingOrders.map((o) => o.id)));

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const prevSet = prevPendingIdsRef.current;
    const hasNew = pendingOrders.some((o) => !prevSet.has(o.id));
    if (hasNew && soundEnabled) {
      playDingSound();
    }
    prevPendingIdsRef.current = new Set(pendingOrders.map((o) => o.id));
  }, [pendingOrders, soundEnabled]);

  const renderTimerBadge = (createdAt) => {
    const { mins, label } = formatWaitDuration(createdAt, nowMs);
    const colorClass =
      mins >= 4
        ? 'bg-red-100 text-red-700 animate-pulse'
        : mins >= 2
        ? 'bg-amber-100 text-amber-800'
        : 'bg-emerald-100 text-emerald-700';
    return (
      <span className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${colorClass}`}>
        ⏱ {label}
      </span>
    );
  };

  const renderOrderCard = (order, actionLabel, nextStatus, accentClass) => (
    <div
      key={order.id}
      className="flex flex-col justify-between rounded-2xl border border-[#E5D8C9] bg-white p-3.5 shadow-xs"
    >
      <div>
        <div className="mb-2 flex items-center justify-between border-b border-[#F2EAE0] pb-2">
          <div className="flex items-center gap-2">
            <span className={`rounded-lg px-2.5 py-1 text-sm font-extrabold ${accentClass}`}>
              #{String(order.queueNumber || 1).padStart(3, '0')}
            </span>
            <div>
              <div className="text-xs font-bold text-[#2C1A12]">
                {ORDER_TYPE_LABEL[order.orderType] || 'ខ្ចប់'}
                {order.tableLabel ? ` • ${order.tableLabel}` : ''}
              </div>
              <div className="text-[10px] text-[#8C7563]">{formatDateTime(order.createdAt)}</div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            {renderTimerBadge(order.createdAt)}
            <span className="text-[10px] font-bold text-[#7A6252]">
              {order.items.reduce((s, i) => s + i.qty, 0)} កែវ
            </span>
          </div>
        </div>

        <div className="space-y-2">
          {order.items.map((entry, idx) => (
            <div key={idx} className="rounded-xl bg-[#FAF6F1] p-2.5 text-xs">
              <div className="flex items-center justify-between font-bold text-[#2C1A12]">
                <span className="text-sm">{entry.item.name}</span>
                <span className="rounded-md bg-[#3B2113] px-2 py-0.5 text-xs text-white">
                  x{entry.qty}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {entry.size && (
                  <span className="rounded bg-[#3B2113]/10 px-1.5 py-0.5 text-[10px] font-extrabold text-[#3B2113]">
                    Size {entry.size}
                  </span>
                )}
                {entry.serving && (
                  <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800">
                    {entry.serving}
                  </span>
                )}
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                  {entry.sweetness}
                </span>
                <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#5C4638]">
                  {entry.ice}
                </span>
              </div>
              {entry.toppings?.length > 0 && (
                <div className="mt-1 text-[11px] font-bold text-emerald-700">
                  + {entry.toppings.map((t) => t.name).join(', ')}
                </div>
              )}
              {entry.note && (
                <div className="mt-1 text-[11px] font-semibold italic text-red-600">
                  "{entry.note}"
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {actionLabel && (
        <button
          type="button"
          onClick={() => onUpdateStatus(order.id, nextStatus)}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#3B2113] py-2.5 text-xs font-bold text-white transition hover:bg-[#52301C] cursor-pointer"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );

  if (queueTvMode) {
    return (
      <div className="mx-auto max-w-[1400px] space-y-5 p-4 md:p-6">
        <div className="flex items-center justify-between rounded-2xl bg-[#3B2113] px-5 py-4 text-white shadow-md">
          <div>
            <h2 className="text-xl font-extrabold text-[#F7E5CE]">
              អេក្រង់ហៅលេខរៀងភ្ញៀវ (Queue Display)
            </h2>
            <p className="text-xs text-[#D8B899]">សូមរង់ចាំលេខរៀងរបស់លោកអ្នក</p>
          </div>
          <button
            type="button"
            onClick={() => setQueueTvMode(false)}
            className="rounded-xl bg-[#C87D44] px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            ត្រឡប់ទៅអេក្រង់ឆុង
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-blue-200 bg-blue-50/70 p-6">
            <h3 className="mb-4 text-center text-lg font-extrabold text-blue-900">
              កំពុងរៀបចំ (PREPARING)
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {[...pendingOrders, ...preparingOrders].map((o) => (
                <div
                  key={o.id}
                  className="rounded-2xl bg-white py-4 text-center text-2xl font-black text-blue-800 shadow-xs"
                >
                  #{String(o.queueNumber || 1).padStart(3, '0')}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-6">
            <h3 className="mb-4 text-center text-lg font-extrabold text-emerald-900">
              រួចរាល់ សូមអញ្ជើញមកយក (READY!)
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {readyOrders.map((o) => (
                <div
                  key={o.id}
                  className="animate-pulse rounded-2xl bg-emerald-600 py-5 text-center text-3xl font-black text-white shadow-md"
                >
                  #{String(o.queueNumber || 1).padStart(3, '0')}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-[#2C1A12]">អេក្រង់អ្នកឆុង (Barista KDS Pro)</h2>
          <p className="text-xs text-[#7A6252]">
            តាមដានកុម្ម៉ង់ថ្មីៗ ជាមួយសំឡេងរោទិ៍ និងនាឡិការាប់ម៉ោងរង់ចាំ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playDingSound();
            }}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
              soundEnabled
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span>{soundEnabled ? 'បើកសំឡេង' : 'បិទសំឡេង'}</span>
          </button>

          <button
            type="button"
            onClick={() => setQueueTvMode(true)}
            className="flex items-center gap-1.5 rounded-xl bg-[#3B2113] px-3 py-2 text-xs font-bold text-white hover:bg-[#52301C] cursor-pointer"
          >
            <Tv className="h-4 w-4" />
            <span>អេក្រង់ហៅភ្ញៀវ</span>
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-3 rounded-2xl bg-[#F4ECE3] p-3.5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-amber-900">
            <Clock className="h-4 w-4 text-amber-600" />
            <span>កុម្ម៉ង់ថ្មី ({pendingOrders.length})</span>
          </div>
          {pendingOrders.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#8C7563]">គ្មានកុម្ម៉ង់ថ្មីទេ</p>
          ) : (
            pendingOrders.map((o) =>
              renderOrderCard(o, 'ចាប់ផ្ដើមឆុង', 'preparing', 'bg-amber-100 text-amber-900')
            )
          )}
        </div>

        <div className="space-y-3 rounded-2xl bg-[#EAEFF5] p-3.5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-blue-900">
            <ChefHat className="h-4 w-4 text-blue-600" />
            <span>កំពុងឆុង ({preparingOrders.length})</span>
          </div>
          {preparingOrders.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#6B7A8C]">មិនទាន់មានកែវកំពុងឆុង</p>
          ) : (
            preparingOrders.map((o) =>
              renderOrderCard(o, 'ឆុងរួចរាល់', 'ready', 'bg-blue-100 text-blue-900')
            )
          )}
        </div>

        <div className="space-y-3 rounded-2xl bg-[#E7F3EC] p-3.5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>រួចរាល់ / ហៅភ្ញៀវ ({readyOrders.length})</span>
          </div>
          {readyOrders.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#6B8C78]">មិនទាន់មានកែវរួចរាល់</p>
          ) : (
            readyOrders.map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-white p-3 shadow-2xs"
              >
                <div>
                  <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-sm font-extrabold text-emerald-900">
                    #{String(o.queueNumber || 1).padStart(3, '0')}
                  </span>
                  <span className="ml-2 text-xs font-bold text-[#2C1A12]">
                    {o.tableLabel || ORDER_TYPE_LABEL[o.orderType] || 'ខ្ចប់'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(o.id, 'completed')}
                  className="flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>ប្រគល់រួច</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
