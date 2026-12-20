import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Minus,
  ShoppingCart,
  User,
  Trash2,
  ArrowLeftRight,
  Percent,
  Banknote,
  Truck,
  CheckCircle2,
  Printer,
  QrCode,
} from 'lucide-react';
import { CATEGORIES, BEST_SELLER_IDS } from '../data/menuData';
import { formatRiel, formatUsd, formatDateTime } from '../utils/format';
import { hapticLight, hapticSuccess } from '../utils/haptics';
import SubHeader from './SubHeader';

const SWEET_CYCLES = ['100%', '75%', '50%', '25%', '0%'];

export default function SaleFlowView({
  menuItems = [],
  customers = [],
  settings,
  initialInvoice = null,
  onBackHome,
  onSubmitOrder,
}) {
  const [step, setStep] = useState(initialInvoice ? 'invoice' : 'catalog'); // 'catalog' | 'cart' | 'pay' | 'invoice'
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState('General');

  // Pay screen state (synced % and Riel discount, synced $ and Riel cash received)
  const [discPct, setDiscPct] = useState('');
  const [discKhr, setDiscKhr] = useState('');
  const [recUsd, setRecUsd] = useState('');
  const [recKhr, setRecKhr] = useState('');
  const [deliveryKhr, setDeliveryKhr] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'khqr'
  const [note, setNote] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(initialInvoice);
  const [labelMode, setLabelMode] = useState(false);

  const exchangeRate = Number(settings?.exchangeRate) || 4000;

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

  const addDrink = (item) => {
    if (!item.available) return;
    hapticLight();
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id && c.sweetness === '100%');
      if (existing) {
        return prev.map((c) => (c.cartId === existing.cartId ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          cartId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          item,
          qty: 1,
          sweetness: '100%',
          ice: 'ទឹកកកធម្មតា',
          toppings: [],
          unitPrice: item.price,
        },
      ];
    });
  };

  const updateCartQty = (cartId, delta) => {
    hapticLight();
    setCart((prev) =>
      prev
        .map((c) => (c.cartId === cartId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cycleSweetness = (cartId) => {
    hapticLight();
    setCart((prev) =>
      prev.map((c) => {
        if (c.cartId !== cartId) return c;
        const idx = SWEET_CYCLES.indexOf(c.sweetness);
        const next = SWEET_CYCLES[(idx + 1) % SWEET_CYCLES.length];
        return { ...c, sweetness: next };
      })
    );
  };

  const totalCups = cart.reduce((s, c) => s + c.qty, 0);
  const subtotal = cart.reduce((s, c) => s + c.unitPrice * c.qty, 0);
  const discountAmount = Math.min(subtotal, Math.max(0, Math.round(Number(discKhr) || 0)));
  const deliveryAmount = Math.max(0, Math.round(Number(deliveryKhr) || 0));
  const finalTotal = Math.max(0, subtotal - discountAmount + deliveryAmount);

  const receivedRiel = Math.round(Number(recKhr) || 0);
  const changeRiel =
    paymentMethod === 'cash' && recKhr !== '' ? receivedRiel - finalTotal : 0;

  // Synced Discount handlers
  const handleDiscPctChange = (val) => {
    setDiscPct(val);
    const pct = Math.min(100, Math.max(0, Number(val) || 0));
    setDiscKhr(val === '' ? '' : String(Math.round((subtotal * pct) / 100)));
  };

  const handleDiscKhrChange = (val) => {
    setDiscKhr(val);
    const khr = Math.max(0, Number(val) || 0);
    setDiscPct(
      val === '' || subtotal === 0 ? '' : ((khr / subtotal) * 100).toFixed(1).replace(/\.0$/, '')
    );
  };

  // Synced Received Cash handlers ($ <-> ៛)
  const handleRecUsdChange = (val) => {
    setRecUsd(val);
    const usd = Number(val);
    setRecKhr(val === '' || Number.isNaN(usd) ? '' : String(Math.round(usd * exchangeRate)));
  };

  const handleRecKhrChange = (val) => {
    setRecKhr(val);
    const khr = Number(val);
    setRecUsd(val === '' || Number.isNaN(khr) ? '' : (khr / exchangeRate).toFixed(2));
  };

  const handlePayConfirm = async () => {
    if (cart.length === 0) return;
    if (paymentMethod === 'cash' && recKhr !== '' && changeRiel < 0) return;
    hapticSuccess();
    const order = await onSubmitOrder({
      items: cart,
      customerName: selectedCustomer,
      orderType: deliveryAmount > 0 ? 'delivery' : 'takeaway',
      subtotal,
      discountAmount,
      discountLabel: discPct ? `${discPct}%` : '',
      deliveryFee: deliveryAmount,
      total: finalTotal,
      paymentMethod,
      cashReceivedRiel: paymentMethod === 'khqr' || recKhr === '' ? finalTotal : receivedRiel,
      changeRiel: paymentMethod === 'khqr' || recKhr === '' ? 0 : Math.max(0, changeRiel),
      note: note.trim(),
    });
    setCompletedOrder(order);
    setCart([]);
    setDiscPct('');
    setDiscKhr('');
    setRecUsd('');
    setRecKhr('');
    setDeliveryKhr('');
    setNote('');
    setShowSuccessModal(true);
  };

  // ==========================================
  // STEP 1: CATALOG (3-Column Grid like Video)
  // ==========================================
  if (step === 'catalog') {
    return (
      <div className="flex min-h-dvh flex-col bg-[#F3F4F6]">
        <SubHeader
          title="Sale (លក់ភេសជ្ជៈ)"
          onBack={onBackHome}
          rightSlot={
            <button
              type="button"
              onClick={() => totalCups > 0 && setStep('cart')}
              className="relative rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
            >
              <ShoppingCart className="h-5 w-5" />
              {totalCups > 0 && (
                <span className="tnum absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-black text-[#5B1321]">
                  {totalCups}
                </span>
              )}
            </button>
          }
        />

        <div className="mx-auto w-full max-w-4xl flex-1 space-y-3 p-3 pb-24">
          {/* Search Bar matching video 00:02 */}
          <div className="flex gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរកមុខភេសជ្ជៈ (Search Item)..."
              className="flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm shadow-2xs focus:border-[#5B1321] focus:outline-none"
            />
            <div className="flex h-10 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5B1321] text-white">
              <Search className="h-4 w-4" />
            </div>
          </div>

          {/* Horizontal Category Strip */}
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => {
              const active = selectedCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setSelectedCat(cat.id);
                  }}
                  className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#5B1321] text-white shadow-xs'
                      : 'bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* 3-Column Product Grid matching video 00:04 */}
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
            {filteredMenu.map((item) => {
              const qty = itemQtyMap[item.id] || 0;
              return (
                <div
                  key={item.id}
                  onClick={() => addDrink(item)}
                  className={`relative flex flex-col rounded-xl border bg-white p-2 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition ${
                    item.available
                      ? 'cursor-pointer active:scale-95'
                      : 'cursor-not-allowed opacity-50'
                  } ${qty > 0 ? 'border-[#5B1321] ring-1 ring-[#5B1321]' : 'border-gray-200'}`}
                >
                  {/* Top Row Badges */}
                  <div className="mb-1 flex items-center justify-between">
                    {qty > 0 ? (
                      <span className="tnum rounded-full bg-[#5B1321] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        x{qty}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#5B1321]/30 text-[#5B1321]">
                      <Plus className="h-3.5 w-3.5" />
                    </span>
                  </div>

                  {/* Product Photo */}
                  <div className="mb-1.5 flex aspect-square items-center justify-center rounded-lg bg-[#FAF6F1] p-1.5">
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  </div>

                  {/* Name & Stock & Price */}
                  <h3 className="line-clamp-2 min-h-[2rem] text-[11px] font-bold leading-tight text-gray-900 sm:text-xs">
                    {item.name}
                  </h3>
                  <p
                    className={`mt-0.5 text-[9px] font-medium ${
                      item.available ? 'text-gray-400' : 'text-red-600'
                    }`}
                  >
                    {item.available ? 'មានក្នុងស្តុក' : 'អស់ស្តុក'}
                  </p>
                  <div className="tnum mt-1 flex items-baseline justify-between">
                    <span className="text-xs font-extrabold text-gray-900">
                      {formatRiel(item.price)}
                    </span>
                    <span className="text-[9px] font-semibold text-gray-500">
                      {formatUsd(item.price, exchangeRate)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sticky Bottom "Go to Cart" Bar matching video 00:04 */}
        <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white px-4 pt-2.5 shadow-lg">
          <div className="mx-auto flex max-w-4xl items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-[#5B1321]">
                <ShoppingCart className="h-5 w-5" />
                {totalCups > 0 && (
                  <span className="tnum absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#5B1321] px-1 text-[10px] font-bold text-white">
                    {totalCups}
                  </span>
                )}
              </div>
              <div>
                <div className="tnum text-sm font-extrabold text-gray-900">
                  {formatRiel(subtotal)}
                </div>
                <div className="tnum text-[11px] text-gray-500">
                  {formatUsd(subtotal, exchangeRate)}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={totalCups === 0}
              onClick={() => {
                hapticLight();
                setStep('cart');
              }}
              className="rounded-xl bg-[#5B1321] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#450D18] disabled:opacity-40 cursor-pointer"
            >
              ទៅកន្ត្រក (Go to Cart)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // STEP 2: CART REVIEW (matching video 00:06)
  // ==========================================
  if (step === 'cart') {
    return (
      <div className="flex min-h-dvh flex-col bg-[#F3F4F6]">
        <SubHeader
          title="Sale (បញ្ជីទំនិញ)"
          onBack={() => setStep('catalog')}
          rightSlot={
            <button
              type="button"
              onClick={() => {
                setCart([]);
                setStep('catalog');
              }}
              className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold cursor-pointer"
            >
              សម្អាត
            </button>
          }
        />

        <div className="mx-auto w-full max-w-2xl flex-1 space-y-3 p-3 pb-44">
          {/* Customer Selector */}
          <div className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5">
            <User className="h-4 w-4 text-gray-500" />
            <select
              value={selectedCustomer}
              onChange={(e) => setSelectedCustomer(e.target.value)}
              className="flex-1 bg-transparent text-xs font-bold text-gray-800 focus:outline-none"
            >
              <option value="General">General (អតិថិជនទូទៅ)</option>
              {customers.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>
          </div>

          {/* Cart Items */}
          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
            {cart.map((entry) => (
              <div key={entry.cartId} className="flex items-center gap-3 p-3">
                <img
                  src={entry.item.image}
                  alt={entry.item.name}
                  className="h-13 w-13 shrink-0 rounded-lg bg-[#FAF6F1] object-contain p-1"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="truncate text-xs font-bold text-gray-900 sm:text-sm">
                      {entry.item.name}
                    </h4>
                    <button
                      type="button"
                      onClick={() => cycleSweetness(entry.cartId)}
                      className="shrink-0 rounded-md bg-[#FDF2F4] px-2 py-0.5 text-[10px] font-bold text-[#5B1321] cursor-pointer"
                      title="ចុចប្ដូរកម្រិតផ្អែម"
                    >
                      ផ្អែម {entry.sweetness}
                    </button>
                  </div>
                  <div className="tnum mt-1 text-xs font-extrabold text-gray-800">
                    {formatRiel(entry.unitPrice)}{' '}
                    <span className="font-normal text-gray-400">
                      ({formatUsd(entry.unitPrice, exchangeRate)})
                    </span>
                  </div>
                </div>

                {/* Stepper matching video 00:06 */}
                <div className="flex items-center rounded-lg border border-gray-300">
                  <button
                    type="button"
                    onClick={() => updateCartQty(entry.cartId, -1)}
                    className="px-2.5 py-1 text-gray-600 hover:bg-gray-100 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="tnum w-7 text-center text-xs font-bold">{entry.qty}</span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(entry.cartId, 1)}
                    className="px-2.5 py-1 text-gray-600 hover:bg-gray-100 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Totals + Sale Button */}
        <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white p-4 shadow-lg">
          <div className="mx-auto max-w-2xl space-y-1.5">
            <div className="flex justify-between text-xs text-gray-600">
              <span>សរុបបណ្ដោះអាសន្ន (Subtotal) :</span>
              <span className="tnum font-bold">
                {formatRiel(subtotal)} ({formatUsd(subtotal, exchangeRate)})
              </span>
            </div>
            <div className="flex justify-between text-sm font-extrabold text-gray-900">
              <span>សរុបរួម (Total) :</span>
              <span className="tnum text-[#5B1321]">
                {formatRiel(subtotal)} ({formatUsd(subtotal, exchangeRate)})
              </span>
            </div>
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => {
                hapticLight();
                setStep('pay');
              }}
              className="mt-2 w-full rounded-xl bg-[#5B1321] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#450D18] cursor-pointer"
            >
              គិតលុយ (Sale)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // STEP 3: PAY SCREEN (matching video 00:07–00:11)
  // ==========================================
  if (step === 'pay') {
    return (
      <div className="flex min-h-dvh flex-col bg-[#F3F4F6]">
        <SubHeader title="Pay (ទូទាត់ប្រាក់)" onBack={() => setStep('cart')} />

        <div className="mx-auto w-full max-w-2xl flex-1 space-y-3.5 p-4 pb-28">
          {/* Exchange Rate Header */}
          <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-xs font-bold shadow-2xs">
            <span className="flex items-center gap-2 text-gray-700">
              <ArrowLeftRight className="h-4 w-4 text-[#5B1321]" />
              អត្រាប្ដូរប្រាក់ (Exchange Rate) :
            </span>
            <span className="tnum text-gray-900">$ 1 / {exchangeRate.toLocaleString()} ៛</span>
          </div>

          {/* Payment Method Switcher */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMethod('cash')}
              className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold cursor-pointer ${
                paymentMethod === 'cash'
                  ? 'border-[#5B1321] bg-[#FDF2F4] text-[#5B1321]'
                  : 'border-gray-200 bg-white text-gray-600'
              }`}
            >
              <Banknote className="h-4 w-4" />
              <span>សាច់ប្រាក់ (Cash)</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('khqr')}
              className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold cursor-pointer ${
                paymentMethod === 'khqr'
                  ? 'border-[#5B1321] bg-[#FDF2F4] text-[#5B1321]'
                  : 'border-gray-200 bg-white text-gray-600'
              }`}
            >
              <QrCode className="h-4 w-4" />
              <span>ABA / KHQR</span>
            </button>
          </div>

          {/* Dual Synced Discount (% and ៛) */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
              <Percent className="h-3.5 w-3.5 text-[#5B1321]" />
              បញ្ចុះតម្លៃ (Discount)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center rounded-xl border border-gray-300 bg-white px-3 py-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={discPct}
                  onChange={(e) => handleDiscPctChange(e.target.value)}
                  placeholder="0.00"
                  className="tnum w-full text-sm font-bold focus:outline-none"
                />
                <span className="text-xs font-bold text-gray-500">%</span>
              </div>
              <div className="flex items-center rounded-xl border border-gray-300 bg-white px-3 py-2">
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={discKhr}
                  onChange={(e) => handleDiscKhrChange(e.target.value)}
                  placeholder="0"
                  className="tnum w-full text-sm font-bold focus:outline-none"
                />
                <span className="text-xs font-bold text-gray-500">៛</span>
              </div>
            </div>
          </div>

          {/* Dual Synced Received Cash ($ and ៛) matching video 00:08 */}
          {paymentMethod === 'cash' ? (
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
                <Banknote className="h-3.5 w-3.5 text-[#5B1321]" />
                ប្រាក់ទទួល (Received Cash)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center rounded-xl border border-gray-300 bg-white px-3 py-2">
                  <input
                    type="number"
                    min="0"
                    step="0.25"
                    value={recUsd}
                    onChange={(e) => handleRecUsdChange(e.target.value)}
                    placeholder={(finalTotal / exchangeRate).toFixed(2)}
                    className="tnum w-full text-sm font-bold focus:outline-none"
                  />
                  <span className="text-xs font-bold text-gray-500">$</span>
                </div>
                <div className="flex items-center rounded-xl border border-gray-300 bg-white px-3 py-2">
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={recKhr}
                    onChange={(e) => handleRecKhrChange(e.target.value)}
                    placeholder={String(finalTotal)}
                    className="tnum w-full text-sm font-bold focus:outline-none"
                  />
                  <span className="text-xs font-bold text-gray-500">៛</span>
                </div>
              </div>
            </div>
          ) : (
            settings.khqrImage && (
              <div className="flex flex-col items-center rounded-xl border border-gray-200 bg-white p-3">
                <img src={settings.khqrImage} alt="KHQR" className="h-40 w-40 object-contain" />
              </div>
            )
          )}

          {/* Delivery Fee */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
              <Truck className="h-3.5 w-3.5 text-[#5B1321]" />
              ថ្លៃដឹកជញ្ជូន (Delivery)
            </label>
            <div className="flex items-center rounded-xl border border-gray-300 bg-white px-3 py-2">
              <input
                type="number"
                min="0"
                step="500"
                value={deliveryKhr}
                onChange={(e) => setDeliveryKhr(e.target.value)}
                placeholder="0"
                className="tnum w-full text-sm font-bold focus:outline-none"
              />
              <span className="text-xs font-bold text-gray-500">៛</span>
            </div>
          </div>

          {/* Summary Lines matching video 00:09 */}
          <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-4 text-xs">
            <div className="flex justify-between">
              <span className="font-semibold text-gray-600">ប្រាក់អាប់ (Change) :</span>
              <span
                className={`tnum font-extrabold ${
                  changeRiel < 0 ? 'text-red-600' : 'text-emerald-700'
                }`}
              >
                {changeRiel < 0
                  ? `ខ្វះ ${formatRiel(Math.abs(changeRiel))}`
                  : `${formatRiel(changeRiel)} (${formatUsd(changeRiel, exchangeRate)})`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">សរុប (Subtotal) :</span>
              <span className="tnum font-bold">{formatRiel(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">បញ្ចុះតម្លៃ (Total Discount) :</span>
              <span className="tnum font-bold text-red-600">-{formatRiel(discountAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-gray-100 pt-2 text-sm font-extrabold text-gray-900">
              <span>សរុបត្រូវបង់ (Total) :</span>
              <span className="tnum text-[#5B1321]">
                {formatRiel(finalTotal)} ({formatUsd(finalTotal, exchangeRate)})
              </span>
            </div>
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="កំណត់សម្គាល់ (Note)..."
            className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-xs focus:border-[#5B1321] focus:outline-none"
          />
        </div>

        {/* Bottom Pay Bar */}
        <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white p-3 shadow-lg">
          <div className="mx-auto flex max-w-2xl gap-2.5">
            <button
              type="button"
              onClick={() => setStep('cart')}
              className="w-1/3 rounded-xl border border-gray-300 py-3 text-xs font-bold text-gray-700 cursor-pointer"
            >
              ត្រឡប់ក្រោយ
            </button>
            <button
              type="button"
              disabled={paymentMethod === 'cash' && recKhr !== '' && changeRiel < 0}
              onClick={handlePayConfirm}
              className="flex-1 rounded-xl bg-[#5B1321] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#450D18] disabled:opacity-40 cursor-pointer"
            >
              បង់ប្រាក់ (Pay)
            </button>
          </div>
        </div>

        {/* "Sale successful" Information Dialog matching video 00:11 */}
        {showSuccessModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
            <div className="w-full max-w-[270px] rounded-2xl bg-white p-5 text-center shadow-2xl">
              <h3 className="text-sm font-bold text-gray-900">Information</h3>
              <CheckCircle2 className="mx-auto my-3 h-10 w-10 text-emerald-500" />
              <p className="text-xs font-semibold text-gray-700">
                លក់ជោគជ័យ (Sale successful)
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowSuccessModal(false);
                  setStep('invoice');
                }}
                className="mt-4 w-full border-t border-gray-100 pt-2.5 text-sm font-bold text-[#5B1321] cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // STEP 4: INVOICE SCREEN (matching video 00:12–00:14)
  // ==========================================
  const inv = completedOrder;
  return (
    <div className="flex min-h-dvh flex-col bg-[#F3F4F6]">
      <SubHeader
        title="Invoice (វិក្កយបត្រ)"
        onBack={() => {
          if (initialInvoice) onBackHome();
          else {
            setCompletedOrder(null);
            setStep('catalog');
          }
        }}
        rightSlot={
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
          >
            <Printer className="h-5 w-5" />
          </button>
        }
      />

      <div className="mx-auto w-full max-w-md flex-1 space-y-3 p-4 pb-24">
        {/* Top Switcher: Print Invoice vs Print Label matching video 00:14 */}
        <div className="no-print grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setLabelMode(false)}
            className={`rounded-xl py-2.5 text-xs font-bold shadow-2xs cursor-pointer ${
              !labelMode ? 'bg-[#5B1321] text-white' : 'bg-white text-gray-700'
            }`}
          >
            វិក្កយបត្រ (Invoice)
          </button>
          <button
            type="button"
            onClick={() => setLabelMode(true)}
            className={`rounded-xl py-2.5 text-xs font-bold shadow-2xs cursor-pointer ${
              labelMode ? 'bg-[#5B1321] text-white' : 'bg-white text-gray-700'
            }`}
          >
            Sticker បិទកែវ (Label)
          </button>
        </div>

        {inv && !labelMode && (
          <div
            id="printable-receipt"
            className="rounded-xl border border-gray-200 bg-white p-5 text-xs text-gray-900 shadow-xs"
          >
            <div className="mb-3 text-center">
              <img
                src="/images/logo-red.png"
                alt="Logo"
                className="mx-auto mb-1.5 h-14 w-14 object-contain"
              />
              <h2 className="text-sm font-extrabold">{settings.shopNameKh}</h2>
              <p className="text-[10px] text-gray-500">{settings.shopNameEn}</p>
            </div>

            <div className="space-y-1 border-b border-gray-300 pb-2.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-gray-600">លេខវិក្កយបត្រ :</span>
                <span className="tnum font-bold">{inv.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">ថ្ងៃចេញវិក្កយបត្រ :</span>
                <span className="tnum">{formatDateTime(inv.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">អតិថិជន :</span>
                <span className="font-semibold">{inv.customerName || 'General'}</span>
              </div>
              {settings.phone && (
                <div className="flex justify-between">
                  <span className="text-gray-600">លេខទំនាក់ទំនង :</span>
                  <span className="tnum">{settings.phone}</span>
                </div>
              )}
            </div>

            {/* Table matching video 00:13 */}
            <table className="mt-2.5 w-full border-collapse text-[11px]">
              <thead>
                <tr className="border-y border-gray-400 text-left font-bold">
                  <th className="py-1.5">ឈ្មោះ</th>
                  <th className="py-1.5 text-center">ចំនួន</th>
                  <th className="py-1.5 text-right">តម្លៃ</th>
                  <th className="py-1.5 text-right">សរុប</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {(inv.items || []).map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-1.5 font-medium">
                      {it.item.name}
                      {it.sweetness && it.sweetness !== '100%' ? ` (${it.sweetness})` : ''}
                    </td>
                    <td className="tnum py-1.5 text-center">{it.qty}</td>
                    <td className="tnum py-1.5 text-right">{formatRiel(it.unitPrice)}</td>
                    <td className="tnum py-1.5 text-right font-semibold">
                      {formatRiel(it.unitPrice * it.qty)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-2.5 space-y-1 border-t border-gray-400 pt-2.5 text-[11px]">
              <div className="flex justify-between">
                <span>សរុប :</span>
                <span className="tnum font-semibold">{formatRiel(inv.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>បញ្ចុះតម្លៃ :</span>
                <span className="tnum">-{formatRiel(inv.discountAmount || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span>ថ្លៃដឹកជញ្ជូន :</span>
                <span className="tnum">
                  {inv.deliveryFee > 0 ? formatRiel(inv.deliveryFee) : 'Free'}
                </span>
              </div>
              <div className="flex justify-between border-t border-dashed border-gray-300 pt-1.5 text-sm font-extrabold">
                <span>តម្លៃសរុប :</span>
                <span className="tnum">
                  {formatRiel(inv.total)} ({formatUsd(inv.total, exchangeRate)})
                </span>
              </div>
              <div className="flex justify-between pt-1">
                <span>ប្រាក់ទទួល :</span>
                <span className="tnum">{formatRiel(inv.cashReceivedRiel || inv.total)}</span>
              </div>
              {inv.changeRiel > 0 && (
                <div className="flex justify-between font-bold">
                  <span>ប្រាក់អាប់ :</span>
                  <span className="tnum">{formatRiel(inv.changeRiel)}</span>
                </div>
              )}
            </div>

            <p className="mt-4 text-center text-[11px] text-gray-500">
              សូមអរគុណសម្រាប់ការគាំទ្រ! ☕
            </p>
          </div>
        )}

        {inv && labelMode && (
          <div id="printable-receipt" className="space-y-2.5">
            {(inv.items || []).map((it, idx) => (
              <div
                key={idx}
                className="rounded-xl border-2 border-dashed border-[#5B1321] bg-white p-3.5 text-xs"
              >
                <div className="flex justify-between border-b border-gray-200 pb-1 font-bold">
                  <span>#{String(inv.queueNumber || 1).padStart(3, '0')}</span>
                  <span>{settings.shopNameKh}</span>
                </div>
                <div className="mt-1.5 text-sm font-extrabold">
                  {it.item.name} (x{it.qty})
                </div>
                <div className="mt-0.5 text-[11px] text-gray-600">
                  កម្រិតផ្អែម: {it.sweetness || '100%'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Print / New Sale Bar matching video 00:13 */}
      <div className="no-print pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white p-3 shadow-lg">
        <div className="mx-auto flex max-w-md gap-2.5">
          <button
            type="button"
            onClick={() => {
              setCompletedOrder(null);
              setStep('catalog');
            }}
            className="flex-1 rounded-xl border border-gray-300 py-2.5 text-xs font-bold text-gray-800 cursor-pointer"
          >
            + លក់ថ្មីទៀត
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#5B1321] py-2.5 text-xs font-bold text-white cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>បោះពុម្ពវិក្កយបត្រ</span>
          </button>
        </div>
      </div>
    </div>
  );
}
