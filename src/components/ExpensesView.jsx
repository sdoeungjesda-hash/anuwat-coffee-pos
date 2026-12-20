import React, { useState, useMemo } from 'react';
import {
  Wallet,
  Plus,
  Trash2,
  Banknote,
  QrCode,
  CheckCircle2,
  Check,
  X,
} from 'lucide-react';
import { formatRiel, formatUsd, formatDateTime, isSameDay, isSameMonth } from '../utils/format';

const EXPENSE_CATEGORIES = [
  { id: 'ទឹកកក', label: '🧊 ទឹកកក', defaultTitle: 'ទិញទឹកកក' },
  { id: 'ទឹកដោះគោ/ស្ករ', label: '🥛 ទឹកដោះគោ/ស្ករ', defaultTitle: 'ទិញទឹកដោះគោ / ស្ករ' },
  { id: 'កាហ្វេ/តែ/ផ្លែឈើ', label: '☕ កាហ្វេ/តែ/ផ្លែឈើ', defaultTitle: 'ទិញគ្រាប់កាហ្វេ / តែ / ផ្លែឈើ' },
  { id: 'កែវ/ទុយោ/ថង់', label: '🥤 កែវ/ទុយោ/ថង់', defaultTitle: 'ទិញកែវ / ទុយោ / ថង់' },
  { id: 'ភ្លើង/ទឹក/ជួល', label: '💡 ភ្លើង/ទឹក/ជួល', defaultTitle: 'ថ្លៃភ្លើង / ទឹក / ទីតាំង' },
  { id: 'ផ្សេងៗ', label: '📦 ផ្សេងៗ', defaultTitle: '' },
];

function createBlankRow(cat = null) {
  return {
    rowId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    category: cat ? cat.id : '',
    title: cat ? cat.defaultTitle : '',
    amount: '',
    currency: 'riel', // 'riel' | 'usd'
  };
}

