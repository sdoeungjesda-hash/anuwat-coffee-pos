import React, { useState } from 'react';
import { Save, Upload, Trash2, Languages, Coffee, ChevronRight } from 'lucide-react';
import { getGoogleSheetUrl, setGoogleSheetUrl } from '../services/api';
import { hapticLight, hapticSuccess } from '../utils/haptics';
import SubHeader from './SubHeader';

export default function SettingsView({
  settings,
  lang = 'km',
  onToggleLang,
  onSaveSettings,
  onReloadData,
  onOpenProducts,
  onToast,
}) {
  const [form, setForm] = useState(settings);
  const [gasUrl, setGasUrl] = useState(() => getGoogleSheetUrl());

  const handleQrUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((p) => ({ ...p, khqrImage: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    hapticSuccess();
    setGoogleSheetUrl(gasUrl);
    await onSaveSettings({
      ...form,
      exchangeRate: Number(form.exchangeRate) || 4000,
    });
    if (onReloadData) await onReloadData();
    if (onToast) onToast('✅ បានរក្សាទុកការកំណត់');
  };

  return (
    <div className="min-h-dvh bg-[#F3F4F6]">
      <SubHeader title="Settings (ការកំណត់)" />

      <div className="mx-auto max-w-2xl space-y-3.5 p-4">
        {/* Shortcut to Products */}
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onOpenProducts();
          }}
          className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white p-4 text-left shadow-2xs cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF2F4] text-[#5B1321]">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-gray-900">គ្រប់គ្រងមុខភេសជ្ជៈ & តម្លៃ</div>
              <div className="text-xs text-gray-500">បន្ថែមមុខថ្មី • កែតម្លៃ • អស់ស្តុក</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-gray-400" />
        </button>

        {/* Language */}
        <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-2.5 text-sm font-bold text-gray-900">
            <Languages className="h-4 w-4 text-[#5B1321]" />
            <span>ភាសាកម្មវិធី</span>
          </div>
          <button
            type="button"
            onClick={() => {
              hapticLight();
              onToggleLang();
            }}
            className="rounded-lg bg-gray-100 px-4 py-1.5 text-xs font-bold text-[#5B1321] cursor-pointer"
          >
            {lang === 'km' ? '🇰🇭 ខ្មែរ (ប្ដូរ EN)' : '🇺🇸 English (ប្ដូរខ្មែរ)'}
          </button>
        </div>

        {/* Store Profile & KHQR */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-2xs"
        >
          <h2 className="text-sm font-bold text-gray-900">ព័ត៌មានហាង & KHQR</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-700">ឈ្មោះហាង</label>
              <input
                type="text"
                value={form.shopNameKh}
                onChange={(e) => setForm((f) => ({ ...f, shopNameKh: e.target.value }))}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-[#5B1321] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-700">
                អត្រាប្ដូរប្រាក់ ($1 = ? ៛)
              </label>
              <input
                type="number"
                step="100"
                value={form.exchangeRate}
                onChange={(e) => setForm((f) => ({ ...f, exchangeRate: e.target.value }))}
                className="tnum w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm font-bold focus:border-[#5B1321] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-700">លេខទូរសព្ទហាង</label>
              <input
                type="text"
                value={form.phone || ''}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="tnum w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-[#5B1321] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-700">អាសយដ្ឋាន</label>
              <input
                type="text"
                value={form.address || ''}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-[#5B1321] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 p-3">
            <div className="flex items-center gap-3">
              {form.khqrImage && (
                <img
                  src={form.khqrImage}
                  alt="QR"
                  className="h-12 w-12 rounded-lg border border-gray-200 bg-white object-contain p-0.5"
                />
              )}
              <div>
                <div className="text-xs font-bold text-gray-900">រូបភាព ABA / KHQR</div>
                <div className="text-[11px] text-gray-500">
                  {form.khqrImage ? 'បានដាក់រូប QR រួចរាល់' : 'មិនទាន់ដាក់រូប QR'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <label className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#5B1321] px-3 py-2 text-xs font-bold text-white">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload QR</span>
                <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
              </label>
              {form.khqrImage && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, khqrImage: '' }))}
                  className="rounded-xl bg-red-50 p-2 text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <details className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs">
            <summary className="cursor-pointer font-bold text-gray-700">
              ការតភ្ជាប់ Google Sheet & Telegram (ភ្ជាប់រួចស្រេច)
            </summary>
            <div className="mt-3 space-y-2.5">
              <div>
                <label className="mb-1 block font-bold text-gray-700">Google Sheet URL</label>
                <input
                  type="url"
                  value={gasUrl}
                  onChange={(e) => setGasUrl(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs focus:outline-none"
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-gray-700">Telegram Bot Token</label>
                  <input
                    type="text"
                    value={form.telegramBotToken || ''}
                    onChange={(e) => setForm((f) => ({ ...f, telegramBotToken: e.target.value }))}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-gray-700">Telegram Chat ID</label>
                  <input
                    type="text"
                    value={form.telegramChatId || ''}
                    onChange={(e) => setForm((f) => ({ ...f, telegramChatId: e.target.value }))}
                    className="tnum w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </details>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5B1321] py-3 text-sm font-bold text-white shadow-xs hover:bg-[#450D18] cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>រក្សាទុកការកំណត់</span>
          </button>
        </form>
      </div>
    </div>
  );
}
