import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import { INITIAL_MENU_ITEMS, DEFAULT_SETTINGS } from './data/menuData';
import { generateOrderNumber } from './utils/format';
import { posApi, readCache, writeCache, getPendingSyncQueue } from './services/api';
import { useEdgeSwipe, scrollContainerToTop } from './hooks/useEdgeSwipe';
import {
  sendTelegramOrderNotification,
  sendTelegramExpenseNotification,
} from './utils/telegram';
import Navbar from './components/Navbar';
import BottomBar from './components/BottomBar';
import PinLoginModal from './components/PinLoginModal';
import PosMenuView from './components/PosMenuView';
import ExpensesView from './components/ExpensesView';
import ReportsView from './components/ReportsView';
import InventoryCustomersView from './components/InventoryCustomersView';
import SettingsView from './components/SettingsView';
import MenuAdminView from './components/MenuAdminView';
import DrinkCustomizeModal from './components/DrinkCustomizeModal';
import ReceiptModal from './components/ReceiptModal';
import ToastBar from './components/ToastBar';

const CURRENT_APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';

const DEFAULT_UI_PREFS = {
  theme: 'light', // 'auto' | 'light' | 'dark'
  accent: 'coffee', // 'coffee' | 'orange' | 'gold' | 'emerald'
  fontSize: 15.5,
  hideSubtitles: false,
  lang: 'km',
  pinLockEnabled: false,
};

