import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useDineFlow } from '../store/DineFlowContext';

export const InventoryPage: React.FC = () => {
  const { inventory, settings, adjustInventory, addInventoryItem } = useDineFlow();
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('kg');
  const [stockQty, setStockQty] = useState('5');
  const [reorderLevel, setReorderLevel] = useState('2');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addInventoryItem({
      name: name.trim(),
      unit,
      stockQty: parseFloat(stockQty) || 0,
      reorderLevel: parseFloat(reorderLevel) || 1,
      costPerUnit: 100,
      location: 'Main Store',
    });
    setName('');
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <div>
        <h1 className="font-display font-extrabold text-xl text-slate-900">Smart Inventory</h1>
        <p className="text-xs text-slate-500">
          Track raw ingredients, low-stock thresholds, and adjust stock counts on the fly
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-slate-600 mb-1">Ingredient Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Mozzarella Block"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Unit</label>
          <input
            type="text"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Initial Qty</label>
          <input
            type="number"
            step="0.5"
            value={stockQty}
            onChange={(e) => setStockQty(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />
        </div>
        <button
          type="submit"
          className="py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Stock Item
        </button>
        <input type="hidden" value={reorderLevel} onChange={(e) => setReorderLevel(e.target.value)} />
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {inventory.map((ing) => {
          const isLow = ing.stockQty <= ing.reorderLevel;
          return (
            <div
              key={ing.id}
              className={`bg-white rounded-2xl border p-4 space-y-3 ${
                isLow ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-display font-bold text-sm text-slate-900">{ing.name}</div>
                  <div className="text-xs text-slate-400">
                    {ing.location} &bull; {settings.currencySymbol}
                    {ing.costPerUnit}/{ing.unit}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isLow ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {isLow ? 'LOW STOCK' : 'HEALTHY'}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="font-display font-extrabold text-xl text-slate-900 tabular-nums">
                  {ing.stockQty} <span className="text-xs font-semibold text-slate-500">{ing.unit}</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustInventory(ing.id, -1)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" /> 1
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustInventory(ing.id, 1)}
                    className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> 1
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustInventory(ing.id, 5)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer"
                  >
                    +5
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
