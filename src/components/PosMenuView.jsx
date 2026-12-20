import React, { useState, useMemo } from 'react';
import { Search, Plus, Minus, ShoppingBag, ChevronRight } from 'lucide-react';
import { CATEGORIES, BEST_SELLER_IDS } from '../data/menuData';
import { formatRiel, formatUsd } from '../utils/format';
import { hapticLight } from '../utils/haptics';
import CheckoutPanel from './CheckoutPanel';

export default function PosMenuView({
  menuItems = [],
  cart = [],
  settings,
  onQuickAdd,
  onOpenCustomize,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSubmitOrder,
}) {
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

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

  const totalCups = useMemo(() => cart.reduce((s, c) => s + c.qty, 0), [cart]);
  const totalAmount = useMemo(() => cart.reduce((s, c) => s + c.unitPrice * c.qty, 0), [cart]);

  const handleDecrementItem = (e, item) => {
    e.stopPropagation();
    hapticLight();
    const match = cart.find((c) => c.item.id === item.id);
    if (match) onUpdateQty(match.cartId, -1);
  };

  return (
    <div
      className={`mx-auto grid max-w-[1500px] gap-4 p-3 sm:p-4 lg:grid-cols-[1fr_370px] xl:grid-cols-[1fr_400px] ${
        totalCups > 0 ? 'pb-20 lg:pb-4' : ''
      }`}
    >
      {/* Left: Search, Categories & Warm Anuwat Coffee Drink Grid */}
      <div className="min-w-0 space-y-3">
        <div className="space-y-2.5 rounded-2xl border border-[#E8DCD0] bg-white p-3 shadow-xs">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8473]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរកភេសជ្ជៈ (ឧ. កាហ្វេ, ម៉ាឆា, ផាសិន...)"
              className="w-full rounded-xl border border-[#E2D6C8] bg-[#FAF6F1] py-2 pl-10 pr-4 text-sm focus:border-[#C87D44] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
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
                  className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#3B2113] text-white shadow-xs'
                      : 'bg-[#FAF6F1] text-[#5C4638] hover:bg-[#EFE6DC]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* 54 Drinks Grid (1e8df45 warm signature style) */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {filteredMenu.map((item) => {
            const qtyInCart = itemQtyMap[item.id] || 0;
            return (
              <div
                key={item.id}
                onClick={() => {
                  if (!item.available) return;
                  hapticLight();
                  onOpenCustomize(item);
                }}
                className={`relative flex flex-col overflow-hidden rounded-2xl border bg-white p-2.5 shadow-2xs transition ${
                  item.available
                    ? 'cursor-pointer active:scale-[0.99]'
                    : 'cursor-not-allowed opacity-50'
                } ${
                  qtyInCart > 0
                    ? 'border-[#C87D44] ring-2 ring-[#C87D44]/40'
                    : 'border-[#E8DCD0] hover:border-[#C87D44]'
                }`}
              >
                <div className="relative mb-2 flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b from-[#FAF5EE] to-[#F2E7DA] p-2">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain"
                  />
                  {qtyInCart > 0 && (
                    <span className="tnum absolute left-2 top-2 rounded-full bg-[#3B2113] px-2 py-0.5 text-[11px] font-extrabold text-white shadow-xs">
                      x{qtyInCart}
                    </span>
                  )}
                  {!item.available && (
                    <span className="absolute inset-x-2 top-2 rounded-full bg-red-600 py-0.5 text-center text-[10px] font-bold text-white">
                      អស់ស្តុក
                    </span>
                  )}
                </div>

                <h3 className="line-clamp-2 flex-1 text-xs font-bold leading-snug text-[#2C1A12] sm:text-sm">
                  {item.name}
                </h3>

                <div className="mt-1.5 flex items-center justify-between gap-1">
                  <div>
                    <div className="tnum text-sm font-extrabold text-[#A45D28]">
                      {formatRiel(item.price)}
                    </div>
                    <div className="tnum text-[10px] font-medium text-[#8C7563]">
                      {formatUsd(item.price, exchangeRate)}
                    </div>
                  </div>

                  {item.available && (
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      {qtyInCart > 0 && (
                        <button
                          type="button"
                          onClick={(e) => handleDecrementItem(e, item)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE6DC] text-[#3B2113] active:scale-90 cursor-pointer"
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
                        title="បន្ថែម ១ កែវ"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C87D44] text-white shadow-sm hover:bg-[#A45D28] active:scale-90 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Desktop Sticky Cart */}
      <div className="hidden lg:sticky lg:top-[70px] lg:block lg:h-[calc(100dvh-86px)]">
        <CheckoutPanel
          cart={cart}
          settings={settings}
          onUpdateQty={onUpdateQty}
          onRemoveItem={onRemoveItem}
          onClearCart={onClearCart}
          onSubmitOrder={onSubmitOrder}
        />
      </div>

      {/* Mobile Cart Bar sitting cleanly above the Bottom Bar */}
      {totalCups > 0 && (
        <div
          className="no-print fixed inset-x-0 z-30 px-3 lg:hidden"
          style={{ bottom: 'calc(66px + env(safe-area-inset-bottom, 0px))' }}
        >
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setMobileCartOpen(true);
            }}
            className="flex w-full items-center justify-between rounded-xl bg-[#3B2113] px-4 py-3 text-white shadow-lg active:scale-[0.99] cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="tnum flex h-6 min-w-6 items-center justify-center rounded-full bg-[#C87D44] px-1.5 text-xs font-extrabold">
                {totalCups}
              </span>
              <span className="text-xs font-bold">មើលកន្ត្រក & គិតលុយ</span>
            </div>
            <div className="tnum flex items-center gap-1 text-xs font-extrabold text-[#F7E5CE]">
              <span>
                {formatRiel(totalAmount)} ({formatUsd(totalAmount, exchangeRate)})
              </span>
              <ChevronRight className="h-4 w-4 text-[#C87D44]" />
            </div>
          </button>
        </div>
      )}

      {/* Mobile Checkout Sheet */}
      {mobileCartOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45 lg:hidden"
          onClick={() => setMobileCartOpen(false)}
        >
          <div className="h-[85dvh] w-full" onClick={(e) => e.stopPropagation()}>
            <CheckoutPanel
              cart={cart}
              settings={settings}
              onUpdateQty={onUpdateQty}
              onRemoveItem={onRemoveItem}
              onClearCart={onClearCart}
              onSubmitOrder={onSubmitOrder}
              onCloseMobile={() => setMobileCartOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
