import React, { useState } from 'react';
import { Plus, Search, Pencil, Trash2, RotateCcw, Check, X } from 'lucide-react';
import { CATEGORIES } from '../data/menuData';
import { formatRiel } from '../utils/format';
import { matchesDrinkSearch } from '../utils/search';

export default function MenuAdminView({
  menuItems,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onResetMenu,
}) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [editingItem, setEditingItem] = useState(null); // item or 'new'
  const [form, setForm] = useState({
    name: '',
    categoryId: 'coffee',
    price: 4000,
    image: '/images/logo.png',
    available: true,
  });

  const filtered = menuItems.filter((item) => {
    const matchCat = catFilter === 'all' || item.categoryId === catFilter;
    const matchSearch = matchesDrinkSearch(item, search);
    return matchCat && matchSearch;
  });

  const openNew = () => {
    setForm({
      name: '',
      categoryId: 'coffee',
      price: 4000,
      image: '/images/logo.png',
      available: true,
    });
    setEditingItem('new');
  };

  const openEdit = (item) => {
    setForm({
      name: item.name,
      categoryId: item.categoryId,
      price: item.price,
      image: item.image,
      available: item.available,
    });
    setEditingItem(item);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, image: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editingItem === 'new') {
      onAddItem({
        id: `custom-${Date.now()}`,
        name: form.name.trim(),
        categoryId: form.categoryId,
        price: Number(form.price) || 0,
        image: form.image || '/images/logo.png',
        available: form.available,
      });
    } else {
      onUpdateItem(editingItem.id, {
        name: form.name.trim(),
        categoryId: form.categoryId,
        price: Number(form.price) || 0,
        image: form.image || '/images/logo.png',
        available: form.available,
      });
    }
    setEditingItem(null);
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-5 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-[#2C1A12]">គ្រប់គ្រងម៉ឺនុយ ({menuItems.length} មុខ)</h2>
          <p className="text-xs text-[#7A6252]">បន្ថែមមុខភេសជ្ជៈថ្មី កែតម្លៃ ឬបិទ/បើកការលក់</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={openNew}
            className="flex items-center gap-1.5 rounded-xl bg-[#C87D44] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#B26A34] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>បន្ថែមភេសជ្ជៈថ្មី</span>
          </button>
          <button
            onClick={onResetMenu}
            className="flex items-center gap-1.5 rounded-xl border border-[#DFD2C3] bg-white px-3.5 py-2 text-xs font-bold text-[#5C4638] hover:bg-[#FAF6F1] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>ស្ដារម៉ឺនុយដើម</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8473]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរកភេសជ្ជៈ ខ្មែរ / English..."
            className="w-full rounded-xl border border-[#E2D6C8] bg-white py-2.5 pl-10 pr-10 text-sm leading-normal focus:border-[#C87D44] focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="សម្អាតការស្វែងរក"
              className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-[#EFE6DC] text-[#5C4638] hover:bg-[#E2D4C5] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-xl border border-[#E2D6C8] bg-white px-3.5 py-2 text-sm font-medium text-[#2C1A12] focus:border-[#C87D44] focus:outline-none"
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E8DCD0] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF6F1] text-[#7A6252]">
              <tr>
                <th className="px-4 py-3 font-semibold">រូបភាព</th>
                <th className="px-4 py-3 font-semibold">ឈ្មោះភេសជ្ជៈ</th>
                <th className="px-4 py-3 font-semibold">ប្រភេទ</th>
                <th className="px-4 py-3 font-semibold">តម្លៃ</th>
                <th className="px-4 py-3 font-semibold">ស្ថានភាព</th>
                <th className="px-4 py-3 text-right font-semibold">សកម្មភាព</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4EDE5]">
              {filtered.map((item) => {
                const cat = CATEGORIES.find((c) => c.id === item.categoryId);
                return (
                  <tr key={item.id} className="hover:bg-[#FAF6F1]/60">
                    <td className="px-4 py-2">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-11 w-11 rounded-lg border border-[#E5D8C9] bg-white object-contain p-0.5"
                      />
                    </td>
                    <td className="px-4 py-2 text-sm font-bold text-[#2C1A12]">{item.name}</td>
                    <td className="px-4 py-2 text-[#7A6252]">{cat?.name || item.categoryId}</td>
                    <td className="px-4 py-2 font-bold text-[#A45D28]">{formatRiel(item.price)}</td>
                    <td className="px-4 py-2">
                      <button
                        onClick={() => onUpdateItem(item.id, { available: !item.available })}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                          item.available
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {item.available ? 'មានលក់' : 'អស់ស្តុក'}
                      </button>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(item)}
                          className="rounded-lg p-1.5 text-[#5C4638] hover:bg-[#EDE3D8] cursor-pointer"
                          title="កែសម្រួល"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onDeleteItem(item.id)}
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                          title="លុប"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FAF6F1] px-5 py-3.5">
              <h3 className="text-base font-bold text-[#2C1A12]">
                {editingItem === 'new' ? 'បន្ថែមភេសជ្ជៈថ្មី' : 'កែសម្រួលភេសជ្ជៈ'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="rounded-lg p-1 text-[#7A6252] hover:bg-[#EDE3D8] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5 text-sm">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">ឈ្មោះភេសជ្ជៈ *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full rounded-xl border border-[#DFD2C3] px-3 py-2 focus:border-[#C87D44] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">ប្រភេទ</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                    className="w-full rounded-xl border border-[#DFD2C3] px-3 py-2 focus:border-[#C87D44] focus:outline-none"
                  >
                    {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">តម្លៃ (៛)</label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    required
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    className="w-full rounded-xl border border-[#DFD2C3] px-3 py-2 focus:border-[#C87D44] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">រូបភាព (Upload ឬ URL)</label>
                <div className="flex items-center gap-3">
                  <img
                    src={form.image}
                    alt="Preview"
                    className="h-12 w-12 rounded-xl border border-[#E5D8C9] object-contain p-0.5"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="text-xs text-[#5C4638] file:mr-2 file:rounded-lg file:border-0 file:bg-[#FAF6F1] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#A45D28] hover:file:bg-[#EFE6DC]"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#EFE6DC] bg-[#FAF6F1] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="rounded-xl border border-[#DFD2C3] bg-white px-4 py-2 text-xs font-bold text-[#5C4638] cursor-pointer"
              >
                បោះបង់
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-[#C87D44] px-4 py-2 text-xs font-bold text-white hover:bg-[#B26A34] cursor-pointer"
              >
                <Check className="h-4 w-4" />
                <span>រក្សាទុក</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
