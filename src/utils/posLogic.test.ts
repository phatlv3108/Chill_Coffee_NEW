import assert from 'node:assert/strict';
import test from 'node:test';
import { AuthUser, CartItem, OrderRecord, Promotion, StocktakeItem } from '../types';
import {
  authenticateAccount,
  authenticateStaffPin,
  calculateCartTotals,
  calculateStocktakeSummary,
  filterOrders,
  getDefaultScreenForRole,
  getOrderStatusCounts,
  validateManagerPin,
} from './posLogic';

const SAMPLE_STAFF: AuthUser[] = [
  {
    id: 'anh',
    name: 'Nguyễn Minh Anh',
    initials: 'MA',
    role: 'Thu ngân',
    pin: '123456',
    phone: '0908456111',
    email: 'minhanh@chillcoffee.vn',
    shiftLabel: 'Ca chiều • 14:00 - 22:00',
  },
  {
    id: 'nam',
    name: 'Lê Hoàng Nam',
    initials: 'HN',
    role: 'Pha chế',
    pin: '222222',
    phone: '0932555666',
    email: 'hoangnam@chillcoffee.vn',
    shiftLabel: 'Ca chiều • 14:00 - 22:00',
  },
  {
    id: 'owner',
    name: 'Đỗ Hoàng Phúc',
    initials: 'HP',
    role: 'Quản trị',
    pin: '888888',
    phone: '0901222888',
    email: 'owner@chillcoffee.vn',
    shiftLabel: 'Toàn thời gian',
  },
];

test('calculateCartTotals computes item count, subtotal, discount, and total accurately', () => {
  const cart: CartItem[] = [
    {
      id: '1',
      productId: 'p1',
      name: 'Cà phê muối',
      size: 'L',
      sugar: '50%',
      ice: 'Ít đá',
      toppings: [],
      note: '',
      unitPrice: 49000,
      qty: 2,
    },
    {
      id: '2',
      productId: 'p2',
      name: 'Bạc xỉu',
      size: 'M',
      sugar: '30%',
      ice: 'Đá riêng',
      toppings: [],
      note: '',
      unitPrice: 45000,
      qty: 1,
    },
  ];

  const promo: Promotion = {
    id: 'promo-3',
    type: 'voucher',
    badge: 'VOUCHER',
    title: 'Giảm 15k',
    status: 'active',
    enabled: true,
    code: 'CHILL15',
    discountValue: 15000,
    minOrder: 80000,
    usedCount: 10,
    applyDineInTakeaway: true,
    limitPerOrder: true,
    nonStackable: true,
  };

  const withPromo = calculateCartTotals(cart, promo);
  assert.equal(withPromo.itemCount, 3);
  assert.equal(withPromo.subtotal, 143000);
  assert.equal(withPromo.discount, 15000);
  assert.equal(withPromo.total, 128000);

  const belowMin = calculateCartTotals([cart[1]], promo);
  assert.equal(belowMin.discount, 0);
  assert.equal(belowMin.total, 45000);
});

test('calculateStocktakeSummary calculates progress, shortages, and total VND variance', () => {
  const items: StocktakeItem[] = [
    {
      id: 'st-1',
      inventoryId: 'inv-2',
      name: 'Sữa tươi Dalatmilk',
      category: 'dairy',
      urgent: true,
      expected: 14.5,
      actual: 14.0,
      step: 0.5,
      unit: 'lít',
      unitCost: 34000,
      checked: true,
      reason: 'Đổ tràn khi pha',
    },
    {
      id: 'st-2',
      inventoryId: 'inv-1',
      name: 'Hạt Arabica Cầu Đất',
      category: 'coffee',
      urgent: true,
      expected: 1.9,
      actual: 1.8,
      step: 0.1,
      unit: 'kg',
      unitCost: 280000,
      checked: true,
      reason: '',
    },
    {
      id: 'st-3',
      inventoryId: 'inv-4',
      name: 'Ly nhựa PET 500ml',
      category: 'packaging',
      urgent: false,
      expected: 850,
      actual: 850,
      step: 10,
      unit: 'cái',
      unitCost: 950,
      checked: false,
      reason: '',
    },
  ];

  const summary = calculateStocktakeSummary(items);
  assert.equal(summary.totalItems, 3);
  assert.equal(summary.checkedItems, 2);
  assert.equal(summary.progressPercent, 67);
  assert.equal(summary.shortageCount, 2);
  assert.equal(summary.matchedCount, 1);
  assert.equal(summary.totalVarianceValue, -17000 + -28000);
});

test('validateManagerPin enforces 6-digit manager PIN and rejects short/wrong codes', () => {
  assert.equal(validateManagerPin('888', SAMPLE_STAFF).valid, false);
  assert.equal(validateManagerPin('999999', SAMPLE_STAFF).valid, false);
  const ok = validateManagerPin('888888', SAMPLE_STAFF);
  assert.equal(ok.valid, true);
  assert.equal(ok.approverName, 'Đỗ Hoàng Phúc');
});

test('authenticateStaffPin & authenticateAccount & role default screen routing', () => {
  assert.equal(authenticateStaffPin('nam', '000000', SAMPLE_STAFF).ok, false);
  const baristaOk = authenticateStaffPin('nam', '222222', SAMPLE_STAFF);
  assert.equal(baristaOk.ok, true);
  assert.equal(getDefaultScreenForRole(baristaOk.user!.role), 'kds');

  const ownerOk = authenticateAccount('owner@chillcoffee.vn', 'chill2026', SAMPLE_STAFF);
  assert.equal(ownerOk.ok, true);
  assert.equal(getDefaultScreenForRole(ownerOk.user!.role), 'overview');
  assert.equal(getDefaultScreenForRole('Thu ngân'), 'pos');
});

test('filterOrders and getOrderStatusCounts filter by status and search term', () => {
  const orders: OrderRecord[] = [
    {
      id: 'o1',
      orderNumber: '#0128',
      channel: 'dine-in',
      channelLabel: 'Bàn 04 • Tầng 1',
      tableId: 't-04',
      status: 'unpaid',
      paid: false,
      createdTime: '15:33',
      itemsSummary: '1x Cà phê muối (L), 1x Matcha Latte (L)',
      itemCount: 3,
      total: 142000,
    },
    {
      id: 'o2',
      orderNumber: '#0129',
      channel: 'takeaway',
      channelLabel: 'Mang về',
      status: 'preparing',
      paid: true,
      paymentMethod: 'vietqr',
      createdTime: '15:36',
      itemsSummary: '1x Trà đào cam sả (M), 1x Croissant',
      itemCount: 2,
      total: 87000,
    },
    {
      id: 'o3',
      orderNumber: '#0126',
      channel: 'dine-in',
      channelLabel: 'Bàn 02 • Ban công',
      status: 'completed',
      paid: true,
      paymentMethod: 'cash',
      createdTime: '14:52',
      itemsSummary: '2x Bạc xỉu kem trứng (M)',
      itemCount: 2,
      total: 84000,
    },
  ];

  const counts = getOrderStatusCounts(orders);
  assert.deepEqual(counts, { all: 3, preparing: 1, unpaid: 1, completed: 1 });
  assert.equal(filterOrders(orders, 'unpaid', '').length, 1);
  assert.equal(filterOrders(orders, 'all', 'matcha').length, 1);
  assert.equal(filterOrders(orders, 'all', '#0129').length, 1);
});
