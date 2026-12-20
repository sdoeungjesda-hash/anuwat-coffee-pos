import React, { useState } from 'react';
import {
  Save,
  Sun,
  Moon,
  Monitor,
  Coffee,
  Printer,
  Download,
  Lock,
  FileSpreadsheet,
  Send,
  Upload,
  Trash2,
} from 'lucide-react';
import { getGoogleSheetUrl, setGoogleSheetUrl } from '../services/api';
import { hapticLight, hapticSuccess } from '../utils/haptics';

const FONT_LEVELS = [14, 15.5, 17, 18.5, 20];
const ACCENTS = [
  { id: 'coffee', label: 'កាហ្វេ', color: '#C87D44' },
  { id: 'orange', label: 'ទឹកក្រូច', color: '#EA580C' },
  { id: 'gold', label: 'មាស', color: '#D97706' },
  { id: 'emerald', label: 'បៃតង', color: '#059669' },
];

export default function SettingsView({
  settings,
  uiPrefs,
  onUpdateUiPrefs,
  onSaveSettings,
  onReloadData,
  onOpenMenuAdmin,
  onExportBackup,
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
    if (onToast) onToast('✅ រក្សាទុកជោគជ័យ');
  };

  const fontIdx = Math.max(0, FONT_LEVELS.indexOf(uiPrefs.fontSize));

  return (
    <div className="mx-auto max-w-[920px] space-y-2.5 p-3">
      {/* 1. Appearance: Theme, Accent, Font Size (5 levels), Hide Subtitles, Language */}
      <section className="ios-glass-card space-y-4 rounded-3xl p-4">
        <h2 className="text-sm font-extrabold">រូបរាង & អក្សរ (Display & Theme)</h2>

        {/* Theme Mode */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[var(--bg-surface-2)] p-1">
          {[
            { id: 'auto', label: 'ស្វ័យប្រវត្តិ', icon: Monitor },
            { id: 'light', label: 'ភ្លឺ (Light)', icon: Sun },
            { id: 'dark', label: 'ងងឹត (Dark)', icon: Moon },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  hapticLight();
                  onUpdateUiPrefs({ theme: m.id });
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
                  uiPrefs.theme === m.id
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Accent Color Picker */}
        <div>
          <label className="mb-1.5 block text-xs font-bold text-[var(--text-secondary)]">
            ពណ៌ចម្បង (Accent Color)
          </label>
          <div className="grid grid-cols-4 gap-2">
            {ACCENTS.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => {
                  hapticLight();
                  onUpdateUiPrefs({ accent: acc.id });
                }}
                className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2 text-xs font-bold cursor-pointer ${
                  uiPrefs.accent === acc.id
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-2)]'
                }`}
              >
                <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: acc.color }} />
                <span>{acc.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 5-Level Font Size */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
            <span className="text-[var(--text-secondary)]">ទំហំអក្សរ (៥ កម្រិត)</span>
            <span className="tnum text-accent">{uiPrefs.fontSize}px</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {FONT_LEVELS.map((sz, i) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  hapticLight();
                  onUpdateUiPrefs({ fontSize: sz });
                }}
                className={`tnum rounded-xl py-2 text-xs font-bold cursor-pointer ${
                  fontIdx === i
                    ? 'bg-accent text-white'
                    : 'bg-[var(--bg-surface-2)] text-[var(--text-secondary)]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        {/* Language + Hide Subtitles + PIN Lock */}
        <div className="grid gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => {
              hapticLight();
              onUpdateUiPrefs({ lang: uiPrefs.lang === 'km' ? 'en' : 'km' });
            }}
            className="flex items-center justify-between rounded-2xl bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-xs font-bold cursor-pointer"
          >
            <span>ភាសា</span>
            <span className="text-accent">{uiPrefs.lang === 'km' ? '🇰🇭 ខ្មែរ' : '🇺🇸 EN'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              hapticLight();
              onUpdateUiPrefs({ hideSubtitles: !uiPrefs.hideSubtitles });
            }}
            className="flex items-center justify-between rounded-2xl bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-xs font-bold cursor-pointer"
          >
            <span>លាក់ចំណងជើងរង</span>
            <span className={uiPrefs.hideSubtitles ? 'text-emerald-500' : 'text-[var(--text-muted)]'}>
              {uiPrefs.hideSubtitles ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              hapticLight();
              onUpdateUiPrefs({ pinLockEnabled: !uiPrefs.pinLockEnabled });
              if (onToast)
                onToast(
                  !uiPrefs.pinLockEnabled ? '🔒 បានបើកសោ PIN 4 ខ្ទង់' : '🔓 បានបិទសោ PIN'
                );
            }}
            className="flex items-center justify-between rounded-2xl bg-[var(--bg-surface-2)] px-3.5 py-2.5 text-xs font-bold cursor-pointer"
          >
            <span className="flex items-center gap-1">
              <Lock className="h-3.5 w-3.5" /> ចាក់សោ PIN
            </span>
            <span className={uiPrefs.pinLockEnabled ? 'text-emerald-500' : 'text-[var(--text-muted)]'}>
              {uiPrefs.pinLockEnabled ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </section>

      {/* 2. Quick Tools: Menu Manager, Export PDF, JSON Backup */}
      <section className="ios-glass-card grid grid-cols-3 gap-2 rounded-3xl p-3">
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onOpenMenuAdmin();
          }}
          className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-surface-2)] p-3 text-xs font-bold cursor-pointer"
        >
          <Coffee className="h-5 w-5 text-accent" />
          <span>កែម៉ឺនុយ</span>
        </button>

        <button
          type="button"
          onClick={() => {
            hapticLight();
            window.print();
          }}
          className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-surface-2)] p-3 text-xs font-bold cursor-pointer"
        >
          <Printer className="h-5 w-5 text-sky-500" />
          <span>ទាញ PDF</span>
        </button>

        <button
          type="button"
          onClick={() => {
            hapticLight();
            onExportBackup();
          }}
          className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-surface-2)] p-3 text-xs font-bold cursor-pointer"
        >
          <Download className="h-5 w-5 text-emerald-500" />
          <span>Backup JSON</span>
        </button>
      </section>

      {/* 3. Shop Info, Exchange Rate, KHQR, Google Sheet & Telegram */}
      <form onSubmit={handleSubmit} className="ios-glass-card space-y-4 rounded-3xl p-4">
        <h2 className="text-sm font-extrabold">ព័ត៌មានហាង, KHQR & Google Sheets</h2>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
              ឈ្មោះហាង (ខ្មែរ)
            </label>
            <input
              type="text"
              value={form.shopNameKh}
              onChange={(e) => setForm((f) => ({ ...f, shopNameKh: e.target.value }))}
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 py-2 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
              អត្រាប្ដូរប្រាក់ ($1 = ? ៛)
            </label>
            <input
              type="number"
              step="100"
              value={form.exchangeRate}
              onChange={(e) => setForm((f) => ({ ...f, exchangeRate: e.target.value }))}
              className="tnum w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 py-2 text-sm font-extrabold focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        {/* KHQR Upload */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--bg-surface-2)] p-3">
          <div>
            <div className="text-xs font-bold">រូបភាព ABA / KHQR</div>
            <div className="text-[11px] text-[var(--text-muted)]">
              {form.khqrImage ? 'បាន Upload រួចរាល់' : 'មិនទាន់មានរូបភាព QR'}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="bg-accent flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload QR</span>
              <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
            </label>
            {form.khqrImage && (
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, khqrImage: '' }))}
                className="rounded-xl bg-rose-500/15 p-2 text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Google Sheet URL */}
        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <FileSpreadsheet className="h-4 w-4" /> Google Sheets Web App URL
          </label>
          <input
            type="url"
            value={gasUrl}
            onChange={(e) => setGasUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3.5 py-2 text-xs focus:border-accent focus:outline-none"
          />
        </div>

        {/* Telegram */}
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-bold text-sky-600 dark:text-sky-400">
              <Send className="h-3.5 w-3.5" /> Telegram Bot Token
            </label>
            <input
              type="text"
              value={form.telegramBotToken || ''}
              onChange={(e) => setForm((f) => ({ ...f, telegramBotToken: e.target.value }))}
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-sky-600 dark:text-sky-400">
              Telegram Chat ID
            </label>
            <input
              type="text"
              value={form.telegramChatId || ''}
              onChange={(e) => setForm((f) => ({ ...f, telegramChatId: e.target.value }))}
              className="tnum w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-3 py-2 text-xs focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="bg-accent flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold text-white shadow-sm cursor-pointer"
        >
          <Save className="h-4 w-4" />
          <span>រក្សាទុកការកំណត់</span>
        </button>
      </form>
    </div>
  );
}
