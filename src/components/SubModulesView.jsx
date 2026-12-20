import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Eye,
  Search,
  AlertTriangle,
  UserPlus,
  ChevronRight,
} from 'lucide-react';
import { CATEGORIES } from '../data/menuData';
import { formatRiel, formatUsd, formatDateTime } from '../utils/format';
import { hapticLight } from '../utils/haptics';
import SubHeader from './SubHeader';

const PURCHASE_PRESETS = [
  'គ្រាប់កាហ្វេ / តែ',
  'ទឹកដោះគោស្រស់ / ខាប់',
  'ស្ករ / ស៊ីរ៉ូ / ផាសិន',
  'កែវ / គម្រប / ទុយោ / ថង់',
  'គុជ / គ្រីម',
];

const EXPENSE_PRESETS = [
  'ទឹកកកប្រចាំថ្ងៃ',
  'ថ្លៃភ្លើង / ទឹក',
  'ថ្លៃជួលទីតាំង',
  'ដឹកជញ្ជូន / សាំង',
  'ចំណាយផ្សេងៗ',
];

export function PurchaseOrExpenseScreen({
  mode = 'expense', // 'purchase' | 'expense'
  expenses = [],
  settings,
  onBack,
  onAddRecord,
  onDeleteRecord,
}) {
  const isPurchase = mode === 'purchase';
  const presets = isPurchase ? PURCHASE_PRESETS : EXPENSE_PRESETS;
  const [category, setCategory] = useState(presets[0]);
  const [title, setTitle] = useState(presets[0]);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('riel');

  const exchangeRate = Number(settings?.exchangeRate) || 4000;

  const list = expenses.filter((ex) =>
    isPurchase ? ex.recordType === 'purchase' : ex.recordType !== 'purchase'
  );
  const totalAmount = list.reduce((s, e) => s + (Number(e.amountRiel) || 0), 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0) return;
    const amountRiel = currency === 'usd' ? Math.round(num * exchangeRate) : Math.round(num);
    onAddRecord({
      recordType: isPurchase ? 'purchase' : 'expense',
      category: isPurchase ? `[ទិញចូល] ${category}` : category,
      title: title.trim() || category,
      amountRiel,
      paymentMethod: 'cash',
      note: '',
    });
    setAmount('');
  };

  return (
    <div className="min-h-dvh bg-[#F3F4F6]">
      <SubHeader
        title={isPurchase ? 'Purchase (ទិញចូលស្តុក)' : 'Expense (ចំណាយប្រចាំថ្ងៃ)'}
        onBack={onBack}
      />

      <div className="mx-auto max-w-2xl space-y-4 p-4 pb-16">
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-2xs"
        >
          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  hapticLight();
                  setCategory(p);
                  setTitle(p);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  category === p
                    ? 'bg-[#5B1321] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="បរិយាយមុខទំនិញ..."
            className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-[#5B1321] focus:outline-none"
          />

          <div className="flex gap-2">
            <input
              type="number"
              required
              min="1"
              step={currency === 'usd' ? '0.25' : '500'}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={currency === 'usd' ? 'ចំនួន $ (ឧ. 10)' : 'ចំនួន ៛ (ឧ. 40000)'}
              className="tnum flex-1 rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm font-bold focus:border-[#5B1321] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setCurrency((c) => (c === 'riel' ? 'usd' : 'riel'));
                setAmount('');
              }}
              className="tnum w-14 rounded-xl border border-gray-300 bg-gray-50 text-sm font-extrabold text-[#5B1321] cursor-pointer"
            >
              {currency === 'riel' ? '៛' : '$'}
            </button>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#5B1321] py-2.5 text-sm font-bold text-white hover:bg-[#450D18] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{isPurchase ? 'រក្សាទុកការទិញចូល' : 'រក្សាទុកចំណាយ'}</span>
          </button>
        </form>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900">
              {isPurchase ? 'ប្រវត្តិទិញចូល' : 'ប្រវត្តិចំណាយ'} ({list.length})
            </h3>
            <span className="tnum text-xs font-extrabold text-red-600">
              -{formatRiel(totalAmount)} ({formatUsd(totalAmount, exchangeRate)})
            </span>
          </div>

          {list.length === 0 ? (
            <p className="py-8 text-center text-xs text-gray-400">មិនទាន់មានទិន្នន័យទេ</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {list.map((ex) => (
                <div key={ex.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <div className="text-xs font-bold text-gray-900">{ex.title}</div>
                    <div className="text-[10px] text-gray-400">{formatDateTime(ex.createdAt)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tnum text-xs font-extrabold text-red-600">
                      -{formatRiel(ex.amountRiel)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(ex.id)}
                      className="rounded-lg p-1 text-gray-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function InvoiceListScreen({ orders = [], settings, onBack, onOpenInvoice, onDeleteOrder }) {
  const [search, setSearch] = useState('');
  const exchangeRate = Number(settings?.exchangeRate) || 4000;
  const filtered = orders.filter(
    (o) =>
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      (o.customerName || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-dvh bg-[#F3F4F6]">
      <SubHeader title="Invoice (បញ្ជីវិក្កយបត្រ)" onBack={onBack} />
      <div className="mx-auto max-w-2xl space-y-3 p-4 pb-16">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរកលេខវិក្កយបត្រ..."
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm focus:border-[#5B1321] focus:outline-none"
          />
        </div>

        <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {filtered.length === 0 ? (
            <p className="py-12 text-center text-xs text-gray-400">មិនទាន់មានវិក្កយបត្រទេ</p>
          ) : (
            filtered.map((o) => (
              <div key={o.id} className="flex items-center justify-between p-3.5">
                <div>
                  <div className="tnum text-xs font-extrabold text-gray-900">{o.orderNumber}</div>
                  <div className="text-[11px] text-gray-500">
                    {formatDateTime(o.createdAt)} • {(o.items || []).reduce((s, i) => s + i.qty, 0)} កែវ
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="tnum text-xs font-extrabold text-[#5B1321]">
                      {formatRiel(o.total)}
                    </div>
                    <div className="tnum text-[10px] text-gray-400">
                      {formatUsd(o.total, exchangeRate)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenInvoice(o)}
                    className="rounded-lg bg-gray-100 p-2 text-gray-700 hover:bg-gray-200 cursor-pointer"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteOrder(o.id)}
                    className="rounded-lg bg-red-50 p-2 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function InventoryScreen({ ingredients = [], onBack, onUpdateIngredient }) {
  return (
    <div className="min-h-dvh bg-[#F3F4F6]">
      <SubHeader title="Inventory (ស្តុកវត្ថុធាតុដើម)" onBack={onBack} />
      <div className="mx-auto grid max-w-3xl gap-3 p-4 pb-16 sm:grid-cols-2">
        {ingredients.map((ing) => {
          const isLow = ing.stock <= ing.minStock;
          return (
            <div
              key={ing.id}
              className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-2xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xs font-bold text-gray-900">{ing.name}</h3>
                  {isLow && (
                    <span className="flex items-center gap-0.5 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-600">
                      <AlertTriangle className="h-3 w-3" /> ជិតអស់
                    </span>
                  )}
                </div>
                <div className="tnum mt-2 text-xl font-extrabold text-[#5B1321]">
                  {Math.round(ing.stock).toLocaleString()}{' '}
                  <span className="text-xs font-semibold text-gray-500">{ing.unit}</span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateIngredient(ing.id, { stock: ing.stock + 100 })}
                  className="rounded-lg border border-gray-200 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  + 100
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateIngredient(ing.id, { stock: ing.stock + 1000 })}
                  className="rounded-lg bg-[#5B1321] py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  + 1,000
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CategoriesScreen({ menuItems = [], onBack, onOpenProducts }) {
  const realCats = CATEGORIES.filter((c) => c.id !== 'all' && c.id !== 'bestseller');
  return (
    <div className="min-h-dvh bg-[#F3F4F6]">
      <SubHeader title="1. Category (ប្រភេទម៉ឺនុយ)" onBack={onBack} />
      <div className="mx-auto max-w-2xl divide-y divide-gray-100 p-4">
        <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {realCats.map((cat, idx) => {
            const count = menuItems.filter((m) => m.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={onOpenProducts}
                className="flex w-full items-center justify-between p-4 text-left hover:bg-gray-50 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="tnum flex h-7 w-7 items-center justify-center rounded-lg bg-[#FDF2F4] text-xs font-bold text-[#5B1321]">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-bold text-gray-900">{cat.name}</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
                  <span>{count} មុខ</span>
                  <ChevronRight className="h-4 w-4" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CustomersScreen({ customers = [], onBack, onAddCustomer, onDeleteCustomer }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddCustomer({ id: `cust-${Date.now()}`, name: name.trim(), phone: phone.trim() });
    setName('');
    setPhone('');
  };

  return (
    <div className="min-h-dvh bg-[#F3F4F6]">
      <SubHeader title="3. Customer (អតិថិជន)" onBack={onBack} />
      <div className="mx-auto max-w-2xl space-y-4 p-4">
        <form
          onSubmit={handleSubmit}
          className="space-y-2.5 rounded-xl border border-gray-200 bg-white p-4"
        >
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ឈ្មោះអតិថិជន..."
              className="rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-[#5B1321] focus:outline-none"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="លេខទូរសព្ទ..."
              className="tnum rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-[#5B1321] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#5B1321] py-2.5 text-xs font-bold text-white cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>បន្ថែមអតិថិជន</span>
          </button>
        </form>

        <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          <div className="flex items-center justify-between p-3.5">
            <div>
              <div className="text-xs font-bold text-gray-900">General (អតិថិជនទូទៅ)</div>
              <div className="text-[11px] text-gray-400">លំនាំដើម</div>
            </div>
          </div>
          {customers.map((c) => (
            <div key={c.id} className="flex items-center justify-between p-3.5">
              <div>
                <div className="text-xs font-bold text-gray-900">{c.name}</div>
                <div className="tnum text-[11px] text-gray-500">{c.phone || '—'}</div>
              </div>
              <button
                type="button"
                onClick={() => onDeleteCustomer(c.id)}
                className="rounded-lg p-1.5 text-gray-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
