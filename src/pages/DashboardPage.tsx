import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bluetooth,
  Calculator,
  Flame,
  IndianRupee,
  QrCode,
  Receipt,
  Utensils,
} from 'lucide-react';
import { useDineFlow } from '../store/DineFlowContext';

export const DashboardPage: React.FC = () => {
  const {
    invoices,
    tables,
    orders,
    inventory,
    settings,
    printerSnapshot,
    setPrinterModalOpen,
  } = useDineFlow();

  const stats = useMemo(() => {
    let totalSales = 0;
    let cashTotal = 0;
    let upiTotal = 0;
    let cardTotal = 0;

    for (const inv of invoices) {
      totalSales += inv.grandTotal;
      if (inv.paymentMethod === 'Cash') cashTotal += inv.grandTotal;
      else if (inv.paymentMethod === 'UPI') upiTotal += inv.grandTotal;
      else if (inv.paymentMethod === 'Card') cardTotal += inv.grandTotal;
      else if (inv.paymentMethod === 'Split') {
        cashTotal += inv.cashAmount || 0;
        upiTotal += inv.upiAmount || 0;
        cardTotal += inv.cardAmount || 0;
      }
    }

    const occupiedCount = tables.filter((t) => t.status !== 'available').length;
    const activeKitchen = orders.filter(
      (o) => o.status === 'Pending' || o.status === 'Preparing'
    ).length;
    const lowStock = inventory.filter((i) => i.stockQty <= i.reorderLevel);

    return {
      totalSales,
      cashTotal,
      upiTotal,
      cardTotal,
      occupiedCount,
      activeKitchen,
      lowStock,
    };
  }, [invoices, tables, orders, inventory]);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div>
          <h1 className="font-display font-extrabold text-xl text-slate-900">
            {settings.name} Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">{settings.tagline}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPrinterModalOpen(true)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer transition ${
              printerSnapshot.connected
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Bluetooth className="w-4 h-4" />
            <span>
              {printerSnapshot.connected ? printerSnapshot.deviceName : 'Connect BT Printer'}
            </span>
          </button>

          <Link
            to="/pos"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Calculator className="w-4 h-4" />
            <span>Open POS</span>
          </Link>
          <Link
            to="/kitchen"
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Flame className="w-4 h-4" />
            <span>Kitchen KDS</span>
          </Link>
          <Link
            to="/tables"
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition"
          >
            <QrCode className="w-4 h-4" />
            <span>Table QRs</span>
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            <span>TODAY&apos;S REVENUE</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display font-extrabold text-2xl text-slate-900 mt-2 tabular-nums">
            {settings.currencySymbol}
            {stats.totalSales.toFixed(2)}
          </div>
          <div className="text-xs text-slate-400 mt-1">{invoices.length} settled invoice(s)</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            <span>FLOOR TABLES</span>
            <Utensils className="w-4 h-4 text-blue-600" />
          </div>
          <div className="font-display font-extrabold text-2xl text-slate-900 mt-2 tabular-nums">
            {stats.occupiedCount} / {tables.length}
          </div>
          <div className="text-xs text-slate-400 mt-1">Currently occupied dining tables</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            <span>KITCHEN QUEUE</span>
            <Flame className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display font-extrabold text-2xl text-slate-900 mt-2 tabular-nums">
            {stats.activeKitchen}
          </div>
          <div className="text-xs text-slate-400 mt-1">Pending &amp; cooking tickets</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            <span>LOW STOCK ALERTS</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div
            className={`font-display font-extrabold text-2xl mt-2 tabular-nums ${
              stats.lowStock.length > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {stats.lowStock.length}
          </div>
          <div className="text-xs text-slate-400 mt-1">Ingredients at/below reorder level</div>
        </div>
      </div>

      {/* Payment Breakdown & Recent Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-sm text-slate-900">Payment Tender Split</h2>
          {[
            { label: 'UPI / QR Instant', amount: stats.upiTotal, color: 'bg-blue-600' },
            { label: 'Cash Register', amount: stats.cashTotal, color: 'bg-emerald-600' },
            { label: 'Credit / Debit Card', amount: stats.cardTotal, color: 'bg-purple-600' },
          ].map((row) => {
            const pct = stats.totalSales > 0 ? Math.round((row.amount / stats.totalSales) * 100) : 0;
            return (
              <div key={row.label} className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-700">{row.label}</span>
                  <span className="tabular-nums text-slate-900">
                    {settings.currencySymbol}
                    {row.amount.toFixed(2)} ({pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-sm text-slate-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-slate-500" /> Recent Settled Invoices
            </h2>
            <Link to="/invoices" className="text-xs font-bold text-blue-600 hover:underline">
              View All &rarr;
            </Link>
          </div>
          {invoices.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No bills settled yet. Head over to POS Terminal to take your first order!
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {invoices.slice(0, 5).map((inv) => (
                <div key={inv.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900">
                      #{inv.invoiceNumber} &bull; {inv.tableCode}
                    </div>
                    <div className="text-slate-400">{inv.customerName}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 tabular-nums">
                      {settings.currencySymbol}
                      {inv.grandTotal.toFixed(2)}
                    </div>
                    <div className="text-[11px] text-slate-500">{inv.paymentMethod}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Low Stock Ingredients */}
      {stats.lowStock.length > 0 && (
        <div className="bg-white rounded-2xl border border-rose-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-sm text-rose-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Ingredients Needing Restock
            </h2>
            <Link to="/inventory" className="text-xs font-bold text-rose-700 hover:underline">
              Manage Stock &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {stats.lowStock.map((item) => (
              <div key={item.id} className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-xs">
                <div className="font-bold text-slate-900">{item.name}</div>
                <div className="text-rose-700 font-semibold mt-0.5">
                  Remaining: {item.stockQty} {item.unit} (Reorder at {item.reorderLevel} {item.unit})
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
