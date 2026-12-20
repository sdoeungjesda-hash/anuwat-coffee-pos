import React, { useState, useMemo } from 'react';
import { Wallet, Plus, Trash2, Banknote, QrCode } from 'lucide-react';
import { formatRiel, formatUsd, formatDateTime, isSameDay, isSameMonth } from '../utils/format';
import { hapticLight } from '../utils/haptics';

const EXPENSE_CATEGORIES = [
  { id: 'ទឹកកក', label: '🧊 ទឹកកក', defaultTitle: 'ទិញទឹកកក' },
  { id: 'ទឹកដោះគោ/ស្ករ', label: '🥛 ទឹកដោះគោ/ស្ករ', defaultTitle: 'ទិញទឹកដោះគោ / ស្ករ' },
  { id: 'កាហ្វេ/តែ/ផ្លែឈើ', label: '☕ កាហ្វេ/តែ/ផ្លែឈើ', defaultTitle: 'ទិញគ្រាប់កាហ្វេ / តែ / ផ្លែឈើ' },
  { id: 'កែវ/ទុយោ/ថង់', label: '🥤 កែវ/ទុយោ/ថង់', defaultTitle: 'ទិញកែវ / ទុយោ / ថង់' },
  { id: 'ភ្លើង/ទឹក/ជួល', label: '💡 ភ្លើង/ទឹក/ជួល', defaultTitle: 'ថ្លៃភ្លើង / ទឹក / ទីតាំង' },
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
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [note, setNote] = useState('');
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
      paymentMethod,
      note: note.trim(),
    });
    setAmount('');
    setNote('');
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
    <div className="mx-auto max-w-[920px] space-y-3 p-3 sm:p-4">
      {/* Add Expense Card */}
      <form onSubmit={handleSubmit} className="ios-glass-card space-y-3.5 rounded-3xl p-4">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-accent" />
          <div>
            <h2 className="text-sm font-extrabold">កត់ត្រាចំណាយទិញចូល</h2>
            <p className="card-subtitle text-[11px] text-[var(--text-secondary)]">
              រក្សាទុកចូល Google Sheet & Telegram ដោយស្វ័យប្រវត្តិ
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {EXPENSE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={`rounded-2xl border px-3 py-2 text-left text-xs font-bold transition cursor-pointer ${
                category === cat.id
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[var(--text-secondary)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
              ឈ្មោះរបស់ដែលទិញ
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ឧ. ទិញទឹកដោះគោស្រស់ ១ កេស"
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
              ទឹកប្រាក់ចំណាយ
            </label>
            <div className="flex gap-1.5">
              <input
                type="number"
                required
                min="1"
                step={currency === 'usd' ? '0.25' : '500'}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={currency === 'usd' ? '5.00' : '20000'}
                className="tnum flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-sm font-extrabold focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  hapticLight();
                  setCurrency((c) => (c === 'riel' ? 'usd' : 'riel'));
                  setAmount('');
                }}
                className="tnum w-12 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-sm font-black cursor-pointer"
              >
                {currency === 'riel' ? '៛' : '$'}
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
              បង់តាម
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  hapticLight();
                  setPaymentMethod('cash');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2 text-xs font-bold cursor-pointer ${
                  paymentMethod === 'cash'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[var(--text-secondary)]'
                }`}
              >
                <Banknote className="h-4 w-4" />
                <span>សាច់ប្រាក់</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  hapticLight();
                  setPaymentMethod('khqr');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2 text-xs font-bold cursor-pointer ${
                  paymentMethod === 'khqr'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-[var(--text-secondary)]'
                }`}
              >
                <QrCode className="h-4 w-4" />
                <span>KHQR / ធនាគារ</span>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
              កំណត់សម្គាល់ (ស្រេចចិត្ត)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ឧ. ទិញនៅផ្សារ..."
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 py-2 text-sm focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="bg-accent flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-extrabold text-white shadow-xs active:scale-[0.99] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>កត់ត្រាចំណាយនេះ</span>
        </button>
      </form>

      {/* Expense History */}
      <div className="ios-glass-card rounded-3xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold">បញ្ជីចំណាយ</h3>
            <p className="tnum text-xs font-extrabold text-rose-600 dark:text-rose-400">
              សរុប: -{formatRiel(totalFiltered)} ({formatUsd(totalFiltered, exchangeRate)})
            </p>
          </div>
          <div className="flex gap-1">
            {[
              { id: 'today', label: 'ថ្ងៃនេះ' },
              { id: 'month', label: 'ខែនេះ' },
              { id: 'all', label: 'ទាំងអស់' },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  hapticLight();
                  setFilterMode(b.id);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  filterMode === b.id
                    ? 'bg-accent text-white'
                    : 'bg-[var(--bg-surface-2)] text-[var(--text-secondary)]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--text-muted)]">
            មិនទាន់មានកំណត់ត្រាចំណាយក្នុងចន្លោះពេលនេះទេ
          </p>
        ) : (
          <div className="space-y-2">
            {filteredExpenses.map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-surface-2)] p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                      {ex.category}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {formatDateTime(ex.createdAt)}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-xs font-extrabold sm:text-sm">{ex.title}</div>
                  {ex.note && <div className="text-[11px] italic text-[var(--text-secondary)]">"{ex.note}"</div>}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <div className="text-right">
                    <div className="tnum text-sm font-extrabold text-rose-600 dark:text-rose-400">
                      -{formatRiel(ex.amountRiel)}
                    </div>
                    <div className="text-[10px] font-semibold text-[var(--text-muted)]">
                      {ex.paymentMethod === 'khqr' ? 'KHQR' : 'សាច់ប្រាក់'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(ex.id)}
                    className="rounded-xl p-1.5 text-[var(--text-muted)] hover:text-rose-600 cursor-pointer"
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
