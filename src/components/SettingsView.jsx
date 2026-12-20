import React, { useState } from 'react';
import { Save, Coffee, Upload, Trash2, Languages, ChevronRight } from 'lucide-react';
import { getGoogleSheetUrl, setGoogleSheetUrl } from '../services/api';
import { hapticLight, hapticSuccess } from '../utils/haptics';

export default function SettingsView({
  settings,
  lang = 'km',
  onToggleLang,
  onSaveSettings,
  onReloadData,
  onOpenMenuAdmin,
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
    <div className="mx-auto max-w-[680px] space-y-3.5 p-3 sm:p-4">
      {/* 1. Primary Action: Edit Drink Menu & Prices */}
      <button
        type="button"
        onClick={() => {
          hapticLight();
          onOpenMenuAdmin();
        }}
        className="flex w-full items-center justify-between rounded-2xl border border-[#E8DCD0] bg-white p-4 text-left shadow-xs hover:border-[#C87D44] cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF2E9] text-[#C87D44]">
            <Coffee className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#2C1A12]">គ្រប់គ្រងមុខភេសជ្ជៈ & តម្លៃ</div>
            <div className="text-xs text-[#7A6252]">បន្ថែមមុខថ្មី • កែតម្លៃ • បិទ/បើក អស់ស្តុក</div>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-[#9A8473]" />
      </button>

      {/* 2. Language Toggle */}
      <div className="flex items-center justify-between rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2.5 text-sm font-bold text-[#2C1A12]">
          <Languages className="h-4 w-4 text-[#C87D44]" />
          <span>ភាសាកម្មវិធី</span>
        </div>
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onToggleLang();
          }}
          className="rounded-xl bg-[#FAF6F1] px-4 py-1.5 text-xs font-bold text-[#3B2113] cursor-pointer"
        >
          {lang === 'km' ? '🇰🇭 ខ្មែរ (ចុចប្ដូរ EN)' : '🇺🇸 English (ប្ដូរខ្មែរ)'}
        </button>
      </div>

      {/* 3. Simple Shop Info & KHQR */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#E8DCD0] bg-white p-4 shadow-xs"
      >
        <h2 className="text-sm font-bold text-[#2C1A12]">ព័ត៌មានហាង & KHQR</h2>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C4638]">ឈ្មោះហាង</label>
            <input
              type="text"
              value={form.shopNameKh}
              onChange={(e) => setForm((f) => ({ ...f, shopNameKh: e.target.value }))}
              className="w-full rounded-xl border border-[#DFD2C3] px-3.5 py-2 text-sm focus:border-[#C87D44] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C4638]">
              អត្រាប្ដូរប្រាក់ (1$ = ? ៛)
            </label>
            <input
              type="number"
              step="100"
              value={form.exchangeRate}
              onChange={(e) => setForm((f) => ({ ...f, exchangeRate: e.target.value }))}
              className="tnum w-full rounded-xl border border-[#DFD2C3] px-3.5 py-2 text-sm font-bold focus:border-[#C87D44] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF6F1] p-3">
          <div className="flex items-center gap-3">
            {form.khqrImage && (
              <img
                src={form.khqrImage}
                alt="QR"
                className="h-12 w-12 rounded-lg border border-[#E5D8C9] bg-white object-contain p-0.5"
              />
            )}
            <div>
              <div className="text-xs font-bold text-[#2C1A12]">រូបភាព QR ទទួលប្រាក់</div>
              <div className="text-[11px] text-[#7A6252]">
                {form.khqrImage ? 'បានដាក់រូប QR រួចរាល់' : 'មិនទាន់ដាក់រូប QR'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <label className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#C87D44] px-3 py-2 text-xs font-bold text-white">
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

        {/* Hidden-by-default Advanced Connection so UI stays super clean */}
        <details className="rounded-xl border border-[#EFE6DC] bg-[#FAF6F1]/60 p-3 text-xs">
          <summary className="cursor-pointer font-bold text-[#5C4638]">
            ការតភ្ជាប់ Google Sheet & Telegram (ភ្ជាប់រួចស្រេច)
          </summary>
          <div className="mt-3 space-y-2.5">
            <div>
              <label className="mb-1 block font-bold text-[#5C4638]">Google Sheet Web App URL</label>
              <input
                type="url"
                value={gasUrl}
                onChange={(e) => setGasUrl(e.target.value)}
                className="w-full rounded-lg border border-[#DFD2C3] bg-white px-3 py-1.5 text-xs focus:outline-none"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold text-[#5C4638]">Telegram Bot Token</label>
                <input
                  type="text"
                  value={form.telegramBotToken || ''}
                  onChange={(e) => setForm((f) => ({ ...f, telegramBotToken: e.target.value }))}
                  className="w-full rounded-lg border border-[#DFD2C3] bg-white px-3 py-1.5 text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#5C4638]">Telegram Chat ID</label>
                <input
                  type="text"
                  value={form.telegramChatId || ''}
                  onChange={(e) => setForm((f) => ({ ...f, telegramChatId: e.target.value }))}
                  className="tnum w-full rounded-lg border border-[#DFD2C3] bg-white px-3 py-1.5 text-xs focus:outline-none"
                />
              </div>
            </div>
          </div>
        </details>

        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B2113] py-3 text-sm font-bold text-white shadow-xs hover:bg-[#52301C] cursor-pointer"
        >
          <Save className="h-4 w-4" />
          <span>រក្សាទុក</span>
        </button>
      </form>
    </div>
  );
}
