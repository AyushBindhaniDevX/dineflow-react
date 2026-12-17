import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useDineFlow } from '../store/DineFlowContext';

export const PublicInvoicePage: React.FC = () => {
  const { invoiceNumber } = useParams();
  const { invoices, settings } = useDineFlow();

  const inv = invoices.find((i) => i.invoiceNumber === invoiceNumber);

  if (!inv) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-100">
        <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center space-y-3 border border-slate-200">
          <div className="font-display font-bold text-lg text-slate-900">Invoice Not Found</div>
          <p className="text-xs text-slate-500">
            Bill #{invoiceNumber} was not found in this browser&apos;s storage.
          </p>
          <Link to="/pos" className="inline-block px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
            Return to POS
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4">
      <div className="max-w-md mx-auto bg-white rounded-3xl shadow-xl border border-slate-200 p-6 space-y-4">
        <div className="text-center border-b border-dashed border-slate-300 pb-4">
          <h1 className="font-display font-extrabold text-xl text-slate-900">{settings.name}</h1>
          <p className="text-xs text-slate-500">{settings.address}</p>
          {settings.gstin && <p className="text-[11px] text-slate-400">GSTIN: {settings.gstin}</p>}
          <div className="mt-2 inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
            Paid Digital Invoice #{inv.invoiceNumber}
          </div>
        </div>

        <div className="flex justify-between text-xs text-slate-600">
          <span>Guest: {inv.customerName}</span>
          <span>Loc: {inv.tableCode}</span>
        </div>

        <div className="border-t border-b border-dashed border-slate-300 py-3 space-y-2 text-xs">
          {inv.items.map((it) => (
            <div key={it.id} className="flex justify-between">
              <span className="font-medium text-slate-800">
                {it.qty}x {it.name}
              </span>
              <span className="font-bold text-slate-900 tabular-nums">
                {settings.currencySymbol}
                {(it.unitPrice * it.qty).toFixed(2)}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-slate-500">
            <span>Subtotal</span>
            <span>
              {settings.currencySymbol}
              {inv.subtotal.toFixed(2)}
            </span>
          </div>
          {inv.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span>Discount</span>
              <span>
                -{settings.currencySymbol}
                {inv.discountAmount.toFixed(2)}
              </span>
            </div>
          )}
          {inv.taxAmount > 0 && (
            <div className="flex justify-between text-slate-500">
              <span>GST ({inv.taxRate}%)</span>
              <span>
                {settings.currencySymbol}
                {inv.taxAmount.toFixed(2)}
              </span>
            </div>
          )}
          <div className="flex justify-between font-display font-extrabold text-lg text-slate-900 pt-2 border-t border-slate-200">
            <span>Grand Total</span>
            <span>
              {settings.currencySymbol}
              {inv.grandTotal.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="text-center text-xs text-slate-500 pt-2">{settings.footerNote}</div>

        <button
          type="button"
          onClick={() => window.print()}
          className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer no-print"
        >
          <Printer className="w-4 h-4" /> Print / Save PDF
        </button>
      </div>
    </div>
  );
};
