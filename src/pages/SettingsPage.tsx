import React from 'react';
import { Bluetooth, RefreshCw } from 'lucide-react';
import { useDineFlow } from '../store/DineFlowContext';

const COLOR_PRESETS = [
  { label: 'Royal Blue', hex: '#2563eb' },
  { label: 'Emerald', hex: '#059669' },
  { label: 'Crimson', hex: '#e11d48' },
  { label: 'Warm Amber', hex: '#d97706' },
  { label: 'Violet', hex: '#7c3aed' },
  { label: 'Obsidian', hex: '#0f172a' },
];

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, setPrinterModalOpen, printerSnapshot, resetAllDemoData, pushToast } =
    useDineFlow();

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-5">
      <div>
        <h1 className="font-display font-extrabold text-xl text-slate-900">
          Restaurant Branding &amp; Settings
        </h1>
        <p className="text-xs text-slate-500">
          Customize restaurant name, brand colors, thermal printing, guest arcade, and receipt footer
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Identity & Colors */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-sm text-slate-900">Brand Identity &amp; Receipt Details</h2>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Restaurant Name</label>
            <input
              type="text"
              value={settings.name}
              onChange={(e) => updateSettings({ name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Tagline</label>
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) => updateSettings({ tagline: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Address</label>
              <input
                type="text"
                value={settings.address}
                onChange={(e) => updateSettings({ address: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">GSTIN</label>
              <input
                type="text"
                value={settings.gstin}
                onChange={(e) => updateSettings({ gstin: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Brand Color</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => updateSettings({ brandColor: c.hex })}
                  className="px-3 py-1.5 rounded-lg text-white text-xs font-bold cursor-pointer"
                  style={{ backgroundColor: c.hex }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Receipt Footer Note</label>
            <textarea
              rows={2}
              value={settings.footerNote}
              onChange={(e) => updateSettings({ footerNote: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>
        </div>

        {/* Feature Toggles & Hardware */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-display font-bold text-sm text-slate-900">Modules &amp; Feature Controls</h2>

            {[
              {
                key: 'thermalPrintEnabled' as const,
                title: 'Enable Bluetooth Thermal Auto-Printing',
                sub: 'Prints receipts automatically via Cat Printer / ESC/POS when bills settle',
              },
              {
                key: 'gamesEnabled' as const,
                title: 'Guest Wait-Time Arcade Games',
                sub: 'Show interactive games on customer QR menu after placing orders',
              },
              {
                key: 'soundChimesEnabled' as const,
                title: 'Kitchen Bell Chimes',
                sub: 'Play Web Audio bell chime when new QR/Waiter orders arrive',
              },
              {
                key: 'taxEnabled' as const,
                title: `Apply GST / Tax (${settings.taxRate}%)`,
                sub: 'Add GST calculation onto POS bills and digital invoices',
              },
              {
                key: 'specialHoursEnabled' as const,
                title: 'Happy Hours Promo Banner',
                sub: 'Highlight special offers at top of customer QR menu',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"
              >
                <div className="pr-3">
                  <div className="text-xs font-bold text-slate-900">{item.title}</div>
                  <div className="text-[11px] text-slate-500">{item.sub}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(e) => {
                    updateSettings({ [item.key]: e.target.checked });
                    pushToast('Setting saved', 'success');
                  }}
                  className="w-4 h-4 accent-blue-600 shrink-0"
                />
              </label>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-900">Bluetooth Printer Hardware</div>
              <div className="text-xs text-slate-500">
                {printerSnapshot.connected ? `Connected: ${printerSnapshot.deviceName}` : 'No printer paired'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPrinterModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Bluetooth className="w-4 h-4" /> Configure
            </button>
          </div>

          <button
            type="button"
            onClick={resetAllDemoData}
            className="w-full py-3 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> Reset Starter Cafe Data
          </button>
        </div>
      </div>
    </div>
  );
};
