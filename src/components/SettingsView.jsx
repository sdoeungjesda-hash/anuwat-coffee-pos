import React, { useState } from 'react';
import { Save, Upload, Trash2, CheckCircle2, FileSpreadsheet, Send } from 'lucide-react';
import { getGoogleSheetUrl, setGoogleSheetUrl } from '../services/api';

export default function SettingsView({ settings, onSaveSettings, onReloadData }) {
  const [form, setForm] = useState(settings);
  const [gasUrl, setGasUrl] = useState(() => getGoogleSheetUrl());
  const [savedToast, setSavedToast] = useState(false);

  const handleQrUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, khqrImage: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGoogleSheetUrl(gasUrl);
    await onSaveSettings({
      ...form,
      exchangeRate: Number(form.exchangeRate) || 4000,
    });
    if (onReloadData) await onReloadData();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-[#E8DCD0] bg-white p-6 shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-[#EFE6DC] pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#2C1A12]">ការកំណត់ហាង & KHQR</h2>
            <p className="text-xs text-[#7A6252]">កែព័ត៌មានលើវិក្កយបត្រ អត្រាប្ដូរប្រាក់ និងរូបភាព QR ទូទាត់</p>
          </div>
          {savedToast && (
            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              បានរក្សាទុក!
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">ឈ្មោះហាង (ខ្មែរ)</label>
            <input
              type="text"
              value={form.shopNameKh}
              onChange={(e) => setForm((f) => ({ ...f, shopNameKh: e.target.value }))}
              className="w-full rounded-xl border border-[#DFD2C3] px-3.5 py-2 text-sm focus:border-[#C87D44] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">ឈ្មោះហាង (អង់គ្លេស)</label>
            <input
              type="text"
              value={form.shopNameEn}
              onChange={(e) => setForm((f) => ({ ...f, shopNameEn: e.target.value }))}
              className="w-full rounded-xl border border-[#DFD2C3] px-3.5 py-2 text-sm focus:border-[#C87D44] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">លេខទូរសព្ទ</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="w-full rounded-xl border border-[#DFD2C3] px-3.5 py-2 text-sm focus:border-[#C87D44] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">អត្រាប្ដូរប្រាក់ (1$ = ? ៛)</label>
            <input
              type="number"
              min="1000"
              step="100"
              value={form.exchangeRate}
              onChange={(e) => setForm((f) => ({ ...f, exchangeRate: e.target.value }))}
              className="w-full rounded-xl border border-[#DFD2C3] px-3.5 py-2 text-sm font-bold focus:border-[#C87D44] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">អាសយដ្ឋានហាង</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            className="w-full rounded-xl border border-[#DFD2C3] px-3.5 py-2 text-sm focus:border-[#C87D44] focus:outline-none"
          />
        </div>

        {/* KHQR Section */}
        <div className="rounded-2xl border border-[#EFE6DC] bg-[#FAF6F1] p-4">
          <h3 className="mb-3 text-sm font-bold text-[#2C1A12]">រូបភាព KHQR / ABA / Wing</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">ឈ្មោះគណនី KHQR</label>
                <input
                  type="text"
                  value={form.khqrAccountName}
                  onChange={(e) => setForm((f) => ({ ...f, khqrAccountName: e.target.value }))}
                  className="w-full rounded-xl border border-[#DFD2C3] bg-white px-3 py-2 text-sm focus:border-[#C87D44] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">លេខគណនី</label>
                <input
                  type="text"
                  value={form.khqrAccountNumber}
                  onChange={(e) => setForm((f) => ({ ...f, khqrAccountNumber: e.target.value }))}
                  className="w-full rounded-xl border border-[#DFD2C3] bg-white px-3 py-2 text-sm focus:border-[#C87D44] focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <label className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#C87D44] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#B26A34]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload រូប QR</span>
                  <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
                </label>
                {form.khqrImage && (
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, khqrImage: '' }))}
                    className="flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>លុប QR</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center rounded-xl border border-dashed border-[#D6C7B8] bg-white p-3">
              {form.khqrImage ? (
                <img
                  src={form.khqrImage}
                  alt="KHQR"
                  className="h-40 w-40 object-contain"
                />
              ) : (
                <p className="text-center text-xs text-[#9A8473]">
                  មិនទាន់មានរូបភាព KHQR ទេ
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Loyalty & Telegram Notification */}
        <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Send className="h-4 w-4 text-sky-700" />
            <h3 className="text-sm font-bold text-[#2C1A12]">
              សន្សំកែវអតិថិជន (Loyalty) & របាយការណ៍ Telegram
            </h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">
                ចំនួនកែវថែម ១ (កែវ)
              </label>
              <input
                type="number"
                min="3"
                value={form.loyaltyTargetCups ?? 10}
                onChange={(e) =>
                  setForm((f) => ({ ...f, loyaltyTargetCups: Number(e.target.value) || 10 }))
                }
                className="w-full rounded-xl border border-[#DFD2C3] bg-white px-3 py-2 text-xs font-bold focus:border-sky-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">
                Telegram Bot Token
              </label>
              <input
                type="text"
                value={form.telegramBotToken || ''}
                onChange={(e) => setForm((f) => ({ ...f, telegramBotToken: e.target.value }))}
                placeholder="123456:ABC-DEF..."
                className="w-full rounded-xl border border-[#DFD2C3] bg-white px-3 py-2 text-xs focus:border-sky-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#4A2E1E]">
                Telegram Chat ID
              </label>
              <input
                type="text"
                value={form.telegramChatId || ''}
                onChange={(e) => setForm((f) => ({ ...f, telegramChatId: e.target.value }))}
                placeholder="-100123456789"
                className="w-full rounded-xl border border-[#DFD2C3] bg-white px-3 py-2 text-xs focus:border-sky-600 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Google Sheets Sync */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
          <div className="mb-2 flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            <h3 className="text-sm font-bold text-[#2C1A12]">
              ភ្ជាប់ Google Sheets (សម្រាប់សមាជិកតេស្តលើ Mobile/iPad ពីចម្ងាយ)
            </h3>
          </div>
          <p className="mb-2 text-xs text-[#5C4638]">
            បិទភ្ជាប់ Web App URL ពី Google Apps Script (ទុកទទេបើប្រើជាមួយ SQLite ក្នុងម៉ាស៊ីនផ្ទាល់)
          </p>
          <input
            type="url"
            value={gasUrl}
            onChange={(e) => setGasUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/...../exec"
            className="w-full rounded-xl border border-[#DFD2C3] bg-white px-3.5 py-2 text-xs focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 rounded-xl bg-[#C87D44] px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#B26A34] cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>រក្សាទុកការកំណត់</span>
          </button>
        </div>
      </form>
    </div>
  );
}
