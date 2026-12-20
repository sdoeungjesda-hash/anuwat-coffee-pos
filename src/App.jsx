import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Sparkles, RefreshCw, ChevronLeft } from 'lucide-react';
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
import PosMenuView from './components/PosMenuView';
import ExpensesView from './components/ExpensesView';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';
import MenuAdminView from './components/MenuAdminView';
import DrinkCustomizeModal from './components/DrinkCustomizeModal';
import ReceiptModal from './components/ReceiptModal';
import ToastBar from './components/ToastBar';

const CURRENT_APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';

export default function App() {
  const cached = useMemo(() => readCache(), []);

  const [lang, setLang] = useState(() => localStorage.getItem('anuwat_lang') || 'km');
  const [activeTab, setActiveTab] = useState('menu'); // 'menu' | 'expenses' | 'reports' | 'settings' | 'admin'
  const [customizingItem, setCustomizingItem] = useState(null);
  const [activeReceipt, setActiveReceipt] = useState(null);

  const [menuItems, setMenuItems] = useState(() => cached?.menuItems || INITIAL_MENU_ITEMS);
  const [orders, setOrders] = useState(() => cached?.orders || []);
  const [expenses, setExpenses] = useState(() => cached?.expenses || []);
  const [settings, setSettings] = useState(() => cached?.settings || DEFAULT_SETTINGS);
  const [cart, setCart] = useState([]);

  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState(() => getPendingSyncQueue().length);
  const [isUpdating, setIsUpdating] = useState(false);
  const [hasNewVersion, setHasNewVersion] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 2200);
  }, []);

  const toggleLang = () => {
    setLang((prev) => {
      const next = prev === 'km' ? 'en' : 'km';
      localStorage.setItem('anuwat_lang', next);
      return next;
    });
  };

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await posApi.bootstrap(INITIAL_MENU_ITEMS);
      if (Array.isArray(data.menuItems) && data.menuItems.length > 0) setMenuItems(data.menuItems);
      if (Array.isArray(data.orders)) setOrders(data.orders);
      if (Array.isArray(data.expenses)) setExpenses(data.expenses);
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

  // Automatic Version Checker for One-Tap Update Banner (production only)
  useEffect(() => {
    if (import.meta.env.DEV) return undefined;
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
      window.location.replace(`${window.location.pathname}?v=${Date.now()}`);
    }
  };

  const handleAddToCart = ({ item, qty, sweetness = '100%', ice = 'ទឹកកកធម្មតា', toppings = [], unitPrice }) => {
    const toppingKey = toppings.map((t) => t.id).sort().join(',');
    const signature = `${item.id}|${sweetness}|${ice}|${toppingKey}`;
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
          sweetness,
          ice,
          toppings,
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
      sweetness: '100%',
      ice: 'ទឹកកកធម្មតា',
      toppings: [],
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

  const handleSubmitOrder = async (checkoutData) => {
    const payload = {
      id: `ord-${Date.now()}`,
      orderNumber: generateOrderNumber(orders),
      queueNumber:
        orders.filter((o) => String(o.createdAt).slice(0, 10) === new Date().toISOString().slice(0, 10))
          .length + 1,
      createdAt: new Date().toISOString(),
      staffName: 'Owner',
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

    posApi.createOrder(payload).then(() => {
      setPendingSyncCount(getPendingSyncQueue().length);
    });

    return payload;
  };

  const handleAddExpense = async (expenseData) => {
    const newExpense = {
      id: `exp-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      staffName: 'Owner',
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

  const cartCount = useMemo(() => cart.reduce((s, c) => s + c.qty, 0), [cart]);

  return (
    <div className="flex min-h-dvh flex-col bg-[#FAF6F1] text-[#2C1A12]">
      <ToastBar message={toastMsg} />

      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        settings={settings}
        cartCount={cartCount}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        lang={lang}
        onHeaderScrollTop={() => scrollContainerToTop(null)}
      />

      {/* Automatic One-Tap Update Banner */}
      {hasNewVersion && (
        <div className="no-print bg-[#C87D44] px-3 py-2 text-white shadow-sm">
          <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>មានកំណែថ្មី! ចុចដើម្បីអាប់ដេត</span>
            </span>
            <button
              type="button"
              onClick={handleAppUpdate}
              disabled={isUpdating}
              className="flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-1 text-xs font-extrabold text-[#3B2113] cursor-pointer"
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
            onQuickAdd={handleQuickAdd}
            onOpenCustomize={(item) => setCustomizingItem(item)}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onClearCart={() => setCart([])}
            onSubmitOrder={handleSubmitOrder}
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

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            lang={lang}
            onToggleLang={toggleLang}
            onSaveSettings={async (next) => {
              setSettings(next);
              await posApi.saveSettings(next);
            }}
            onReloadData={loadBootstrap}
            onOpenMenuAdmin={() => setActiveTab('admin')}
            onToast={showToast}
          />
        )}

        {activeTab === 'admin' && (
          <div>
            <div className="mx-auto max-w-[1400px] px-4 pt-3">
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#3B2113] shadow-2xs cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>ត្រឡប់ទៅការកំណត់</span>
              </button>
            </div>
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
          </div>
        )}
      </main>

      {/* Clean 4-Tab Flush Bottom Bar */}
      <BottomBar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        cartCount={cartCount}
        onScrollTop={() => scrollContainerToTop(null)}
        lang={lang}
      />

      {customizingItem && (
        <DrinkCustomizeModal
          item={customizingItem}
          exchangeRate={settings.exchangeRate}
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
    </div>
  );
}
