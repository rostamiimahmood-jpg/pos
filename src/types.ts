export type LoyaltyTier = 'Bronze' | 'Silver' | 'Gold' | 'VIP';

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  categoryId: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  supplier: string;
  imageUrl?: string;
  pointsValue?: number; // Custom point multiplier or flat setting
  unit?: string; // e.g., 'Liter', 'kg', 'pcs' or custom units
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  points: number;
  tier: LoyaltyTier;
  notes: string;
  createdAt: string;
  totalSpent: number;
  category?: string;
}

export interface OrderLineItem {
  itemId: string;
  name: string;
  price: number;
  cost: number;
  quantity: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  items: OrderLineItem[];
  subtotal: number;
  tax: number;
  discount: number;
  discountCode?: string;
  total: number;
  pointsEarned: number;
  pointsSpent: number;
  paymentMethod: 'Cash' | 'Card' | 'LoyaltyQR' | 'Points';
  customerId?: string;
  customerName?: string;
  shiftId: string;
  timestamp: string;
  receiptNumber: string;
}

export interface Shift {
  id: string;
  openedBy: string;
  openedAt: string;
  closedAt?: string;
  startingCash: number;
  expectedEndingCash?: number;
  actualEndingCash?: number;
  status: 'Open' | 'Closed';
  salesCount: number;
  salesVolume: number;
  cashInTransactions: number;
  cashOutTransactions: number;
  difference?: number;
}

export interface CashDrawerTransaction {
  id: string;
  shiftId: string;
  type: 'In' | 'Out';
  amount: number;
  reason: string;
  timestamp: string;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  passcode: string;
  status: 'Active' | 'Inactive';
  hourlyRate: number;
  createdAt: string;
}

export interface Supplier {
  supplier_id: string; // UUID Primary Key
  name: string;
  is_active: boolean;
}

export interface InvoiceLog {
  invoice_id: string; // UUID
  supplier_id: string; // UUID
  total_cost: number; // Decimal
  status: 'PENDING_REVIEW' | 'PROCESSED' | 'ERROR';
  invoice_date?: string; // Optional metadata
}

export interface SeedData {
  categories: Category[];
  items: InventoryItem[];
  customers: Customer[];
  sales: Sale[];
  shifts: Shift[];
  drawerTransactions: CashDrawerTransaction[];
  employees?: Employee[];
  suppliers?: Supplier[];
  invoiceLogs?: InvoiceLog[];
}
