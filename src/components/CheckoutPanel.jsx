import React, { useState } from 'react';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  X,
  UtensilsCrossed,
  ShoppingCart,
  Bike,
  Banknote,
  QrCode,
  Gift,
  CheckCircle2,
  Percent,
} from 'lucide-react';
import { formatRiel, formatUsd } from '../utils/format';
import { hapticLight, hapticSuccess } from '../utils/haptics';

export default function CheckoutPanel({
  cart = [],
  settings,
  loyaltyMap = {},
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSubmitOrder,
  onCloseMobile,
}) {
  const [orderType, setOrderType] = useState('takeaway'); // 'takeaway' | 'dine_in' | 'delivery'
  const [customerPhone, setCustomerPhone] = useState('');
  const [redeemFree, setRedeemFree] = useState(false);
  const [discountType, setDiscountType] = useState('riel'); // 'riel' | 'percent'
  const [discountInput, setDiscountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash_khr'); // 'cash_khr' | 'cash_usd' | 'khqr'
  const [cashReceived, setCashReceived] = useState('');

  const exchangeRate = Number(settings?.exchangeRate) || 4000;
  const loyaltyTarget = Number(settings?.loyaltyTargetCups) || 10;

  const totalCups = cart.reduce((s, c) => s + c.qty, 0);
  const subtotal = cart.reduce((s, c) => s + c.unitPrice * c.qty, 0);

  const cleanPhone = customerPhone.replace(/\s+/g, '');
  const custPoints = cleanPhone.length >= 8 ? loyaltyMap[cleanPhone] || 0 : 0;
  const canRedeem = custPoints >= loyaltyTarget && cart.length > 0;
  const lowestPrice = cart.length > 0 ? Math.min(...cart.map((c) => c.unitPrice)) : 0;
  const loyaltyDiscount = redeemFree && canRedeem ? lowestPrice : 0;

  const rawDisc = Math.max(0, Number(discountInput) || 0);
  const manualDiscount =
    discountType === 'percent'
      ? Math.round((subtotal * Math.min(100, rawDisc)) / 100)
      : Math.round(rawDisc);

  const discountAmount = Math.min(subtotal, loyaltyDiscount + manualDiscount);
  const total = Math.max(0, subtotal - discountAmount);
  const totalUsd = total / exchangeRate;

  const receivedKhr =
    paymentMethod === 'cash_usd'
      ? Math.round((Number(cashReceived) || 0) * exchangeRate)
      : Math.round(Number(cashReceived) || 0);
  const changeKhr =
    paymentMethod !== 'khqr' && cashReceived !== '' ? receivedKhr - total : 0;

  const quickKhr = [5000, 10000, 20000, 50000];
  const quickUsd = [1, 2, 5, 10];

  const handleCheckout = () => {
    if (cart.length === 0) return;
    if (paymentMethod !== 'khqr' && cashReceived !== '' && changeKhr < 0) return;
    hapticSuccess();
    onSubmitOrder({
      items: cart,
      orderType,
      tableLabel: '',
      customerPhone: cleanPhone.length >= 8 ? cleanPhone : '',
      redeemedLoyalty: redeemFree && canRedeem,
      subtotal,
      discountAmount,
      discountLabel:
        loyaltyDiscount > 0
          ? 'ប្ដូរកែវហ្វ្រី'
          : manualDiscount > 0
          ? discountType === 'percent'
            ? `${rawDisc}%`
            : formatRiel(manualDiscount)
          : '',
      total,
      paymentMethod,
      cashReceivedRiel:
        paymentMethod === 'khqr' ? total : cashReceived === '' ? total : receivedKhr,
      changeRiel: paymentMethod === 'khqr' ? 0 : Math.max(0, changeKhr),
    });
    setCashReceived('');
    setDiscountInput('');
    setCustomerPhone('');
    setRedeemFree(false);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <aside className="ios-glass-card flex h-full flex-col overflow-hidden rounded-t-3xl lg:rounded-3xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-extrabold">
            កន្ត្រកលក់ ({totalCups} កែវ)
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => {
                hapticLight();
                onClearCart();
              }}
              className="flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-500/10 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>សម្អាត</span>
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-xl bg-black/5 p-1.5 dark:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Order Type + Loyalty Phone */}
      <div className="space-y-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/60 px-3.5 py-2.5">
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'takeaway', label: 'ខ្ចប់', icon: ShoppingCart },
            { id: 'dine_in', label: 'នៅហាង', icon: UtensilsCrossed },
            { id: 'delivery', label: 'ដឹកជញ្ជូន', icon: Bike },
          ].map((ot) => {
            const Icon = ot.icon;
            return (
              <button
                key={ot.id}
                type="button"
                onClick={() => {
                  hapticLight();
                  setOrderType(ot.id);
                }}
                className={`flex items-center justify-center gap-1 rounded-xl border py-1.5 text-xs font-bold transition cursor-pointer ${
                  orderType === ot.id
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{ot.label}</span>
              </button>
            );
          })}
        </div>

        <input
          type="tel"
          value={customerPhone}
          onChange={(e) => {
            setCustomerPhone(e.target.value);
            setRedeemFree(false);
          }}
          placeholder="លេខទូរសព្ទសន្សំកែវ (ស្រេចចិត្ត)"
          className="tnum w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs focus:border-accent focus:outline-none"
        />

        {cleanPhone.length >= 8 && (
          <div className="bg-accent-soft flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs">
            <span className="flex items-center gap-1 font-bold text-accent">
              <Gift className="h-3.5 w-3.5" />
              សន្សំបាន: {custPoints} / {loyaltyTarget} កែវ
            </span>
            {canRedeem && (
              <button
                type="button"
                onClick={() => setRedeemFree((r) => !r)}
                className={`rounded-lg px-2 py-0.5 text-[11px] font-bold text-white cursor-pointer ${
                  redeemFree ? 'bg-emerald-600' : 'bg-accent'
                }`}
              >
                {redeemFree ? '✓ បានប្ដូរហ្វ្រី' : 'ប្ដូរ ១ កែវហ្វ្រី'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Cart Items */}
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {cart.length === 0 ? (
          <div className="flex h-36 flex-col items-center justify-center text-center text-[var(--text-muted)]">
            <ShoppingBag className="mb-2 h-8 w-8 opacity-40" />
            <p className="text-xs font-semibold">ចុចលើភេសជ្ជៈដើម្បីលក់</p>
          </div>
        ) : (
          cart.map((entry) => (
            <div
              key={entry.cartId}
              className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-2"
            >
              <img
                src={entry.item.image}
                alt={entry.item.name}
                className="h-11 w-11 shrink-0 rounded-xl bg-[var(--bg-surface)] object-contain p-0.5"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-1">
                  <h4 className="truncate text-xs font-extrabold">{entry.item.name}</h4>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(entry.cartId)}
                    className="text-[var(--text-muted)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="truncate text-[10px] text-[var(--text-secondary)]">
                  Size {entry.size || 'M'} • {entry.serving || 'ទឹកកក'} • {entry.sweetness}
                  {entry.toppings?.length > 0 && ` • +${entry.toppings.map((t) => t.name).join(', ')}`}
                </p>
                <div className="mt-1 flex items-center justify-between">
                  <span className="tnum text-xs font-extrabold text-accent">
                    {formatRiel(entry.unitPrice * entry.qty)}
                  </span>
                  <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 py-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        hapticLight();
                        onUpdateQty(entry.cartId, -1);
                      }}
                      className="p-0.5 cursor-pointer"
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
                      className="p-0.5 cursor-pointer"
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

      {/* Footer Totals & Fast Solo Checkout */}
      <div className="pb-safe space-y-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-2)] p-3.5">
        {/* Discount row */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1 font-bold text-[var(--text-secondary)]">
            <Percent className="h-3.5 w-3.5" /> បញ្ចុះតម្លៃ
          </span>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min="0"
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value)}
              placeholder="0"
              className="tnum w-20 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-right text-xs font-bold focus:border-accent focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setDiscountType((d) => (d === 'riel' ? 'percent' : 'riel'))}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-extrabold cursor-pointer"
            >
              {discountType === 'riel' ? '៛' : '%'}
            </button>
          </div>
        </div>

        {/* Total */}
        <div className="flex items-baseline justify-between border-t border-dashed border-[var(--border-subtle)] pt-2">
          <span className="text-sm font-extrabold">សរុបត្រូវបង់</span>
          <div className="text-right">
            <div className="tnum text-xl font-black text-accent">{formatRiel(total)}</div>
            <div className="tnum text-xs font-bold text-[var(--text-secondary)]">
              ≈ {formatUsd(total, exchangeRate)}
            </div>
          </div>
        </div>

        {/* Payment Method */}
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'cash_khr', label: 'សាច់ប្រាក់ ៛', icon: Banknote },
            { id: 'cash_usd', label: 'សាច់ប្រាក់ $', icon: Banknote },
            { id: 'khqr', label: 'ABA KHQR', icon: QrCode },
          ].map((pm) => {
            const Icon = pm.icon;
            return (
              <button
                key={pm.id}
                type="button"
                onClick={() => {
                  hapticLight();
                  setPaymentMethod(pm.id);
                  setCashReceived('');
                }}
                className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-bold transition cursor-pointer ${
                  paymentMethod === pm.id
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{pm.label}</span>
              </button>
            );
          })}
        </div>

        {/* Cash Received & Quick Change */}
        {paymentMethod !== 'khqr' && (
          <div className="space-y-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-secondary)]">
                ប្រាក់ទទួល ({paymentMethod === 'cash_usd' ? '$' : '៛'})
              </span>
              <input
                type="number"
                min="0"
                step={paymentMethod === 'cash_usd' ? '0.5' : '500'}
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                placeholder={paymentMethod === 'cash_usd' ? totalUsd.toFixed(2) : String(total)}
                className="tnum w-28 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-2.5 py-1 text-right text-xs font-extrabold focus:border-accent focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setCashReceived('')}
                className="rounded-lg bg-[var(--bg-surface-2)] px-2 py-0.5 text-[10px] font-bold cursor-pointer"
              >
                លុយគត់
              </button>
              {(paymentMethod === 'cash_khr' ? quickKhr : quickUsd).map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashReceived(String(amt))}
                  className="tnum rounded-lg bg-[var(--bg-surface-2)] px-2 py-0.5 text-[10px] font-bold cursor-pointer"
                >
                  {paymentMethod === 'cash_khr' ? `${amt.toLocaleString()}៛` : `$${amt}`}
                </button>
              ))}
            </div>

            {cashReceived !== '' && (
              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-1 text-xs">
                <span className="font-bold text-[var(--text-secondary)]">ប្រាក់អាប់</span>
                <span
                  className={`tnum font-black ${
                    changeKhr < 0 ? 'text-rose-600' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {changeKhr < 0
                    ? `ខ្វះ ${formatRiel(Math.abs(changeKhr))}`
                    : `${formatRiel(changeKhr)} (${formatUsd(changeKhr, exchangeRate)})`}
                </span>
              </div>
            )}
          </div>
        )}

        {/* 1-Tap Fast Checkout Button for Solo Seller */}
        <button
          type="button"
          disabled={cart.length === 0 || (paymentMethod !== 'khqr' && cashReceived !== '' && changeKhr < 0)}
          onClick={handleCheckout}
          className="bg-accent flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold text-white shadow-md transition active:scale-[0.99] disabled:opacity-45 cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>គិតលុយ & រក្សាទុក</span>
        </button>
      </div>
    </aside>
  );
}
