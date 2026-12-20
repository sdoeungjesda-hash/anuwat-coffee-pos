import React, { useState, useMemo, useRef } from 'react';
import {
  ChevronLeft,
  Coffee,
  Search,
  Plus,
  Minus,
  ShoppingBag,
  Copy,
  Printer,
  Trash2,
  MoreHorizontal,
  UtensilsCrossed,
  ShoppingCart,
  Bike,
  Banknote,
  QrCode,
  Gift,
  CheckCircle2,
} from 'lucide-react';
import { CATEGORIES, BEST_SELLER_IDS } from '../data/menuData';
import { formatRiel, formatUsd } from '../utils/format';
import { hapticLight } from '../utils/haptics';
import { scrollContainerToTop } from '../hooks/useEdgeSwipe';
import SlideToConfirm from './SlideToConfirm';

export default function PosOrderModal({
  open,
  menuItems = [],
  cart = [],
  settings,
  loyaltyMap = {},
  onClose,
  onQuickAdd,
  onOpenCustomize,
  onUpdateQty,
  onClearCart,
  onSubmitOrder,
  onToast,
}) {
  const scrollRef = useRef(null);
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [step, setStep] = useState('menu'); // 'menu' | 'checkout'
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  // Checkout state
  const [orderType, setOrderType] = useState('takeaway'); // 'dine_in' | 'takeaway' | 'delivery'
  const [tableLabel, setTableLabel] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [redeemFree, setRedeemFree] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cash_khr'); // 'cash_usd' | 'cash_khr' | 'khqr'
  const [cashReceived, setCashReceived] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState(null);

  const exchangeRate = Number(settings?.exchangeRate) || 4000;
  const loyaltyTarget = settings?.loyaltyTargetCups || 10;

  const filteredMenu = useMemo(() => {
    return menuItems.filter((item) => {
      const matchCat =
        selectedCat === 'all' ||
        (selectedCat === 'bestseller'
          ? BEST_SELLER_IDS.includes(item.id)
          : item.categoryId === selectedCat);
      const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [menuItems, selectedCat, search]);

  const itemQtyMap = useMemo(() => {
    const map = {};
    cart.forEach((c) => {
      map[c.item.id] = (map[c.item.id] || 0) + c.qty;
    });
    return map;
  }, [cart]);

  if (!open) return null;

  const totalCups = cart.reduce((s, c) => s + c.qty, 0);
  const subtotal = cart.reduce((s, c) => s + c.unitPrice * c.qty, 0);
  const cleanPhone = customerPhone.replace(/\s+/g, '');
  const custPoints = cleanPhone.length >= 8 ? loyaltyMap[cleanPhone] || 0 : 0;
  const canRedeem = custPoints >= loyaltyTarget && cart.length > 0;
  const lowestPrice = cart.length > 0 ? Math.min(...cart.map((c) => c.unitPrice)) : 0;
  const discountAmount = redeemFree && canRedeem ? lowestPrice : 0;
  const total = Math.max(0, subtotal - discountAmount);
  const totalUsd = total / exchangeRate;

  const receivedKhr =
    paymentMethod === 'cash_usd'
      ? Math.round((Number(cashReceived) || 0) * exchangeRate)
      : Math.round(Number(cashReceived) || 0);
  const changeKhr =
    paymentMethod !== 'khqr' && cashReceived !== '' ? receivedKhr - total : 0;

  const handleDecrementMenuItem = (e, item) => {
    e.stopPropagation();
    hapticLight();
    const match = cart.find((c) => c.item.id === item.id);
    if (match) onUpdateQty(match.cartId, -1);
  };

  const handleConfirmSlide = async () => {
    if (cart.length === 0) return;
    const order = await onSubmitOrder({
      items: cart,
      orderType,
      tableLabel: tableLabel.trim(),
      customerPhone: cleanPhone.length >= 8 ? cleanPhone : '',
      redeemedLoyalty: redeemFree && canRedeem,
      subtotal,
      discountAmount,
      discountLabel: discountAmount > 0 ? 'សន្សំកែវហ្វ្រី' : '',
      total,
      paymentMethod,
      cashReceivedRiel:
        paymentMethod === 'khqr' ? total : cashReceived === '' ? total : receivedKhr,
      changeRiel: paymentMethod === 'khqr' ? 0 : Math.max(0, changeKhr),
    });
    setSubmittedOrder(order);
    setCashReceived('');
    setRedeemFree(false);
  };

  const handleCopyReceipt = async () => {
    if (!submittedOrder) return;
    const lines = [
      `${settings.shopNameKh} (#${String(submittedOrder.queueNumber || 1).padStart(3, '0')})`,
      `វិក្កយបត្រ: ${submittedOrder.orderNumber}`,
      ...submittedOrder.items.map(
        (it) => `- ${it.item.name} x${it.qty} (${it.size || 'M'}, ${it.sweetness}) : ${formatRiel(it.unitPrice * it.qty)}`
      ),
      `សរុប: ${formatRiel(submittedOrder.total)} (${formatUsd(submittedOrder.total, exchangeRate)})`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      hapticLight();
      if (onToast) onToast('✓ បានចម្លងវិក្កយបត្រ');
    } catch {
      if (onToast) onToast('⚠️ មិនអាចចម្លងបាន');
    }
  };

  const handlePrintReceipt = () => {
    if (!submittedOrder) return;
    document.body.classList.add('printing-receipt');
    window.print();
    setTimeout(() => document.body.classList.remove('printing-receipt'), 500);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-page)]">
      {/* Unified Modal Header */}
      <header
        onClick={() => scrollContainerToTop(scrollRef.current)}
        className="modal-header-safe sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border-subtle)] px-3"
        style={{ backgroundColor: 'var(--header-bg)', backdropFilter: 'blur(16px)' }}
      >
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => {
              hapticLight();
              if (step === 'checkout' && !submittedOrder) setStep('menu');
              else {
                setSubmittedOrder(null);
                setStep('menu');
                onClose();
              }
            }}
            className="flex h-9 items-center gap-0.5 rounded-xl bg-black/5 px-2.5 text-xs font-bold dark:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>ត្រឡប់</span>
          </button>
          <div className="bg-accent-soft text-accent flex h-9 w-9 items-center justify-center rounded-xl">
            <Coffee className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold leading-tight">
              {step === 'checkout' ? 'បញ្ជាក់ការលក់ (POS)' : 'លក់ / កុម្ម៉ង់កាហ្វេ'}
            </h2>
            <p className="card-subtitle text-[10px] text-[var(--text-secondary)]">
              {totalCups} កែវ • {formatRiel(total)}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setMoreMenuOpen((m) => !m);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 dark:bg-white/10 cursor-pointer"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {moreMenuOpen && (
            <div className="crisp-popup absolute right-0 top-11 z-40 w-44 space-y-1 rounded-2xl p-1.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  onClearCart();
                  setSubmittedOrder(null);
                  setStep('menu');
                  setMoreMenuOpen(false);
                  if (onToast) onToast('✓ បានសម្អាតកន្ត្រក');
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>សម្អាតកន្ត្រក</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* BODY */}
      {step === 'menu' ? (
        <>
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 pb-28">
            <div className="mx-auto max-w-[1100px] space-y-3">
              {/* Search & Category Strip */}
              <div className="ios-glass-card space-y-2.5 rounded-3xl p-3">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ស្វែងរកភេសជ្ជៈ..."
                    className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] py-2 pl-9 pr-3 text-sm focus:border-accent focus:outline-none"
                  />
                </div>
                <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        hapticLight();
                        setSelectedCat(cat.id);
                      }}
                      className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        selectedCat === cat.id
                          ? 'bg-accent text-white shadow-xs'
                          : 'bg-[var(--bg-surface-2)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Drink Grid with Progress Fill & -/+ Stepper */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {filteredMenu.map((item) => {
                  const qtyInCart = itemQtyMap[item.id] || 0;
                  const fillPct = Math.min(100, qtyInCart * 25);
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (!item.available) return;
                        hapticLight();
                        onOpenCustomize(item);
                      }}
                      className={`ios-glass-card relative flex flex-col overflow-hidden rounded-3xl p-2.5 transition ${
                        item.available ? 'cursor-pointer active:scale-[0.98]' : 'opacity-45'
                      } ${qtyInCart > 0 ? 'ring-2 ring-[var(--accent)]' : ''}`}
                    >
                      {/* Progress Fill Bar along top of card when item is selected */}
                      {qtyInCart > 0 && (
                        <div className="absolute inset-x-0 top-0 h-1 bg-black/5">
                          <div
                            className="bg-accent h-full transition-all duration-200"
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      )}

                      <div className="relative mb-2 flex aspect-square items-center justify-center rounded-2xl bg-[var(--bg-surface-2)] p-2">
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-contain"
                        />
                        {qtyInCart > 0 && (
                          <span className="tnum bg-accent absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-black text-white shadow-xs">
                            x{qtyInCart}
                          </span>
                        )}
                      </div>

                      <h3 className="line-clamp-2 flex-1 text-xs font-bold leading-snug">
                        {item.name}
                      </h3>

                      <div className="mt-2 flex items-center justify-between gap-1">
                        <div>
                          <div className="tnum text-xs font-extrabold text-accent">
                            {formatRiel(item.price)}
                          </div>
                          <div className="tnum text-[10px] text-[var(--text-muted)]">
                            {formatUsd(item.price, exchangeRate)}
                          </div>
                        </div>

                        {item.available && (
                          <div
                            className="flex items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {qtyInCart > 0 && (
                              <button
                                type="button"
                                onClick={(e) => handleDecrementMenuItem(e, item)}
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-black/10 text-xs font-bold dark:bg-white/15 cursor-pointer"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                hapticLight();
                                onQuickAdd(e, item);
                              }}
                              className="bg-accent flex h-7 w-7 items-center justify-center rounded-full text-white shadow-xs active:scale-90 cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sticky Bottom Checkout Trigger */}
          <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--header-bg)] px-3 pt-2.5 backdrop-blur-md">
            <button
              type="button"
              disabled={totalCups === 0}
              onClick={() => {
                hapticLight();
                setSubmittedOrder(null);
                setStep('checkout');
              }}
              className="bg-accent mx-auto flex w-full max-w-lg items-center justify-between rounded-2xl px-4 py-3 text-white shadow-md transition active:scale-[0.99] disabled:opacity-45 cursor-pointer"
            >
              <span className="flex items-center gap-2 text-xs font-extrabold">
                <ShoppingBag className="h-4 w-4" />
                <span>{totalCups} កែវក្នុងកន្ត្រក</span>
              </span>
              <span className="tnum text-sm font-black">
                {formatRiel(total)} ({formatUsd(total, exchangeRate)}) →
              </span>
            </button>
          </div>
        </>
      ) : (
        /* CHECKOUT STEP WITH SLIDE-TO-CONFIRM */
        <div ref={scrollRef} className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-3 overflow-y-auto p-4 pb-8">
          {!submittedOrder ? (
            <>
              {/* Cart Items Review */}
              <div className="ios-glass-card space-y-2 rounded-3xl p-4">
                <h3 className="text-xs font-extrabold text-[var(--text-secondary)]">
                  បញ្ជីភេសជ្ជៈ ({totalCups} កែវ)
                </h3>
                {cart.map((entry) => (
                  <div
                    key={entry.cartId}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--bg-surface-2)] p-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold">{entry.item.name}</div>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        Size {entry.size || 'M'} • {entry.serving || 'ទឹកកក'} • {entry.sweetness}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="tnum text-xs font-extrabold text-accent">
                        {formatRiel(entry.unitPrice * entry.qty)}
                      </span>
                      <div className="flex items-center gap-1 rounded-xl bg-[var(--bg-surface)] px-1 py-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.cartId, -1)}
                          className="p-1 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="tnum w-4 text-center text-xs font-bold">{entry.qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.cartId, 1)}
                          className="p-1 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Type & Customer Loyalty */}
              <div className="ios-glass-card space-y-2.5 rounded-3xl p-4">
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'dine_in', label: 'នៅហាង', icon: UtensilsCrossed },
                    { id: 'takeaway', label: 'ខ្ចប់', icon: ShoppingCart },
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
                        className={`flex items-center justify-center gap-1 rounded-2xl border py-2 text-xs font-bold cursor-pointer ${
                          orderType === ot.id
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{ot.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={tableLabel}
                    onChange={(e) => setTableLabel(e.target.value)}
                    placeholder={orderType === 'dine_in' ? 'លេខតុ (ឧ. តុ 02)' : 'ឈ្មោះភ្ញៀវ'}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs focus:border-accent focus:outline-none"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      setRedeemFree(false);
                    }}
                    placeholder="លេខទូរសព្ទសមាជិក"
                    className="tnum rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs focus:border-accent focus:outline-none"
                  />
                </div>

                {cleanPhone.length >= 8 && (
                  <div className="bg-accent-soft flex items-center justify-between rounded-2xl px-3 py-2 text-xs">
                    <span className="flex items-center gap-1.5 font-bold text-accent">
                      <Gift className="h-4 w-4" />
                      សន្សំបាន {custPoints} / {loyaltyTarget} កែវ
                    </span>
                    {canRedeem && (
                      <button
                        type="button"
                        onClick={() => setRedeemFree((r) => !r)}
                        className={`rounded-xl px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer ${
                          redeemFree ? 'bg-emerald-600' : 'bg-accent'
                        }`}
                      >
                        {redeemFree ? 'បានប្ដូរហ្វ្រី!' : 'ប្ដូរ ១ កែវហ្វ្រី'}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Payment & Auto-Change */}
              <div className="ios-glass-card space-y-3 rounded-3xl p-4">
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'cash_khr', label: 'Cash ៛', icon: Banknote },
                    { id: 'cash_usd', label: 'Cash $', icon: Banknote },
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
                        className={`flex items-center justify-center gap-1 rounded-2xl border py-2.5 text-xs font-bold cursor-pointer ${
                          paymentMethod === pm.id
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{pm.label}</span>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod !== 'khqr' && (
                  <div className="space-y-2 rounded-2xl bg-[var(--bg-surface-2)] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--text-secondary)]">
                        ប្រាក់ទទួល ({paymentMethod === 'cash_usd' ? '$' : '៛'})
                      </span>
                      <input
                        type="number"
                        step={paymentMethod === 'cash_usd' ? '0.5' : '500'}
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value)}
                        placeholder={
                          paymentMethod === 'cash_usd' ? totalUsd.toFixed(2) : String(total)
                        }
                        className="tnum w-28 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-right text-sm font-extrabold focus:border-accent focus:outline-none"
                      />
                    </div>
                    {cashReceived !== '' && (
                      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-xs">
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

                <div className="flex items-baseline justify-between border-t border-dashed border-[var(--border-subtle)] pt-2">
                  <span className="text-sm font-extrabold">សរុបត្រូវបង់</span>
                  <div className="text-right">
                    <div className="tnum text-xl font-black text-accent">{formatRiel(total)}</div>
                    <div className="tnum text-xs font-bold text-[var(--text-secondary)]">
                      ≈ {formatUsd(total, exchangeRate)}
                    </div>
                  </div>
                </div>

                {/* Slide-to-Submit Capsule (>= 85%) */}
                <SlideToConfirm
                  label="អូសដើម្បីបញ្ជាក់ការលក់ →"
                  confirmedLabel="✅ បានបញ្ជាក់ការលក់!"
                  disabled={cart.length === 0 || (paymentMethod !== 'khqr' && cashReceived !== '' && changeKhr < 0)}
                  onConfirm={handleConfirmSlide}
                />
              </div>
            </>
          ) : (
            /* RECEIPT UNLOCKED AFTER SLIDE CONFIRM */
            <div className="space-y-4">
              <div className="ios-glass-card rounded-3xl p-5 text-center">
                <CheckCircle2 className="mx-auto mb-2 h-12 w-12 text-emerald-500" />
                <h3 className="text-base font-extrabold">ការលក់ជោគជ័យ!</h3>
                <p className="tnum text-xs font-bold text-[var(--text-secondary)]">
                  Queue #{String(submittedOrder.queueNumber || 1).padStart(3, '0')} •{' '}
                  {submittedOrder.orderNumber}
                </p>

                <div
                  id="printable-receipt"
                  className="mx-auto mt-4 max-w-[290px] rounded-2xl border border-[var(--border-subtle)] bg-white p-4 text-left text-xs text-slate-900"
                >
                  <div className="border-b border-dashed border-slate-300 pb-2 text-center">
                    <img src="/images/logo-red.png" alt="Logo" className="mx-auto mb-1 h-12 w-12 object-contain" />
                    <div className="font-extrabold">{settings.shopNameKh}</div>
                    <div className="tnum text-[10px] text-slate-500">{submittedOrder.orderNumber}</div>
                  </div>
                  <div className="space-y-1.5 border-b border-dashed border-slate-300 py-2">
                    {submittedOrder.items.map((it, i) => (
                      <div key={i} className="flex justify-between">
                        <span>
                          {it.item.name} x{it.qty} ({it.size || 'M'})
                        </span>
                        <span className="tnum font-bold">{formatRiel(it.unitPrice * it.qty)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between pt-2 text-sm font-black">
                    <span>សរុប:</span>
                    <span className="tnum">{formatRiel(submittedOrder.total)}</span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyReceipt}
                    className="flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-surface-2)] py-2.5 text-xs font-bold cursor-pointer"
                  >
                    <Copy className="h-4 w-4" />
                    <span>ចម្លងវិក្កយបត្រ</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintReceipt}
                    className="bg-accent flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold text-white cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    <span>បោះពុម្ព</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSubmittedOrder(null);
                    setStep('menu');
                  }}
                  className="mt-3 w-full rounded-2xl border border-[var(--border-subtle)] py-2.5 text-xs font-bold cursor-pointer"
                >
                  + កុម្ម៉ង់ថ្មីបន្តទៀត
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
