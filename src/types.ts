export type ScreenId =
  | 'overview'
  | 'pos'
  | 'tables'
  | 'orders'
  | 'kds'
  | 'shifts'
  | 'menu'
  | 'inventory'
  | 'stocktake'
  | 'crm'
  | 'promotions'
  | 'reports'
  | 'security'
  | 'sheets';

export type OrderType = 'dine-in' | 'takeaway' | 'delivery';

export type ProductCategory = 'all' | 'coffee' | 'tea' | 'blended' | 'matcha' | 'pastry';

export type DrinkSize = 'S' | 'M' | 'L';

export interface RecipeIngredient {
  id: string;
  inventoryId?: string;
  name: string;
  qty: number;
  unit: string;
  costPerUnit: number; // VND per unit
}

export interface Product {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'all'>;
  basePrice: number; // Size S or default price
  displayPrice: number; // Shown on POS card (usually M/standard)
  sizePrices: Record<DrinkSize, number>;
  image: string;
  available: boolean;
  isDrink: boolean;
  recipeBySize: Record<DrinkSize, RecipeIngredient[]>;
}

export interface ToppingOption {
  id: string;
  name: string;
  price: number;
}

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  size: DrinkSize;
  sugar: string;
  ice: string;
  toppings: ToppingOption[];
  note: string;
  unitPrice: number;
  qty: number;
}

export type TableStatus = 'available' | 'occupied' | 'billing';
export type TableArea = 'floor1' | 'garden' | 'balcony';

export interface CafeTable {
  id: string;
  name: string;
  area: TableArea;
  seats: number;
  shape: 'square' | 'round';
  status: TableStatus;
  minutesOpen?: number;
  orderNumber?: string;
  items: CartItem[];
}

export type KdsStatus = 'pending' | 'preparing' | 'done';

export interface KdsItem {
  id: string;
  qty: number;
  name: string;
  size: string;
  modifiers: string;
  note?: string;
  checked: boolean;
}

export interface KdsTicket {
  id: string;
  orderNumber: string;
  channelLabel: string;
  createdTime: string;
  elapsedMinutes: number;
  elapsedSeconds: number;
  status: KdsStatus;
  items: KdsItem[];
}

export type InventoryCategory = string;

export interface InventoryCategoryOption {
  id: string;
  label: string;
}

export interface InventoryItem {
  id: string;
  code: string;
  name: string;
  category: InventoryCategory;
  categoryLabel: string;
  stock: number;
  unit: string;
  minThreshold: number;
  maxCapacity: number;
  avgCost: number;
}

export interface InventoryTransaction {
  id: string;
  type: 'import' | 'stocktake' | 'waste';
  code: string;
  itemName: string;
  qtyDelta: number;
  unit: string;
  note: string;
  staff: string;
  createdAt: string;
}

export type MemberTier = 'silver' | 'gold' | 'vip';

export interface CustomerOrderHistory {
  id: string;
  dateTime: string;
  summary: string;
  total: number;
  pointsEarned: number;
}

export interface Customer {
  id: string;
  name: string;
  initials: string;
  phone: string;
  tier: MemberTier;
  points: number;
  totalSpent: number;
  lastVisit: string;
  favorites: string[];
  orders: CustomerOrderHistory[];
}

export type PromoType = 'voucher' | 'combo' | 'happy-hour';
export type PromoStatus = 'active' | 'upcoming' | 'ended';

export interface Promotion {
  id: string;
  type: PromoType;
  badge: string;
  title: string;
  status: PromoStatus;
  enabled: boolean;
  code?: string;
  discountValue?: number;
  minOrder?: number;
  schedule?: string;
  comboPrice?: number;
  originalPrice?: number;
  savingsPercent?: number;
  description?: string;
  targetTiers?: string;
  usedCount: number;
  limitCount?: number;
  applyDineInTakeaway: boolean;
  limitPerOrder: boolean;
  nonStackable: boolean;
}

export interface CashFlowEntry {
  id: string;
  type: 'in' | 'out';
  amount: number;
  title: string;
  code: string;
  time: string;
  hasAttachment: boolean;
}

export interface ShiftHistoryEntry {
  id: string;
  title: string;
  cashier: string;
  drawerTotal: number;
  variance: number;
}

export interface ShiftState {
  name: string;
  cashierName: string;
  startedAt: string;
  isOpen: boolean;
  openingCash: number;
  cashRevenue: number;
  qrCardRevenue: number;
  cashFlows: CashFlowEntry[];
  denominations: Record<number, number>;
  varianceNote: string;
  history: ShiftHistoryEntry[];
}

export type AuditActionType = 'cancel-item' | 'discount' | 'cash-drawer' | 'out-of-stock';
export type AuditSeverity = 'high' | 'medium' | 'low';

export interface AuditLogEntry {
  id: string;
  time: string;
  dateGroup: 'today' | 'yesterday' | '7days';
  staffId: string;
  staffName: string;
  actionType: AuditActionType;
  actionLabel: string;
  targetSummary: string;
  reason: string;
  severity: AuditSeverity;
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'Quản lý' | 'Thu ngân' | 'Pha chế';
  phone: string;
  shift: string;
  active: boolean;
  pinRequired: boolean;
}

export interface PermissionItem {
  id: string;
  label: string;
  manager: boolean;
  cashier: boolean;
  barista: boolean;
  quickCashier?: boolean;
}

export interface CompletedOrder {
  id: string;
  orderNumber: string;
  channel: OrderType;
  tableName?: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: 'cash' | 'vietqr' | 'card';
  customerId?: string;
  promoCode?: string;
  createdAt: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'warning' | 'info' | 'error';
}

export interface AuthUser {
  id: string;
  name: string;
  initials: string;
  role: 'Quản trị' | 'Quản lý' | 'Thu ngân' | 'Pha chế';
  pin: string;
  phone: string;
  email: string;
  shiftLabel: string;
  avatar?: string;
}

export type OrderStatus = 'preparing' | 'unpaid' | 'completed';
export type OrderStatusFilter = 'all' | OrderStatus;

export interface OrderRecord {
  id: string;
  orderNumber: string;
  channel: OrderType;
  channelLabel: string;
  tableId?: string;
  status: OrderStatus;
  paid: boolean;
  paymentMethod?: 'cash' | 'vietqr' | 'card';
  createdTime: string;
  itemsSummary: string;
  itemCount: number;
  total: number;
  customerName?: string;
  items?: CartItem[];
}

export interface PendingVoidAction {
  actionTitle: string;
  detailText: string;
  orderNumber: string;
  amount: number;
  staffName: string;
  onApproved: (reason: string, approverName: string) => void;
}

export type StocktakeCategory = string;

export interface StocktakeItem {
  id: string;
  inventoryId?: string;
  name: string;
  category: StocktakeCategory;
  urgent: boolean;
  expected: number;
  actual: number;
  step: number;
  unit: string;
  unitCost: number;
  checked: boolean;
  reason: string;
}

