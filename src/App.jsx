import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Search, Plus } from 'lucide-react';
import {
  CATEGORIES,
  BEST_SELLER_IDS,
  INITIAL_MENU_ITEMS,
  DEFAULT_SETTINGS,
} from './data/menuData';
import { formatRiel, formatUsd, generateOrderNumber } from './utils/format';
import { posApi, readCache, getPendingSyncQueue } from './services/api';
import { useT } from './utils/i18n';
import { sendTelegramOrderNotification } from './utils/telegram';
import Navbar from './components/Navbar';
import MobileDock from './components/MobileDock';
import ProfileDrawer from './components/ProfileDrawer';
import PinLoginModal from './components/PinLoginModal';
import DrinkCustomizeModal from './components/DrinkCustomizeModal';
import CartPanel from './components/CartPanel';
import ReceiptModal from './components/ReceiptModal';
import BaristaView from './components/BaristaView';
import ShiftStockView from './components/ShiftStockView';
import ReportsView from './components/ReportsView';
import MenuAdminView from './components/MenuAdminView';
import SettingsView from './components/SettingsView';

export default function App() {
  const isIframePhonePreview = useMemo(
    () => new URLSearchParams(window.location.search).get('preview') === 'phone',
    []
  );
  const [phonePreview, setPhonePreview] = useState(false);

  const [currentStaff, setCurrentStaff] = useState(() => {
    try {
      const saved = sessionStorage.getItem('anuwat_staff');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const cached = useMemo(() => readCache(), []);
  const [lang, setLang] = useState(() => localStorage.getItem('anuwat_lang') || 'km');
  const t = useT(lang);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState(() => getPendingSyncQueue().length);

  const [activeTab, setActiveTab] = useState('pos');
  const [menuItems, setMenuItems] = useState(() => cached?.menuItems || INITIAL_MENU_ITEMS);
  const [orders, setOrders] = useState(() => cached?.orders || []);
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
  const [cart, setCart] = useState([]);
  const [heldOrders, setHeldOrders] = useState([]);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [customizingItem, setCustomizingItem] = useState(null);
  const [activeReceipt, setActiveReceipt] = useState(null);

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await posApi.bootstrap(INITIAL_MENU_ITEMS);
      if (Array.isArray(data.menuItems) && data.menuItems.length > 0) setMenuItems(data.menuItems);
      if (Array.isArray(data.orders)) setOrders(data.orders);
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
    sessionStorage.setItem('anuwat_staff', JSON.stringify(staff));
    setActiveTab(staff.defaultTab || 'pos');
  };

  const handleLogout = () => {
    setCurrentStaff(null);
    sessionStorage.removeItem('anuwat_staff');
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
    return menuItems.filter((item) => {
      const matchCat =
        selectedCategory === 'all' ||
        (selectedCategory === 'bestseller'
          ? BEST_SELLER_IDS.includes(item.id)
          : item.categoryId === selectedCategory);
      const matchSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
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
        isUpdating={isUpdating}
        onAppUpdate={handleAppUpdate}
        lang={lang}
        onToggleLang={handleToggleLang}
        onOpenProfile={() => setProfileOpen(true)}
        phonePreview={phonePreview}
        setPhonePreview={setPhonePreview}
        hideViewToggle={isIframePhonePreview}
      />

      {phonePreview && !isIframePhonePreview ? (
        <div className="flex flex-1 flex-col items-center justify-center bg-[#EFE6DC] p-4">
          <div className="mb-2 text-xs font-semibold text-[#5C4638]">
            ទម្រង់មើលលើទូរសព្ទ (390px) — លោកគ្រូអាចចុចតេស្ដផ្ទាល់បាន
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
                {/* Left: Search, Categories, Menu Grid */}
                <div className="flex min-w-0 flex-col gap-3 sm:gap-4">
                  <div className="space-y-2.5 rounded-2xl border border-[#E8DCD0] bg-white p-3 shadow-xs sm:p-3.5">
                    <div className="relative">
                      <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8473]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t.searchPlaceholder}
                        className="w-full rounded-xl border border-[#E2D6C8] bg-[#FAF6F1] py-2.5 pl-10 pr-4 text-sm focus:border-[#C87D44] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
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
                                : 'bg-[#FAF6F1] text-[#5C4638] hover:bg-[#EFE6DC]'
                            }`}
                          >
                            {cat.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Drinks Grid with Retina-Crisp Transparent PNGs */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 xl:grid-cols-5">
                    {filteredMenu.map((item) => (
                      <div
                        key={item.id}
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
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-contain"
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

          {/* Mobile & Portrait Tablet Bottom Dock */}
          <MobileDock
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            currentStaff={currentStaff}
            cartCount={cartCount}
            cartTotal={cartTotal}
            pendingBaristaCount={pendingBaristaCount}
            lowStockCount={lowStockCount}
            onOpenCart={() => setMobileCartOpen(true)}
            onOpenProfile={() => setProfileOpen(true)}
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

          {/* Profile & System Menu Drawer (all devices) */}
          <ProfileDrawer
            open={profileOpen}
            onClose={() => setProfileOpen(false)}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            settings={settings}
            currentStaff={currentStaff}
            activeShift={activeShift}
            pendingBaristaCount={pendingBaristaCount}
            lowStockCount={lowStockCount}
            isOnline={isOnline}
            pendingSyncCount={pendingSyncCount}
            isUpdating={isUpdating}
            onAppUpdate={handleAppUpdate}
            lang={lang}
            setLang={setLang}
            phonePreview={phonePreview}
            setPhonePreview={setPhonePreview}
            hideViewToggle={isIframePhonePreview}
            onLogout={handleLogout}
          />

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
