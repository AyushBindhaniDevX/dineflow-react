import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bell,
  Flame,
  Gamepad2,
  GlassWater,
  Minus,
  Plus,
  Receipt,
  ShoppingCart,
  Sparkles,
  X,
} from 'lucide-react';
import { useDineFlow } from '../store/DineFlowContext';
import type { MenuItem, OrderItem } from '../types/dineflow';

export const CustomerQrPage: React.FC = () => {
  const { tableId = 'T-01' } = useParams();
  const {
    categories,
    menuItems,
    tables,
    orders,
    settings,
    placeOrder,
    createWaiterRequest,
    pushToast,
    toasts,
    dismissToast,
  } = useDineFlow();

  const table = tables.find((t) => t.id === tableId || t.code === tableId);
  const tableCode = table?.code || tableId;

  const [vegOnly, setVegOnly] = useState(false);
  const [selectedCat, setSelectedCat] = useState('all');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [notes, setNotes] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [gamesModalOpen, setGamesModalOpen] = useState(false);
  const [tic, setTic] = useState<(string | null)[]>(Array(9).fill(null));

  const tableOrders = useMemo(
    () => orders.filter((o) => (o.tableId === tableId || o.tableCode === tableCode) && !(o as { billed?: boolean }).billed),
    [orders, tableId, tableCode]
  );

  const filtered = useMemo(() => {
    return menuItems.filter((m) => {
      if (!m.isAvailable) return false;
      if (vegOnly && !m.isVeg) return false;
      if (selectedCat !== 'all' && m.categoryId !== selectedCat) return false;
      return true;
    });
  }, [menuItems, vegOnly, selectedCat]);

  const addItem = (item: MenuItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.menuItemId === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          id: `qi-${Date.now()}-${item.id}`,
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

  const updateQty = (menuItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.menuItemId === menuItemId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cartQty = cart.reduce((s, c) => s + c.qty, 0);
  const cartTotal = cart.reduce((s, c) => s + c.unitPrice * c.qty, 0);

  const submitQrOrder = () => {
    if (cart.length === 0) return;
    placeOrder({
      tableId: table?.id || tableId,
      orderType: 'dine-in',
      items: cart,
      source: 'QR',
      notes: notes.trim() || undefined,
    });
    setCart([]);
    setNotes('');
    setCartOpen(false);
    if (settings.gamesEnabled) {
      setTimeout(() => setGamesModalOpen(true), 350);
    }
  };

  const handleTic = (idx: number) => {
    if (tic[idx]) return;
    const next = [...tic];
    next[idx] = 'X';
    const empty = next.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
    if (empty.length > 0) {
      next[empty[Math.floor(Math.random() * empty.length)]] = 'O';
    }
    setTic(next);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* Sticky Brand Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-display font-extrabold text-base text-slate-900">{settings.name}</h1>
            <div className="text-xs font-semibold text-blue-600">Table {tableCode} &bull; Digital Menu</div>
          </div>
          <Link
            to="/pos"
            className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            Staff POS &rarr;
          </Link>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-4 space-y-4">
        {/* Promo Banner */}
        {settings.specialHoursEnabled && (
          <div
            className="rounded-2xl p-4 text-white shadow-sm"
            style={{ backgroundColor: settings.brandColor }}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider opacity-90">
              <Sparkles className="w-3.5 h-3.5" /> {settings.specialHoursTitle} ({settings.specialHoursDiscount}% Off)
            </div>
            <p className="text-xs opacity-90 mt-1">{settings.specialHoursNote}</p>
          </div>
        )}

        {/* Quick Service Bar */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              createWaiterRequest(tableCode, 'Call Waiter');
              pushToast(`Waiter paged to Table ${tableCode}!`, 'success');
            }}
            className="py-2.5 px-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-50"
          >
            <Bell className="w-3.5 h-3.5 text-amber-500" /> Call Waiter
          </button>
          <button
            type="button"
            onClick={() => {
              createWaiterRequest(tableCode, 'Water Refill');
              pushToast(`Water requested for Table ${tableCode}!`, 'info');
            }}
            className="py-2.5 px-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-50"
          >
            <GlassWater className="w-3.5 h-3.5 text-cyan-500" /> Water
          </button>
          <button
            type="button"
            onClick={() => {
              createWaiterRequest(tableCode, 'Bring Bill');
              pushToast(`Bill requested for Table ${tableCode}!`, 'success');
            }}
            className="py-2.5 px-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-50"
          >
            <Receipt className="w-3.5 h-3.5 text-emerald-600" /> Get Bill
          </button>
        </div>

        {/* Active Order Tracker + Wait-Time Arcade Trigger */}
        {tableOrders.length > 0 && (
          <div className="rounded-2xl bg-slate-900 text-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <Flame className="w-4 h-4" /> Kitchen Live Tracker
              </div>
              {settings.gamesEnabled && (
                <button
                  type="button"
                  onClick={() => setGamesModalOpen(true)}
                  className="px-3 py-1 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  <Gamepad2 className="w-3.5 h-3.5" /> Play Table Game
                </button>
              )}
            </div>
            {tableOrders.map((ord) => (
              <div
                key={ord.id}
                className="flex items-center justify-between text-xs bg-white/10 px-3 py-2 rounded-xl"
              >
                <span>
                  #{ord.orderNumber} ({ord.items.reduce((s, i) => s + i.qty, 0)} items)
                </span>
                <span className="px-2 py-0.5 rounded-full bg-blue-500 text-white font-bold text-[10px]">
                  {ord.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5 overflow-x-auto pb-1 flex-1">
            <button
              type="button"
              onClick={() => setSelectedCat('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
                selectedCat === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
                  selectedCat === c.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            className={`px-2.5 py-1.5 rounded-full text-xs font-bold border shrink-0 cursor-pointer ${
              vegOnly ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            Veg Only
          </button>
        </div>

        {/* Dishes */}
        <div className="space-y-3">
          {filtered.map((item) => {
            const inCart = cart.find((c) => c.menuItemId === item.id);
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span
                      className={`w-2 h-2 rounded-full ${item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'}`}
                    />
                    <span className="font-display font-bold text-sm text-slate-900">{item.name}</span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2">{item.description}</p>
                  <div className="font-bold text-sm text-slate-900 mt-1.5">
                    {settings.currencySymbol}
                    {item.price}
                  </div>
                </div>

                {inCart ? (
                  <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 px-2 py-1.5 rounded-xl shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      className="w-6 h-6 rounded-lg bg-white flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-extrabold text-blue-700 min-w-[16px] text-center">
                      {inCart.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      className="w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => addItem(item)}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold shrink-0 cursor-pointer transition"
                  >
                    + Add
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Cart Bar */}
      {cartQty > 0 && (
        <div className="fixed bottom-4 left-4 right-4 max-w-xl mx-auto z-40">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full py-3.5 px-5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white shadow-xl flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingCart className="w-5 h-5" />
              <span className="font-bold text-sm">
                {cartQty} Item{cartQty > 1 ? 's' : ''} &bull; {settings.currencySymbol}
                {cartTotal.toFixed(0)}
              </span>
            </div>
            <span className="font-bold text-sm">Review &amp; Order &rarr;</span>
          </button>
        </div>
      )}

      {/* Review Order Sheet */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60">
          <div className="bg-white rounded-t-3xl w-full max-w-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-display font-bold text-base">Your Table {tableCode} Order</h3>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-2">
              {cart.map((it) => (
                <div key={it.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
                  <span className="font-bold text-slate-900">
                    {it.qty}x {it.name}
                  </span>
                  <span className="font-bold">
                    {settings.currencySymbol}
                    {(it.unitPrice * it.qty).toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Special kitchen instructions (e.g. less spicy)..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs"
            />
            <button
              type="button"
              onClick={submitQrOrder}
              className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
            >
              Send Order to Kitchen ({settings.currencySymbol}
              {cartTotal.toFixed(0)})
            </button>
          </div>
        </div>
      )}

      {/* Wait-Time Arcade Modal */}
      {gamesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="bg-slate-900 text-white rounded-3xl w-full max-w-sm p-6 border border-white/15 space-y-4 text-center">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-base flex items-center gap-2 text-amber-400">
                <Gamepad2 className="w-5 h-5" /> While You Wait Arcade
              </span>
              <button
                type="button"
                onClick={() => setGamesModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Your food is firing in the kitchen! Challenge TableBot while you wait.
            </p>
            <div className="grid grid-cols-3 gap-2 max-w-[210px] mx-auto">
              {tic.map((cell, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleTic(i)}
                  className="aspect-square rounded-2xl bg-white/10 hover:bg-white/15 font-display font-extrabold text-2xl flex items-center justify-center cursor-pointer"
                >
                  <span className={cell === 'X' ? 'text-cyan-400' : 'text-rose-400'}>{cell}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTic(Array(9).fill(null))}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
            >
              Restart Board
            </button>
          </div>
        </div>
      )}

      {/* Toasts on QR view */}
      {toasts.length > 0 && (
        <div className="fixed top-16 right-4 z-50 space-y-2 max-w-xs">
          {toasts.map((t) => (
            <div
              key={t.id}
              onClick={() => dismissToast(t.id)}
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg cursor-pointer"
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