export default function ExpensesView({
  expenses = [],
  settings,
  onAddExpense,
  onDeleteExpense,
}) {
  const [rows, setRows] = useState(() => [createBlankRow()]);
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'khqr'
  const [note, setNote] = useState('');
  const [filterMode, setFilterMode] = useState('today'); // 'today' | 'month' | 'all'
  const [savedToast, setSavedToast] = useState('');

  const exchangeRate = Number(settings?.exchangeRate) || 4000;

  // Toggle or add multiple categories with one tap each
  const handleToggleCategory = (cat) => {
    setRows((prev) => {
      const existingIdx = prev.findIndex((r) => r.category === cat.id);
      if (existingIdx !== -1) {
        // Untoggle this category row (if it's the last row, reset to blank)
        if (prev.length === 1) return [createBlankRow()];
        return prev.filter((_, idx) => idx !== existingIdx);
      }

      // If there's only 1 untouched blank row, populate it first
      if (prev.length === 1 && !prev[0].category && !prev[0].title.trim() && !prev[0].amount) {
        return [{ ...prev[0], category: cat.id, title: cat.defaultTitle }];
      }

      // Otherwise append a new item row so multiple tapped categories stack cleanly!
      return [...prev, createBlankRow(cat)];
    });
  };

  const handleUpdateRow = (rowId, patch) => {
    setRows((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));
  };

  const handleRemoveRow = (rowId) => {
    setRows((prev) => {
      if (prev.length <= 1) return [createBlankRow()];
      return prev.filter((r) => r.rowId !== rowId);
    });
  };

  const handleAddEmptyRow = () => {
    setRows((prev) => [...prev, createBlankRow()]);
  };

  // Compute live totals in both Riel and USD
  const summary = useMemo(() => {
    let totalRiel = 0;
    let rawRielEntered = 0;
    let rawUsdEntered = 0;
    let validCount = 0;

    for (const r of rows) {
      const num = Number(r.amount) || 0;
      if (num > 0) {
        validCount += 1;
        if (r.currency === 'usd') {
          rawUsdEntered += num;
          totalRiel += Math.round(num * exchangeRate);
        } else {
          rawRielEntered += Math.round(num);
          totalRiel += Math.round(num);
        }
      }
    }

    return {
      totalRiel,
      totalUsd: totalRiel / exchangeRate,
      rawRielEntered,
      rawUsdEntered,
      validCount,
    };
  }, [rows, exchangeRate]);

  const selectedCategoryIds = useMemo(
    () => new Set(rows.map((r) => r.category).filter(Boolean)),
    [rows]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const validRows = rows.filter((r) => Number(r.amount) > 0);
    if (validRows.length === 0) return;

    const batch = validRows.map((r) => {
      const numeric = Number(r.amount);
      const amountRiel =
        r.currency === 'usd' ? Math.round(numeric * exchangeRate) : Math.round(numeric);
      const cat = r.category || 'ផ្សេងៗ';
      return {
        category: cat,
        title: r.title.trim() || cat,
        amountRiel,
        paymentMethod,
        note: note.trim(),
      };
    });

    onAddExpense(batch);

    setRows([createBlankRow()]);
    setNote('');
    setSavedToast(`បានកត់ត្រា ${batch.length} មុខ!`);
    setTimeout(() => setSavedToast(''), 2400);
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
    <div className="mx-auto max-w-[1100px] space-y-4 p-3 sm:space-y-5 sm:p-5">
      {/* Multi-Item Add Expense Card */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-[#C87D44]" />
            <div>
              <h2 className="text-base font-bold text-[#2C1A12]">កត់ត្រាចំណាយទិញចូល</h2>
              <p className="text-xs text-[#7A6252]">
                ចុចជ្រើសរើសបានច្រើនមុខក្នុងពេលតែមួយ (គាំទ្រទាំង ៛ និង $)
              </p>
            </div>
          </div>
          {savedToast && (
            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{savedToast}</span>
            </span>
          )}
        </div>

        {/* Multi-Select Category Pills */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {EXPENSE_CATEGORIES.map((cat) => {
            const active = selectedCategoryIds.has(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleToggleCategory(cat)}
                className={`flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-left text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28] shadow-2xs'
                    : 'border-[#E6DDD3] bg-[#FAF6F1]/60 text-[#5C4638] hover:bg-[#FAF6F1]'
                }`}
              >
                <span className="truncate">{cat.label}</span>
                {active && (
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#C87D44] text-white">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Multi-Item Expense Rows */}
        <div className="space-y-2.5">
          {rows.map((row, idx) => {
            const num = Number(row.amount) || 0;
            const rowRiel =
              row.currency === 'usd' ? Math.round(num * exchangeRate) : Math.round(num);
            return (
              <div
                key={row.rowId}
                className="space-y-2 rounded-xl border border-[#EAE0D5] bg-[#FAF6F1]/70 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6E5646]">
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#3B2113] px-1.5 text-[10px] font-extrabold text-white">
                      {idx + 1}
                    </span>
                    <span>{row.category || 'មុខចំណាយ'}</span>
                  </span>

                  {(rows.length > 1 || row.category || row.title || row.amount) && (
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(row.rowId)}
                      aria-label="លុបមុខចំណាយនេះ"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9A8473] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid gap-2 sm:grid-cols-[1.25fr_1fr]">
                  <input
                    type="text"
                    value={row.title}
                    onChange={(e) => handleUpdateRow(row.rowId, { title: e.target.value })}
                    placeholder="ឈ្មោះរបស់ដែលទិញ (ឧ. ទឹកដោះគោស្រស់ ១ កេស)"
                    className="w-full rounded-xl border border-[#DFD2C3] bg-white px-3 py-2 text-sm leading-normal focus:border-[#C87D44] focus:outline-none"
                  />

                  <div className="space-y-1">
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min="0"
                        step={row.currency === 'usd' ? '0.01' : '100'}
                        value={row.amount}
                        onChange={(e) => handleUpdateRow(row.rowId, { amount: e.target.value })}
                        placeholder={row.currency === 'usd' ? '5.00 ($)' : '20000 (៛)'}
                        className="min-w-0 flex-1 rounded-xl border border-[#DFD2C3] bg-white px-3 py-2 text-sm font-bold leading-normal focus:border-[#C87D44] focus:outline-none"
                      />

                      {/* Explicit Dual-Currency Riel / USD Segmented Buttons */}
                      <div className="grid shrink-0 grid-cols-2 rounded-xl border border-[#DFD2C3] bg-white p-0.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateRow(row.rowId, { currency: 'riel' })}
                          className={`rounded-lg px-2.5 text-xs font-extrabold transition cursor-pointer ${
                            row.currency === 'riel'
                              ? 'bg-[#3B2113] text-white'
                              : 'text-[#6E5646] hover:bg-[#FAF6F1]'
                          }`}
                        >
                          ៛
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateRow(row.rowId, { currency: 'usd' })}
                          className={`rounded-lg px-2.5 text-xs font-extrabold transition cursor-pointer ${
                            row.currency === 'usd'
                              ? 'bg-[#C87D44] text-white'
                              : 'text-[#6E5646] hover:bg-[#FAF6F1]'
                          }`}
                        >
                          $
                        </button>
                      </div>
                    </div>

                    {num > 0 && (
                      <div className="flex items-center justify-end gap-1.5 px-1 text-[11px] font-bold text-[#7A6252]">
                        <span>ស្មើនឹង:</span>
                        <span className="text-[#A45D28]">
                          {row.currency === 'usd'
                            ? formatRiel(rowRiel)
                            : formatUsd(rowRiel, exchangeRate)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={handleAddEmptyRow}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D3C2B0] bg-[#FAF6F1]/40 py-2 text-xs font-bold text-[#6E5646] transition hover:border-[#C87D44] hover:bg-[#FDF2E9]/50 hover:text-[#A45D28] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>បន្ថែមមុខចំណាយទៀត</span>
          </button>
        </div>

        {/* Payment Method & Optional Note */}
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
              className="w-full rounded-xl border border-[#DFD2C3] px-3.5 py-2 text-sm leading-normal focus:border-[#C87D44] focus:outline-none"
            />
          </div>
        </div>

        {/* Live Grand Total Summary Bar (Both Riel & USD) */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5D5C5] bg-[#FDF7F0] px-4 py-3">
          <div>
            <div className="text-xs font-bold text-[#5C4638]">
              សរុបចំណាយរួម ({summary.validCount || rows.length} មុខ)
            </div>
            {(summary.rawRielEntered > 0 || summary.rawUsdEntered > 0) && (
              <div className="mt-0.5 text-[11px] font-medium text-[#8C7563]">
                {summary.rawRielEntered > 0 && `រៀល: ${formatRiel(summary.rawRielEntered)}`}
                {summary.rawRielEntered > 0 && summary.rawUsdEntered > 0 && ' + '}
                {summary.rawUsdEntered > 0 && `ដុល្លារ: $${summary.rawUsdEntered.toFixed(2)}`}
              </div>
            )}
          </div>

          <div className="text-right">
            <div className="text-base font-extrabold text-red-600">
              {formatRiel(summary.totalRiel)}
            </div>
            <div className="text-xs font-bold text-[#A45D28]">
              {formatUsd(summary.totalRiel, exchangeRate)} (1$ = {exchangeRate.toLocaleString()}៛)
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={summary.validCount === 0}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#3B2113] py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#52301C] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>
            {summary.validCount > 1
              ? `កត់ត្រាចំណាយទាំង ${summary.validCount} មុខ`
              : 'កត់ត្រាចំណាយនេះ'}
          </span>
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
                    <div className="text-[11px] font-bold text-[#A45D28]">
                      -{formatUsd(ex.amountRiel, exchangeRate)}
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
