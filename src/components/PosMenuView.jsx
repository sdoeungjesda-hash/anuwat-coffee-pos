import React, { useState, useMemo, useRef } from 'react';
import { Search, Plus, Minus, ShoppingBag, ChevronRight, RefreshCw } from 'lucide-react';
import { CATEGORIES, BEST_SELLER_IDS } from '../data/menuData';
import { formatRiel, formatUsd } from '../utils/format';
import { hapticLight } from '../utils/haptics';
import CheckoutPanel from './CheckoutPanel';

export default function PosMenuView({
  menuItems = [],
  cart = [],
  settings,
  loyaltyMap = {},
  onQuickAdd,
  onOpenCustomize,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSubmitOrder,
  onPullRefresh,
}) {
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Pull-to-refresh
  const pullStartYRef = useRef(null);
  const [pullDist, setPullDist] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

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

  const handleTouchStart = (e) => {
    if (window.scrollY <= 2 && e.touches.length === 1) {
      pullStartYRef.current = e.touches[0].clientY;
    } else {
      pullStartYRef.current = null;
    }
  };

  const handleTouchMove = (e) => {
    if (pullStartYRef.current === null) return;
    const dy = e.touches[0].clientY - pullStartYRef.current;
    if (dy > 0 && window.scrollY <= 2) {
      setPullDist(Math.min(72, dy * 0.5));
    }
  };

  const handleTouchEnd = async () => {
    if (pullDist >= 52 && onPullRefresh) {
      hapticLight();
      setRefreshing(true);
      await onPullRefresh();
      setRefreshing(false);
    }
    pullStartYRef.current = null;
    setPullDist(0);
  };

  return (
    <div
      className={`mx-auto grid max-w-[1440px] gap-4 p-3 sm:p-4 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_410px] ${
        totalCups > 0 ? 'pb-16 lg:pb-4' : ''
      }`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Left: Search, Categories & Drink Cards */}
      <div className="min-w-0 space-y-3">
        {(pullDist > 8 || refreshing) && (
          <div
            className="flex items-center justify-center gap-2 text-xs font-bold text-accent transition-all"
            style={{ height: refreshing ? 34 : pullDist * 0.6 }}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'កំពុងផ្ទុកម៉ឺនុយថ្មី...' : 'លែងដៃដើម្បី Reload'}</span>
          </div>
        )}

        {/* Search + Category Filter Strip */}
        <div className="ios-glass-card space-y-2.5 rounded-3xl p-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរកមុខភេសជ្ជៈ (ឧ. កាហ្វេ, ម៉ាឆា, ផាសិន...)"
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] py-2 pl-9 pr-3 text-sm focus:border-accent focus:outline-none"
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
                      ? 'bg-accent text-white shadow-xs'
                      : 'bg-[var(--bg-surface-2)] text-[var(--text-secondary)]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* 54 Drinks Grid */}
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
                className={`ios-glass-card relative flex flex-col overflow-hidden rounded-3xl p-2.5 transition ${
                  item.available ? 'cursor-pointer active:scale-[0.98]' : 'opacity-45 cursor-not-allowed'
                } ${qtyInCart > 0 ? 'ring-2 ring-[var(--accent)]' : ''}`}
              >
                <div className="relative mb-2 flex aspect-square items-center justify-center rounded-2xl bg-[var(--bg-surface-2)] p-2">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain"
                  />
                  {qtyInCart > 0 && (
                    <span className="tnum bg-accent absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-black text-white shadow-xs">
                      x{qtyInCart}
                    </span>
                  )}
                  {!item.available && (
                    <span className="absolute inset-x-2 top-2 rounded-full bg-rose-600 py-0.5 text-center text-[10px] font-bold text-white">
                      អស់ស្តុក
                    </span>
                  )}
                </div>

                <h3 className="line-clamp-2 flex-1 text-xs font-bold leading-snug sm:text-sm">
                  {item.name}
                </h3>

                <div className="mt-2 flex items-center justify-between gap-1">
                  <div>
                    <div className="tnum text-xs font-extrabold text-accent sm:text-sm">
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
                          onClick={(e) => handleDecrementItem(e, item)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-black/10 text-xs font-bold dark:bg-white/15 cursor-pointer"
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
                        title="បន្ថែមរហ័ស"
                        className="bg-accent flex h-8 w-8 items-center justify-center rounded-full text-white shadow-sm active:scale-90 cursor-pointer"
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

      {/* Right: Desktop Sticky Checkout Panel */}
      <div className="hidden lg:sticky lg:top-[68px] lg:block lg:h-[calc(100dvh-84px)]">
        <CheckoutPanel
          cart={cart}
          settings={settings}
          loyaltyMap={loyaltyMap}
          onUpdateQty={onUpdateQty}
          onRemoveItem={onRemoveItem}
          onClearCart={onClearCart}
          onSubmitOrder={onSubmitOrder}
        />
      </div>

      {/* Mobile Cart Bar sitting right above the flush Bottom Bar */}
      {totalCups > 0 && (
        <div
          className="no-print fixed inset-x-0 z-30 px-3 lg:hidden"
          style={{ bottom: 'calc(68px + env(safe-area-inset-bottom, 0px))' }}
        >
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setMobileCartOpen(true);
            }}
            className="bg-accent flex w-full items-center justify-between rounded-2xl px-4 py-3 text-white shadow-lg active:scale-[0.99] cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-4 w-4" />
              <span className="text-xs font-extrabold">{totalCups} កែវក្នុងកន្ត្រក</span>
            </div>
            <div className="tnum flex items-center gap-1 text-xs font-black">
              <span>
                {formatRiel(totalAmount)} ({formatUsd(totalAmount, exchangeRate)})
              </span>
              <ChevronRight className="h-4 w-4" />
            </div>
          </button>
        </div>
      )}

      {/* Mobile Checkout Sheet */}
      {mobileCartOpen && (
        <div className="ios-scrim fixed inset-0 z-50 flex items-end lg:hidden">
          <div className="h-[88dvh] w-full">
            <CheckoutPanel
              cart={cart}
              settings={settings}
              loyaltyMap={loyaltyMap}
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
