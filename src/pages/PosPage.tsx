import React, { useMemo, useState } from 'react';
import {
  Bluetooth,
  CheckCircle2,
  CreditCard,
  LogOut,
  Minus,
  Plus,
  Printer,
  Search,
  Send,
  Share2,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { btPrinterEngine } from '../services/bluetoothPrinter';
import { useDineFlow } from '../store/DineFlowContext';
import type { Invoice, MenuItem, OrderItem, PaymentMethod } from '../types/dineflow';

export const PosPage: React.FC = () => {
  const {
    categories,
    menuItems,
    tables,
    settings,
    printerSnapshot,
    setPrinterModalOpen,
    placeOrder,
    getTableRunningSummary,
    updateOrderItemQty,
    removeOrderItem,
    unoccupyTable,
    settleBill,
    printInvoiceDirect,
    pushToast,
  } = useDineFlow();

  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [cart, setCart] = useState<OrderItem[]>([]);

  // Settlement modal state
  const [settleOpen, setSettleOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discountInput, setDiscountInput] = useState('0');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI');
  const [cashAmt, setCashAmt] = useState('0');
  const [upiAmt, setUpiAmt] = useState('0');
  const [cardAmt, setCardAmt] = useState('0');
  const [settledInvoice, setSettledInvoice] = useState<Invoice | null>(null);

  const selectedTable = useMemo(
    () => (selectedTableId ? tables.find((t) => t.id === selectedTableId) || null : null),
    [selectedTableId, tables]
  );

  const runningSummary = useMemo(
    () =>
      selectedTableId
        ? getTableRunningSummary(selectedTableId)
        : { items: [], subtotal: 0, taxAmount: 0, grandTotal: 0, ordersCount: 0 },
    [selectedTableId, getTableRunningSummary]
  );

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((m) => {
      if (!m.isAvailable) return false;
      if (selectedCat !== 'all' && m.categoryId !== selectedCat) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuItems, selectedCat, searchQuery]);

  const addToCart = (item: MenuItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.menuItemId === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          id: `ci-${Date.now()}-${item.id}`,
          menuItemId: item.id,
          name: item.name,
          unitPrice: item.price,
          qty: 1,
          isVeg: item.isVeg,
          station: item.station,
        },
      ];
    });
  };

  const updateCartQty = (menuItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.menuItemId === menuItemId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cartSubtotal = useMemo(
    () => +cart.reduce((s, it) => s + it.unitPrice * it.qty, 0).toFixed(2),
    [cart]
  );
  const cartTax = settings.taxEnabled ? +(cartSubtotal * (settings.taxRate / 100)).toFixed(2) : 0;
  const cartGrand = +(cartSubtotal + cartTax).toFixed(2);

  const handleSendRound = () => {
    if (cart.length === 0) {
      pushToast('Add items to cart first.', 'warning');
      return;
    }
    placeOrder({
      tableId: selectedTableId || undefined,
      orderType: selectedTableId ? 'dine-in' : 'takeaway',
      items: cart,
      source: 'POS',
    });
    setCart([]);
  };

  // Items that will be billed if clicking Settle
  const billableItems = useMemo<OrderItem[]>(() => {
    if (selectedTableId && runningSummary.items.length > 0) {
      const merged = new Map<string, OrderItem>();
      for (const r of runningSummary.items) {
        const ex = merged.get(r.menuItemId);
        if (ex) ex.qty += r.qty;
        else merged.set(r.menuItemId, { ...r });
      }
      for (const c of cart) {
        const ex = merged.get(c.menuItemId);
        if (ex) ex.qty += c.qty;
        else merged.set(c.menuItemId, { ...c });
      }
      return Array.from(merged.values());
    }
    return cart;
  }, [selectedTableId, runningSummary.items, cart]);

  const billableSubtotal = useMemo(
    () => +billableItems.reduce((s, it) => s + it.unitPrice * it.qty, 0).toFixed(2),
    [billableItems]
  );
  const discountVal = Math.max(0, parseFloat(discountInput) || 0);
  const taxable = Math.max(0, billableSubtotal - discountVal);
  const billableTax = settings.taxEnabled ? +(taxable * (settings.taxRate / 100)).toFixed(2) : 0;
  const billableGrand = +(taxable + billableTax).toFixed(2);

  const openSettle = () => {
    if (billableItems.length === 0) {
      pushToast('No items to settle.', 'warning');
      return;
    }
    setDiscountInput('0');
    setPayMethod('UPI');
    setUpiAmt(billableGrand.toFixed(2));
    setCashAmt('0');
    setCardAmt('0');
    setSettleOpen(true);
  };

  const handleConfirmSettle = async () => {
    const inv = await settleBill({
      tableId: selectedTableId || undefined,
      tableCode: selectedTable?.code,
      orderType: selectedTableId ? 'dine-in' : 'takeaway',
      items: billableItems,
      customerName: customerName || (selectedTable ? `${selectedTable.code} Guest` : 'Walk-in Guest'),
      customerPhone,
      discountAmount: discountVal,
      paymentMethod: payMethod,
      cashAmount: payMethod === 'Split' ? parseFloat(cashAmt) || 0 : payMethod === 'Cash' ? billableGrand : 0,
      upiAmount: payMethod === 'Split' ? parseFloat(upiAmt) || 0 : payMethod === 'UPI' ? billableGrand : 0,
      cardAmount: payMethod === 'Split' ? parseFloat(cardAmt) || 0 : payMethod === 'Card' ? billableGrand : 0,
    });
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setSettleOpen(false);
    setSettledInvoice(inv);
  };

  const handleBrowserThermalFallback = (inv: Invoice) => {
    const win = window.open('', '_blank', 'width=360,height=560');
    if (!win) return;
    const rows = inv.items
      .map(
        (it) =>
          `<tr><td>${it.name}</td><td style="text-align:center">${it.qty}</td><td style="text-align:right">${(
            it.unitPrice * it.qty
          ).toFixed(2)}</td></tr>`
      )
      .join('');
    win.document.write(`<!doctype html><html><body style="font-family:monospace;width:72mm;margin:auto;padding:8px">
      <h3 style="text-align:center;margin:0">${settings.name.toUpperCase()}</h3>
      <div style="text-align:center;font-size:11px">Inv #${inv.invoiceNumber} &bull; ${inv.tableCode}</div>
      <hr/><table style="width:100%;font-size:12px">${rows}</table><hr/>
      <div style="display:flex;justify-content:space-between;font-weight:bold"><span>TOTAL</span><span>${settings.currencySymbol}${inv.grandTotal.toFixed(2)}</span></div>
      <p style="text-align:center;font-size:11px">${settings.footerNote}</p></body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 300);
  };

  return (
    <div className="p-3 sm:p-5 max-w-[1680px] mx-auto space-y-4">
      {/* Top POS Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 border-l-4 border-l-blue-600 p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-bold text-base text-slate-900">Counter POS Terminal</h1>
            <p className="text-[11px] text-slate-400">
              Zero-reload switching &bull; Bluetooth Cat Printer stays connected
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPrinterModalOpen(true)}
          className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
            printerSnapshot.connected
              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
              : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Bluetooth className="w-3.5 h-3.5" />
          <span>
            {printerSnapshot.connected
              ? `Connected: ${printerSnapshot.deviceName}`
              : 'Connect Bluetooth Printer'}
          </span>
        </button>
      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left 8 Cols: Tables Bar & Menu Grid */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {/* Zero-Reload Table Strip */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              Tables &amp; Walk-In (Instant Zero-Reload Switch)
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedTableId(null)}
                className={`shrink-0 min-w-[96px] text-left px-3 py-2 rounded-xl border cursor-pointer transition ${
                  selectedTableId === null
                    ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-blue-50'
                }`}
              >
                <div className="font-display font-bold text-sm">Walk-In</div>
                <div
                  className={`text-[11px] ${
                    selectedTableId === null ? 'text-blue-100' : 'text-slate-500'
                  }`}
                >
                  Takeaway
                </div>
              </button>

              {tables.map((t) => {
                const isSel = selectedTableId === t.id;
                const isOcc = t.status !== 'available';
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTableId(t.id)}
                    className={`shrink-0 min-w-[96px] text-left px-3 py-2 rounded-xl border cursor-pointer transition ${
                      isSel
                        ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                        : isOcc
                        ? 'bg-amber-50 border-amber-300 text-slate-900'
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-blue-50'
                    }`}
                  >
                    <div className="font-display font-bold text-sm">{t.code}</div>
                    <div
                      className={`text-[11px] flex items-center gap-1 font-medium ${
                        isSel ? 'text-blue-100' : isOcc ? 'text-amber-700' : 'text-emerald-600'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSel ? 'bg-white' : isOcc ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                      />
                      <span>{isOcc ? 'Occupied' : 'Available'}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Menu Search & Dish Cards */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-7 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search menu items..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-5">
                <select
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium focus:bg-white focus:outline-none"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 max-h-[540px] overflow-y-auto pr-1">
              {filteredMenu.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addToCart(item)}
                  className="text-left rounded-xl border border-slate-200 hover:border-blue-400 bg-white hover:bg-blue-50/30 p-3 flex flex-col justify-between cursor-pointer transition group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span
                        className={`text-[10px] font-bold flex items-center gap-1 ${
                          item.isVeg ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                        />
                        {item.isVeg ? 'Veg' : 'Non-Veg'}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                        {item.station}
                      </span>
                    </div>
                    <div className="font-display font-bold text-slate-900 text-xs sm:text-sm leading-snug mb-2">
                      {item.name}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 w-full">
                    <span className="font-display font-bold text-blue-600 text-sm tabular-nums">
                      {settings.currencySymbol}
                      {item.price.toFixed(0)}
                    </span>
                    <span className="w-6 h-6 rounded-lg bg-blue-50 group-hover:bg-blue-600 text-blue-600 group-hover:text-white flex items-center justify-center transition">
                      <Plus className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Cart & Running Table Panel */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 lg:sticky lg:top-4 shadow-2xs">
          {/* Header */}
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                {selectedTable ? `Table ${selectedTable.code}` : 'Walk-In / Takeaway'}
              </h2>
              <p className="text-xs text-slate-400">
                {selectedTable ? `${selectedTable.name} (${selectedTable.seats} seats)` : 'Counter Quick Order'}
              </p>
            </div>
            {selectedTable && selectedTable.status !== 'available' && (
              <button
                type="button"
                onClick={() => unoccupyTable(selectedTable.id)}
                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Unoccupy
              </button>
            )}
          </div>

          {/* Running Table KOT Items (Editable) */}
          {selectedTable && runningSummary.items.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                <span>Active Table KOTs</span>
                <span className="tabular-nums">
                  {settings.currencySymbol}
                  {runningSummary.grandTotal.toFixed(2)}
                </span>
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {runningSummary.items.map((bi) => (
                  <div
                    key={`${bi.orderId}-${bi.id}`}
                    className="flex items-center justify-between text-xs bg-white px-2 py-1.5 rounded-lg border border-amber-200/70"
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <div className="font-semibold text-slate-900 truncate">{bi.name}</div>
                      <div className="text-[10px] text-slate-400">#{bi.orderNumber}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateOrderItemQty(bi.orderId, bi.id, bi.qty - 1)}
                        className="w-5 h-5 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center font-bold">{bi.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateOrderItemQty(bi.orderId, bi.id, bi.qty + 1)}
                        className="w-5 h-5 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeOrderItem(bi.orderId, bi.id)}
                        className="w-5 h-5 rounded bg-rose-50 text-rose-600 flex items-center justify-center ml-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New Round Cart */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 min-h-[160px] max-h-56 overflow-y-auto space-y-2">
            {cart.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Tap dishes on the left to add items
              </div>
            ) : (
              cart.map((it) => (
                <div
                  key={it.id}
                  className="flex items-center justify-between gap-2 bg-white px-2.5 py-2 rounded-xl border border-slate-200"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-slate-900 truncate">{it.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {settings.currencySymbol}
                      {it.unitPrice.toFixed(2)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateCartQty(it.menuItemId, -1)}
                      className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold min-w-[18px] text-center">{it.qty}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(it.menuItemId, 1)}
                      className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold text-slate-900 min-w-[46px] text-right tabular-nums">
                      {settings.currencySymbol}
                      {(it.unitPrice * it.qty).toFixed(0)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Totals Box */}
          <div className="rounded-xl bg-slate-900 text-white p-3.5 space-y-1.5 text-xs tabular-nums">
            <div className="flex justify-between text-slate-400">
              <span>Cart Subtotal</span>
              <span>
                {settings.currencySymbol}
                {cartSubtotal.toFixed(2)}
              </span>
            </div>
            {settings.taxEnabled && (
              <div className="flex justify-between text-slate-400">
                <span>GST ({settings.taxRate}%)</span>
                <span>
                  {settings.currencySymbol}
                  {cartTax.toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-slate-800 font-display font-bold text-base">
              <span>Cart Total</span>
              <span className="text-amber-400">
                {settings.currencySymbol}
                {cartGrand.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleSendRound}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition"
            >
              <Send className="w-4 h-4" />
              <span>Send Round to Kitchen</span>
            </button>

            {billableItems.length > 0 && (
              <button
                type="button"
                onClick={openSettle}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  Settle &amp; Print ({settings.currencySymbol}
                  {billableGrand.toFixed(2)})
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Settle Modal */}
      {settleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900">
                Settle Bill &bull; {selectedTable ? selectedTable.code : 'Walk-In'}
              </h3>
              <button
                type="button"
                onClick={() => setSettleOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <div className="text-xs text-slate-500">Total Payable</div>
                <div className="font-display font-extrabold text-3xl text-emerald-600 tabular-nums">
                  {settings.currencySymbol}
                  {billableGrand.toFixed(2)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Guest Name"
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Phone (WhatsApp)"
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Discount ({settings.currencySymbol})
                </label>
                <input
                  type="number"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  min={0}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Payment Method
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['UPI', 'Cash', 'Card', 'Split'] as PaymentMethod[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPayMethod(mode)}
                      className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        payMethod === mode
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {payMethod === 'Split' && (
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    value={cashAmt}
                    onChange={(e) => setCashAmt(e.target.value)}
                    placeholder="Cash"
                    className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    value={upiAmt}
                    onChange={(e) => setUpiAmt(e.target.value)}
                    placeholder="UPI"
                    className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    value={cardAmt}
                    onChange={(e) => setCardAmt(e.target.value)}
                    placeholder="Card"
                    className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center justify-between">
                <span>
                  {printerSnapshot.connected
                    ? `Auto-Print ON -> ${printerSnapshot.deviceName}`
                    : 'BT Printer not connected (Digital receipt mode)'}
                </span>
                {!printerSnapshot.connected && (
                  <button
                    type="button"
                    onClick={() => setPrinterModalOpen(true)}
                    className="font-bold text-blue-700 underline cursor-pointer"
                  >
                    Pair
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleConfirmSettle}
                className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
              >
                {printerSnapshot.connected && btPrinterEngine.autoPrintBill
                  ? 'Settle & Auto-Print Receipt'
                  : 'Confirm Payment & Generate Bill'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settlement Success Modal */}
      {settledInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="bg-emerald-50 px-5 py-4 border-b border-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                <div>
                  <h3 className="font-display font-bold text-emerald-950 text-sm">
                    Bill Settled Successfully
                  </h3>
                  <div className="text-xs text-emerald-700">#{settledInvoice.invoiceNumber}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettledInvoice(null)}
                className="w-8 h-8 rounded-full bg-white text-slate-500 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 text-center space-y-4">
              <div>
                <div className="text-xs text-slate-500 uppercase font-semibold">Amount Paid</div>
                <div className="font-display font-extrabold text-3xl text-slate-900 tabular-nums">
                  {settings.currencySymbol}
                  {settledInvoice.grandTotal.toFixed(2)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => printInvoiceDirect(settledInvoice)}
                  className="py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Bluetooth className="w-3.5 h-3.5" /> Bluetooth Print
                </button>
                <button
                  type="button"
                  onClick={() => handleBrowserThermalFallback(settledInvoice)}
                  className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> System Print
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Link
                  to={`/invoice/${settledInvoice.invoiceNumber}`}
                  className="py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" /> Digital Web Bill
                </Link>
                <button
                  type="button"
                  onClick={() => setSettledInvoice(null)}
                  className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  Next Table Order &rarr;
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
