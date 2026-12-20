import React from 'react';
import { Home, FileSpreadsheet, Settings } from 'lucide-react';
import { hapticLight } from '../utils/haptics';

export default function BottomBar({ activeTab, onSelectTab, lang = 'km' }) {
  const tabs = [
    { id: 'home', label: lang === 'en' ? 'Home' : 'ទំព័រដើម', icon: Home },
    { id: 'reports', label: lang === 'en' ? 'Reports' : 'របាយការណ៍', icon: FileSpreadsheet },
    { id: 'settings', label: lang === 'en' ? 'Settings' : 'ការកំណត់', icon: Settings },
  ];

  return (
    <nav
      aria-label="Main Bottom Bar"
      className="no-print pb-safe fixed inset-x-0 bottom-0 z-40 bg-[#5B1321] text-white shadow-[0_-2px_10px_rgba(0,0,0,0.12)]"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-3 items-center pt-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                hapticLight();
                onSelectTab(tab.id);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                isActive ? 'text-white' : 'text-white/65 hover:text-white/90'
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
