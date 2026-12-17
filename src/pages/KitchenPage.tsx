import React, { useMemo, useState } from 'react';
import { ArrowRight, Flame, Printer } from 'lucide-react';
import { btPrinterEngine } from '../services/bluetoothPrinter';
import { useDineFlow } from '../store/DineFlowContext';
import type { KitchenStatus } from '../types/dineflow';

export const KitchenPage: React.FC = () => {
  const { orders, settings, printerSnapshot, setPrinterModalOpen, updateOrderStatus, pushToast } =
    useDineFlow();
  const [tab, setTab] = useState<'active' | 'ready' | 'served'>('active');

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (tab === 'active') return o.status === 'Pending' || o.status === 'Preparing';
      if (tab === 'ready') return o.status === 'Ready';
      return o.status === 'Served';
    });
  }, [orders, tab]);

  const activeCount = orders.filter((o) => o.status === 'Pending' || o.status === 'Preparing').length;
  const readyCount = orders.filter((o) => o.status === 'Ready').length;

  const handlePrintKot = async (orderId: string) => {
    const ord = orders.find((o) => o.id === orderId);
    if (!ord) return;
    if (!printerSnapshot.connected) {
      setPrinterModalOpen(true);
      return;
    }
    try {
      await btPrinterEngine.printKot(ord, settings);
      pushToast(`Printed KOT #${ord.orderNumber}`, 'success');
    } catch (e: unknown) {
      pushToast(e instanceof Error ? e.message : 'KOT print failed', 'danger');
    }
  };

  const getNextStep = (status: KitchenStatus): { label: string; next: KitchenStatus; cls: string } | null => {
    if (status === 'Pending') return { label: 'Start Cooking', next: 'Preparing', cls: 'bg-blue-600 hover:bg-blue-700' };
    if (status === 'Preparing') return { label: 'Mark Ready', next: 'Ready', cls: 'bg-emerald-600 hover:bg-emerald-700' };
    if (status === 'Ready') return { label: 'Bump / Served', next: 'Served', cls: 'bg-slate-600 hover:bg-slate-700' };
    return null;
  };

  return (
    <div className="min-h-[calc(100vh-56px)] bg-slate-950 text-slate-50 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-white">Kitchen Display System (KDS)</h1>
              <p className="text-xs text-slate-400">Real-time cross-tab synced tickets from QR, Waiter &amp; POS</p>
            </div>
          </div>

          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setTab('active')}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                tab === 'active' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Queue ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('ready')}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                tab === 'ready' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Ready ({readyCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('served')}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                tab === 'served' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Served History
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-20 text-center space-y-2 text-slate-500">
            <Flame className="w-10 h-10 mx-auto opacity-40" />
            <div className="font-bold text-slate-300">No tickets in this queue</div>
            <div className="text-xs">Orders sent from POS, Waiter, or Guest QR arrive instantaneously.</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((ord) => {
              const step = getNextStep(ord.status);
              const topBorder =
                ord.status === 'Pending'
                  ? 'border-t-amber-500'
                  : ord.status === 'Preparing'
                  ? 'border-t-blue-500'
                  : ord.status === 'Ready'
                  ? 'border-t-emerald-500'
                  : 'border-t-slate-600';

              return (
                <div
                  key={ord.id}
                  className={`rounded-2xl bg-slate-900 border border-slate-800 border-t-4 ${topBorder} p-4 flex flex-col justify-between space-y-4`}
                >
                  <div>
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="font-display font-extrabold text-base text-white">
                          {ord.orderNumber} &bull; {ord.tableCode}
                        </div>
                        <div className="text-xs text-slate-400">
                          {ord.source} &bull;{' '}
                          {new Date(ord.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handlePrintKot(ord.id)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-blue-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" /> KOT
                      </button>
                    </div>

                    <div className="border-t border-slate-800 pt-3 space-y-2">
                      {ord.items.map((it) => (
                        <div key={it.id} className="flex items-center justify-between text-sm">
                          <span className="font-bold text-amber-400 mr-2">{it.qty}x</span>
                          <span className="font-semibold text-slate-100 flex-1">{it.name}</span>
                          <span className="text-[11px] text-slate-500">{it.station}</span>
                        </div>
                      ))}
                    </div>

                    {ord.notes && (
                      <div className="mt-3 p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200">
                        Note: {ord.notes}
                      </div>
                    )}
                  </div>

                  {step && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(ord.id, step.next)}
                      className={`w-full py-2.5 rounded-xl text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${step.cls}`}
                    >
                      <span>{step.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
