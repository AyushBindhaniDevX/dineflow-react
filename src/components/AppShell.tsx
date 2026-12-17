import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Bell,
  Bluetooth,
  Boxes,
  Calculator,
  Flame,
  LayoutDashboard,
  Menu,
  QrCode,
  Receipt,
  Settings,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useDineFlow } from '../store/DineFlowContext';
import { BluetoothPrinterModal } from './BluetoothPrinterModal';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pos', label: 'POS Billing', icon: Calculator },
  { to: '/kitchen', label: 'Kitchen KDS', icon: Flame },
  { to: '/waiter', label: 'Waiter Floor', icon: Bell },
  { to: '/tables', label: 'Tables & QR', icon: QrCode },
  { to: '/invoices', label: 'Bills & Invoices', icon: Receipt },
  { to: '/menu', label: 'Menu Catalog', icon: UtensilsCrossed },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/settings', label: 'Settings & Brand', icon: Settings },
];

export const AppShell: React.FC = () => {
  const {
    settings,
    orders,
    waiterRequests,
    printerSnapshot,
    setPrinterModalOpen,
    toasts,
    dismissToast,
  } = useDineFlow();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeKitchenCount = orders.filter(
    (o) => o.status === 'Pending' || o.status === 'Preparing'
  ).length;
  const pendingWaiterCount = waiterRequests.filter((r) => r.status === 'pending').length;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 bg-white border-r border-slate-200 sticky top-0 h-screen shrink-0 no-print">
        <Link
          to="/"
          className="px-4 py-4 border-b border-slate-200 flex items-center gap-2.5 text-decoration-none"
        >
          <span
            className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold shadow-xs shrink-0"
            style={{ backgroundColor: settings.brandColor }}
          >
            <UtensilsCrossed className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-slate-900 truncate">
              {settings.name}
            </div>
            <div className="text-[11px] text-slate-400">DineFlow Cloud POS</div>
          </div>
        </Link>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const badge =
              item.to === '/kitchen'
                ? activeKitchenCount
                : item.to === '/waiter'
                ? pendingWaiterCount
                : 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {badge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                    {badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Persistent Hardware Bluetooth Control inside Sidebar */}
        <div className="p-3 border-t border-slate-200 space-y-2">
          <button
            type="button"
            onClick={() => setPrinterModalOpen(true)}
            className={`w-full px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer transition ${
              printerSnapshot.connected
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span className="flex items-center gap-2 truncate">
              <Bluetooth className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {printerSnapshot.connected ? printerSnapshot.deviceName : 'Connect BT Printer'}
              </span>
            </span>
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                printerSnapshot.connected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
              }`}
            />
          </button>
          <div className="text-[10px] text-center text-slate-400">
            Zero-reload SPA &bull; BT stays connected
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden bg-white border-b border-slate-200 px-3 py-2.5 flex items-center justify-between sticky top-0 z-30 no-print">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="font-display font-bold text-sm text-slate-900 truncate max-w-[155px]">
              {settings.name}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPrinterModalOpen(true)}
            className={`px-2.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border ${
              printerSnapshot.connected
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-slate-100 border-slate-300 text-slate-600'
            }`}
          >
            <Bluetooth className="w-3.5 h-3.5" />
            <span className="truncate max-w-[95px]">
              {printerSnapshot.connected ? printerSnapshot.deviceName : 'BT Printer'}
            </span>
          </button>
        </header>

        {/* Page View */}
        <main className="flex-1 min-w-0 pb-16 lg:pb-0">
          <Outlet />
        </main>

        {/* Mobile Bottom Tab Bar */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 grid grid-cols-5 z-30 py-1.5 no-print">
          {[
            { to: '/pos', label: 'POS', icon: Calculator },
            { to: '/kitchen', label: 'KDS', icon: Flame },
            { to: '/waiter', label: 'Waiter', icon: Bell },
            { to: '/invoices', label: 'Bills', icon: Receipt },
            { to: '/dashboard', label: 'More', icon: LayoutDashboard },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
                    isActive ? 'text-blue-600' : 'text-slate-500'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-64 bg-white h-full p-4 flex flex-col z-10 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
              <span className="font-display font-bold text-slate-900">{settings.name}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1 flex-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                        isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-20 lg:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none no-print">
          {toasts.map((t) => (
            <div
              key={t.id}
              onClick={() => dismissToast(t.id)}
              className={`pointer-events-auto cursor-pointer px-4 py-3 rounded-2xl shadow-lg text-xs font-semibold text-white flex items-center justify-between gap-2 ${
                t.tone === 'success'
                  ? 'bg-emerald-600'
                  : t.tone === 'danger'
                  ? 'bg-rose-600'
                  : t.tone === 'warning'
                  ? 'bg-amber-600'
                  : 'bg-slate-900'
              }`}
            >
              <span>{t.message}</span>
              <X className="w-3.5 h-3.5 shrink-0 opacity-75" />
            </div>
          ))}
        </div>
      )}

      <BluetoothPrinterModal />
    </div>
  );
};
