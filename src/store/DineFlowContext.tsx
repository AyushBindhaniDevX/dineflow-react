import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  INITIAL_CATEGORIES,
  INITIAL_INVENTORY,
  INITIAL_MENU_ITEMS,
  INITIAL_TABLES,
} from '../data/seedData';
import { btPrinterEngine, type PrinterStatusSnapshot } from '../services/bluetoothPrinter';
import { playKitchenBellChime } from '../services/sound';
import type {
  Category,
  DiningTable,
  InventoryIngredient,
  Invoice,
  KitchenOrder,
  KitchenStatus,
  MenuItem,
  OrderItem,
  OrderType,
  PaymentMethod,
  RestaurantSettings,
  WaiterCallRequest,
} from '../types/dineflow';

const KEYS = {
  CATEGORIES: 'df_react_categories',
  MENU: 'df_react_menu',
  TABLES: 'df_react_tables',
  ORDERS: 'df_react_orders',
  INVOICES: 'df_react_invoices',
  INVENTORY: 'df_react_inventory',
  REQUESTS: 'df_react_requests',
  SETTINGS: 'df_react_settings',
  COUNTER: 'df_react_counters',
};

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export interface ToastItem {
  id: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
  message: string;
}

interface SettleParams {
  tableId?: string;
  tableCode?: string;
  orderType: OrderType;
  items: OrderItem[];
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  discountAmount: number;
  paymentMethod: PaymentMethod;
  cashAmount?: number;
  upiAmount?: number;
  cardAmount?: number;
}

interface DineFlowContextValue {
  categories: Category[];
  menuItems: MenuItem[];
  tables: DiningTable[];
  orders: KitchenOrder[];
  invoices: Invoice[];
  inventory: InventoryIngredient[];
  waiterRequests: WaiterCallRequest[];
  settings: RestaurantSettings;
  printerSnapshot: PrinterStatusSnapshot;
  printerModalOpen: boolean;
  setPrinterModalOpen: (open: boolean) => void;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;

  // Orders & Floor
  placeOrder: (params: {
    tableId?: string;
    orderType: OrderType;
    items: OrderItem[];
    source: 'POS' | 'QR' | 'Waiter';
    notes?: string;
  }) => KitchenOrder;
  updateOrderStatus: (orderId: string, status: KitchenStatus) => void;
  updateOrderItemQty: (orderId: string, itemId: string, qty: number) => void;
  removeOrderItem: (orderId: string, itemId: string) => void;
  getTableRunningSummary: (tableId: string) => {
    items: (OrderItem & { orderId: string; orderNumber: string })[];
    subtotal: number;
    taxAmount: number;
    grandTotal: number;
    ordersCount: number;
  };
  unoccupyTable: (tableId: string) => void;
  settleBill: (params: SettleParams) => Promise<Invoice>;

  // Waiter requests
  createWaiterRequest: (tableId: string, type: WaiterCallRequest['type'], note?: string) => void;
  resolveWaiterRequest: (id: string) => void;

  // Management CRUD
  addCategory: (name: string) => void;
  deleteCategory: (id: string) => void;
  addMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  updateMenuItem: (id: string, patch: Partial<MenuItem>) => void;
  deleteMenuItem: (id: string) => void;
  addTable: (code: string, name: string, seats: number, area: DiningTable['area']) => void;
  deleteTable: (id: string) => void;
  adjustInventory: (id: string, delta: number) => void;
  addInventoryItem: (item: Omit<InventoryIngredient, 'id' | 'updatedAt'>) => void;
  updateSettings: (patch: Partial<RestaurantSettings>) => void;
  resetAllDemoData: () => void;
  printInvoiceDirect: (inv: Invoice) => Promise<boolean>;
}

const DineFlowContext = createContext<DineFlowContextValue | undefined>(undefined);

const syncChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('dineflow_react_sync') : null;

