import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import { INITIAL_MENU_ITEMS, DEFAULT_SETTINGS } from './data/menuData';
import { generateOrderNumber, isSameDay } from './utils/format';
import { posApi, readCache, writeCache, getPendingSyncQueue } from './services/api';
import {
  sendTelegramOrderNotification,
  sendTelegramExpenseNotification,
  sendTelegramDailySummary,
} from './utils/telegram';
import BottomBar from './components/BottomBar';
import HomeGridView from './components/HomeGridView';
import SaleFlowView from './components/SaleFlowView';
import {
  PurchaseOrExpenseScreen,
  InvoiceListScreen,
  InventoryScreen,
  CategoriesScreen,
  CustomersScreen,
} from './components/SubModulesView';
import SubHeader from './components/SubHeader';
import MenuAdminView from './components/MenuAdminView';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';
import ToastBar from './components/ToastBar';

const CURRENT_APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';

export default function App() {
  const cached = useMemo(() => readCache(), []);

  const [lang, setLang] = useState(() => localStorage.getItem('anuwat_lang') || 'km');
  // Top-level 3 tabs matching reference video: 'home' | 'reports' | 'settings'
  const [activeTab, setActiveTab] = useState('home');
  // Sub-module opened from Home Grid: null | 'sale' | 'purchase' | 'expense' | 'invoices' | 'inventory' | 'categories' | 'products' | 'customers'
  const [subModule, setSubModule] = useState(null);
  const [viewingInvoice, setViewingInvoice] = useState(null);

  const [menuItems, setMenuItems] = useState(() => cached?.menuItems || INITIAL_MENU_ITEMS);
  const [orders, setOrders] = useState(() => cached?.orders || []);
  const [expenses, setExpenses] = useState(() => cached?.expenses || []);
  const [ingredients, setIngredients] = useState(() => cached?.ingredients || []);
  const [settings, setSettings] = useState(() => cached?.settings || DEFAULT_SETTINGS);
  const [customers, setCustomers] = useState(() => {
    try {
      const raw = localStorage.getItem('anuwat_customers_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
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

    sendTelegramOrderNotification(payload, settings);

    posApi.createOrder(payload).then((data) => {
      setPendingSyncCount(getPendingSyncQueue().length);
      if (data && Array.isArray(data.ingredients)) setIngredients(data.ingredients);
    });

    return payload;
  };

  const handleAddRecord = async (recordData) => {
    const newRec = {
      id: `exp-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      staffName: 'Owner',
      createdAt: new Date().toISOString(),
      ...recordData,
    };
    setExpenses((prev) => {
      const next = [newRec, ...prev];
      writeCache({ expenses: next });
      return next;
    });
    showToast('✅ បានរក្សាទុកជោគជ័យ');
    sendTelegramExpenseNotification(newRec, settings);
    await posApi.addExpense(newRec);
    setPendingSyncCount(getPendingSyncQueue().length);
  };

  const handleDeleteRecord = async (id) => {
    setExpenses((prev) => {
      const next = prev.filter((e) => e.id !== id);
      writeCache({ expenses: next });
      return next;
    });
    showToast('✓ បានលុប');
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
    showToast('✅ បានបន្ថែមស្តុក');
  };

  const handleSendTelegramToday = async () => {
    const now = new Date();
    const todayOrders = orders.filter((o) => isSameDay(o.createdAt, now));
    const todayExp = expenses.filter((e) => isSameDay(e.createdAt || e.date, now));
    const totalRevenue = todayOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const totalCups = todayOrders.reduce(
      (s, o) => s + (o.items || []).reduce((cs, i) => cs + (i.qty || 1), 0),
      0
    );
    const cashSales = todayOrders
      .filter((o) => o.paymentMethod !== 'khqr')
      .reduce((s, o) => s + (Number(o.total) || 0), 0);
    const khqrSales = totalRevenue - cashSales;
    const totalExpenses = todayExp.reduce((s, e) => s + (Number(e.amountRiel) || 0), 0);

    const res = await sendTelegramDailySummary(
      {
        periodLabel: 'ថ្ងៃនេះ',
        orderCount: todayOrders.length,
        totalCups,
        totalRevenue,
        cashSales,
        khqrSales,
        totalExpenses,
        cashExpenses: totalExpenses,
        khqrExpenses: 0,
      },
      settings
    );
    showToast(res?.ok ? '✅ បានផ្ញើបិទបញ្ជីចូល Telegram' : '⚠️ ផ្ញើមិនបានសម្រេច');
  };

  const ordersTodayCount = useMemo(
    () => orders.filter((o) => isSameDay(o.createdAt, new Date())).length,
    [orders]
  );
  const lowStockCount = useMemo(
    () => ingredients.filter((i) => i.stock <= i.minStock).length,
    [ingredients]
  );

  // Full-screen Sub-Modules hide the main 3-tab BottomBar, just like the reference video!
  if (subModule === 'sale' || viewingInvoice) {
    return (
      <>
        <ToastBar message={toastMsg} />
        <SaleFlowView
          menuItems={menuItems}
          customers={customers}
          settings={settings}
          initialInvoice={viewingInvoice}
          onBackHome={() => {
            if (viewingInvoice) setViewingInvoice(null);
            else setSubModule(null);
          }}
          onSubmitOrder={handleSubmitOrder}
        />
      </>
    );
  }

  if (subModule === 'purchase' || subModule === 'expense') {
    return (
      <>
        <ToastBar message={toastMsg} />
        <PurchaseOrExpenseScreen
          mode={subModule}
          expenses={expenses}
          settings={settings}
          onBack={() => setSubModule(null)}
          onAddRecord={handleAddRecord}
          onDeleteRecord={handleDeleteRecord}
        />
      </>
    );
  }

  if (subModule === 'invoices') {
    return (
      <>
        <ToastBar message={toastMsg} />
        <InvoiceListScreen
          orders={orders}
          settings={settings}
          onBack={() => setSubModule(null)}
          onOpenInvoice={(inv) => setViewingInvoice(inv)}
          onDeleteOrder={handleDeleteOrder}
        />
      </>
    );
  }

  if (subModule === 'inventory') {
    return (
      <>
        <ToastBar message={toastMsg} />
        <InventoryScreen
          ingredients={ingredients}
          onBack={() => setSubModule(null)}
          onUpdateIngredient={handleUpdateIngredient}
        />
      </>
    );
  }

  if (subModule === 'categories') {
    return (
      <>
        <ToastBar message={toastMsg} />
        <CategoriesScreen
          menuItems={menuItems}
          onBack={() => setSubModule(null)}
          onOpenProducts={() => setSubModule('products')}
        />
      </>
    );
  }

  if (subModule === 'products') {
    return (
      <div className="min-h-dvh bg-[#F3F4F6]">
        <ToastBar message={toastMsg} />
        <SubHeader title="2. Products (មុខភេសជ្ជៈ)" onBack={() => setSubModule(null)} />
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
    );
  }

  if (subModule === 'customers') {
    return (
      <>
        <ToastBar message={toastMsg} />
        <CustomersScreen
          customers={customers}
          onBack={() => setSubModule(null)}
          onAddCustomer={(c) => {
            setCustomers((prev) => {
              const next = [c, ...prev];
              localStorage.setItem('anuwat_customers_v1', JSON.stringify(next));
              return next;
            });
            showToast('✅ បានបន្ថែមអតិថិជន');
          }}
          onDeleteCustomer={(id) => {
            setCustomers((prev) => {
              const next = prev.filter((c) => c.id !== id);
              localStorage.setItem('anuwat_customers_v1', JSON.stringify(next));
              return next;
            });
            showToast('✓ បានលុបអតិថិជន');
          }}
        />
      </>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#F3F4F6]">
      <ToastBar message={toastMsg} />

      {/* Automatic One-Tap Update Banner */}
      {hasNewVersion && (
        <div className="no-print bg-amber-500 px-3 py-2 text-[#1F2937] shadow-sm">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-extrabold">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>មានកំណែថ្មី! ចុចដើម្បីអាប់ដេត</span>
            </span>
            <button
              type="button"
              onClick={handleAppUpdate}
              disabled={isUpdating}
              className="flex shrink-0 items-center gap-1 rounded-lg bg-[#5B1321] px-3 py-1 text-xs font-bold text-white cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`} />
              <span>អាប់ដេតឥឡូវ</span>
            </button>
          </div>
        </div>
      )}

      <main className="main-bottom-safe flex-1">
        {activeTab === 'home' && (
          <HomeGridView
            settings={settings}
            isOnline={isOnline}
            pendingSyncCount={pendingSyncCount}
            lang={lang}
            onToggleLang={toggleLang}
            onOpenModule={(mod) => setSubModule(mod)}
            onSendTelegramToday={handleSendTelegramToday}
            menuCount={menuItems.length}
            ordersTodayCount={ordersTodayCount}
            lowStockCount={lowStockCount}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            orders={orders}
            expenses={expenses}
            settings={settings}
            onOpenInvoices={() => setSubModule('invoices')}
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
            onOpenProducts={() => setSubModule('products')}
            onToast={showToast}
          />
        )}
      </main>

      {/* Solid Burgundy 3-Tab Bottom Bar matching reference video */}
      <BottomBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setSubModule(null);
          setActiveTab(tab);
        }}
        lang={lang}
      />
    </div>
  );
}