export default function App() {
  const cached = useMemo(() => readCache(), []);

  const [uiPrefs, setUiPrefs] = useState(() => {
    try {
      const raw = localStorage.getItem('coffee_plus_ui_v1');
      return raw ? { ...DEFAULT_UI_PREFS, ...JSON.parse(raw) } : DEFAULT_UI_PREFS;
    } catch {
      return DEFAULT_UI_PREFS;
    }
  });

  const [currentStaff, setCurrentStaff] = useState(() => {
    try {
      const saved = localStorage.getItem('anuwat_staff_v1');
      return saved ? JSON.parse(saved) : { pin: '9999', name: 'ម្ចាស់ហាង (Owner)', role: 'manager' };
    } catch {
      return { pin: '9999', name: 'ម្ចាស់ហាង (Owner)', role: 'manager' };
    }
  });
  const [locked, setLocked] = useState(() => Boolean(uiPrefs.pinLockEnabled));

  // Tab 1 (Home) is directly the Product Menu ('menu') for Solo Seller!
  const [activeTab, setActiveTab] = useState('menu'); // 'menu' | 'expenses' | 'reports' | 'inventory' | 'settings' | 'admin'
  const [customizingItem, setCustomizingItem] = useState(null);
  const [activeReceipt, setActiveReceipt] = useState(null);

  const [menuItems, setMenuItems] = useState(() => cached?.menuItems || INITIAL_MENU_ITEMS);
  const [orders, setOrders] = useState(() => cached?.orders || []);
  const [expenses, setExpenses] = useState(() => cached?.expenses || []);
  const [ingredients, setIngredients] = useState(() => cached?.ingredients || []);
  const [settings, setSettings] = useState(() => cached?.settings || DEFAULT_SETTINGS);
  const [cart, setCart] = useState([]);

  const [loyaltyMap, setLoyaltyMap] = useState(() => {
    try {
      const raw = localStorage.getItem('anuwat_loyalty_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState(() => getPendingSyncQueue().length);
  const [isUpdating, setIsUpdating] = useState(false);
  const [hasNewVersion, setHasNewVersion] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 2200);
  }, []);

  // Apply Theme, Accent, Font Size, Hide Subtitles to <html>
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const useDark = uiPrefs.theme === 'dark' || (uiPrefs.theme === 'auto' && prefersDark);
    root.classList.toggle('dark', useDark);
    root.setAttribute('data-accent', uiPrefs.accent || 'coffee');
    root.style.setProperty('--app-font-size', `${uiPrefs.fontSize || 15.5}px`);
    root.classList.toggle('hide-subtitles', Boolean(uiPrefs.hideSubtitles));
    localStorage.setItem('coffee_plus_ui_v1', JSON.stringify(uiPrefs));
  }, [uiPrefs]);

  const updateUiPrefs = (patch) => setUiPrefs((prev) => ({ ...prev, ...patch }));

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await posApi.bootstrap(INITIAL_MENU_ITEMS);
      if (Array.isArray(data.menuItems) && data.menuItems.length > 0) setMenuItems(data.menuItems);
      if (Array.isArray(data.orders)) setOrders(data.orders);
      if (Array.isArray(data.expenses)) setExpenses(data.expenses);
      if (Array.isArray(data.ingredients)) setIngredients(data.ingredients);
      if (data.settings) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...data.settings,
          telegramBotToken: data.settings.telegramBotToken || DEFAULT_SETTINGS.telegramBotToken,
          telegramChatId: data.settings.telegramChatId || DEFAULT_SETTINGS.telegramChatId,
        });
      }
      setPendingSyncCount(getPendingSyncQueue().length);
    } catch (err) {
      console.error('Bootstrap error:', err);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
    const onOnline = async () => {
      setIsOnline(true);
      const res = await posApi.flushQueue();
      setPendingSyncCount(res.remaining);
      loadBootstrap();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [loadBootstrap]);

  // Automatic Version Checker for One-Tap Update Banner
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
        // ignore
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

  // Clean Edge Swipe back to Menu (Home)
  useEdgeSwipe({
    onSwipeRight: () => {
      if (customizingItem) setCustomizingItem(null);
      else if (activeReceipt) setActiveReceipt(null);
      else if (activeTab === 'admin') setActiveTab('settings');
      else if (activeTab !== 'menu') setActiveTab('menu');
    },
  });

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

  const handleAddToCart = ({ item, qty, size = 'M', serving = 'ទឹកកក', sweetness, ice, toppings, note, unitPrice }) => {
    const toppingKey = (toppings || []).map((t) => t.id).sort().join(',');
    const signature = `${item.id}|${size}|${serving}|${sweetness}|${ice}|${toppingKey}|${note}`;
    setCart((prev) => {
      const existing = prev.find((c) => c.signature === signature);
      if (existing) {
        return prev.map((c) => (c.signature === signature ? { ...c, qty: c.qty + qty } : c));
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
          toppings: toppings || [],
          note: note || '',
          unitPrice,
        },
      ];
    });
  };

  const handleQuickAdd = (e, item) => {
    if (e?.stopPropagation) e.stopPropagation();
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

  const handleAddCustomerPoint = (phone, delta) => {
    setLoyaltyMap((prev) => {
      const updated = { ...prev, [phone]: Math.max(0, (prev[phone] || 0) + delta) };
      localStorage.setItem('anuwat_loyalty_v1', JSON.stringify(updated));
      return updated;
    });
  };

  const handleSubmitOrder = async (checkoutData) => {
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
        orders.filter((o) => String(o.createdAt).slice(0, 10) === new Date().toISOString().slice(0, 10))
          .length + 1,
      createdAt: new Date().toISOString(),
      staffName: currentStaff?.name || 'Owner',
      status: 'completed',
      ...checkoutData,
    };

    setOrders((prev) => {
      const next = [payload, ...prev];
      writeCache({ orders: next });
      return next;
    });
    setCart([]);
    setActiveReceipt(payload);
    showToast('✅ រក្សាទុកការលក់ជោគជ័យ');

    sendTelegramOrderNotification(payload, settings);

    posApi.createOrder(payload).then((data) => {
      setPendingSyncCount(getPendingSyncQueue().length);
      if (data && Array.isArray(data.ingredients)) setIngredients(data.ingredients);
    });

    return payload;
  };

  const handleAddExpense = async (expenseData) => {
    const newExpense = {
      id: `exp-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      staffName: currentStaff?.name || 'Owner',
      createdAt: new Date().toISOString(),
      ...expenseData,
    };
    setExpenses((prev) => {
      const next = [newExpense, ...prev];
      writeCache({ expenses: next });
      return next;
    });
    showToast('✅ បានកត់ត្រាចំណាយ');
    sendTelegramExpenseNotification(newExpense, settings);
    await posApi.addExpense(newExpense);
    setPendingSyncCount(getPendingSyncQueue().length);
  };

  const handleDeleteExpense = async (id) => {
    setExpenses((prev) => {
      const next = prev.filter((e) => e.id !== id);
      writeCache({ expenses: next });
      return next;
    });
    showToast('✓ បានលុបចំណាយ');
    await posApi.deleteExpense(id);
  };

  const handleDeleteOrder = async (orderId) => {
    setOrders((prev) => {
      const next = prev.filter((o) => o.id !== orderId);
      writeCache({ orders: next });
      return next;
    });
    showToast('✓ បានលុបវិក្កយបត្រ');
    await posApi.deleteOrder(orderId);
  };

  const handleUpdateIngredient = async (id, patch) => {
    const updated = await posApi.updateIngredient(id, patch);
    if (Array.isArray(updated)) setIngredients(updated);
    else {
      setIngredients((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      menuItems,
      orders,
      expenses,
      ingredients,
      loyaltyMap,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `coffee-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('✓ បានទាញយក Backup');
  };

  const cartCount = useMemo(() => cart.reduce((s, c) => s + c.qty, 0), [cart]);
  const lowStockCount = useMemo(
    () => ingredients.filter((i) => i.stock <= i.minStock).length,
    [ingredients]
  );

  if (locked) {
    return (
      <PinLoginModal
        settings={settings}
        lang={uiPrefs.lang}
        onToggleLang={() => updateUiPrefs({ lang: uiPrefs.lang === 'km' ? 'en' : 'km' })}
        onLogin={(staff) => {
          setCurrentStaff(staff);
          localStorage.setItem('anuwat_staff_v1', JSON.stringify(staff));
          setLocked(false);
        }}
      />
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-page)] text-[var(--text-primary)]">
      <ToastBar message={toastMsg} />

      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        settings={settings}
        cartCount={cartCount}
        lowStockCount={lowStockCount}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        lang={uiPrefs.lang}
        onHeaderScrollTop={() => scrollContainerToTop(null)}
      />

      {/* One-Tap Update Banner (appears automatically when a new build is deployed) */}
      {hasNewVersion && (
        <div className="bg-accent no-print px-3 py-2 text-white shadow-sm">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>មានកំណែថ្មី! ចុចដើម្បីអាប់ដេត</span>
            </span>
            <button
              type="button"
              onClick={handleAppUpdate}
              disabled={isUpdating}
              className="flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-1 text-xs font-extrabold text-[#1E140E] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`} />
              <span>អាប់ដេតឥឡូវ</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="main-bottom-bar-safe flex-1">
        {activeTab === 'menu' && (
          <PosMenuView
            menuItems={menuItems}
            cart={cart}
            settings={settings}
            loyaltyMap={loyaltyMap}
            onQuickAdd={handleQuickAdd}
            onOpenCustomize={(item) => setCustomizingItem(item)}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onClearCart={() => setCart([])}
            onSubmitOrder={handleSubmitOrder}
            onPullRefresh={loadBootstrap}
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

        {activeTab === 'reports' && (
          <ReportsView
            orders={orders}
            expenses={expenses}
            settings={settings}
            onViewReceipt={(o) => setActiveReceipt(o)}
            onDeleteOrder={handleDeleteOrder}
            onToast={showToast}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryCustomersView
            ingredients={ingredients}
            loyaltyMap={loyaltyMap}
            loyaltyTarget={settings.loyaltyTargetCups || 10}
            onUpdateIngredient={handleUpdateIngredient}
            onAddCustomerPoint={handleAddCustomerPoint}
            onToast={showToast}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            uiPrefs={uiPrefs}
            onUpdateUiPrefs={updateUiPrefs}
            onSaveSettings={async (next) => {
              setSettings(next);
              await posApi.saveSettings(next);
            }}
            onReloadData={loadBootstrap}
            onOpenMenuAdmin={() => setActiveTab('admin')}
            onExportBackup={handleExportBackup}
            onToast={showToast}
          />
        )}

        {activeTab === 'admin' && (
          <MenuAdminView
            menuItems={menuItems}
            onAddItem={async (item) => {
              const updated = await posApi.addMenuItem(item);
              if (Array.isArray(updated)) setMenuItems(updated);
              showToast('✅ បានបន្ថែមមុខទំនិញ');
            }}
            onUpdateItem={async (id, patch) => {
              const updated = await posApi.updateMenuItem(id, patch);
              if (Array.isArray(updated)) setMenuItems(updated);
              showToast('✅ បានកែសម្រួលមុខទំនិញ');
            }}
            onDeleteItem={async (id) => {
              const updated = await posApi.deleteMenuItem(id);
              if (Array.isArray(updated)) setMenuItems(updated);
              showToast('✓ បានលុបមុខទំនិញ');
            }}
            onResetMenu={async () => {
              const updated = await posApi.resetMenu();
              if (Array.isArray(updated)) setMenuItems(updated);
            }}
          />
        )}
      </main>

      {/* Flush Full-Width Bottom Bar (No Floating Dock) */}
      <BottomBar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        cartCount={cartCount}
        lowStockCount={lowStockCount}
        onScrollTop={() => scrollContainerToTop(null)}
        lang={uiPrefs.lang}
      />

      {/* Drink Customize Modal */}
      {customizingItem && (
        <DrinkCustomizeModal
          item={customizingItem}
          exchangeRate={settings.exchangeRate}
          lang={uiPrefs.lang}
          onClose={() => setCustomizingItem(null)}
          onAdd={handleAddToCart}
        />
      )}

      {/* Receipt Modal */}
      {activeReceipt && (
        <ReceiptModal
          order={activeReceipt}
          settings={settings}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}
