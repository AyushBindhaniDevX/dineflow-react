export type OrderType = 'dine-in' | 'takeaway';

export type TableStatus = 'available' | 'occupied' | 'billed';

export type KitchenStatus = 'Pending' | 'Preparing' | 'Ready' | 'Served';

export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Split';

export interface Category {
  id: string;
  name: string;
  active: boolean;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  isAvailable: boolean;
  station: string;
  prepTimeMin: number;
}

export interface DiningTable {
  id: string;
  code: string;
  name: string;
  seats: number;
  area: 'Indoor Floor' | 'Patio & Garden' | 'Bar Counter';
  status: TableStatus;
  occupiedAt?: string;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  qty: number;
  isVeg: boolean;
  station: string;
  notes?: string;
}

export interface KitchenOrder {
  id: string;
  orderNumber: string;
  tableId?: string;
  tableCode: string;
  orderType: OrderType;
  items: OrderItem[];
  status: KitchenStatus;
  source: 'POS' | 'QR' | 'Waiter';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WaiterCallRequest {
  id: string;
  tableId: string;
  tableCode: string;
  type: 'Call Waiter' | 'Water Refill' | 'Bring Bill' | 'Cutlery';
  note?: string;
  status: 'pending' | 'resolved';
  createdAt: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  tableId?: string;
  tableCode: string;
  orderType: OrderType;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  cashAmount?: number;
  upiAmount?: number;
  cardAmount?: number;
  createdAt: string;
  printedViaBluetooth?: boolean;
}

export interface InventoryIngredient {
  id: string;
  name: string;
  unit: string;
  stockQty: number;
  reorderLevel: number;
  costPerUnit: number;
  location: string;
  updatedAt: string;
}

export interface RestaurantSettings {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  gstin: string;
  taxEnabled: boolean;
  taxRate: number;
  currencySymbol: string;
  brandColor: string;
  footerNote: string;
  specialHoursEnabled: boolean;
  specialHoursTitle: string;
  specialHoursDiscount: number;
  specialHoursNote: string;
  thermalPrintEnabled: boolean;
  gamesEnabled: boolean;
  soundChimesEnabled: boolean;
}

export type PrinterDriver = 'cat' | 'escpos_ble' | 'serial';

export interface CatPrinterState {
  outOfPaper: boolean;
  coverOpen: boolean;
  overheat: boolean;
  lowPower: boolean;
  paused: boolean;
  busy: boolean;
}
