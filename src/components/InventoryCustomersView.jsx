import React, { useState, useMemo } from 'react';
import { Package, Users, AlertTriangle, Plus, Gift, Search } from 'lucide-react';
import { hapticLight } from '../utils/haptics';

export default function InventoryCustomersView({
  ingredients = [],
  loyaltyMap = {},
  loyaltyTarget = 10,
  onUpdateIngredient,
  onAddCustomerPoint,
  onToast,
}) {
  const [subTab, setSubTab] = useState('inventory'); // 'inventory' | 'customers'
  const [searchPhone, setSearchPhone] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const customers = useMemo(() => {
    return Object.entries(loyaltyMap)
      .map(([phone, points]) => ({ phone, points: Number(points) || 0 }))
      .filter((c) => c.phone.includes(searchPhone.trim()))
      .sort((a, b) => b.points - a.points);
  }, [loyaltyMap, searchPhone]);

  const handleAddCustomer = (e) => {
    e.preventDefault();
    const clean = newPhone.replace(/\s+/g, '');
    if (clean.length < 8) return;
    hapticLight();
    onAddCustomerPoint(clean, 1);
    setNewPhone('');
    if (onToast) onToast('✅ បានបន្ថែមសមាជិក +1 កែវ');
  };

  return (
    <div className="mx-auto max-w-[920px] space-y-2.5 p-3">
      {/* Segmented Switcher */}
      <div className="ios-glass-card grid grid-cols-2 gap-1 rounded-2xl p-1">
        <button
          type="button"
          onClick={() => {
            hapticLight();
            setSubTab('inventory');
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
            subTab === 'inventory'
              ? 'bg-accent text-white shadow-xs'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <Package className="h-4 w-4" />
          <span>ស្តុកវត្ថុធាតុដើម</span>
        </button>
        <button
          type="button"
          onClick={() => {
            hapticLight();
            setSubTab('customers');
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
            subTab === 'customers'
              ? 'bg-accent text-white shadow-xs'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>អតិថិជនសមាជិក ({customers.length})</span>
        </button>
      </div>

      {subTab === 'inventory' ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {ingredients.map((ing) => {
            const isLow = ing.stock <= ing.minStock;
            const pct = Math.min(100, Math.round((ing.stock / Math.max(1, ing.minStock * 4)) * 100));
            return (
              <div
                key={ing.id}
                className={`ios-glass-card flex flex-col justify-between rounded-3xl p-4 ${
                  isLow ? 'ring-2 ring-rose-500/60' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xs font-extrabold">{ing.name}</h3>
                    {isLow && (
                      <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                        <AlertTriangle className="h-3 w-3" /> ជិតអស់
                      </span>
                    )}
                  </div>
                  <div className="tnum mt-2 text-xl font-black text-accent">
                    {Math.round(ing.stock).toLocaleString()}{' '}
                    <span className="text-xs font-bold text-[var(--text-secondary)]">{ing.unit}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--bg-surface-2)]">
                    <div
                      className={`h-full rounded-full ${isLow ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      hapticLight();
                      onUpdateIngredient(ing.id, { stock: ing.stock + 100 });
                      if (onToast) onToast(`✓ បន្ថែម +100 ${ing.unit}`);
                    }}
                    className="flex items-center justify-center gap-1 rounded-xl bg-[var(--bg-surface-2)] py-2 text-xs font-bold cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> 100
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      hapticLight();
                      onUpdateIngredient(ing.id, { stock: ing.stock + 1000 });
                      if (onToast) onToast(`✓ បន្ថែម +1,000 ${ing.unit}`);
                    }}
                    className="bg-accent flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> 1,000
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Quick Add Customer */}
          <form onSubmit={handleAddCustomer} className="ios-glass-card flex gap-2 rounded-3xl p-3">
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="បន្ថែមលេខទូរសព្ទសមាជិកថ្មី (ឧ. 012345678)"
              className="tnum flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              className="bg-accent rounded-2xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              + បន្ថែម
            </button>
          </form>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="tel"
              value={searchPhone}
              onChange={(e) => setSearchPhone(e.target.value)}
              placeholder="ស្វែងរកតាមលេខទូរសព្ទ..."
              className="ios-glass-card tnum w-full rounded-2xl py-2.5 pl-9 pr-3 text-xs focus:border-accent focus:outline-none"
            />
          </div>

          {customers.length === 0 ? (
            <div className="ios-glass-card rounded-3xl py-10 text-center text-xs text-[var(--text-muted)]">
              មិនទាន់មានអតិថិជនសមាជិកទេ (បញ្ចូលលេខទូរសព្ទពេលលក់ ដើម្បីសន្សំ ១០ កែវ ថែម ១)
            </div>
          ) : (
            <div className="space-y-2">
              {customers.map((c) => {
                const pct = Math.min(100, Math.round((c.points / loyaltyTarget) * 100));
                const ready = c.points >= loyaltyTarget;
                return (
                  <div key={c.phone} className="ios-glass-card rounded-3xl p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="tnum text-sm font-extrabold">{c.phone}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          សន្សំបាន {c.points} / {loyaltyTarget} កែវ
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          hapticLight();
                          onAddCustomerPoint(c.phone, 1);
                          if (onToast) onToast(`✓ +1 កែវ សម្រាប់ ${c.phone}`);
                        }}
                        className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                          ready ? 'bg-emerald-600 text-white' : 'bg-accent-soft text-accent'
                        }`}
                      >
                        <Gift className="h-3.5 w-3.5" />
                        <span>{ready ? 'គ្រប់ហ្វ្រី!' : '+1 កែវ'}</span>
                      </button>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--bg-surface-2)]">
                      <div
                        className={`h-full rounded-full ${ready ? 'bg-emerald-500' : 'bg-accent'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
