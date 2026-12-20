import React, { useState, useMemo } from 'react';
import { Clock, AlertTriangle, Plus, Package, Lock, Unlock, Send } from 'lucide-react';
import { formatRiel, formatDateTime } from '../utils/format';

export default function ShiftStockView({
  shifts,
  orders,
  ingredients,
  settings,
  currentStaff,
  onOpenShift,
  onCloseShift,
  onUpdateIngredient,
}) {
  const activeShift = shifts.find((s) => s.status === 'open');
  const [openingCash, setOpeningCash] = useState('100000');
  const [closingCash, setClosingCash] = useState('');
  const [shiftNote, setShiftNote] = useState('');
  const [tgStatus, setTgStatus] = useState('');

  const shiftSales = useMemo(() => {
    if (!activeShift) return { cash: 0, khqr: 0, count: 0 };
    const shiftOrders = orders.filter((o) => o.shiftId === activeShift.id);
    return shiftOrders.reduce(
      (acc, o) => {
        acc.count += 1;
        if (o.paymentMethod === 'khqr') acc.khqr += o.total;
        else if (o.paymentMethod === 'split') {
          acc.cash += o.splitCashRiel || 0;
          acc.khqr += o.splitKhqrRiel || 0;
        } else acc.cash += o.total;
        return acc;
      },
      { cash: 0, khqr: 0, count: 0 }
    );
  }, [activeShift, orders]);

  const expectedDrawerCash = (activeShift?.openingCash || 0) + shiftSales.cash;

  const sendTelegramSummary = async (actualCash) => {
    const token = settings?.telegramBotToken?.trim();
    const chatId = settings?.telegramChatId?.trim();
    if (!token || !chatId) {
      setTgStatus('សូមដាក់ Bot Token & Chat ID ក្នុងការកំណត់ជាមុន!');
      setTimeout(() => setTgStatus(''), 3000);
      return;
    }
    const text = [
      `☕ *${settings.shopNameKh} — របាយការណ៍វេនលក់*`,
      `👤 បុគ្គលិក: ${activeShift?.staffName || currentStaff?.name || 'Cashier'}`,
      `🧾 វិក្កយបត្រសរុប: ${shiftSales.count}`,
      `💵 សាច់ប្រាក់: ${formatRiel(shiftSales.cash)}`,
      `📱 KHQR: ${formatRiel(shiftSales.khqr)}`,
      `💰 សាច់ប្រាក់ក្នុងថត: ${formatRiel(actualCash || expectedDrawerCash)}`,
      shiftNote ? `📝 ចំណាំ: ${shiftNote}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' }),
      });
      setTgStatus('បានផ្ញើចូល Telegram ជោគជ័យ!');
    } catch {
      setTgStatus('ផ្ញើមិនបានសម្រេច!');
    }
    setTimeout(() => setTgStatus(''), 3000);
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-4 md:p-6">
      {/* Shift Management */}
      <div className="rounded-2xl border border-[#E8DCD0] bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between border-b border-[#EFE6DC] pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#A45D28]" />
            <div>
              <h2 className="text-base font-bold text-[#2C1A12]">គ្រប់គ្រងវេនលក់ (Shift Drawer)</h2>
              <p className="text-xs text-[#7A6252]">បើក-បិទវេន និងផ្ទៀងផ្ទាត់សាច់ប្រាក់ក្នុងថត</p>
            </div>
          </div>
          <span
            className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
              activeShift ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {activeShift ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            <span>{activeShift ? 'វេនកំពុងបើក' : 'មិនទាន់បើកវេន'}</span>
          </span>
        </div>

        {!activeShift ? (
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">
                ប្រាក់ដើមទុនក្នុងថត (Opening Cash ៛)
              </label>
              <input
                type="number"
                step="1000"
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
                className="w-48 rounded-xl border border-[#DFD2C3] px-3 py-2 text-sm font-bold focus:border-[#C87D44] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => onOpenShift(currentStaff?.name || 'Cashier', openingCash)}
              className="rounded-xl bg-[#C87D44] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#B26A34] cursor-pointer"
            >
              បើកវេនលក់ថ្មី
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-xl bg-[#FAF6F1] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[#7A6252]">បើកវេនដោយ:</span>
                <span className="font-bold">{activeShift.staffName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A6252]">ម៉ោងបើក:</span>
                <span>{formatDateTime(activeShift.openedAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A6252]">ប្រាក់ដើមទុន:</span>
                <span className="font-bold">{formatRiel(activeShift.openingCash)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A6252]">លក់សាច់ប្រាក់ ({shiftSales.count} វិក្កយបត្រ):</span>
                <span className="font-bold text-emerald-700">+{formatRiel(shiftSales.cash)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A6252]">លក់តាម KHQR:</span>
                <span className="font-bold text-red-700">{formatRiel(shiftSales.khqr)}</span>
              </div>
              <div className="flex justify-between border-t border-dashed border-[#DFD2C3] pt-2 text-sm font-extrabold text-[#A45D28]">
                <span>សាច់ប្រាក់រំពឹងទុកក្នុងថត:</span>
                <span>{formatRiel(expectedDrawerCash)}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">
                  រាប់សាច់ប្រាក់ជាក់ស្ដែងពេលបិទវេន (៛)
                </label>
                <input
                  type="number"
                  step="1000"
                  value={closingCash}
                  onChange={(e) => setClosingCash(e.target.value)}
                  placeholder={String(expectedDrawerCash)}
                  className="w-full rounded-xl border border-[#DFD2C3] px-3 py-2 text-sm font-bold focus:border-[#C87D44] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">កំណត់សម្គាល់</label>
                <input
                  type="text"
                  value={shiftNote}
                  onChange={(e) => setShiftNote(e.target.value)}
                  placeholder="ឧ. លុយគ្រប់ចំនួន..."
                  className="w-full rounded-xl border border-[#DFD2C3] px-3 py-2 text-xs focus:border-[#C87D44] focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const finalCash = closingCash || expectedDrawerCash;
                    await onCloseShift(activeShift.id, finalCash, shiftNote);
                    if (settings?.telegramBotToken && settings?.telegramChatId) {
                      await sendTelegramSummary(finalCash);
                    }
                    setClosingCash('');
                    setShiftNote('');
                  }}
                  className="flex-1 rounded-xl bg-[#3B2113] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#52301C] cursor-pointer"
                >
                  បិទវេនលក់ (Close Shift)
                </button>
                <button
                  type="button"
                  onClick={() => sendTelegramSummary(closingCash || expectedDrawerCash)}
                  className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Telegram</span>
                </button>
              </div>
              {tgStatus && <p className="text-xs font-bold text-sky-700">{tgStatus}</p>}
            </div>
          </div>
        )}
      </div>

      {/* Ingredient Stock */}
      <div className="rounded-2xl border border-[#E8DCD0] bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-[#A45D28]" />
            <div>
              <h2 className="text-base font-bold text-[#2C1A12]">
                ស្តុកវត្ថុធាតុដើម (កាត់ស្តុកស្វ័យប្រវត្តិ)
              </h2>
              <p className="text-xs text-[#7A6252]">
                កាត់ស្តុកកែវ គ្រាប់កាហ្វេ ទឹកដោះគោ ម៉ាឆា គុជ និងផាសិន ដោយស្វ័យប្រវត្តិរាល់ពេលលក់
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ingredients.map((ing) => {
            const isLow = ing.stock <= ing.minStock;
            return (
              <div
                key={ing.id}
                className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                  isLow ? 'border-red-200 bg-red-50/50' : 'border-[#EFE6DC] bg-[#FAF6F1]/60'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-bold text-[#2C1A12]">{ing.name}</h4>
                    {isLow && (
                      <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                        <AlertTriangle className="h-3 w-3" />
                        ទាប
                      </span>
                    )}
                  </div>
                  <div className="mt-2 text-xl font-extrabold text-[#A45D28]">
                    {Math.round(ing.stock).toLocaleString()}{' '}
                    <span className="text-xs font-semibold text-[#7A6252]">{ing.unit}</span>
                  </div>
                  <div className="text-[10px] text-[#8C7563]">
                    កម្រិតប្រកាសអាសន្ន: {ing.minStock} {ing.unit}
                  </div>
                </div>

                <div className="mt-3 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateIngredient(ing.id, { stock: ing.stock + 100 })}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#DFD2C3] bg-white py-1.5 text-[11px] font-bold text-[#3B2113] hover:bg-[#EFE6DC] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    100
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateIngredient(ing.id, { stock: ing.stock + 1000 })}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#C87D44] py-1.5 text-[11px] font-bold text-white hover:bg-[#B26A34] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    1,000
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
