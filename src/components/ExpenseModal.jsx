import React, { useState, useRef } from 'react';
import { ChevronLeft, Wallet, Banknote, QrCode, Check } from 'lucide-react';
import { hapticLight, hapticSuccess } from '../utils/haptics';
import { scrollContainerToTop } from '../hooks/useEdgeSwipe';

const EXPENSE_CATEGORIES = [
  { id: 'ទឹកកក', label: '🧊 ទឹកកក', defaultTitle: 'ទិញទឹកកក' },
  { id: 'ទឹកដោះគោ/ស្ករ', label: '🥛 ទឹកដោះគោ/ស្ករ', defaultTitle: 'ទិញទឹកដោះគោ / ស្ករ' },
  { id: 'កាហ្វេ/តែ/ផ្លែឈើ', label: '☕ កាហ្វេ/តែ/ផ្លែឈើ', defaultTitle: 'ទិញគ្រាប់កាហ្វេ / តែ' },
  { id: 'កែវ/ទុយោ/ថង់', label: '🥤 កែវ/ទុយោ/ថង់', defaultTitle: 'ទិញកែវ / ទុយោ / ថង់' },
  { id: 'ភ្លើង/ទឹក/ជួល', label: '💡 ភ្លើង/ទឹក/ជួល', defaultTitle: 'ថ្លៃភ្លើង / ទឹក / ទីតាំង' },
  { id: 'ផ្សព្វផ្សាយ', label: '📣 ផ្សព្វផ្សាយ', defaultTitle: 'Boost / ផ្សព្វផ្សាយ' },
  { id: 'ផ្សេងៗ', label: '📦 ផ្សេងៗ', defaultTitle: '' },
];

export default function ExpenseModal({ open, exchangeRate = 4000, onClose, onAddExpense }) {
  const scrollRef = useRef(null);
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0].id);
  const [title, setTitle] = useState(EXPENSE_CATEGORIES[0].defaultTitle);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('riel');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [note, setNote] = useState('');

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0) return;
    const amountRiel = currency === 'usd' ? Math.round(num * exchangeRate) : Math.round(num);
    hapticSuccess();
    onAddExpense({
      category,
      title: title.trim() || category,
      amountRiel,
      paymentMethod,
      note: note.trim(),
    });
    setAmount('');
    setNote('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-page)]">
      {/* Unified Modal Header */}
      <header
        onClick={() => scrollContainerToTop(scrollRef.current)}
        className="modal-header-safe sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border-subtle)] px-3"
        style={{ backgroundColor: 'var(--header-bg)', backdropFilter: 'blur(16px)' }}
      >
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => {
              hapticLight();
              onClose();
            }}
            className="flex h-9 items-center gap-0.5 rounded-xl bg-black/5 px-2.5 text-xs font-bold dark:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>ត្រឡប់</span>
          </button>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
            <Wallet className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold leading-tight">កត់ត្រាចំណាយ</h2>
            <p className="card-subtitle text-[10px] text-[var(--text-secondary)]">
              រក្សាទុកចូល Sheet & Telegram
            </p>
          </div>
        </div>
      </header>

      <form
        ref={scrollRef}
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 overflow-y-auto p-4"
      >
        <div className="grid grid-cols-2 gap-2">
          {EXPENSE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                hapticLight();
                setCategory(cat.id);
                if (!title || EXPENSE_CATEGORIES.some((c) => c.defaultTitle === title)) {
                  setTitle(cat.defaultTitle);
                }
              }}
              className={`rounded-2xl border px-3 py-2.5 text-left text-xs font-bold transition cursor-pointer ${
                category === cat.id
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'ios-glass-card text-[var(--text-primary)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="ios-glass-card space-y-3 rounded-3xl p-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
              ឈ្មោះមុខចំណាយ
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
              ទឹកប្រាក់
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                required
                min="1"
                step={currency === 'usd' ? '0.25' : '500'}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={currency === 'usd' ? '5.00' : '20000'}
                className="tnum flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-base font-extrabold focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  hapticLight();
                  setCurrency((c) => (c === 'riel' ? 'usd' : 'riel'));
                  setAmount('');
                }}
                className="tnum w-14 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-sm font-black cursor-pointer"
              >
                {currency === 'riel' ? '៛' : '$'}
              </button>
            </div>
          </div>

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
                className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-bold cursor-pointer ${
                  paymentMethod === 'cash'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)]'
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
                className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-bold cursor-pointer ${
                  paymentMethod === 'khqr'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)]'
                }`}
              >
                <QrCode className="h-4 w-4" />
                <span>ABA / KHQR</span>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
              កំណត់សម្គាល់
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ស្រេចចិត្ត..."
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="bg-accent pb-safe mt-auto flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold text-white shadow-md active:scale-[0.99] cursor-pointer"
        >
          <Check className="h-4 w-4" />
          <span>រក្សាទុកចំណាយ</span>
        </button>
      </form>
    </div>
  );
}
