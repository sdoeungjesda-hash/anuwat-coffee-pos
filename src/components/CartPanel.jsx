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
  Gift,
  Split,
} from 'lucide-react';
import { formatRiel, formatUsd } from '../utils/format';
import { useT } from '../utils/i18n';

export default function CartPanel({
  cart,
  heldOrders,
  exchangeRate,
  loyaltyMap = {},
  loyaltyTarget = 10,
  lang = 'km',
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onHoldOrder,
  onResumeOrder,
  onDeleteHeldOrder,
  onCheckout,
  onCloseMobile,
}) {
  const t = useT(lang);
  const [orderType, setOrderType] = useState('dine_in'); // 'dine_in' | 'takeaway' | 'delivery'
  const [tableLabel, setTableLabel] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [redeemFreeCup, setRedeemFreeCup] = useState(false);

  const [discountType, setDiscountType] = useState('percent');
  const [discountValue, setDiscountValue] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'khqr' | 'split'
  const [cashReceived, setCashReceived] = useState('');
  const [cashCurrency, setCashCurrency] = useState('riel');
  const [splitCashAmount, setSplitCashAmount] = useState('');
  const [showHeldList, setShowHeldList] = useState(false);

  const cleanPhone = customerPhone.replace(/\s+/g, '');
  const currentPoints = cleanPhone.length >= 8 ? loyaltyMap[cleanPhone] || 0 : 0;
  const canRedeem = currentPoints >= loyaltyTarget && cart.length > 0;

  const subtotal = cart.reduce((sum, entry) => sum + entry.unitPrice * entry.qty, 0);
  const lowestUnitPrice =
    cart.length > 0 ? Math.min(...cart.map((entry) => entry.unitPrice)) : 0;
  const loyaltyDiscount = redeemFreeCup && canRedeem ? lowestUnitPrice : 0;

  const rawDiscount = Number(discountValue) || 0;
  const manualDiscount =
    discountType === 'percent'
      ? Math.min(subtotal, Math.round((subtotal * Math.min(100, Math.max(0, rawDiscount))) / 100))
      : Math.min(subtotal, Math.max(0, rawDiscount));

  const discountAmount = Math.min(subtotal, manualDiscount + loyaltyDiscount);
  const total = Math.max(0, Math.round((subtotal - discountAmount) / 100) * 100); // round to nearest 100៛
  const totalUsd = total / (Number(exchangeRate) || 4000);

  const receivedRiel =
    cashCurrency === 'usd'
      ? Math.round((Number(cashReceived) || 0) * (Number(exchangeRate) || 4000))
      : Math.round(Number(cashReceived) || 0);

  const changeRiel = paymentMethod === 'cash' && cashReceived !== '' ? receivedRiel - total : 0;

  const splitCash = Math.min(total, Math.max(0, Math.round(Number(splitCashAmount) || 0)));
  const splitKhqr = Math.max(0, total - splitCash);

  const quickCashRiel = [5000, 10000, 20000, 50000];
  const quickCashUsd = [1, 2, 5, 10];

  const handleCompleteOrder = () => {
    if (cart.length === 0) return;
    onCheckout({
      items: cart,
      orderType,
      tableLabel: tableLabel.trim(),
      customerPhone: cleanPhone.length >= 8 ? cleanPhone : '',
      redeemedLoyalty: redeemFreeCup && canRedeem,
      subtotal,
      discountAmount,
      discountLabel:
        loyaltyDiscount > 0
          ? `សន្សំកែវឥតគិតថ្លៃ${manualDiscount > 0 ? ` + ${rawDiscount}${discountType === 'percent' ? '%' : '៛'}` : ''}`
          : manualDiscount > 0
          ? discountType === 'percent'
            ? `${rawDiscount}%`
            : formatRiel(manualDiscount)
          : '',
      total,
      paymentMethod,
      splitCashRiel: paymentMethod === 'split' ? splitCash : 0,
      splitKhqrRiel: paymentMethod === 'split' ? splitKhqr : 0,
      cashReceivedRiel:
        paymentMethod === 'cash'
          ? cashReceived === ''
            ? total
            : receivedRiel
          : paymentMethod === 'split'
          ? splitCash
          : total,
      changeRiel:
        paymentMethod === 'cash' ? (cashReceived === '' ? 0 : Math.max(0, changeRiel)) : 0,
    });
    setDiscountValue('');
    setCashReceived('');
    setSplitCashAmount('');
    setTableLabel('');
    setCustomerPhone('');
    setRedeemFreeCup(false);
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
            {t.cartTitle} ({cart.reduce((s, c) => s + c.qty, 0)})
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

      {/* Held Orders */}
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
                  {h.tableLabel || 'គ្មានលេខតុ / ឈ្មោះភ្ញៀវ'} • {h.items.reduce((s, i) => s + i.qty, 0)} កែវ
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

      {/* Order Type, Table & Customer Loyalty */}
      <div className="space-y-2 border-b border-[#EFE6DC] bg-[#FAF6F1]/50 px-3.5 py-2.5">
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'dine_in', label: t.dineIn, icon: UtensilsCrossed },
            { id: 'takeaway', label: t.takeaway, icon: ShoppingCart },
            { id: 'delivery', label: t.delivery, icon: Bike },
          ].map((ot) => {
            const Icon = ot.icon;
            return (
              <button
                key={ot.id}
                type="button"
                onClick={() => setOrderType(ot.id)}
                className={`flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-bold transition cursor-pointer ${
                  orderType === ot.id
                    ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                    : 'border-[#E6DDD3] bg-white text-[#5C4638]'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{ot.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <input
            type="text"
            value={tableLabel}
            onChange={(e) => setTableLabel(e.target.value)}
            placeholder={orderType === 'dine_in' ? t.tablePlaceholder : t.guestPlaceholder}
            className="w-full rounded-lg border border-[#E2D6C8] bg-white px-2.5 py-2 text-xs leading-normal focus:border-[#C87D44] focus:outline-none"
          />
          <input
            type="tel"
            value={customerPhone}
            onChange={(e) => {
              setCustomerPhone(e.target.value);
              setRedeemFreeCup(false);
            }}
            placeholder={t.phonePlaceholder}
            className="w-full rounded-lg border border-[#E2D6C8] bg-white px-2.5 py-2 text-xs leading-normal focus:border-[#C87D44] focus:outline-none"
          />
        </div>

        {cleanPhone.length >= 8 && (
          <div className="flex items-center justify-between rounded-lg bg-[#FDF2E9] px-2.5 py-1.5 text-[11px]">
            <span className="flex items-center gap-1 font-bold text-[#A45D28]">
              <Gift className="h-3.5 w-3.5" />
              សន្សំបាន: {currentPoints} / {loyaltyTarget} កែវ
            </span>
            {canRedeem && (
              <button
                type="button"
                onClick={() => setRedeemFreeCup((r) => !r)}
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                  redeemFreeCup ? 'bg-emerald-600 text-white' : 'bg-[#C87D44] text-white'
                }`}
              >
                {redeemFreeCup ? 'បានប្ដូរ ១ កែវ!' : 'ប្ដូរ ១ កែវឥតគិតថ្លៃ'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Cart Items */}
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {cart.length === 0 ? (
          <div className="flex h-36 flex-col items-center justify-center text-center text-[#9A8473]">
            <ShoppingBag className="mb-2 h-8 w-8 opacity-40" />
            <p className="text-xs font-medium">{t.cartEmpty}</p>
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
                  {entry.size ? `Size ${entry.size} • ` : ''}
                  {entry.serving ? `${entry.serving} • ` : ''}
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
      <div className="pb-safe space-y-2 border-t border-[#EFE6DC] bg-[#FAF6F1] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-xs font-semibold text-[#5C4638]">
            <Percent className="h-3.5 w-3.5" />
            {t.discount}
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
          <span className="text-sm font-bold text-[#2C1A12]">{t.totalPay}</span>
          <div className="text-right">
            <div className="text-lg font-extrabold text-[#A45D28]">{formatRiel(total)}</div>
            <div className="text-[11px] font-semibold text-[#7A6252]">≈ ${totalUsd.toFixed(2)}</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setPaymentMethod('cash')}
            className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-bold transition cursor-pointer ${
              paymentMethod === 'cash'
                ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                : 'border-[#DFD2C3] bg-white text-[#5C4638]'
            }`}
          >
            <Banknote className="h-3.5 w-3.5" />
            <span>{t.cash}</span>
          </button>
          <button
            type="button"
            onClick={() => setPaymentMethod('khqr')}
            className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-bold transition cursor-pointer ${
              paymentMethod === 'khqr'
                ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                : 'border-[#DFD2C3] bg-white text-[#5C4638]'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>{t.khqr}</span>
          </button>
          <button
            type="button"
            onClick={() => setPaymentMethod('split')}
            className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-bold transition cursor-pointer ${
              paymentMethod === 'split'
                ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                : 'border-[#DFD2C3] bg-white text-[#5C4638]'
            }`}
          >
            <Split className="h-3.5 w-3.5" />
            <span>{t.split}</span>
          </button>
        </div>

        {paymentMethod === 'split' && (
          <div className="space-y-1.5 rounded-xl border border-[#E5D8C9] bg-white p-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#5C4638]">បង់សាច់ប្រាក់ (៛)</span>
              <input
                type="number"
                min="0"
                max={total}
                step="500"
                value={splitCashAmount}
                onChange={(e) => setSplitCashAmount(e.target.value)}
                placeholder="0"
                className="w-24 rounded-lg border border-[#DFD2C3] px-2 py-1 text-right font-bold focus:border-[#C87D44] focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-bold text-[#A45D28]">
              <span>នៅសល់ស្កេន KHQR:</span>
              <span>{formatRiel(splitKhqr)}</span>
            </div>
          </div>
        )}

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
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#C87D44] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#B26A34] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <Receipt className="h-4 w-4" />
          <span>{t.checkoutBtn}</span>
        </button>
      </div>
    </aside>
  );
}
