import React, { useState } from 'react';
import { ExternalLink, Plus, Printer, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { QrCodeImg } from '../components/QrCodeImg';
import { useDineFlow } from '../store/DineFlowContext';
import type { DiningTable } from '../types/dineflow';

export const TablesPage: React.FC = () => {
  const { tables, settings, addTable, deleteTable } = useDineFlow();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [seats, setSeats] = useState('4');
  const [area, setArea] = useState<DiningTable['area']>('Indoor Floor');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    addTable(code, name, parseInt(seats, 10) || 4, area);
    setCode('');
    setName('');
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-xl text-slate-900">
            Dining Tables &amp; QR Standees
          </h1>
          <p className="text-xs text-slate-500">
            Guests scan any table QR code to browse the digital menu, order live, or play table games
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer no-print"
        >
          <Printer className="w-4 h-4" /> Print QR Tent Cards
        </button>
      </div>

      {/* Add Table Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end no-print"
      >
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Table Code</label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. T-09"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Label</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Garden Corner"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Area</label>
          <select
            value={area}
            onChange={(e) => setArea(e.target.value as DiningTable['area'])}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option>Indoor Floor</option>
            <option>Patio &amp; Garden</option>
            <option>Bar Counter</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Seats</label>
          <input
            type="number"
            min={1}
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />
        </div>
        <button
          type="submit"
          className="py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create Table
        </button>
      </form>

      {/* Tables QR Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tables.map((t) => {
          const qrUrl = `${window.location.origin}/q/${encodeURIComponent(t.id)}`;
          return (
            <div
              key={t.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col items-center text-center space-y-3"
            >
              <div className="w-full flex items-center justify-between text-xs">
                <span className="font-bold text-slate-500">{settings.name}</span>
                <button
                  type="button"
                  onClick={() => deleteTable(t.id)}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer no-print"
                  title="Remove table"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <QrCodeImg value={qrUrl} size={148} className="border border-slate-100 p-1 bg-white" />

              <div>
                <div className="font-display font-extrabold text-lg text-slate-900">{t.code}</div>
                <div className="text-xs text-slate-500">
                  {t.name} &bull; {t.seats} Seats
                </div>
              </div>

              <Link
                to={`/q/${t.id}`}
                className="w-full py-2 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition no-print"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Preview Guest Menu
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
};
