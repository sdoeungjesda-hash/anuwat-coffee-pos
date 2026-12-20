import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Search, Plus, Sparkles, RefreshCw, X, ChevronLeft } from 'lucide-react';
import {
  CATEGORIES,
  BEST_SELLER_IDS,
  INITIAL_MENU_ITEMS,
  DEFAULT_SETTINGS,
} from './data/menuData';
import { applyUsage } from './utils/stock';
import { matchesDrinkSearch } from './utils/search';
import { formatRiel, formatUsd, generateOrderNumber } from './utils/format';
import { posApi, readCache, writeCache, getPendingSyncQueue } from './services/api';
import { useT } from './utils/i18n';
import {
  sendTelegramOrderNotification,
  sendTelegramExpenseNotification,
  sendTelegramLowStock,
} from './utils/telegram';
import Navbar from './components/Navbar';
import MobileDock from './components/MobileDock';
import MoreView from './components/MoreView';
import PinLoginModal from './components/PinLoginModal';
import DrinkCustomizeModal from './components/DrinkCustomizeModal';
import CartPanel from './components/CartPanel';
import ReceiptModal from './components/ReceiptModal';
import ExpensesView from './components/ExpensesView';
import BaristaView from './components/BaristaView';
import ShiftStockView from './components/ShiftStockView';
import ReportsView from './components/ReportsView';
import MenuAdminView from './components/MenuAdminView';
import SettingsView from './components/SettingsView';

const CURRENT_APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';

