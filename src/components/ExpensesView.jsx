import React, { useState, useMemo } from 'react';
import { Wallet, Plus, Trash2, Banknote, QrCode, CheckCircle2 } from 'lucide-react';
import { formatRiel, formatUsd, formatDateTime, isSameDay, isSameMonth } from '../utils/format';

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
  const [currency, setCurrency] = useState('riel'); // 'riel' | 'usd'
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'khqr'
  const [note, setNote] = useState('');
  const [filterMode, setFilterMode] = useState('today'); // 'today' | 'month' | 'all'
  const [savedToast, setSavedToast] = useState(false);

  const exchangeRate = Number(settings?.exchangeRate) || 4000;

  const handleSelectCategory = (cat) => {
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
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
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
    <div className="mx-auto max-w-[1100px] space-y-5 p-3 sm:p-5">
      {/* Add Expense Card */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-[#C87D44]" />
            <div>
              <h2 className="text-base font-bold text-[#2C1A12]">កត់ត្រាចំណាយទិញចូល</h2>
              <p className="text-xs text-[#7A6252]">
                រក្សាទុកចូល Google Sheet & ផ្ញើចូល Telegram ដោយស្វ័យប្រវត្តិ
              </p>
            </div>
          </div>
          {savedToast && (
            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              បានកត់ត្រា!
            </span>
          )}
        </div>

        {/* Category Pills */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {EXPENSE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition cursor-pointer ${
                category === cat.id
                  ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                  : 'border-[#E6DDD3] bg-[#FAF6F1]/60 text-[#5C4638] hover:bg-[#FAF6F1]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Inputs */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">ឈ្មោះរបស់ដែលទិញ</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ឧ. ទិញទឹកដោះគោស្រស់ ១ កេស"
              className="w-full rounded-xl border border-[#DFD2C3] px-3.5 py-2.5 text-sm focus:border-[#C87D44] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">ទឹកប្រាក់ចំណាយ</label>
            <div className="flex gap-1.5">
              <input
                type="number"
                required
                min="1"
                step={currency === 'usd' ? '0.25' : '500'}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={currency === 'usd' ? '5.00' : '20000'}
                className="flex-1 rounded-xl border border-[#DFD2C3] px-3.5 py-2.5 text-sm font-bold focus:border-[#C87D44] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setCurrency((c) => (c === 'riel' ? 'usd' : 'riel'));
                  setAmount('');
                }}
                className="w-12 rounded-xl border border-[#DFD2C3] bg-[#FAF6F1] text-sm font-extrabold text-[#3B2113] cursor-pointer"
              >
                {currency === 'riel' ? '៛' : '$'}
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">បង់តាម</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                  paymentMethod === 'cash'
                    ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                    : 'border-[#DFD2C3] bg-white text-[#5C4638]'
                }`}
              >
                <Banknote className="h-4 w-4" />
                <span>សាច់ប្រាក់</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('khqr')}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                  paymentMethod === 'khqr'
                    ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                    : 'border-[#DFD2C3] bg-white text-[#5C4638]'
                }`}
              >
                <QrCode className="h-4 w-4" />
                <span>KHQR / ធនាគារ</span>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">
              កំណត់សម្គាល់ (ស្រេចចិត្ត)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ឧ. ទិញនៅផ្សារដើមគរ..."
              className="w-full rounded-xl border border-[#DFD2C3] px-3.5 py-2 text-sm focus:border-[#C87D44] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#3B2113] py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#52301C] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>កត់ត្រាចំណាយនេះ</span>
        </button>
      </form>

      {/* Expense History */}
      <div className="rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#2C1A12]">បញ្ជីចំណាយ</h3>
            <p className="text-xs font-extrabold text-red-600">
              សរុប: -{formatRiel(totalFiltered)} ({formatUsd(totalFiltered, exchangeRate)})
            </p>
          </div>
          <div className="flex gap-1.5">
            {[
              { id: 'today', label: 'ថ្ងៃនេះ' },
              { id: 'month', label: 'ខែនេះ' },
              { id: 'all', label: 'ទាំងអស់' },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setFilterMode(b.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  filterMode === b.id
                    ? 'bg-[#C87D44] text-white'
                    : 'bg-[#FAF6F1] text-[#5C4638]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#9A8473]">
            មិនទាន់មានកំណត់ត្រាចំណាយក្នុងចន្លោះពេលនេះទេ
          </p>
        ) : (
          <div className="space-y-2">
            {filteredExpenses.map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#F0E7DD] bg-[#FAF6F1]/60 p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-[#7A6252]">
                      {ex.category}
                    </span>
                    <span className="text-[10px] text-[#8C7563]">
                      {formatDateTime(ex.createdAt)}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-sm font-bold text-[#2C1A12]">{ex.title}</div>
                  {ex.note && <div className="text-[11px] italic text-[#7A6252]">"{ex.note}"</div>}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <div className="text-right">
                    <div className="text-sm font-extrabold text-red-600">
                      -{formatRiel(ex.amountRiel)}
                    </div>
                    <div className="text-[10px] font-semibold text-[#7A6252]">
                      {ex.paymentMethod === 'khqr' ? 'KHQR' : 'សាច់ប្រាក់'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(ex.id)}
                    className="rounded-lg p-1.5 text-[#9A8473] hover:bg-red-50 hover:text-red-600 cursor-pointer"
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