export const DineFlowProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [categories, setCategories] = useState<Category[]>(() => readLS(KEYS.CATEGORIES, INITIAL_CATEGORIES));
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => readLS(KEYS.MENU, INITIAL_MENU_ITEMS));
  const [tables, setTables] = useState<DiningTable[]>(() => readLS(KEYS.TABLES, INITIAL_TABLES));
  const [orders, setOrders] = useState<KitchenOrder[]>(() => readLS(KEYS.ORDERS, []));
  const [invoices, setInvoices] = useState<Invoice[]>(() => readLS(KEYS.INVOICES, []));
  const [inventory, setInventory] = useState<InventoryIngredient[]>(() => readLS(KEYS.INVENTORY, INITIAL_INVENTORY));
  const [waiterRequests, setWaiterRequests] = useState<WaiterCallRequest[]>(() => readLS(KEYS.REQUESTS, []));
  const [settings, setSettings] = useState<RestaurantSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readLS(KEYS.SETTINGS, {}),
  }));
  const [counters, setCounters] = useState<{ ord: number; inv: number }>(() =>
    readLS(KEYS.COUNTER, { ord: 100, inv: 1000 })
  );

  const [printerSnapshot, setPrinterSnapshot] = useState<PrinterStatusSnapshot>(btPrinterEngine.getSnapshot());
  const [printerModalOpen, setPrinterModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, tone, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    return btPrinterEngine.subscribe(setPrinterSnapshot);
  }, []);

  const persistAndBroadcast = useCallback((key: string, val: unknown) => {
    localStorage.setItem(key, JSON.stringify(val));
    syncChannel?.postMessage({ key });
  }, []);

  // Live Cross-Tab Sync Listener (QR Customer Order Tab <-> POS / KDS / Waiter Tabs!)
  useEffect(() => {
    const reloadFromStorage = (changedKey?: string | null) => {
      if (!changedKey || changedKey === KEYS.CATEGORIES) setCategories(readLS(KEYS.CATEGORIES, INITIAL_CATEGORIES));
      if (!changedKey || changedKey === KEYS.MENU) setMenuItems(readLS(KEYS.MENU, INITIAL_MENU_ITEMS));
      if (!changedKey || changedKey === KEYS.TABLES) setTables(readLS(KEYS.TABLES, INITIAL_TABLES));
      if (!changedKey || changedKey === KEYS.ORDERS) {
        const nextOrders = readLS<KitchenOrder[]>(KEYS.ORDERS, []);
        setOrders(nextOrders);
      }
      if (!changedKey || changedKey === KEYS.INVOICES) setInvoices(readLS(KEYS.INVOICES, []));
      if (!changedKey || changedKey === KEYS.INVENTORY) setInventory(readLS(KEYS.INVENTORY, INITIAL_INVENTORY));
      if (!changedKey || changedKey === KEYS.REQUESTS) setWaiterRequests(readLS(KEYS.REQUESTS, []));
      if (!changedKey || changedKey === KEYS.SETTINGS) {
        setSettings({ ...DEFAULT_SETTINGS, ...readLS(KEYS.SETTINGS, {}) });
      }
      if (!changedKey || changedKey === KEYS.COUNTER) setCounters(readLS(KEYS.COUNTER, { ord: 100, inv: 1000 }));
    };

    const onStorage = (e: StorageEvent) => reloadFromStorage(e.key);
    const onChannel = (e: MessageEvent) => reloadFromStorage(e.data?.key);

    window.addEventListener('storage', onStorage);
    syncChannel?.addEventListener('message', onChannel);
    return () => {
      window.removeEventListener('storage', onStorage);
      syncChannel?.removeEventListener('message', onChannel);
    };
  }, []);

  const placeOrder = useCallback(
    ({
      tableId,
      orderType,
      items,
      source,
      notes,
    }: {
      tableId?: string;
      orderType: OrderType;
      items: OrderItem[];
      source: 'POS' | 'QR' | 'Waiter';
      notes?: string;
    }): KitchenOrder => {
      const nextOrd = counters.ord + 1;
      const nextCounters = { ...counters, ord: nextOrd };
      setCounters(nextCounters);
      persistAndBroadcast(KEYS.COUNTER, nextCounters);

      const tbl = tableId ? tables.find((t) => t.id === tableId) : undefined;
      const now = new Date().toISOString();

      const newOrder: KitchenOrder = {
        id: `ord-${Date.now()}`,
        orderNumber: `ORD-${nextOrd}`,
        tableId: tbl?.id,
        tableCode: orderType === 'takeaway' ? 'Takeaway' : tbl?.code || tableId || 'Table',
        orderType,
        items: items.map((it) => ({ ...it })),
        status: source === 'QR' ? 'Pending' : 'Preparing',
        source,
        notes,
        createdAt: now,
        updatedAt: now,
      };

      const nextOrders = [newOrder, ...orders];
      setOrders(nextOrders);
      persistAndBroadcast(KEYS.ORDERS, nextOrders);

      if (orderType === 'dine-in' && tbl) {
        const nextTables = tables.map((t) =>
          t.id === tbl.id ? { ...t, status: 'occupied' as const, occupiedAt: t.occupiedAt || now } : t
        );
        setTables(nextTables);
        persistAndBroadcast(KEYS.TABLES, nextTables);
      }

      playKitchenBellChime(settings.soundChimesEnabled);
      pushToast(`Order #${newOrder.orderNumber} sent to Kitchen (${newOrder.tableCode})`, 'success');
      return newOrder;
    },
    [counters, orders, tables, settings.soundChimesEnabled, persistAndBroadcast, pushToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: KitchenStatus) => {
      const nextOrders = orders.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o
      );
      setOrders(nextOrders);
      persistAndBroadcast(KEYS.ORDERS, nextOrders);
      if (status === 'Ready') {
        playKitchenBellChime(settings.soundChimesEnabled);
      }
    },
    [orders, settings.soundChimesEnabled, persistAndBroadcast]
  );

  const updateOrderItemQty = useCallback(
    (orderId: string, itemId: string, qty: number) => {
      const nextOrders = orders
        .map((o) => {
          if (o.id !== orderId) return o;
          const nextItems =
            qty <= 0 ? o.items.filter((i) => i.id !== itemId) : o.items.map((i) => (i.id === itemId ? { ...i, qty } : i));
          return { ...o, items: nextItems, updatedAt: new Date().toISOString() };
        })
        .filter((o) => o.items.length > 0);
      setOrders(nextOrders);
      persistAndBroadcast(KEYS.ORDERS, nextOrders);
    },
    [orders, persistAndBroadcast]
  );

  const removeOrderItem = useCallback(
    (orderId: string, itemId: string) => {
      updateOrderItemQty(orderId, itemId, 0);
      pushToast('Removed item from running table ticket', 'info');
    },
    [updateOrderItemQty, pushToast]
  );

  const getTableRunningSummary = useCallback(
    (tableId: string) => {
      const tbl = tables.find((t) => t.id === tableId);
      if (!tbl || tbl.status === 'available') {
        return { items: [], subtotal: 0, taxAmount: 0, grandTotal: 0, ordersCount: 0 };
      }

      const activeOrders = orders.filter((o) => o.tableId === tableId && o.orderType === 'dine-in');
      // Only include unbilled orders of current session (after occupiedAt or all since last settle clears them)
      const items: (OrderItem & { orderId: string; orderNumber: string })[] = [];
      let subtotal = 0;

      for (const ord of activeOrders) {
        if (ord.status === 'Served' && tbl.occupiedAt && ord.updatedAt < tbl.occupiedAt) continue;
        // Include all active session orders (settle archives tableId tag via billed flag or clears active status)
        if ((ord as KitchenOrder & { billed?: boolean }).billed) continue;
        for (const it of ord.items) {
          subtotal += it.unitPrice * it.qty;
          items.push({ ...it, orderId: ord.id, orderNumber: ord.orderNumber });
        }
      }

      subtotal = +subtotal.toFixed(2);
      const taxAmount = settings.taxEnabled ? +(subtotal * (settings.taxRate / 100)).toFixed(2) : 0;
      const grandTotal = +(subtotal + taxAmount).toFixed(2);

      return { items, subtotal, taxAmount, grandTotal, ordersCount: activeOrders.length };
    },
    [tables, orders, settings.taxEnabled, settings.taxRate]
  );

  const unoccupyTable = useCallback(
    (tableId: string) => {
      const nextOrders = orders.map((o) =>
        o.tableId === tableId ? { ...o, status: 'Served' as const, billed: true } : o
      );
      setOrders(nextOrders);
      persistAndBroadcast(KEYS.ORDERS, nextOrders);

      const nextTables = tables.map((t) =>
        t.id === tableId ? { ...t, status: 'available' as const, occupiedAt: undefined } : t
      );
      setTables(nextTables);
      persistAndBroadcast(KEYS.TABLES, nextTables);
      pushToast(`Table ${tableId} unoccupied and marked Available`, 'info');
    },
    [orders, tables, persistAndBroadcast, pushToast]
  );

  const printInvoiceDirect = useCallback(
    async (inv: Invoice): Promise<boolean> => {
      if (!btPrinterEngine.getSnapshot().connected) {
        setPrinterModalOpen(true);
        pushToast('Connect your Bluetooth printer first to print directly.', 'warning');
        return false;
      }
      try {
        await btPrinterEngine.printInvoice(inv, settings);
        pushToast(`Printed Bill #${inv.invoiceNumber} to ${btPrinterEngine.getSnapshot().deviceName}`, 'success');
        return true;
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Bluetooth print failed';
        pushToast(msg, 'danger');
        return false;
      }
    },
    [settings, pushToast]
  );

  const settleBill = useCallback(
    async (params: SettleParams): Promise<Invoice> => {
      const nextInv = counters.inv + 1;
      const nextCounters = { ...counters, inv: nextInv };
      setCounters(nextCounters);
      persistAndBroadcast(KEYS.COUNTER, nextCounters);

      const subtotal = +params.items.reduce((s, i) => s + i.unitPrice * i.qty, 0).toFixed(2);
      const discountAmount = Math.min(subtotal, Math.max(0, +params.discountAmount.toFixed(2)));
      const taxable = Math.max(0, subtotal - discountAmount);
      const taxRate = settings.taxEnabled ? settings.taxRate : 0;
      const taxAmount = +(taxable * (taxRate / 100)).toFixed(2);
      const grandTotal = +(taxable + taxAmount).toFixed(2);

      const invoice: Invoice = {
        id: `inv-${Date.now()}`,
        invoiceNumber: `DF-${nextInv}`,
        tableId: params.tableId,
        tableCode: params.orderType === 'takeaway' ? 'Takeaway' : params.tableCode || params.tableId || 'T-01',
        orderType: params.orderType,
        customerName: params.customerName.trim() || 'Walk-in Guest',
        customerPhone: params.customerPhone?.trim() || undefined,
        customerEmail: params.customerEmail?.trim() || undefined,
        items: params.items.map((it) => ({ ...it })),
        subtotal,
        discountAmount,
        taxRate,
        taxAmount,
        grandTotal,
        paymentMethod: params.paymentMethod,
        cashAmount: params.cashAmount,
        upiAmount: params.upiAmount,
        cardAmount: params.cardAmount,
        createdAt: new Date().toISOString(),
        printedViaBluetooth: false,
      };

      // Mark active table orders billed and release table
      if (params.tableId) {
        const nextOrders = orders.map((o) =>
          o.tableId === params.tableId ? { ...o, status: 'Served' as const, billed: true } : o
        );
        setOrders(nextOrders);
        persistAndBroadcast(KEYS.ORDERS, nextOrders);

        const nextTables = tables.map((t) =>
          t.id === params.tableId ? { ...t, status: 'available' as const, occupiedAt: undefined } : t
        );
        setTables(nextTables);
        persistAndBroadcast(KEYS.TABLES, nextTables);
      }

      // Auto-print via Bluetooth Cat Printer / ESC/POS if enabled & connected
      if (settings.thermalPrintEnabled && btPrinterEngine.autoPrintBill && btPrinterEngine.getSnapshot().connected) {
        try {
          await btPrinterEngine.printInvoice(invoice, settings);
          invoice.printedViaBluetooth = true;
          pushToast(`Auto-printed Bill #${invoice.invoiceNumber} cleanly!`, 'success');
        } catch (err: unknown) {
          pushToast(err instanceof Error ? err.message : 'Auto-print failed', 'danger');
        }
      }

      const nextInvoices = [invoice, ...invoices];
      setInvoices(nextInvoices);
      persistAndBroadcast(KEYS.INVOICES, nextInvoices);
      return invoice;
    },
    [counters, invoices, orders, tables, settings, persistAndBroadcast, pushToast]
  );

  const createWaiterRequest = useCallback(
    (tableId: string, type: WaiterCallRequest['type'], note?: string) => {
      const tbl = tables.find((t) => t.id === tableId);
      const req: WaiterCallRequest = {
        id: `req-${Date.now()}`,
        tableId,
        tableCode: tbl?.code || tableId,
        type,
        note,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      const next = [req, ...waiterRequests];
      setWaiterRequests(next);
      persistAndBroadcast(KEYS.REQUESTS, next);
      playKitchenBellChime(settings.soundChimesEnabled);
    },
    [tables, waiterRequests, settings.soundChimesEnabled, persistAndBroadcast]
  );

  const resolveWaiterRequest = useCallback(
    (id: string) => {
      const next = waiterRequests.map((r) => (r.id === id ? { ...r, status: 'resolved' as const } : r));
      setWaiterRequests(next);
      persistAndBroadcast(KEYS.REQUESTS, next);
    },
    [waiterRequests, persistAndBroadcast]
  );

  // Management CRUD
  const addCategory = useCallback(
    (name: string) => {
      const next = [...categories, { id: `cat-${Date.now()}`, name, active: true, sortOrder: categories.length + 1 }];
      setCategories(next);
      persistAndBroadcast(KEYS.CATEGORIES, next);
    },
    [categories, persistAndBroadcast]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      const next = categories.filter((c) => c.id !== id);
      setCategories(next);
      persistAndBroadcast(KEYS.CATEGORIES, next);
    },
    [categories, persistAndBroadcast]
  );

  const addMenuItem = useCallback(
    (item: Omit<MenuItem, 'id'>) => {
      const next = [{ ...item, id: `m-${Date.now()}` }, ...menuItems];
      setMenuItems(next);
      persistAndBroadcast(KEYS.MENU, next);
      pushToast(`Added "${item.name}" to menu`, 'success');
    },
    [menuItems, persistAndBroadcast, pushToast]
  );

  const updateMenuItem = useCallback(
    (id: string, patch: Partial<MenuItem>) => {
      const next = menuItems.map((m) => (m.id === id ? { ...m, ...patch } : m));
      setMenuItems(next);
      persistAndBroadcast(KEYS.MENU, next);
    },
    [menuItems, persistAndBroadcast]
  );

  const deleteMenuItem = useCallback(
    (id: string) => {
      const next = menuItems.filter((m) => m.id !== id);
      setMenuItems(next);
      persistAndBroadcast(KEYS.MENU, next);
    },
    [menuItems, persistAndBroadcast]
  );

  const addTable = useCallback(
    (code: string, name: string, seats: number, area: DiningTable['area']) => {
      const clean = code.trim().toUpperCase();
      const next: DiningTable[] = [
        ...tables,
        { id: clean, code: clean, name: name.trim() || clean, seats, area, status: 'available' },
      ];
      setTables(next);
      persistAndBroadcast(KEYS.TABLES, next);
      pushToast(`Table ${clean} added`, 'success');
    },
    [tables, persistAndBroadcast, pushToast]
  );

  const deleteTable = useCallback(
    (id: string) => {
      const next = tables.filter((t) => t.id !== id);
      setTables(next);
      persistAndBroadcast(KEYS.TABLES, next);
    },
    [tables, persistAndBroadcast]
  );

  const adjustInventory = useCallback(
    (id: string, delta: number) => {
      const next = inventory.map((inv) =>
        inv.id === id
          ? { ...inv, stockQty: Math.max(0, +(inv.stockQty + delta).toFixed(2)), updatedAt: new Date().toISOString() }
          : inv
      );
      setInventory(next);
      persistAndBroadcast(KEYS.INVENTORY, next);
    },
    [inventory, persistAndBroadcast]
  );

  const addInventoryItem = useCallback(
    (item: Omit<InventoryIngredient, 'id' | 'updatedAt'>) => {
      const next = [{ ...item, id: `inv-${Date.now()}`, updatedAt: new Date().toISOString() }, ...inventory];
      setInventory(next);
      persistAndBroadcast(KEYS.INVENTORY, next);
    },
    [inventory, persistAndBroadcast]
  );

  const updateSettings = useCallback(
    (patch: Partial<RestaurantSettings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      persistAndBroadcast(KEYS.SETTINGS, next);
    },
    [settings, persistAndBroadcast]
  );

  const resetAllDemoData = useCallback(() => {
    setCategories(INITIAL_CATEGORIES);
    setMenuItems(INITIAL_MENU_ITEMS);
    setTables(INITIAL_TABLES);
    setOrders([]);
    setInvoices([]);
    setInventory(INITIAL_INVENTORY);
    setWaiterRequests([]);
    setSettings(DEFAULT_SETTINGS);
    setCounters({ ord: 100, inv: 1000 });
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
    syncChannel?.postMessage({ key: null });
    pushToast('Restored default restaurant dataset', 'info');
  }, [pushToast]);

  return (
    <DineFlowContext.Provider
      value={{
        categories,
        menuItems,
        tables,
        orders,
        invoices,
        inventory,
        waiterRequests,
        settings,
        printerSnapshot,
        printerModalOpen,
        setPrinterModalOpen,
        toasts,
        pushToast,
        dismissToast,
        placeOrder,
        updateOrderStatus,
        updateOrderItemQty,
        removeOrderItem,
        getTableRunningSummary,
        unoccupyTable,
        settleBill,
        createWaiterRequest,
        resolveWaiterRequest,
        addCategory,
        deleteCategory,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        addTable,
        deleteTable,
        adjustInventory,
        addInventoryItem,
        updateSettings,
        resetAllDemoData,
        printInvoiceDirect,
      }}
    >
      {children}
    </DineFlowContext.Provider>
  );
};

export function useDineFlow(): DineFlowContextValue {
  const ctx = useContext(DineFlowContext);
  if (!ctx) throw new Error('useDineFlow must be used inside DineFlowProvider');
  return ctx;
}
