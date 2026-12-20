import React, { useState } from 'react';
import { X, Plus, Minus, Check } from 'lucide-react';
import { TOPPING_OPTIONS } from '../data/menuData';
import { formatRiel, formatUsd } from '../utils/format';
import { hapticLight } from '../utils/haptics';

const SIMPLE_SWEETNESS = [
  { id: '0%', label: '0% (អត់ផ្អែម)' },
  { id: '25%', label: '25% (ផ្អែមតិច)' },
  { id: '50%', label: '50% (ល្មម)' },
  { id: '75%', label: '75%' },
  { id: '100%', label: '100% (ធម្មតា)' },
];

const SIMPLE_ICE = [
  { id: 'ទឹកកកតិច', label: 'ទឹកកកតិច' },
  { id: 'ទឹកកកធម្មតា', label: 'ទឹកកកធម្មតា' },
  { id: 'ដាក់ដោយឡែក', label: 'ទឹកកកដាច់' },
];

export default function DrinkCustomizeModal({ item, exchangeRate = 4000, onClose, onAdd }) {
  const [sweetness, setSweetness] = useState('100%');
  const [ice, setIce] = useState('ទឹកកកធម្មតា');
  const [selectedToppings, setSelectedToppings] = useState([]);
  const [qty, setQty] = useState(1);

  if (!item) return null;

  const toggleTopping = (topping) => {
    hapticLight();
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
    hapticLight();
    onAdd({
      item,
      qty,
      sweetness,
      ice,
      toppings: selectedToppings,
      unitPrice,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FAF6F1] px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="h-13 w-13 rounded-xl border border-[#E5D8C9] bg-gradient-to-b from-[#FAF5EE] to-[#F2E7DA] p-1">
              <img src={item.image} alt={item.name} className="h-full w-full object-contain" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#2C1A12]">{item.name}</h3>
              <p className="tnum text-xs font-bold text-[#A45D28]">
                {formatRiel(unitPrice)} ({formatUsd(unitPrice, exchangeRate)})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#7A6252] hover:bg-[#EDE3D8] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Simple Options */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* Sweetness */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#4A2E1E]">កម្រិតផ្អែម</label>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {SIMPLE_SWEETNESS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setSweetness(opt.id);
                  }}
                  className={`rounded-xl border px-2 py-2 text-xs font-bold transition cursor-pointer ${
                    sweetness === opt.id
                      ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                      : 'border-[#E6DDD3] bg-white text-[#5C4638]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ice */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#4A2E1E]">ទឹកកក</label>
            <div className="grid grid-cols-3 gap-1.5">
              {SIMPLE_ICE.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    hapticLight();
                    setIce(opt.id);
                  }}
                  className={`rounded-xl border px-2 py-2 text-xs font-bold transition cursor-pointer ${
                    ice === opt.id
                      ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                      : 'border-[#E6DDD3] bg-white text-[#5C4638]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Toppings */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#4A2E1E]">
              បន្ថែម Topping (ស្រេចចិត្ត)
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {TOPPING_OPTIONS.map((t) => {
                const checked = selectedToppings.some((st) => st.id === t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTopping(t)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                      checked
                        ? 'border-[#C87D44] bg-[#FDF2E9] text-[#A45D28]'
                        : 'border-[#E6DDD3] bg-white text-[#5C4638]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded border ${
                          checked ? 'border-[#C87D44] bg-[#C87D44] text-white' : 'border-[#C8B9A8]'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      {t.name}
                    </span>
                    <span className="tnum text-[11px]">+{formatRiel(t.price)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pb-safe flex items-center justify-between border-t border-[#EFE6DC] bg-[#FAF6F1] px-4 py-3.5">
          <div className="flex items-center gap-1.5 rounded-xl border border-[#DFD2C3] bg-white px-2 py-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="rounded-lg p-1.5 text-[#5C4638] cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="tnum w-7 text-center text-sm font-extrabold">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => q + 1)}
              className="rounded-lg p-1.5 text-[#5C4638] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="tnum flex items-center gap-2 rounded-xl bg-[#C87D44] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#B26A34] cursor-pointer"
          >
            <span>ដាក់ចូលកន្ត្រក • {formatRiel(totalPrice)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
