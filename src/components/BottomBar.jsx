import React, { useRef } from 'react';
import { Coffee, Wallet, BarChart3, Users, Settings } from 'lucide-react';
import { hapticLight } from '../utils/haptics';

export default function BottomBar({
  activeTab,
  setActiveTab,
  cartCount = 0,
  lowStockCount = 0,
  onScrollTop,
  lang = 'km',
}) {
  const lastTapRef = useRef(0);

  const tabs = [
    {
      id: 'menu',
      label: lang === 'en' ? 'Menu' : 'មុខទំនិញ',
      icon: Coffee,
      badge: cartCount,
      badgeAccent: true,
    },
    {
      id: 'expenses',
      label: lang === 'en' ? 'Expenses' : 'ចំណាយ',
      icon: Wallet,
    },
    {
      id: 'reports',
      label: lang === 'en' ? 'Reports' : 'របាយការណ៍',
      icon: BarChart3,
    },
    {
      id: 'inventory',
      label: lang === 'en' ? 'Stock' : 'ស្តុក/ភ្ញៀវ',
      icon: Users,
      badge: lowStockCount,
    },
    {
      id: 'settings',
      label: lang === 'en' ? 'Settings' : 'កំណត់',
      icon: Settings,
    },
  ];

  const handleTap = (tabId) => {
    const now = Date.now();
    if (tabId === 'menu' && (activeTab === 'menu' || now - lastTapRef.current < 320)) {
      if (onScrollTop) onScrollTop();
    } else {
      hapticLight();
      setActiveTab(tabId);
    }
    if (tabId === 'menu') lastTapRef.current = now;
  };

  return (
    <nav
      aria-label="Bottom Navigation Bar"
      className="no-print pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-1 pt-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            activeTab === tab.id || (tab.id === 'settings' && activeTab === 'admin');
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTap(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                isActive ? 'text-accent' : 'text-[var(--text-secondary)]'
              }`}
            >
              <div className="relative">
                <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.4]' : ''}`} />
                {tab.badge > 0 && (
                  <span
                    className={`tnum absolute -right-2.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-extrabold text-white ${
                      tab.badgeAccent ? 'bg-accent' : 'bg-rose-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
