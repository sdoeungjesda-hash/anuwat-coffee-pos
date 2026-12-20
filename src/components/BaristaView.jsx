import React from 'react';
import { Clock, ChefHat, CheckCircle2, ArrowRight, Check } from 'lucide-react';
import { formatDateTime } from '../utils/format';

const ORDER_TYPE_LABEL = {
  takeaway: 'ខ្ចប់',
  dine_in: 'នៅហាង',
  delivery: 'ដឹកជញ្ជូន',
};

export default function BaristaView({ orders, onUpdateStatus }) {
  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const preparingOrders = orders.filter((o) => o.status === 'preparing');
  const readyOrders = orders.filter((o) => o.status === 'ready').slice(0, 12);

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
          <span className="text-[11px] font-bold text-[#7A6252]">
            {order.items.reduce((s, i) => s + i.qty, 0)} កែវ
          </span>
        </div>

        <div className="space-y-2">
          {order.items.map((entry, idx) => (
            <div key={idx} className="rounded-xl bg-[#FAF6F1] p-2 text-xs">
              <div className="flex items-center justify-between font-bold text-[#2C1A12]">
                <span>{entry.item.name}</span>
                <span className="rounded-md bg-[#3B2113] px-1.5 py-0.5 text-[11px] text-white">
                  x{entry.qty}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#A45D28]">
                {entry.sweetness} • {entry.ice}
              </div>
              {entry.toppings?.length > 0 && (
                <div className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                  + {entry.toppings.map((t) => t.name).join(', ')}
                </div>
              )}
              {entry.note && (
                <div className="mt-0.5 text-[11px] italic text-red-600">"{entry.note}"</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {actionLabel && (
        <button
          type="button"
          onClick={() => onUpdateStatus(order.id, nextStatus)}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#3B2113] py-2.5 text-xs font-bold text-white transition hover:bg-[#52301C] cursor-pointer"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-[#2C1A12]">អេក្រង់អ្នកឆុង (Barista KDS)</h2>
          <p className="text-xs text-[#7A6252]">
            តាមដានកុម្ម៉ង់ថ្មីៗតាមលេខរៀង (Queue) ដោយស្វ័យប្រវត្តិ
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800">
            ថ្មី: {pendingOrders.length}
          </span>
          <span className="rounded-full bg-blue-100 px-3 py-1 text-blue-800">
            កំពុងឆុង: {preparingOrders.length}
          </span>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800">
            រួចរាល់: {readyOrders.length}
          </span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Column 1: Pending */}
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

        {/* Column 2: Preparing */}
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

        {/* Column 3: Ready */}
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
                  className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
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
