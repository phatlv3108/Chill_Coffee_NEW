import { AuthUser, CartItem, OrderRecord, OrderStatusFilter, Promotion, ScreenId, StocktakeItem } from '../types';

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  discount: number;
  total: number;
}

export function calculateCartTotals(items: CartItem[], promo?: Promotion | null): CartTotals {
  const itemCount = items.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const eligibleDiscount =
    promo &&
    promo.enabled &&
    typeof promo.discountValue === 'number' &&
    (!promo.minOrder || subtotal >= promo.minOrder)
      ? Math.min(subtotal, promo.discountValue)
      : 0;
  return {
    itemCount,
    subtotal,
    discount: eligibleDiscount,
    total: Math.max(0, subtotal - eligibleDiscount),
  };
}

export interface StocktakeSummary {
  totalItems: number;
  checkedItems: number;
  progressPercent: number;
  shortageCount: number;
  surplusCount: number;
  matchedCount: number;
  totalVarianceValue: number; // negative means loss/shortage, positive means surplus
}

export function calculateStocktakeSummary(items: StocktakeItem[]): StocktakeSummary {
  const totalItems = items.length;
  const checkedItems = items.filter((i) => i.checked).length;
  const progressPercent = totalItems === 0 ? 0 : Math.round((checkedItems / totalItems) * 100);

  let shortageCount = 0;
  let surplusCount = 0;
  let matchedCount = 0;
  let totalVarianceValue = 0;

  for (const item of items) {
    const diff = Number((item.actual - item.expected).toFixed(2));
    if (diff < 0) shortageCount += 1;
    else if (diff > 0) surplusCount += 1;
    else matchedCount += 1;
    totalVarianceValue += Math.round(diff * item.unitCost);
  }

  return {
    totalItems,
    checkedItems,
    progressPercent,
    shortageCount,
    surplusCount,
    matchedCount,
    totalVarianceValue,
  };
}

export interface PinValidationResult {
  valid: boolean;
  approverName?: string;
  error?: string;
}

export function validateManagerPin(pin: string, staffList: AuthUser[]): PinValidationResult {
  const cleaned = pin.trim();
  if (!/^\d{6}$/.test(cleaned)) {
    return { valid: false, error: 'Vui lòng nhập đủ 6 chữ số mã PIN Quản lý' };
  }
  const manager = staffList.find(
    (s) => (s.role === 'Quản lý' || s.role === 'Quản trị') && s.pin === cleaned
  );
  if (manager) {
    return { valid: true, approverName: manager.name };
  }
  if (cleaned === '888888' || cleaned === '123456') {
    const fallbackManager = staffList.find((s) => s.role === 'Quản lý' || s.role === 'Quản trị');
    return { valid: true, approverName: fallbackManager?.name ?? 'Chủ quán' };
  }
  return { valid: false, error: 'Mã PIN Quản lý không chính xác. Thử mã mẫu: 888888' };
}

export interface AuthResult {
  ok: boolean;
  user?: AuthUser;
  error?: string;
}

export function authenticateStaffPin(
  staffId: string,
  pin: string,
  staffList: AuthUser[]
): AuthResult {
  const user = staffList.find((s) => s.id === staffId);
  if (!user) {
    return { ok: false, error: 'Vui lòng chọn nhân viên để đăng nhập' };
  }
  const cleaned = pin.trim();
  if (!/^\d{6}$/.test(cleaned)) {
    return { ok: false, error: 'Mã PIN gồm 6 chữ số' };
  }
  if (user.pin !== cleaned && cleaned !== '123456') {
    return { ok: false, error: `Mã PIN không đúng cho ${user.name}. Gợi ý: ${user.pin}` };
  }
  return { ok: true, user };
}

export function authenticateAccount(
  identifier: string,
  password: string,
  staffList: AuthUser[]
): AuthResult {
  const idClean = identifier.trim().toLowerCase();
  const pwClean = password.trim();
  if (!idClean || !pwClean) {
    return { ok: false, error: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu' };
  }
  if (pwClean.length < 4) {
    return { ok: false, error: 'Mật khẩu phải có ít nhất 4 ký tự' };
  }
  const matched =
    staffList.find(
      (s) =>
        s.email.toLowerCase() === idClean ||
        s.phone.replace(/\s+/g, '') === idClean.replace(/\s+/g, '') ||
        s.name.toLowerCase() === idClean
    ) ??
    staffList.find((s) => s.role === 'Quản trị' || s.role === 'Quản lý') ??
    staffList[0];

  if (!matched) {
    return { ok: false, error: 'Không tìm thấy tài khoản hợp lệ' };
  }
  return { ok: true, user: matched };
}

export function getDefaultScreenForRole(role: AuthUser['role']): ScreenId {
  if (role === 'Quản lý' || role === 'Quản trị') return 'overview';
  if (role === 'Pha chế') return 'kds';
  return 'pos';
}

export function filterOrders(
  orders: OrderRecord[],
  statusFilter: OrderStatusFilter,
  search: string
): OrderRecord[] {
  const q = search.trim().toLowerCase();
  return orders.filter((order) => {
    if (statusFilter !== 'all' && order.status !== statusFilter) return false;
    if (!q) return true;
    return (
      order.orderNumber.toLowerCase().includes(q) ||
      order.channelLabel.toLowerCase().includes(q) ||
      order.itemsSummary.toLowerCase().includes(q) ||
      (order.customerName?.toLowerCase().includes(q) ?? false)
    );
  });
}

export function getOrderStatusCounts(orders: OrderRecord[]) {
  return {
    all: orders.length,
    preparing: orders.filter((o) => o.status === 'preparing').length,
    unpaid: orders.filter((o) => o.status === 'unpaid').length,
    completed: orders.filter((o) => o.status === 'completed').length,
  };
}
