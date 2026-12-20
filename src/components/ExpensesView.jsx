import React, { useState, useMemo } from 'react';
import { Wallet, Plus, Trash2 } from 'lucide-react';
import { formatRiel, formatUsd, formatDateTime, isSameDay, isSameMonth } from '../utils/format';
import { hapticLight } from '../utils/haptics';

const EXPENSE_CATEGORIES = [
  { id: 'ទឹកកក', label: '🧊 ទឹកកក', defaultTitle: 'ទិញទឹកកក' },
  { id: 'ទឹកដោះគោ/ស្ករ', label: '🥛 ទឹកដោះគោ/ស្ករ', defaultTitle: 'ទិញទឹកដោះគោ / ស្ករ' },
  { id: 'កាហ្វេ/តែ/ផ្លែឈើ', label: '☕ កាហ្វេ/តែ/ផ្លែឈើ', defaultTitle: 'ទិញកាហ្វេ / តែ / ផ្លែឈើ' },
  { id: 'កែវ/ទុយោ/ថង់', label: '🥤 កែវ/ថង់', defaultTitle: 'ទិញកែវ / ទុយោ / ថង់' },
  { id: 'ផ្សេងៗ', label: '📦 ផ្សេងៗ', defaultTitle: '' },
];

export default function ExpensesView({
  expenses = [],
  settings,
  onAddExpense,
  onDeleteExpense,
}) {
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0].id);
  const [title, setTitle] = useState(EXPENSE_CATEGORIES[0].defaultTitle);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('riel');
  const [filterMode, setFilterMode] = useState('today');

  const exchangeRate = Number(settings?.exchangeRate) || 4000;

  const handleSelectCategory = (cat) => {
    hapticLight();
    setCategory(cat.id);
    if (!title || EXPENSE_CATEGORIES.some((c) => c.defaultTitle === title)) {
      setTitle(cat.defaultTitle);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!numeric || numeric <= 0) return;
    const amountRiel =
      currency === 'usd' ? Math.round(numeric * exchangeRate) : Math.round(numeric);

    onAddExpense({
      category,
      title: title.trim() || category,
      amountRiel,
      paymentMethod: 'cash',
      note: '',
    });
    setAmount('');
  };

  const filteredExpenses = useMemo(() => {
    const now = new Date();
    return expenses.filter((ex) => {
      const ts = ex.createdAt || ex.date;
      if (filterMode === 'today') return isSameDay(ts, now);
      if (filterMode === 'month') return isSameMonth(ts, now);
      return true;
    });
  }, [expenses, filterMode]);

  const totalFiltered = useMemo(
    () => filteredExpenses.reduce((sum, ex) => sum + (Number(ex.amountRiel) || 0), 0),
    [filteredExpenses]
  );

  return (
    <div className="mx-auto max-w-[820px] space-y-3.5 p-3 sm:p-4">
      {/* Simple 3-Step Expense Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-3.5 rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs"
      >
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-[#C87D44]" />
          <h2 className="text-sm font-bold text-[#2C1A12]">កត់ត្រារបស់ទិញចូល</h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {EXPENSE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                category === cat.id
                  ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                  : 'border-[#E6DDD3] bg-[#FAF6F1] text-[#5C4638]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ឈ្មោះរបស់ទិញ (ឧ. ទឹកដោះគោ ១ កេស)"
            className="w-full rounded-xl border border-[#DFD2C3] px-3.5 py-2.5 text-sm focus:border-[#C87D44] focus:outline-none"
          />

          <div className="flex gap-1.5">
            <input
              type="number"
              required
              min="1"
              step={currency === 'usd' ? '0.25' : '500'}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={currency === 'usd' ? 'ចំនួន $ (ឧ. 5)' : 'ចំនួន ៛ (ឧ. 20000)'}
              className="tnum flex-1 rounded-xl border border-[#DFD2C3] px-3.5 py-2.5 text-sm font-bold focus:border-[#C87D44] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                hapticLight();
                setCurrency((c) => (c === 'riel' ? 'usd' : 'riel'));
                setAmount('');
              }}
              className="tnum w-12 rounded-xl border border-[#DFD2C3] bg-[#FAF6F1] text-sm font-extrabold text-[#3B2113] cursor-pointer"
            >
              {currency === 'riel' ? '៛' : '$'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#3B2113] py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#52301C] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>រក្សាទុកចំណាយ</span>
        </button>
      </form>

      {/* Expense List */}
      <div className="rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#2C1A12]">បញ្ជីចំណាយ</h3>
            <p className="tnum text-xs font-extrabold text-red-600">
              សរុប: -{formatRiel(totalFiltered)} ({formatUsd(totalFiltered, exchangeRate)})
            </p>
          </div>
          <div className="flex gap-1">
            {[
              { id: 'today', label: 'ថ្ងៃនេះ' },
              { id: 'month', label: 'ខែនេះ' },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  hapticLight();
                  setFilterMode(b.id);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  filterMode === b.id ? 'bg-[#C87D44] text-white' : 'bg-[#FAF6F1] text-[#5C4638]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#9A8473]">មិនទាន់មានចំណាយទេ</p>
        ) : (
          <div className="space-y-2">
            {filteredExpenses.map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#F0E7DD] bg-[#FAF6F1]/70 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#2C1A12] sm:text-sm">
                    {ex.title}
                  </div>
                  <div className="text-[10px] text-[#8C7563]">
                    {ex.category} • {formatDateTime(ex.createdAt)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="tnum text-xs font-extrabold text-red-600 sm:text-sm">
                    -{formatRiel(ex.amountRiel)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(ex.id)}
                    className="rounded-lg p-1 text-[#9A8473] hover:text-red-600 cursor-pointer"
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
  );
}
