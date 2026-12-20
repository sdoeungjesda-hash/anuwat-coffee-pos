import React, { useState } from 'react';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  X,
  Banknote,
  QrCode,
  CheckCircle2,
} from 'lucide-react';
import { formatRiel, formatUsd } from '../utils/format';
import { hapticLight, hapticSuccess } from '../utils/haptics';

export default function CheckoutPanel({
  cart = [],
  settings,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSubmitOrder,
  onCloseMobile,
}) {
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'khqr'
  const [cashReceived, setCashReceived] = useState('');
  const [cashCurrency, setCashCurrency] = useState('riel'); // 'riel' | 'usd'

  const exchangeRate = Number(settings?.exchangeRate) || 4000;
  const totalCups = cart.reduce((s, c) => s + c.qty, 0);
  const total = cart.reduce((s, c) => s + c.unitPrice * c.qty, 0);
  const totalUsd = total / exchangeRate;

  const receivedRiel =
    cashCurrency === 'usd'
      ? Math.round((Number(cashReceived) || 0) * exchangeRate)
      : Math.round(Number(cashReceived) || 0);
  const changeRiel =
    paymentMethod === 'cash' && cashReceived !== '' ? receivedRiel - total : 0;

  const quickRiel = [5000, 10000, 20000, 50000];
  const quickUsd = [1, 2, 5, 10];

  const handleCheckout = () => {
    if (cart.length === 0) return;
    if (paymentMethod === 'cash' && cashReceived !== '' && changeRiel < 0) return;
    hapticSuccess();
    onSubmitOrder({
      items: cart,
      orderType: 'takeaway',
      tableLabel: '',
      subtotal: total,
      discountAmount: 0,
      discountLabel: '',
      total,
      paymentMethod,
      cashReceivedRiel:
        paymentMethod === 'khqr' ? total : cashReceived === '' ? total : receivedRiel,
      changeRiel: paymentMethod === 'khqr' ? 0 : Math.max(0, changeRiel),
    });
    setCashReceived('');
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-t-2xl border border-[#E8DCD0] bg-white shadow-sm lg:rounded-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#EFE6DC] px-4 py-3">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-[#A45D28]" />
          <h2 className="text-sm font-bold text-[#2C1A12]">កន្ត្រក ({totalCups} កែវ)</h2>
        </div>
        <div className="flex items-center gap-1.5">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => {
                hapticLight();
                onClearCart();
              }}
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>សម្អាត</span>
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-[#7A6252] hover:bg-[#FAF6F1] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Cart Items */}
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {cart.length === 0 ? (
          <div className="flex h-44 flex-col items-center justify-center text-center text-[#9A8473]">
            <ShoppingBag className="mb-2 h-9 w-9 opacity-40" />
            <p className="text-xs font-semibold">ចុចប៊ូតុង + លើភេសជ្ជៈដើម្បីលក់</p>
          </div>
        ) : (
          cart.map((entry) => (
            <div
              key={entry.cartId}
              className="flex items-center gap-2.5 rounded-xl border border-[#EFE6DC] bg-[#FAF6F1]/70 p-2"
            >
              <img
                src={entry.item.image}
                alt={entry.item.name}
                className="h-11 w-11 shrink-0 rounded-lg bg-white object-contain p-0.5"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-1">
                  <h4 className="truncate text-xs font-bold text-[#2C1A12]">{entry.item.name}</h4>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(entry.cartId)}
                    className="text-[#9A8473] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="truncate text-[10px] text-[#7A6252]">
                  {entry.sweetness} • {entry.ice}
                  {entry.toppings?.length > 0 && ` • +${entry.toppings.map((t) => t.name).join(', ')}`}
                </p>
                <div className="mt-1 flex items-center justify-between">
                  <span className="tnum text-xs font-extrabold text-[#A45D28]">
                    {formatRiel(entry.unitPrice * entry.qty)}
                  </span>
                  <div className="flex items-center gap-1 rounded-lg border border-[#E2D6C8] bg-white px-1 py-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        hapticLight();
                        onUpdateQty(entry.cartId, -1);
                      }}
                      className="p-0.5 text-[#5C4638] cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="tnum w-5 text-center text-xs font-bold">{entry.qty}</span>
                    <button
                      type="button"
                      onClick={() => {
                        hapticLight();
                        onUpdateQty(entry.cartId, 1);
                      }}
                      className="p-0.5 text-[#5C4638] cursor-pointer"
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

      {/* Simple Payment & 1-Tap Save */}
      <div className="pb-safe space-y-2.5 border-t border-[#EFE6DC] bg-[#FAF6F1] p-3.5">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-bold text-[#2C1A12]">សរុបត្រូវបង់</span>
          <div className="text-right">
            <div className="tnum text-xl font-extrabold text-[#A45D28]">{formatRiel(total)}</div>
            <div className="tnum text-xs font-semibold text-[#7A6252]">
              ≈ ${totalUsd.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Only 2 simple payment methods: Cash or KHQR */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setPaymentMethod('cash');
            }}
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
            onClick={() => {
              hapticLight();
              setPaymentMethod('khqr');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
              paymentMethod === 'khqr'
                ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                : 'border-[#DFD2C3] bg-white text-[#5C4638]'
            }`}
          >
            <QrCode className="h-4 w-4" />
            <span>KHQR</span>
          </button>
        </div>

        {/* Optional Cash Received -> Change */}
        {paymentMethod === 'cash' && cart.length > 0 && (
          <div className="space-y-1.5 rounded-xl border border-[#E5D8C9] bg-white p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#5C4638]">ប្រាក់ទទួល (ស្រេចចិត្ត)</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="0"
                  step={cashCurrency === 'usd' ? '0.5' : '500'}
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  placeholder={cashCurrency === 'usd' ? totalUsd.toFixed(2) : String(total)}
                  className="tnum w-24 rounded-lg border border-[#DFD2C3] px-2 py-1 text-right text-xs font-bold focus:border-[#C87D44] focus:outline-none"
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
                onClick={() => setCashReceived('')}
                className="rounded-md bg-[#FAF6F1] px-2 py-0.5 text-[10px] font-semibold text-[#5C4638] cursor-pointer"
              >
                លុយគត់
              </button>
              {(cashCurrency === 'riel' ? quickRiel : quickUsd).map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashReceived(String(amt))}
                  className="tnum rounded-md bg-[#FAF6F1] px-2 py-0.5 text-[10px] font-semibold text-[#5C4638] cursor-pointer"
                >
                  {cashCurrency === 'riel' ? `${amt.toLocaleString()}៛` : `$${amt}`}
                </button>
              ))}
            </div>

            {cashReceived !== '' && (
              <div className="flex items-center justify-between border-t border-[#EFE6DC] pt-1 text-xs">
                <span className="font-semibold text-[#5C4638]">ប្រាក់អាប់</span>
                <span
                  className={`tnum font-bold ${
                    changeRiel < 0 ? 'text-red-600' : 'text-emerald-700'
                  }`}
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
          disabled={cart.length === 0 || (paymentMethod === 'cash' && cashReceived !== '' && changeRiel < 0)}
          onClick={handleCheckout}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#C87D44] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#B26A34] disabled:opacity-45 cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>គិតលុយ & រក្សាទុក</span>
        </button>
      </div>
    </aside>
  );
}