export default function App() {
  const isIframePhonePreview = useMemo(
    () => new URLSearchParams(window.location.search).get('preview') === 'phone',
    []
  );
  const [phonePreview, setPhonePreview] = useState(false);

  const [currentStaff, setCurrentStaff] = useState(() => {
    try {
      const saved = localStorage.getItem('anuwat_staff_v1');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const cached = useMemo(() => readCache(), []);
  const [lang, setLang] = useState(() => localStorage.getItem('anuwat_lang') || 'km');
  const t = useT(lang);
  const [isUpdating, setIsUpdating] = useState(false);
  const [hasNewVersion, setHasNewVersion] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState(() => getPendingSyncQueue().length);

  const [activeTab, setActiveTab] = useState('pos');
  const [menuItems, setMenuItems] = useState(() => cached?.menuItems || INITIAL_MENU_ITEMS);
  const [orders, setOrders] = useState(() => cached?.orders || []);
  const [expenses, setExpenses] = useState(() => cached?.expenses || []);
  const [shifts, setShifts] = useState(() => cached?.shifts || []);
  const [ingredients, setIngredients] = useState(() => cached?.ingredients || []);
  const [settings, setSettings] = useState(() => cached?.settings || DEFAULT_SETTINGS);
  const [loyaltyMap, setLoyaltyMap] = useState(() => {
    try {
      const raw = localStorage.getItem('anuwat_loyalty_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef(null);
  const [cart, setCart] = useState([]);
  const [heldOrders, setHeldOrders] = useState([]);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [customizingItem, setCustomizingItem] = useState(null);
  const [activeReceipt, setActiveReceipt] = useState(null);

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await posApi.bootstrap(INITIAL_MENU_ITEMS);
      if (Array.isArray(data.menuItems) && data.menuItems.length > 0) setMenuItems(data.menuItems);
      if (Array.isArray(data.orders)) setOrders(data.orders);
      if (Array.isArray(data.expenses)) setExpenses(data.expenses);
      if (Array.isArray(data.shifts)) setShifts(data.shifts);
      if (Array.isArray(data.ingredients)) setIngredients(data.ingredients);
      if (data.settings) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...data.settings,
          telegramBotToken: data.settings.telegramBotToken || DEFAULT_SETTINGS.telegramBotToken,
          telegramChatId: data.settings.telegramChatId || DEFAULT_SETTINGS.telegramChatId,
        });
      }
    } catch (err) {
      console.error('Bootstrap fetch error:', err);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
    const handleOnline = async () => {
      setIsOnline(true);
      const res = await posApi.flushQueue();
      setPendingSyncCount(res.remaining);
      loadBootstrap();
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [loadBootstrap]);

  // Poll orders every 4s for live Barista KDS & multi-device sync
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const data = await posApi.getOrders();
        if (Array.isArray(data)) setOrders(data);
        setPendingSyncCount(getPendingSyncQueue().length);
      } catch {
        // ignore transient network errors
      }
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  // Automatic version checker for One-Tap Update Banner
  useEffect(() => {
    const checkVersion = async () => {
      if (!navigator.onLine || CURRENT_APP_VERSION === 'dev') return;
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.version && data.version !== 'dev' && data.version !== CURRENT_APP_VERSION) {
          setHasNewVersion(true);
        }
      } catch {
        // ignore network errors
      }
    };
    checkVersion();
    const interval = setInterval(checkVersion, 60000);
    window.addEventListener('focus', checkVersion);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', checkVersion);
    };
  }, []);

  const handleToggleLang = () => {
    setLang((prev) => {
      const next = prev === 'km' ? 'en' : 'km';
      localStorage.setItem('anuwat_lang', next);
      return next;
    });
  };

  const handleAppUpdate = async () => {
    setIsUpdating(true);
    try {
      await posApi.flushQueue();
      await loadBootstrap();
    } finally {
      setIsUpdating(false);
      window.location.reload();
    }
  };

  const handleLogin = (staff) => {
    setCurrentStaff(staff);
    localStorage.setItem('anuwat_staff_v1', JSON.stringify(staff));
    setActiveTab(staff.defaultTab || 'pos');
  };

  const handleLogout = () => {
    setCurrentStaff(null);
    localStorage.removeItem('anuwat_staff_v1');
  };

  const pendingBaristaCount = useMemo(
    () => orders.filter((o) => o.status === 'pending' || o.status === 'preparing').length,
    [orders]
  );

  const lowStockCount = useMemo(
    () => ingredients.filter((i) => i.stock <= i.minStock).length,
    [ingredients]
  );

  const activeShift = useMemo(() => shifts.find((s) => s.status === 'open'), [shifts]);

  const filteredMenu = useMemo(() => {
    const hasQuery = searchQuery.trim().length > 0;
    const inCategory = menuItems.filter((item) => {
      const matchCat =
        selectedCategory === 'all' ||
        (selectedCategory === 'bestseller'
          ? BEST_SELLER_IDS.includes(item.id)
          : item.categoryId === selectedCategory);
      return matchCat && matchesDrinkSearch(item, searchQuery);
    });
    // If user typed a search query while on a specific category and got 0 in that category,
    // automatically broaden across all categories so bilingual search never feels restricted.
    if (hasQuery && selectedCategory !== 'all' && inCategory.length === 0) {
      return menuItems.filter((item) => matchesDrinkSearch(item, searchQuery));
    }
    return inCategory;
  }, [menuItems, selectedCategory, searchQuery]);

  const handleAddToCart = ({ item, qty, size = 'M', serving = 'ទឹកកក', sweetness, ice, toppings, note, unitPrice }) => {
    const toppingKey = toppings.map((t) => t.id).sort().join(',');
    const signature = `${item.id}|${size}|${serving}|${sweetness}|${ice}|${toppingKey}|${note}`;

    setCart((prev) => {
      const existing = prev.find((c) => c.signature === signature);
      if (existing) {
        return prev.map((c) =>
          c.signature === signature ? { ...c, qty: c.qty + qty } : c
        );
      }
      return [
        ...prev,
        {
          cartId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          signature,
          item,
          qty,
          size,
          serving,
          sweetness,
          ice,
          toppings,
          note,
          unitPrice,
        },
      ];
    });
  };

  const handleQuickAdd = (e, item) => {
    e.stopPropagation();
    if (!item.available) return;
    handleAddToCart({
      item,
      qty: 1,
      size: 'M',
      serving: 'ទឹកកក',
      sweetness: '100% (ធម្មតា)',
      ice: 'ទឹកកកធម្មតា',
      toppings: [],
      note: '',
      unitPrice: item.price,
    });
  };

  const handleUpdateQty = (cartId, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cartId === cartId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const handleRemoveItem = (cartId) => {
    setCart((prev) => prev.filter((c) => c.cartId !== cartId));
  };

  const handleHoldOrder = ({ orderType, tableLabel }) => {
    if (cart.length === 0) return;
    setHeldOrders((prev) => [
      { id: `hold-${Date.now()}`, orderType, tableLabel, items: cart },
      ...prev,
    ]);
    setCart([]);
  };

  const handleResumeOrder = (holdId) => {
    const found = heldOrders.find((h) => h.id === holdId);
    if (!found) return;
    setCart(found.items);
    setHeldOrders((prev) => prev.filter((h) => h.id !== holdId));
  };

  const handleDeleteHeldOrder = (holdId) => {
    setHeldOrders((prev) => prev.filter((h) => h.id !== holdId));
  };

  const handleCheckout = async (checkoutData) => {
    // Update customer loyalty points locally
    if (checkoutData.customerPhone) {
      const cupsBought = checkoutData.items.reduce((s, i) => s + i.qty, 0);
      const target = settings.loyaltyTargetCups || 10;
      setLoyaltyMap((prev) => {
        const cur = prev[checkoutData.customerPhone] || 0;
        const nextPts = checkoutData.redeemedLoyalty
          ? Math.max(0, cur - target) + Math.max(0, cupsBought - 1)
          : cur + cupsBought;
        const updated = { ...prev, [checkoutData.customerPhone]: nextPts };
        localStorage.setItem('anuwat_loyalty_v1', JSON.stringify(updated));
        return updated;
      });
    }

    const payload = {
      id: `ord-${Date.now()}`,
      orderNumber: generateOrderNumber(orders),
      queueNumber:
        orders.filter((o) => o.createdAt?.slice(0, 10) === new Date().toISOString().slice(0, 10))
          .length + 1,
      createdAt: new Date().toISOString(),
      staffName: currentStaff?.name || 'Cashier',
      shiftId: activeShift?.id || '',
      status: 'pending',
      ...checkoutData,
    };

    // Optimistic instant UI: show receipt immediately without waiting for network!
    setOrders((prev) => [payload, ...prev]);
    setCart([]);
    setMobileCartOpen(false);
    setActiveReceipt(payload);

    // Send live order notification to Telegram group (if configured)
    sendTelegramOrderNotification(payload, settings);

    // Auto-deduct ingredients locally + alert when stock runs low
    const { next, changed, lowNow } = applyUsage(ingredients, payload.items);
    if (changed.length) {
      setIngredients(next);
      writeCache({ ingredients: next });
      posApi.setStockQuiet(changed);
      if (lowNow.length) sendTelegramLowStock(lowNow, settings);
    }

    posApi.createOrder(payload).then((data) => {
      setPendingSyncCount(getPendingSyncQueue().length);
      if (data && data.order && data.order.queueNumber) {
        setOrders((prev) => prev.map((o) => (o.id === payload.id ? data.order : o)));
        setActiveReceipt((cur) => (cur && cur.id === payload.id ? data.order : cur));
      }
      if (data && Array.isArray(data.ingredients)) setIngredients(data.ingredients);
    });
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    await posApi.updateOrderStatus(orderId, status);
  };

  const handleDeleteOrder = async (orderId) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    await posApi.deleteOrder(orderId);
  };

  const handleToggleSearch = () => {
    if (searchOpen || searchQuery) {
      setSearchQuery('');
      setSearchOpen(false);
    } else {
      setSearchOpen(true);
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  };

  const handleAddExpense = async (expenseOrList) => {
    const rawList = Array.isArray(expenseOrList) ? expenseOrList : [expenseOrList];
    if (rawList.length === 0) return;

    const now = Date.now();
    const dateStr = new Date(now).toISOString().slice(0, 10);
    const createdAt = new Date(now).toISOString();
    const staffName = currentStaff?.name || 'Owner';

    const createdItems = rawList.map((item, idx) => ({
      id: `exp-${now}-${idx}`,
      date: dateStr,
      staffName,
      createdAt,
      ...item,
    }));

    setExpenses((prev) => {
      const next = [...createdItems, ...prev];
      writeCache({ expenses: next });
      return next;
    });

    sendTelegramExpenseNotification(createdItems, settings);

    for (const ex of createdItems) {
      await posApi.addExpense(ex);
    }
    setPendingSyncCount(getPendingSyncQueue().length);
  };

  const handleDeleteExpense = async (expenseId) => {
    setExpenses((prev) => {
      const next = prev.filter((e) => e.id !== expenseId);
      writeCache({ expenses: next });
      return next;
    });
    await posApi.deleteExpense(expenseId);
  };

  const handleAddMenuItem = async (newItem) => {
    const updated = await posApi.addMenuItem(newItem);
    if (Array.isArray(updated)) setMenuItems(updated);
  };

  const handleUpdateMenuItem = async (id, patch) => {
    const updated = await posApi.updateMenuItem(id, patch);
    if (Array.isArray(updated)) setMenuItems(updated);
  };

  const handleDeleteMenuItem = async (id) => {
    const updated = await posApi.deleteMenuItem(id);
    if (Array.isArray(updated)) setMenuItems(updated);
  };

  const handleResetMenu = async () => {
    const updated = await posApi.resetMenu();
    if (Array.isArray(updated)) setMenuItems(updated);
  };

  const handleOpenShift = async (staffName, openingCash) => {
    const updated = await posApi.openShift(staffName, openingCash);
    if (Array.isArray(updated)) setShifts(updated);
  };

  const handleCloseShift = async (shiftId, closingCash, note) => {
    const updated = await posApi.closeShift(shiftId, closingCash, note);
    if (Array.isArray(updated)) setShifts(updated);
  };

  const handleUpdateIngredient = async (id, patch) => {
    const updated = await posApi.updateIngredient(id, patch);
    if (Array.isArray(updated)) setIngredients(updated);
  };

  const handleSaveSettings = async (nextSettings) => {
    setSettings(nextSettings);
    await posApi.saveSettings(nextSettings);
  };

  const cartCount = useMemo(() => cart.reduce((s, c) => s + c.qty, 0), [cart]);
  const cartTotal = useMemo(() => cart.reduce((s, c) => s + c.unitPrice * c.qty, 0), [cart]);

  if (!currentStaff) {
    return (
      <PinLoginModal
        settings={settings}
        lang={lang}
        onToggleLang={handleToggleLang}
        onLogin={handleLogin}
      />
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#FAF6F1]">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        settings={settings}
        pendingBaristaCount={pendingBaristaCount}
        lowStockCount={lowStockCount}
        currentStaff={currentStaff}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        lang={lang}
        searchOpen={searchOpen}
        hasSearchQuery={Boolean(searchQuery)}
        onToggleSearch={handleToggleSearch}
        phonePreview={phonePreview}
        setPhonePreview={setPhonePreview}
      />

      {phonePreview && !isIframePhonePreview ? (
        <div className="flex flex-1 flex-col items-center justify-center bg-[#EFE6DC] p-4">
          <div className="mb-2 text-xs font-semibold text-[#5C4638]">
            ទម្រង់មើលលើទូរសព្ទ (390px) — លោកគ្រូអាចចុចតេស្តផ្ទាល់បាន
          </div>
          <div className="relative h-[min(800px,calc(100vh-130px))] w-[390px] overflow-hidden rounded-[36px] border-[10px] border-[#2C1A12] bg-[#FAF6F1] shadow-2xl">
            <iframe
              src="/?preview=phone"
              title="Phone Preview"
              className="h-full w-full border-0"
            />
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 pb-32 lg:pb-0">
            {activeTab === 'pos' && (
              <main className="mx-auto grid w-full max-w-[1600px] flex-1 gap-4 p-3 sm:p-4 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_410px]">
                {/* Left: Sticky Categories (+ Toggleable Single-Frame Search), Menu Grid */}
                <div className="flex min-w-0 flex-col gap-2.5 sm:gap-3">
                  {/* Sticky Category Bar (+ Single-Frame Search when toggled from top Navbar) */}
                  <div className="sticky-cat-bar sticky z-20 -mx-3 space-y-2 border-b border-[#E5D8C9] bg-[#FAF6F1]/95 px-3 py-2 backdrop-blur-xs sm:mx-0 sm:rounded-2xl sm:border sm:border-[#E8DCD0] sm:bg-white/95 sm:px-3 sm:py-2.5 sm:shadow-xs">
                    {(searchOpen || Boolean(searchQuery)) && (
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8473]" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={t.searchPlaceholder}
                          className="w-full rounded-xl border border-[#DFD2C3] bg-white py-2.5 pl-10 pr-10 text-sm leading-normal shadow-2xs focus:border-[#C87D44] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (searchQuery) {
                              setSearchQuery('');
                              searchInputRef.current?.focus();
                            } else {
                              setSearchOpen(false);
                            }
                          }}
                          aria-label={t.clearSearch}
                          className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-[#EFE6DC] text-[#4A2E1E] transition hover:bg-[#E2D4C5] active:scale-95 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )}

                    <div className="no-scrollbar flex gap-2 overflow-x-auto">
                      {CATEGORIES.map((cat) => {
                        const active = selectedCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSelectedCategory(cat.id)}
                            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                              active
                                ? 'bg-[#3B2113] text-white shadow-xs'
                                : 'bg-white text-[#5C4638] ring-1 ring-[#E6DAD0] hover:bg-[#EFE6DC] sm:bg-[#FAF6F1] sm:ring-0'
                            }`}
                          >
                            {cat.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Drinks Grid with Retina-Crisp Transparent PNGs */}
                  {filteredMenu.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E8DCD0] bg-white px-4 py-12 text-center">
                      <p className="text-sm font-bold text-[#5C4638]">{t.noSearchResults}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedCategory('all');
                        }}
                        className="mt-3 rounded-xl bg-[#C87D44] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#B26A34] cursor-pointer"
                      >
                        {t.showAllDrinks}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 xl:grid-cols-5">
                      {filteredMenu.map((item) => (
                        <div
                          key={item.id}
                          data-drink-card
                          onClick={() => item.available && setCustomizingItem(item)}
                          className={`group relative flex flex-col overflow-hidden rounded-2xl border border-[#E8DCD0] bg-white p-2.5 shadow-2xs transition ${
                            item.available
                              ? 'cursor-pointer hover:border-[#C87D44] hover:shadow-md active:scale-[0.99]'
                              : 'cursor-not-allowed opacity-55'
                          }`}
                        >
                          <div className="relative mb-2 flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b from-[#FAF5EE] to-[#F2E7DA] p-2">
                            <img
                              src={item.image}
                              alt={item.name}
                              draggable={false}
                              loading="lazy"
                              decoding="async"
                              className="pointer-events-none h-full w-full select-none object-contain"
                            />
                            {item.available ? (
                              <button
                                type="button"
                                onClick={(e) => handleQuickAdd(e, item)}
                                title="បន្ថែមរហ័ស (100% ផ្អែម)"
                                className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#C87D44] text-white shadow-md transition hover:bg-[#A45D28] active:scale-95 cursor-pointer"
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            ) : (
                              <span className="absolute inset-x-2 top-2 rounded-full bg-red-600 py-0.5 text-center text-[10px] font-bold text-white">
                                {t.outOfStock}
                              </span>
                            )}
                          </div>

                          <h3 className="line-clamp-2 flex-1 text-xs font-bold leading-snug text-[#2C1A12] sm:text-sm">
                            {item.name}
                          </h3>
                          <div className="mt-1.5 flex items-baseline justify-between">
                            <span className="text-sm font-extrabold text-[#A45D28]">
                              {formatRiel(item.price)}
                            </span>
                            <span className="text-[11px] font-medium text-[#8C7563]">
                              {formatUsd(item.price, settings.exchangeRate)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right: Desktop Sticky Cart Panel */}
                <div className="hidden lg:sticky lg:top-[70px] lg:block lg:h-[calc(100dvh-86px)]">
                  <CartPanel
                    cart={cart}
                    heldOrders={heldOrders}
                    exchangeRate={settings.exchangeRate}
                    loyaltyMap={loyaltyMap}
                    loyaltyTarget={settings.loyaltyTargetCups || 10}
                    lang={lang}
                    onUpdateQty={handleUpdateQty}
                    onRemoveItem={handleRemoveItem}
                    onClearCart={() => setCart([])}
                    onHoldOrder={handleHoldOrder}
                    onResumeOrder={handleResumeOrder}
                    onDeleteHeldOrder={handleDeleteHeldOrder}
                    onCheckout={handleCheckout}
                  />
                </div>
              </main>
            )}

            {['shift', 'barista', 'admin', 'settings'].includes(activeTab) &&
              currentStaff?.role !== 'barista' && (
                <div className="mx-auto max-w-[1600px] px-3 pt-3 lg:hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('more');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5D8C9] bg-white px-3 py-1.5 text-xs font-bold text-[#5C4638] shadow-2xs active:bg-[#FAF6F1] cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4 text-[#A45D28]" />
                    <span>{t.backToMore}</span>
                  </button>
                </div>
              )}

            {activeTab === 'more' && (
              <MoreView
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                settings={settings}
                currentStaff={currentStaff}
                activeShift={activeShift}
                pendingBaristaCount={pendingBaristaCount}
                lowStockCount={lowStockCount}
                isUpdating={isUpdating}
                onAppUpdate={handleAppUpdate}
                lang={lang}
                setLang={setLang}
                phonePreview={phonePreview}
                setPhonePreview={setPhonePreview}
                hideViewToggle={isIframePhonePreview}
                onLogout={handleLogout}
              />
            )}

            {activeTab === 'expenses' && (
              <ExpensesView
                expenses={expenses}
                settings={settings}
                onAddExpense={handleAddExpense}
                onDeleteExpense={handleDeleteExpense}
              />
            )}

            {activeTab === 'barista' && (
              <BaristaView orders={orders} lang={lang} onUpdateStatus={handleUpdateOrderStatus} />
            )}

            {activeTab === 'shift' && (
              <ShiftStockView
                shifts={shifts}
                orders={orders}
                ingredients={ingredients}
                settings={settings}
                currentStaff={currentStaff}
                onOpenShift={handleOpenShift}
                onCloseShift={handleCloseShift}
                onUpdateIngredient={handleUpdateIngredient}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                orders={orders}
                expenses={expenses}
                settings={settings}
                onViewReceipt={(order) => setActiveReceipt(order)}
                onDeleteOrder={handleDeleteOrder}
              />
            )}

            {activeTab === 'admin' && (
              <MenuAdminView
                menuItems={menuItems}
                onAddItem={handleAddMenuItem}
                onUpdateItem={handleUpdateMenuItem}
                onDeleteItem={handleDeleteMenuItem}
                onResetMenu={handleResetMenu}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                settings={settings}
                onSaveSettings={handleSaveSettings}
                onReloadData={loadBootstrap}
              />
            )}
          </div>

          {/* Desktop Bottom-Right One-Tap Update Banner */}
          {hasNewVersion && (
            <div className="fixed bottom-4 right-4 z-40 hidden items-center gap-3 rounded-2xl bg-[#C87D44] px-4 py-2.5 text-white shadow-xl ring-1 ring-white/25 lg:flex">
              <span className="flex items-center gap-1.5 text-xs font-bold">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>{t.updateAvailable}</span>
              </span>
              <button
                type="button"
                onClick={handleAppUpdate}
                disabled={isUpdating}
                className="flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#3B2113] shadow-xs cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`} />
                <span>{t.updateNow}</span>
              </button>
            </div>
          )}

          {/* Mobile & Portrait Tablet Bottom Dock (includes Bottom Update Banner) */}
          <MobileDock
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            currentStaff={currentStaff}
            cartCount={cartCount}
            cartTotal={cartTotal}
            lowStockCount={lowStockCount}
            onOpenCart={() => setMobileCartOpen(true)}
            hasNewVersion={hasNewVersion}
            isUpdating={isUpdating}
            onAppUpdate={handleAppUpdate}
            lang={lang}
          />

          {/* Mobile Cart Drawer */}
          {mobileCartOpen && (
            <div className="fixed inset-0 z-50 flex items-end bg-black/50 lg:hidden">
              <div className="h-[88dvh] w-full overflow-hidden rounded-t-2xl bg-white shadow-2xl">
                <CartPanel
                  cart={cart}
                  heldOrders={heldOrders}
                  exchangeRate={settings.exchangeRate}
                  loyaltyMap={loyaltyMap}
                  loyaltyTarget={settings.loyaltyTargetCups || 10}
                  lang={lang}
                  onUpdateQty={handleUpdateQty}
                  onRemoveItem={handleRemoveItem}
                  onClearCart={() => setCart([])}
                  onHoldOrder={handleHoldOrder}
                  onResumeOrder={handleResumeOrder}
                  onDeleteHeldOrder={handleDeleteHeldOrder}
                  onCheckout={handleCheckout}
                  onCloseMobile={() => setMobileCartOpen(false)}
                />
              </div>
            </div>
          )}

          {customizingItem && (
            <DrinkCustomizeModal
              item={customizingItem}
              exchangeRate={settings.exchangeRate}
              lang={lang}
              onClose={() => setCustomizingItem(null)}
              onAdd={handleAddToCart}
            />
          )}

          {activeReceipt && (
            <ReceiptModal
              order={activeReceipt}
              settings={settings}
              onClose={() => setActiveReceipt(null)}
            />
          )}
        </>
      )}
    </div>
  );
}
