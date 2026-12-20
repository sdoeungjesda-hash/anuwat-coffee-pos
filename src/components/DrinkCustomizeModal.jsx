import React, { useState } from 'react';
import { X, Plus, Minus, Check } from 'lucide-react';
import { SWEETNESS_OPTIONS, ICE_OPTIONS, TOPPING_OPTIONS } from '../data/menuData';
import { formatRiel, formatUsd } from '../utils/format';

export default function DrinkCustomizeModal({ item, exchangeRate, onClose, onAdd }) {
  const [sweetness, setSweetness] = useState('100');
  const [ice, setIce] = useState('normal');
  const [selectedToppings, setSelectedToppings] = useState([]);
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);

  if (!item) return null;

  const toggleTopping = (topping) => {
    setSelectedToppings((prev) =>
      prev.some((t) => t.id === topping.id)
        ? prev.filter((t) => t.id !== topping.id)
        : [...prev, topping]
    );
  };

  const toppingsTotal = selectedToppings.reduce((sum, t) => sum + t.price, 0);
  const unitPrice = item.price + toppingsTotal;
  const totalPrice = unitPrice * qty;

  const handleConfirm = () => {
    const sweetObj = SWEETNESS_OPTIONS.find((s) => s.id === sweetness);
    const iceObj = ICE_OPTIONS.find((i) => i.id === ice);
    onAdd({
      item,
      qty,
      sweetness: sweetObj?.label || '100%',
      ice: iceObj?.label || 'ទឹកកកធម្មតា',
      toppings: selectedToppings,
      note: note.trim(),
      unitPrice,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FAF6F1] px-5 py-4">
          <div className="flex items-center gap-3">
            <img
              src={item.image}
              alt={item.name}
              className="h-14 w-14 rounded-xl border border-[#E5D8C9] bg-white object-contain p-1"
            />
            <div>
              <h3 className="text-lg font-bold text-[#2C1A12]">{item.name}</h3>
              <p className="text-sm font-semibold text-[#A45D28]">
                {formatRiel(item.price)} ({formatUsd(item.price, exchangeRate)})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7A6252] hover:bg-[#EDE3D8] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Sweetness */}
          <div>
            <label className="mb-2 block text-sm font-bold text-[#4A2E1E]">
              កម្រិតផ្អែម (Sweetness)
            </label>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {SWEETNESS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSweetness(opt.id)}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold transition cursor-pointer ${
                    sweetness === opt.id
                      ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                      : 'border-[#E6DDD3] bg-white text-[#5C4638] hover:bg-[#FAF6F1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ice */}
          <div>
            <label className="mb-2 block text-sm font-bold text-[#4A2E1E]">
              កម្រិតទឹកកក (Ice)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {ICE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setIce(opt.id)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                    ice === opt.id
                      ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                      : 'border-[#E6DDD3] bg-white text-[#5C4638] hover:bg-[#FAF6F1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Toppings */}
          <div>
            <label className="mb-2 block text-sm font-bold text-[#4A2E1E]">
              បន្ថែម Topping (ស្រេចចិត្ត)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TOPPING_OPTIONS.map((t) => {
                const checked = selectedToppings.some((st) => st.id === t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTopping(t)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-semibold transition cursor-pointer ${
                      checked
                        ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                        : 'border-[#E6DDD3] bg-white text-[#5C4638] hover:bg-[#FAF6F1]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded border ${
                          checked
                            ? 'border-[#C87D44] bg-[#C87D44] text-white'
                            : 'border-[#C8B9A8]'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      {t.name}
                    </span>
                    <span className="text-[11px] font-bold">+{formatRiel(t.price)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="mb-1.5 block text-sm font-bold text-[#4A2E1E]">
              កំណត់សម្គាល់ (Note)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ឧ. មិនដាក់ទឹកដោះគោខាប់ / យកកែវក្រដាស..."
              className="w-full rounded-xl border border-[#E2D6C8] px-3.5 py-2 text-sm focus:border-[#C87D44] focus:outline-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#EFE6DC] bg-[#FAF6F1] px-5 py-4">
          <div className="flex items-center gap-2 rounded-xl border border-[#DFD2C3] bg-white px-2 py-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="rounded-lg p-1.5 text-[#5C4638] hover:bg-[#FAF6F1] cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-8 text-center text-base font-bold">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => q + 1)}
              className="rounded-lg p-1.5 text-[#5C4638] hover:bg-[#FAF6F1] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex items-center gap-2 rounded-xl bg-[#C87D44] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#B26A34] cursor-pointer"
          >
            <span>បន្ថែមចូលកន្ត្រក</span>
            <span>•</span>
            <span>{formatRiel(totalPrice)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
