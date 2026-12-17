import React, { useMemo, useState } from 'react';
import { Bell, Check, LogOut, Minus, Plus, PlusCircle, Trash2, X } from 'lucide-react';
import { useDineFlow } from '../store/DineFlowContext';
import type { DiningTable } from '../types/dineflow';

export const WaiterPage: React.FC = () => {
  const {
    tables,
    menuItems,
    waiterRequests,
    settings,
    getTableRunningSummary,
    placeOrder,
    updateOrderItemQty,
    removeOrderItem,
    unoccupyTable,
    resolveWaiterRequest,
  } = useDineFlow();

  const [activeTable, setActiveTable] = useState<DiningTable | null>(null);
  const [selectedDishId, setSelectedDishId] = useState<string>(menuItems[0]?.id || '');

  const pendingCalls = useMemo(
    () => waiterRequests.filter((r) => r.status === 'pending'),
    [waiterRequests]
  );

  const runningSummary = useMemo(
    () =>
      activeTable
        ? getTableRunningSummary(activeTable.id)
        : { items: [], subtotal: 0, taxAmount: 0, grandTotal: 0, ordersCount: 0 },
    [activeTable, getTableRunningSummary]
  );

  const handleAddItemToTable = () => {
    if (!activeTable || !selectedDishId) return;
    const item = menuItems.find((m) => m.id === selectedDishId);
    if (!item) return;

    placeOrder({
      tableId: activeTable.id,
      orderType: 'dine-in',
      source: 'Waiter',
      items: [
        {
          id: `wi-${Date.now()}`,
          menuItemId: item.id,
          name: item.name,
          unitPrice: item.price,
          qty: 1,
          isVeg: item.isVeg,
          station: item.station,
        },
      ],
    });
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <div>
        <h1 className="font-display font-extrabold text-xl text-slate-900">Waiter Floor Station</h1>
        <p className="text-xs text-slate-500">
          Tap any dining table to edit dishes, add new rounds, or release occupied tables
        </p>
      </div>

      {/* Live Guest Service Requests */}
      {pendingCalls.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-2.5">
          <div className="font-bold text-amber-900 text-sm flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-600 animate-bounce" />
            Live Guest Table Requests ({pendingCalls.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {pendingCalls.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-xl p-3 border border-amber-200 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-xs text-slate-900">
                    Table {req.tableCode} &bull; {req.type}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {new Date(req.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => resolveWaiterRequest(req.id)}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Done
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dining Floor Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {tables.map((tbl) => {
          const isOcc = tbl.status !== 'available';
          const sum = getTableRunningSummary(tbl.id);
          return (
            <button
              key={tbl.id}
              type="button"
              onClick={() => setActiveTable(tbl)}
              className={`text-left p-4 rounded-2xl border-2 cursor-pointer transition flex flex-col justify-between min-h-[126px] ${
                isOcc
                  ? 'bg-amber-50/70 border-amber-400 hover:border-amber-500'
                  : 'bg-white border-slate-200 hover:border-blue-400'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-display font-extrabold text-lg text-slate-900">{tbl.code}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isOcc ? 'bg-amber-200 text-amber-900' : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {isOcc ? 'Occupied' : 'Available'}
                </span>
              </div>

              <div className="mt-2">
                <div className="text-xs font-semibold text-slate-700">{tbl.name}</div>
                <div className="text-[11px] text-slate-400">
                  {tbl.area} &bull; {tbl.seats} seats
                </div>
              </div>

              <div className="pt-2 mt-2 border-t border-slate-200/70 flex items-center justify-between w-full text-xs">
                {isOcc ? (
                  <span className="font-bold text-amber-800 tabular-nums">
                    {settings.currencySymbol}
                    {sum.grandTotal.toFixed(0)} running
                  </span>
                ) : (
                  <span className="text-blue-600 font-semibold">Take Order &rarr;</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Waiter Table Editor Modal */}
      {activeTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  Table {activeTable.code} &bull; {activeTable.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Running Bill: {settings.currencySymbol}
                  {runningSummary.grandTotal.toFixed(2)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTable(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Quick Add Dish */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-xs font-bold text-slate-700">Quick Add Dish to {activeTable.code}</div>
                <div className="flex gap-2">
                  <select
                    value={selectedDishId}
                    onChange={(e) => setSelectedDishId(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium"
                  >
                    {menuItems
                      .filter((m) => m.isAvailable)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({settings.currencySymbol}
                          {m.price})
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddItemToTable}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" /> Add
                  </button>
                </div>
              </div>

              {/* Active Items */}
              <div className="max-h-60 overflow-y-auto space-y-2">
                {runningSummary.items.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No active items on this table yet.
                  </div>
                ) : (
                  runningSummary.items.map((bi) => (
                    <div
                      key={`${bi.orderId}-${bi.id}`}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{bi.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {settings.currencySymbol}
                          {bi.unitPrice} each
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateOrderItemQty(bi.orderId, bi.id, bi.qty - 1)}
                          className="w-6 h-6 rounded bg-white border border-slate-200 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-bold w-5 text-center">{bi.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateOrderItemQty(bi.orderId, bi.id, bi.qty + 1)}
                          className="w-6 h-6 rounded bg-white border border-slate-200 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeOrderItem(bi.orderId, bi.id)}
                          className="w-6 h-6 rounded bg-rose-50 text-rose-600 flex items-center justify-center ml-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {activeTable.status !== 'available' && (
                <button
                  type="button"
                  onClick={() => {
                    unoccupyTable(activeTable.id);
                    setActiveTable(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Unoccupy &amp; Release Table
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
