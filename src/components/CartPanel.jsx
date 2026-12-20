import React, { useState } from 'react';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Banknote,
  QrCode,
  Percent,
  Receipt,
  X,
  PauseCircle,
  PlayCircle,
  UtensilsCrossed,
  ShoppingCart,
  Bike,
} from 'lucide-react';
import { formatRiel, formatUsd } from '../utils/format';

export default function CartPanel({
  cart,
  heldOrders,
  exchangeRate,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onHoldOrder,
  onResumeOrder,
  onDeleteHeldOrder,
  onCheckout,
  onCloseMobile,
}) {
  const [orderType, setOrderType] = useState('takeaway'); // 'takeaway' | 'dine_in' | 'delivery'
  const [tableLabel, setTableLabel] = useState('');
  const [discountType, setDiscountType] = useState('percent'); // 'percent' | 'riel'
  const [discountValue, setDiscountValue] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'khqr'
  const [cashReceived, setCashReceived] = useState('');
  const [cashCurrency, setCashCurrency] = useState('riel'); // 'riel' | 'usd'
  const [showHeldList, setShowHeldList] = useState(false);

  const subtotal = cart.reduce((sum, entry) => sum + entry.unitPrice * entry.qty, 0);
  const rawDiscount = Number(discountValue) || 0;
  const discountAmount =
    discountType === 'percent'
      ? Math.min(subtotal, Math.round((subtotal * Math.min(100, Math.max(0, rawDiscount))) / 100))
      : Math.min(subtotal, Math.max(0, rawDiscount));

  const total = Math.max(0, subtotal - discountAmount);
  const totalUsd = total / (Number(exchangeRate) || 4000);

  const receivedRiel =
    cashCurrency === 'usd'
      ? Math.round((Number(cashReceived) || 0) * (Number(exchangeRate) || 4000))
      : Math.round(Number(cashReceived) || 0);

  const changeRiel = paymentMethod === 'cash' && cashReceived !== '' ? receivedRiel - total : 0;

  const quickCashRiel = [5000, 10000, 20000, 50000];
  const quickCashUsd = [1, 2, 5, 10];

  const handleCompleteOrder = () => {
    if (cart.length === 0) return;
    onCheckout({
      items: cart,
      orderType,
      tableLabel: tableLabel.trim(),
      subtotal,
      discountAmount,
      discountLabel:
        discountAmount > 0
          ? discountType === 'percent'
            ? `${rawDiscount}%`
            : formatRiel(discountAmount)
          : '',
      total,
      paymentMethod,
      cashReceivedRiel:
        paymentMethod === 'cash' ? (cashReceived === '' ? total : receivedRiel) : total,
      changeRiel:
        paymentMethod === 'cash' ? (cashReceived === '' ? 0 : Math.max(0, changeRiel)) : 0,
    });
    setDiscountValue('');
    setCashReceived('');
    setTableLabel('');
  };

  const handleHold = () => {
    if (cart.length === 0) return;
    onHoldOrder({ orderType, tableLabel: tableLabel.trim() });
    setTableLabel('');
  };

  return (
    <aside className="flex h-full flex-col rounded-2xl border border-[#E8DCD0] bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#EFE6DC] px-4 py-3">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-[#A45D28]" />
          <h2 className="text-sm font-bold text-[#2C1A12]">
            បញ្ជីកុម្ម៉ង់ ({cart.reduce((s, c) => s + c.qty, 0)})
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {heldOrders.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHeldList((s) => !s)}
              className="flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              <PauseCircle className="h-3.5 w-3.5" />
              <span>ផ្អាក ({heldOrders.length})</span>
            </button>
          )}
          {cart.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleHold}
                title="ផ្អាកវិក្កយបត្រនេះសិន"
                className="flex items-center gap-1 rounded-lg bg-[#FAF6F1] px-2 py-1 text-[11px] font-bold text-[#5C4638] hover:bg-[#EFE6DC] cursor-pointer"
              >
                <PauseCircle className="h-3.5 w-3.5" />
                <span>ផ្អាក</span>
              </button>
              <button
                onClick={onClearCart}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="rounded-lg p-1 text-[#7A6252] hover:bg-[#FAF6F1] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Held Orders Drawer */}
      {showHeldList && heldOrders.length > 0 && (
        <div className="space-y-1.5 border-b border-amber-200 bg-amber-50/70 p-3">
          <div className="flex items-center justify-between text-[11px] font-bold text-amber-900">
            <span>វិក្កយបត្រដែលបានផ្អាក</span>
            <button onClick={() => setShowHeldList(false)} className="underline cursor-pointer">
              បិទ
            </button>
          </div>
          {heldOrders.map((h) => (
            <div
              key={h.id}
              className="flex items-center justify-between rounded-xl bg-white px-2.5 py-2 text-xs shadow-2xs"
            >
              <div>
                <div className="font-bold text-[#2C1A12]">
                  {h.tableLabel || 'គ្មានឈ្មោះតុ'} • {h.items.reduce((s, i) => s + i.qty, 0)} កែវ
                </div>
                <div className="text-[10px] text-[#7A6252]">
                  {formatRiel(h.items.reduce((s, i) => s + i.unitPrice * i.qty, 0))}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    onResumeOrder(h.id);
                    setShowHeldList(false);
                  }}
                  className="flex items-center gap-1 rounded-lg bg-[#C87D44] px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>បន្ត</span>
                </button>
                <button
                  onClick={() => onDeleteHeldOrder(h.id)}
                  className="rounded-lg p-1 text-red-500 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Order Type & Table Label */}
      <div className="space-y-2 border-b border-[#EFE6DC] bg-[#FAF6F1]/50 px-3.5 py-2.5">
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'takeaway', label: 'ខ្ចប់', icon: ShoppingCart },
            { id: 'dine_in', label: 'នៅហាង', icon: UtensilsCrossed },
            { id: 'delivery', label: 'ដឹកជញ្ជូន', icon: Bike },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setOrderType(t.id)}
                className={`flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-bold transition cursor-pointer ${
                  orderType === t.id
                    ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                    : 'border-[#E6DDD3] bg-white text-[#5C4638]'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
        <input
          type="text"
          value={tableLabel}
          onChange={(e) => setTableLabel(e.target.value)}
          placeholder={orderType === 'dine_in' ? 'លេខតុ (ឧ. តុ 03)' : 'ឈ្មោះភ្ញៀវ / ចំណាំ (ស្រេចចិត្ត)'}
          className="w-full rounded-lg border border-[#E2D6C8] bg-white px-2.5 py-1.5 text-xs focus:border-[#C87D44] focus:outline-none"
        />
      </div>

      {/* Cart Items */}
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {cart.length === 0 ? (
          <div className="flex h-40 flex-col items-center justify-center text-center text-[#9A8473]">
            <ShoppingBag className="mb-2 h-9 w-9 opacity-40" />
            <p className="text-xs font-medium">មិនទាន់មានភេសជ្ជៈក្នុងកន្ត្រកទេ</p>
          </div>
        ) : (
          cart.map((entry) => (
            <div
              key={entry.cartId}
              className="flex gap-2.5 rounded-xl border border-[#EFE6DC] bg-[#FAF6F1]/60 p-2"
            >
              <img
                src={entry.item.image}
                alt={entry.item.name}
                className="h-12 w-12 shrink-0 rounded-lg bg-white object-contain p-0.5"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="truncate text-xs font-bold text-[#2C1A12]">{entry.item.name}</h4>
                  <button
                    onClick={() => onRemoveItem(entry.cartId)}
                    className="text-[#9A8473] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-0.5 text-[10px] text-[#7A6252]">
                  {entry.sweetness} • {entry.ice}
                  {entry.toppings.length > 0 &&
                    ` • +${entry.toppings.map((t) => t.name).join(', ')}`}
                </p>
                {entry.note && (
                  <p className="mt-0.5 text-[10px] italic text-[#A45D28]">"{entry.note}"</p>
                )}
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#A45D28]">
                    {formatRiel(entry.unitPrice * entry.qty)}
                  </span>
                  <div className="flex items-center gap-1 rounded-lg border border-[#E2D6C8] bg-white px-1 py-0.5">
                    <button
                      onClick={() => onUpdateQty(entry.cartId, -1)}
                      className="rounded p-0.5 text-[#5C4638] hover:bg-[#FAF6F1] cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold">{entry.qty}</span>
                    <button
                      onClick={() => onUpdateQty(entry.cartId, 1)}
                      className="rounded p-0.5 text-[#5C4638] hover:bg-[#FAF6F1] cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Summary & Payment */}
      <div className="space-y-2.5 border-t border-[#EFE6DC] bg-[#FAF6F1] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-xs font-semibold text-[#5C4638]">
            <Percent className="h-3.5 w-3.5" />
            បញ្ចុះតម្លៃ
          </span>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min="0"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder="0"
              className="w-20 rounded-lg border border-[#DFD2C3] bg-white px-2 py-1 text-right text-xs font-semibold focus:border-[#C87D44] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setDiscountType((t) => (t === 'percent' ? 'riel' : 'percent'))}
              className="rounded-lg border border-[#DFD2C3] bg-white px-2 py-1 text-xs font-bold text-[#5C4638] hover:bg-[#F3EBE1] cursor-pointer"
            >
              {discountType === 'percent' ? '%' : '៛'}
            </button>
          </div>
        </div>

        <div className="flex items-baseline justify-between border-t border-dashed border-[#DFD2C3] pt-2">
          <span className="text-sm font-bold text-[#2C1A12]">សរុបត្រូវបង់</span>
          <div className="text-right">
            <div className="text-lg font-extrabold text-[#A45D28]">{formatRiel(total)}</div>
            <div className="text-[11px] font-semibold text-[#7A6252]">≈ ${totalUsd.toFixed(2)}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setPaymentMethod('cash')}
            className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
              paymentMethod === 'cash'
                ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                : 'border-[#DFD2C3] bg-white text-[#5C4638]'
            }`}
          >
            <Banknote className="h-4 w-4" />
            <span>សាច់ប្រាក់</span>
          </button>
          <button
            type="button"
            onClick={() => setPaymentMethod('khqr')}
            className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
              paymentMethod === 'khqr'
                ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                : 'border-[#DFD2C3] bg-white text-[#5C4638]'
            }`}
          >
            <QrCode className="h-4 w-4" />
            <span>KHQR / ស្កេន</span>
          </button>
        </div>

        {paymentMethod === 'cash' && (
          <div className="space-y-1.5 rounded-xl border border-[#E5D8C9] bg-white p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#5C4638]">ប្រាក់ទទួល</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="0"
                  step={cashCurrency === 'usd' ? '0.5' : '500'}
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  placeholder={cashCurrency === 'usd' ? totalUsd.toFixed(2) : String(total)}
                  className="w-24 rounded-lg border border-[#DFD2C3] px-2 py-1 text-right text-xs font-bold focus:border-[#C87D44] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setCashCurrency((c) => (c === 'riel' ? 'usd' : 'riel'));
                    setCashReceived('');
                  }}
                  className="rounded-lg bg-[#F3EBE1] px-2 py-1 text-xs font-bold text-[#5C4638] cursor-pointer"
                >
                  {cashCurrency === 'riel' ? '៛' : '$'}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => {
                  setCashCurrency('riel');
                  setCashReceived(String(total));
                }}
                className="rounded-md bg-[#FAF6F1] px-2 py-0.5 text-[10px] font-semibold text-[#5C4638] hover:bg-[#EDE3D8] cursor-pointer"
              >
                លុយគត់
              </button>
              {cashCurrency === 'riel'
                ? quickCashRiel.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashReceived(String(amt))}
                      className="rounded-md bg-[#FAF6F1] px-2 py-0.5 text-[10px] font-semibold text-[#5C4638] hover:bg-[#EDE3D8] cursor-pointer"
                    >
                      {amt.toLocaleString()}៛
                    </button>
                  ))
                : quickCashUsd.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashReceived(String(amt))}
                      className="rounded-md bg-[#FAF6F1] px-2 py-0.5 text-[10px] font-semibold text-[#5C4638] hover:bg-[#EDE3D8] cursor-pointer"
                    >
                      ${amt}
                    </button>
                  ))}
            </div>
            {cashReceived !== '' && (
              <div className="flex items-center justify-between border-t border-[#EFE6DC] pt-1 text-xs">
                <span className="font-semibold text-[#5C4638]">ប្រាក់អាប់</span>
                <span
                  className={`font-bold ${changeRiel < 0 ? 'text-red-600' : 'text-emerald-700'}`}
                >
                  {changeRiel < 0
                    ? `ខ្វះ ${formatRiel(Math.abs(changeRiel))}`
                    : `${formatRiel(changeRiel)} (${formatUsd(changeRiel, exchangeRate)})`}
                </span>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={
            cart.length === 0 || (paymentMethod === 'cash' && cashReceived !== '' && changeRiel < 0)
          }
          onClick={handleCompleteOrder}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C87D44] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#B26A34] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <Receipt className="h-4 w-4" />
          <span>ទូទាត់ប្រាក់ & ចេញវិក្កយបត្រ</span>
        </button>
      </div>
    </aside>
  );
}
