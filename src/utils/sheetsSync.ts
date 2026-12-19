import {
  AuditLogEntry,
  CafeTable,
  CompletedOrder,
  Customer,
  InventoryCategoryOption,
  InventoryItem,
  InventoryTransaction,
  KdsTicket,
  OrderRecord,
  PermissionItem,
  Product,
  Promotion,
  ShiftState,
  StaffMember,
  StocktakeItem,
} from '../types';

export interface SyncablePosState {
  products: Product[];
  tables: CafeTable[];
  kdsTickets: KdsTicket[];
  inventory: InventoryItem[];
  invTransactions: InventoryTransaction[];
  customers: Customer[];
  promotions: Promotion[];
  shift: ShiftState;
  auditLogs: AuditLogEntry[];
  staff: StaffMember[];
  permissions: PermissionItem[];
  completedOrders: CompletedOrder[];
  orders: OrderRecord[];
  stocktakeItems: StocktakeItem[];
  nextOrderSeq: number;
  pointsRate: number;
  pointRedeemValue: number;
  inventoryCategories?: InventoryCategoryOption[];
  sampleDataCleared?: boolean;
}

export interface SheetsSyncConfig {
  webAppUrl: string;
  autoSync: boolean;
  lastSyncedAt: string | null;
  spreadsheetName: string | null;
}

export interface SheetsSyncLog {
  id: string;
  time: string;
  direction: 'ping' | 'push' | 'pull';
  ok: boolean;
  message: string;
}

export interface SheetTabPayload {
  Products: (string | number | boolean)[][];
  Orders: (string | number | boolean)[][];
  Inventory: (string | number | boolean)[][];
  Stocktake: (string | number | boolean)[][];
  Customers: (string | number | boolean)[][];
  Promotions: (string | number | boolean)[][];
  AuditLogs: (string | number | boolean)[][];
  StateMeta: [string, string][];
}

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  error?: string;
}

const ALLOWED_APPS_SCRIPT_REGEX =
  /^https:\/\/script\.google\.com\/macros\/(s\/[A-Za-z0-9_-]{10,}|u\/\d+\/s\/[A-Za-z0-9_-]{10,})\/(exec|dev)$/;

/**
 * Validates that a user-supplied URL is strictly an HTTPS Google Apps Script Web App deployment URL.
 */
export function validateAppsScriptUrl(rawUrl: string): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Vui lòng nhập URL Web App từ Google Apps Script' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Định dạng URL không hợp lệ' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'URL bắt buộc phải sử dụng HTTPS' };
  }

  if (parsed.hostname !== 'script.google.com') {
    return {
      valid: false,
      error: 'Chỉ chấp nhận đường dẫn Google Apps Script (https://script.google.com/macros/s/.../exec)',
    };
  }

  const cleanNoQuery = `${parsed.origin}${parsed.pathname}`;
  if (!ALLOWED_APPS_SCRIPT_REGEX.test(cleanNoQuery)) {
    return {
      valid: false,
      error: 'URL chưa đúng dạng Web App deployment (/macros/s/.../exec)',
    };
  }

  return { valid: true, normalizedUrl: cleanNoQuery };
}

/**
 * Neutralizes spreadsheet formula prefixes (=, +, -, @, tab, CR) on untrusted text cells.
 */
export function escapeSheetCell(value: string): string {
  if (!value) return '';
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

/**
 * Restores a single-quote prefix added by escapeSheetCell when reading values back.
 */
export function unescapeSheetCell(value: unknown): string {
  const str = typeof value === 'string' ? value : value == null ? '' : String(value);
  if (str.length >= 2 && str.startsWith("'") && /^[=+\-@\t\r]/.test(str.slice(1))) {
    return str.slice(1);
  }
  return str;
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const SHEET_SCHEMA_OVERVIEW = [
  { name: 'Products', label: 'Thực đơn & Giá vốn', columns: 'id, name, category, displayPrice, sizeS/M/L, available, recipeJson' },
  { name: 'Orders', label: 'Đơn hàng', columns: 'id, orderNumber, channel, channelLabel, status, paid, paymentMethod, total, itemsSummary' },
  { name: 'Inventory', label: 'Kho nguyên liệu', columns: 'id, code, name, category, stock, unit, minThreshold, maxCapacity, avgCost' },
  { name: 'Stocktake', label: 'Kiểm kho cuối ca', columns: 'id, inventoryId, name, category, expected, actual, unit, unitCost, checked, reason' },
  { name: 'Customers', label: 'Khách hàng CRM', columns: 'id, name, phone, tier, points, totalSpent, lastVisit, ordersJson' },
  { name: 'Promotions', label: 'Khuyến mãi & Combo', columns: 'id, type, title, status, enabled, code, discountValue, minOrder, usedCount' },
  { name: 'AuditLogs', label: 'Nhật ký bảo mật', columns: 'id, time, staffName, actionType, actionLabel, targetSummary, reason, severity' },
  { name: 'StateMeta', label: 'Cấu hình bàn, KDS & Ca', columns: 'key, jsonValue (tables, kdsTickets, shift, staff, permissions, counters)' },
] as const;

/**
 * Serializes the full POS state into 8 clean, human-readable Google Sheet tables.
 */
export function buildSheetPayload(state: SyncablePosState): SheetTabPayload {
  const Products: (string | number | boolean)[][] = [
    ['id', 'name', 'category', 'basePrice', 'displayPrice', 'sizeS', 'sizeM', 'sizeL', 'available', 'isDrink', 'image', 'recipeJson'],
    ...state.products.map((p) => [
      p.id,
      escapeSheetCell(p.name),
      p.category,
      p.basePrice,
      p.displayPrice,
      p.sizePrices.S,
      p.sizePrices.M,
      p.sizePrices.L,
      p.available,
      p.isDrink,
      p.image,
      JSON.stringify(p.recipeBySize),
    ]),
  ];

  const Orders: (string | number | boolean)[][] = [
    ['id', 'orderNumber', 'channel', 'channelLabel', 'tableId', 'status', 'paid', 'paymentMethod', 'createdTime', 'itemCount', 'total', 'customerName', 'itemsSummary'],
    ...state.orders.map((o) => [
      o.id,
      o.orderNumber,
      o.channel,
      escapeSheetCell(o.channelLabel),
      o.tableId ?? '',
      o.status,
      o.paid,
      o.paymentMethod ?? '',
      o.createdTime,
      o.itemCount,
      o.total,
      escapeSheetCell(o.customerName ?? ''),
      escapeSheetCell(o.itemsSummary),
    ]),
  ];

  const Inventory: (string | number | boolean)[][] = [
    ['id', 'code', 'name', 'category', 'categoryLabel', 'stock', 'unit', 'minThreshold', 'maxCapacity', 'avgCost'],
    ...state.inventory.map((i) => [
      i.id,
      i.code,
      escapeSheetCell(i.name),
      i.category,
      escapeSheetCell(i.categoryLabel),
      i.stock,
      escapeSheetCell(i.unit),
      i.minThreshold,
      i.maxCapacity,
      i.avgCost,
    ]),
  ];

  const Stocktake: (string | number | boolean)[][] = [
    ['id', 'inventoryId', 'name', 'category', 'urgent', 'expected', 'actual', 'step', 'unit', 'unitCost', 'checked', 'reason'],
    ...state.stocktakeItems.map((s) => [
      s.id,
      s.inventoryId ?? '',
      escapeSheetCell(s.name),
      s.category,
      s.urgent,
      s.expected,
      s.actual,
      s.step,
      escapeSheetCell(s.unit),
      s.unitCost,
      s.checked,
      escapeSheetCell(s.reason),
    ]),
  ];

  const Customers: (string | number | boolean)[][] = [
    ['id', 'name', 'initials', 'phone', 'tier', 'points', 'totalSpent', 'lastVisit', 'favoritesJson', 'ordersJson'],
    ...state.customers.map((c) => [
      c.id,
      escapeSheetCell(c.name),
      escapeSheetCell(c.initials),
      escapeSheetCell(c.phone),
      c.tier,
      c.points,
      c.totalSpent,
      escapeSheetCell(c.lastVisit),
      JSON.stringify(c.favorites),
      JSON.stringify(c.orders),
    ]),
  ];

  const Promotions: (string | number | boolean)[][] = [
    ['id', 'type', 'badge', 'title', 'status', 'enabled', 'code', 'discountValue', 'minOrder', 'schedule', 'comboPrice', 'originalPrice', 'savingsPercent', 'usedCount', 'limitCount', 'flagsJson'],
    ...state.promotions.map((pr) => [
      pr.id,
      pr.type,
      escapeSheetCell(pr.badge),
      escapeSheetCell(pr.title),
      pr.status,
      pr.enabled,
      escapeSheetCell(pr.code ?? ''),
      pr.discountValue ?? '',
      pr.minOrder ?? '',
      escapeSheetCell(pr.schedule ?? ''),
      pr.comboPrice ?? '',
      pr.originalPrice ?? '',
      pr.savingsPercent ?? '',
      pr.usedCount,
      pr.limitCount ?? '',
      JSON.stringify({
        description: pr.description,
        targetTiers: pr.targetTiers,
        applyDineInTakeaway: pr.applyDineInTakeaway,
        limitPerOrder: pr.limitPerOrder,
        nonStackable: pr.nonStackable,
      }),
    ]),
  ];

  const AuditLogs: (string | number | boolean)[][] = [
    ['id', 'time', 'dateGroup', 'staffId', 'staffName', 'actionType', 'actionLabel', 'targetSummary', 'reason', 'severity'],
    ...state.auditLogs.map((a) => [
      a.id,
      a.time,
      a.dateGroup,
      a.staffId,
      escapeSheetCell(a.staffName),
      a.actionType,
      escapeSheetCell(a.actionLabel),
      escapeSheetCell(a.targetSummary),
      escapeSheetCell(a.reason),
      a.severity,
    ]),
  ];

  const StateMeta: [string, string][] = [
    ['key', 'value'],
    ['tables', JSON.stringify(state.tables)],
    ['kdsTickets', JSON.stringify(state.kdsTickets)],
    ['shift', JSON.stringify(state.shift)],
    ['staff', JSON.stringify(state.staff)],
    ['permissions', JSON.stringify(state.permissions)],
    ['invTransactions', JSON.stringify(state.invTransactions)],
    ['completedOrders', JSON.stringify(state.completedOrders)],
    [
      'counters',
      JSON.stringify({
        nextOrderSeq: state.nextOrderSeq,
        pointsRate: state.pointsRate,
        pointRedeemValue: state.pointRedeemValue,
      }),
    ],
    ['inventoryCategories', JSON.stringify(state.inventoryCategories ?? [])],
    ['sampleDataCleared', String(Boolean(state.sampleDataCleared))],
    ['updatedAt', new Date().toISOString()],
  ];

  return {
    Products,
    Orders,
    Inventory,
    Stocktake,
    Customers,
    Promotions,
    AuditLogs,
    StateMeta,
  };
}

function toBool(v: unknown, fallback = false): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return v.toLowerCase() === 'true';
  return fallback;
}

function toNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Parses rows returned from the Google Apps Script Web App back into a validated partial SyncablePosState.
 * Gracefully falls back to existing state for any missing or malformed tab.
 */
export function parseSheetPayload(
  rawTables: Partial<Record<keyof SheetTabPayload, unknown[][]>> | undefined,
  fallback: SyncablePosState
): SyncablePosState {
  if (!rawTables || typeof rawTables !== 'object') return fallback;

  const next: SyncablePosState = { ...fallback };

  const metaMap = new Map<string, string>();
  if (Array.isArray(rawTables.StateMeta) && rawTables.StateMeta.length > 1) {
    for (const row of rawTables.StateMeta.slice(1)) {
      if (Array.isArray(row) && typeof row[0] === 'string' && typeof row[1] === 'string') {
        metaMap.set(row[0], row[1]);
      }
    }
    if (metaMap.has('sampleDataCleared')) {
      next.sampleDataCleared = metaMap.get('sampleDataCleared') === 'true';
    }
  }
  const allowEmptyTabs = next.sampleDataCleared === true;

  if (
    Array.isArray(rawTables.Products) &&
    (rawTables.Products.length > 1 || (allowEmptyTabs && rawTables.Products.length === 1))
  ) {
    const parsedProducts: Product[] = rawTables.Products.slice(1)
      .filter((r) => Array.isArray(r) && r[0] && r[1])
      .map((r) => {
        const displayPrice = toNum(r[4], 40000);
        return {
          id: String(r[0]),
          name: unescapeSheetCell(r[1]),
          category: (String(r[2]) as Product['category']) || 'coffee',
          basePrice: toNum(r[3], displayPrice),
          displayPrice,
          sizePrices: {
            S: toNum(r[5], Math.max(0, displayPrice - 5000)),
            M: toNum(r[6], displayPrice),
            L: toNum(r[7], displayPrice + 5000),
          },
          available: toBool(r[8], true),
          isDrink: toBool(r[9], true),
          image:
            typeof r[10] === 'string' && /^(https?:\/\/|\/)/i.test(r[10].trim())
              ? r[10].trim()
              : '',
          recipeBySize: safeJsonParse(r[11], { S: [], M: [], L: [] }),
        };
      });
    if (parsedProducts.length > 0 || allowEmptyTabs) next.products = parsedProducts;
  }

  if (
    Array.isArray(rawTables.Orders) &&
    (rawTables.Orders.length > 1 || (allowEmptyTabs && rawTables.Orders.length === 1))
  ) {
    const parsedOrders: OrderRecord[] = rawTables.Orders.slice(1)
      .filter((r) => Array.isArray(r) && r[0] && r[1])
      .map((r) => ({
        id: String(r[0]),
        orderNumber: String(r[1]),
        channel: (String(r[2]) as OrderRecord['channel']) || 'dine-in',
        channelLabel: unescapeSheetCell(r[3]),
        tableId: r[4] ? String(r[4]) : undefined,
        status: (String(r[5]) as OrderRecord['status']) || 'preparing',
        paid: toBool(r[6], false),
        paymentMethod: r[7] ? (String(r[7]) as OrderRecord['paymentMethod']) : undefined,
        createdTime: String(r[8] || ''),
        itemCount: toNum(r[9], 1),
        total: toNum(r[10], 0),
        customerName: r[11] ? unescapeSheetCell(r[11]) : undefined,
        itemsSummary: unescapeSheetCell(r[12]),
      }));
    if (parsedOrders.length > 0 || allowEmptyTabs) next.orders = parsedOrders;
  }

  if (
    Array.isArray(rawTables.Inventory) &&
    (rawTables.Inventory.length > 1 || (allowEmptyTabs && rawTables.Inventory.length === 1))
  ) {
    const parsedInv: InventoryItem[] = rawTables.Inventory.slice(1)
      .filter((r) => Array.isArray(r) && r[0] && r[2])
      .map((r) => ({
        id: String(r[0]),
        code: String(r[1] || 'NL-000'),
        name: unescapeSheetCell(r[2]),
        category: (String(r[3]) as InventoryItem['category']) || 'coffee',
        categoryLabel: unescapeSheetCell(r[4] || 'Nguyên liệu'),
        stock: toNum(r[5], 0),
        unit: unescapeSheetCell(r[6] || 'cái'),
        minThreshold: toNum(r[7], 1),
        maxCapacity: toNum(r[8], 10),
        avgCost: toNum(r[9], 0),
      }));
    if (parsedInv.length > 0 || allowEmptyTabs) next.inventory = parsedInv;
  }

  if (
    Array.isArray(rawTables.Stocktake) &&
    (rawTables.Stocktake.length > 1 || (allowEmptyTabs && rawTables.Stocktake.length === 1))
  ) {
    const parsedSt: StocktakeItem[] = rawTables.Stocktake.slice(1)
      .filter((r) => Array.isArray(r) && r[0] && r[2])
      .map((r) => ({
        id: String(r[0]),
        inventoryId: r[1] ? String(r[1]) : undefined,
        name: unescapeSheetCell(r[2]),
        category: (String(r[3]) as StocktakeItem['category']) || 'coffee',
        urgent: toBool(r[4], false),
        expected: toNum(r[5], 0),
        actual: toNum(r[6], 0),
        step: toNum(r[7], 1),
        unit: unescapeSheetCell(r[8] || 'cái'),
        unitCost: toNum(r[9], 0),
        checked: toBool(r[10], false),
        reason: unescapeSheetCell(r[11]),
      }));
    if (parsedSt.length > 0 || allowEmptyTabs) next.stocktakeItems = parsedSt;
  }

  if (
    Array.isArray(rawTables.Customers) &&
    (rawTables.Customers.length > 1 || (allowEmptyTabs && rawTables.Customers.length === 1))
  ) {
    const parsedCust: Customer[] = rawTables.Customers.slice(1)
      .filter((r) => Array.isArray(r) && r[0] && r[1])
      .map((r) => ({
        id: String(r[0]),
        name: unescapeSheetCell(r[1]),
        initials: unescapeSheetCell(r[2] || 'KH'),
        phone: unescapeSheetCell(r[3] || ''),
        tier: (String(r[4]) as Customer['tier']) || 'silver',
        points: toNum(r[5], 0),
        totalSpent: toNum(r[6], 0),
        lastVisit: unescapeSheetCell(r[7] || ''),
        favorites: safeJsonParse(r[8], []),
        orders: safeJsonParse(r[9], []),
      }));
    if (parsedCust.length > 0 || allowEmptyTabs) next.customers = parsedCust;
  }

  if (
    Array.isArray(rawTables.Promotions) &&
    (rawTables.Promotions.length > 1 || (allowEmptyTabs && rawTables.Promotions.length === 1))
  ) {
    const parsedPromos: Promotion[] = rawTables.Promotions.slice(1)
      .filter((r) => Array.isArray(r) && r[0] && r[3])
      .map((r) => {
        const flags = safeJsonParse<{
          description?: string;
          targetTiers?: string;
          applyDineInTakeaway?: boolean;
          limitPerOrder?: boolean;
          nonStackable?: boolean;
        }>(r[15], {});
        return {
          id: String(r[0]),
          type: (String(r[1]) as Promotion['type']) || 'voucher',
          badge: unescapeSheetCell(r[2] || 'ƯU ĐÃI'),
          title: unescapeSheetCell(r[3]),
          status: (String(r[4]) as Promotion['status']) || 'active',
          enabled: toBool(r[5], true),
          code: r[6] ? unescapeSheetCell(r[6]) : undefined,
          discountValue: r[7] !== '' && r[7] != null ? toNum(r[7]) : undefined,
          minOrder: r[8] !== '' && r[8] != null ? toNum(r[8]) : undefined,
          schedule: r[9] ? unescapeSheetCell(r[9]) : undefined,
          comboPrice: r[10] !== '' && r[10] != null ? toNum(r[10]) : undefined,
          originalPrice: r[11] !== '' && r[11] != null ? toNum(r[11]) : undefined,
          savingsPercent: r[12] !== '' && r[12] != null ? toNum(r[12]) : undefined,
          usedCount: toNum(r[13], 0),
          limitCount: r[14] !== '' && r[14] != null ? toNum(r[14]) : undefined,
          description: flags.description,
          targetTiers: flags.targetTiers,
          applyDineInTakeaway: flags.applyDineInTakeaway ?? true,
          limitPerOrder: flags.limitPerOrder ?? true,
          nonStackable: flags.nonStackable ?? true,
        };
      });
    if (parsedPromos.length > 0 || allowEmptyTabs) next.promotions = parsedPromos;
  }

  if (
    Array.isArray(rawTables.AuditLogs) &&
    (rawTables.AuditLogs.length > 1 || (allowEmptyTabs && rawTables.AuditLogs.length === 1))
  ) {
    const parsedAudit: AuditLogEntry[] = rawTables.AuditLogs.slice(1)
      .filter((r) => Array.isArray(r) && r[0])
      .map((r) => ({
        id: String(r[0]),
        time: String(r[1] || ''),
        dateGroup: (String(r[2]) as AuditLogEntry['dateGroup']) || 'today',
        staffId: String(r[3] || ''),
        staffName: unescapeSheetCell(r[4] || ''),
        actionType: (String(r[5]) as AuditLogEntry['actionType']) || 'cancel-item',
        actionLabel: unescapeSheetCell(r[6] || ''),
        targetSummary: unescapeSheetCell(r[7] || ''),
        reason: unescapeSheetCell(r[8] || ''),
        severity: (String(r[9]) as AuditLogEntry['severity']) || 'low',
      }));
    if (parsedAudit.length > 0 || allowEmptyTabs) next.auditLogs = parsedAudit;
  }

  if (metaMap.size > 0) {
    const tables = safeJsonParse<CafeTable[] | null>(metaMap.get('tables'), null);
    if (Array.isArray(tables) && tables.length > 0) next.tables = tables;

    const kdsTickets = safeJsonParse<KdsTicket[] | null>(metaMap.get('kdsTickets'), null);
    if (Array.isArray(kdsTickets)) next.kdsTickets = kdsTickets;

    const shift = safeJsonParse<ShiftState | null>(metaMap.get('shift'), null);
    if (shift && typeof shift === 'object' && typeof shift.name === 'string') next.shift = shift;

    const staff = safeJsonParse<StaffMember[] | null>(metaMap.get('staff'), null);
    if (Array.isArray(staff) && staff.length > 0) next.staff = staff;

    const permissions = safeJsonParse<PermissionItem[] | null>(metaMap.get('permissions'), null);
    if (Array.isArray(permissions) && permissions.length > 0) next.permissions = permissions;

    const invTx = safeJsonParse<InventoryTransaction[] | null>(metaMap.get('invTransactions'), null);
    if (Array.isArray(invTx)) next.invTransactions = invTx;

    const compOrd = safeJsonParse<CompletedOrder[] | null>(metaMap.get('completedOrders'), null);
    if (Array.isArray(compOrd)) next.completedOrders = compOrd;

    const counters = safeJsonParse<{
      nextOrderSeq?: number;
      pointsRate?: number;
      pointRedeemValue?: number;
    } | null>(metaMap.get('counters'), null);
    if (counters) {
      if (typeof counters.nextOrderSeq === 'number') next.nextOrderSeq = counters.nextOrderSeq;
      if (typeof counters.pointsRate === 'number') next.pointsRate = counters.pointsRate;
      if (typeof counters.pointRedeemValue === 'number') next.pointRedeemValue = counters.pointRedeemValue;
    }

    const invCategories = safeJsonParse<InventoryCategoryOption[] | null>(
      metaMap.get('inventoryCategories'),
      null
    );
    if (Array.isArray(invCategories) && invCategories.length > 0) {
      next.inventoryCategories = invCategories.filter(
        (c) => c && typeof c.id === 'string' && typeof c.label === 'string' && c.label.trim().length > 0
      );
    }
  }

  return next;
}

/**
 * Generates ready-to-deploy Google Apps Script (Code.gs) for using Google Sheets as the POS database.
 */
export function generateAppsScriptCode(): string {
  return `/**
 * Chill Coffee POS — Google Sheets Database Bridge (Apps Script Web App)
 *
 * Hướng dẫn triển khai:
 * 1. Mở Google Sheet -> Tiện ích mở rộng (Extensions) -> Apps Script
 * 2. Dán toàn bộ mã này vào Code.gs -> nhấn Lưu
 * 3. (Tuỳ chọn bảo mật) Vào Cài đặt dự án -> Thuộc tính tập lệnh -> thêm SYNC_TOKEN = mật khẩu tự chọn
 * 4. Nhấn Triển khai (Deploy) -> Tùy chọn triển khai mới -> Ứng dụng web (Web app)
 *    - Thực thi với tư cách: Tôi (Me)
 *    - Ai có quyền truy cập: Bất kỳ ai (Anyone)
 * 5. Sao chép URL Web App (/exec) và dán vào mục Google Sheets DB trong Chill Coffee POS.
 */

var ALLOWED_SHEETS = [
  'Products',
  'Orders',
  'Inventory',
  'Stocktake',
  'Customers',
  'Promotions',
  'AuditLogs',
  'StateMeta'
];

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function verifyToken(incomingToken) {
  var configured = PropertiesService.getScriptProperties().getProperty('SYNC_TOKEN');
  if (!configured) return true; // Chưa đặt SYNC_TOKEN -> cho phép kết nối trực tiếp
  return String(incomingToken || '') === String(configured);
}

function getOrCreateSheet(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function sanitizeCell(val) {
  if (typeof val === 'string' && /^[=+\\-@\\t\\r]/.test(val)) {
    return "'" + val;
  }
  return val;
}

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    if (!verifyToken(params.token)) {
      return jsonResponse({ ok: false, error: 'Sai mã bảo mật SYNC_TOKEN' });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var action = params.action || 'ping';

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        spreadsheetName: ss.getName(),
        sheets: ss.getSheets().map(function (s) { return s.getName(); }),
        serverTime: new Date().toISOString()
      });
    }

    if (action === 'pull') {
      var tables = {};
      ALLOWED_SHEETS.forEach(function (name) {
        var sheet = ss.getSheetByName(name);
        if (sheet && sheet.getLastRow() > 0 && sheet.getLastColumn() > 0) {
          tables[name] = sheet.getDataRange().getValues();
        } else {
          tables[name] = [];
        }
      });
      return jsonResponse({
        ok: true,
        spreadsheetName: ss.getName(),
        tables: tables,
        serverTime: new Date().toISOString()
      });
    }

    return jsonResponse({ ok: false, error: 'Action không được hỗ trợ: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var bodyText = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var payload = JSON.parse(bodyText);

    if (!verifyToken(payload.token)) {
      return jsonResponse({ ok: false, error: 'Sai mã bảo mật SYNC_TOKEN' });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var action = payload.action || 'push';

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        spreadsheetName: ss.getName(),
        sheets: ss.getSheets().map(function (s) { return s.getName(); }),
        serverTime: new Date().toISOString()
      });
    }

    if (action === 'pull') {
      var pulledTables = {};
      ALLOWED_SHEETS.forEach(function (name) {
        var sheet = ss.getSheetByName(name);
        if (sheet && sheet.getLastRow() > 0 && sheet.getLastColumn() > 0) {
          pulledTables[name] = sheet.getDataRange().getValues();
        } else {
          pulledTables[name] = [];
        }
      });
      return jsonResponse({
        ok: true,
        spreadsheetName: ss.getName(),
        tables: pulledTables,
        serverTime: new Date().toISOString()
      });
    }

    if (action === 'push' && payload.tables) {
      var writtenTabs = 0;
      ALLOWED_SHEETS.forEach(function (name) {
        var rows = payload.tables[name];
        if (!Array.isArray(rows) || rows.length === 0) return;
        var sheet = getOrCreateSheet(ss, name);
        var colCount = rows[0].length;
        var normalized = rows.map(function (row) {
          var copy = [];
          for (var i = 0; i < colCount; i++) {
            copy.push(row[i] === undefined ? '' : sanitizeCell(row[i]));
          }
          return copy;
        });
        sheet.clearContents();
        sheet.getRange(1, 1, normalized.length, colCount).setValues(normalized);
        sheet.setFrozenRows(1);
        writtenTabs++;
      });

      return jsonResponse({
        ok: true,
        spreadsheetName: ss.getName(),
        writtenTabs: writtenTabs,
        serverTime: new Date().toISOString()
      });
    }

    return jsonResponse({ ok: false, error: 'Payload không hợp lệ' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
`;
}

export interface SheetsNetworkResult<T = Record<string, unknown>> {
  ok: boolean;
  data?: T;
  error?: string;
}

/**
 * Calls the Apps Script Web App using CORS-safe text/plain POST (avoids OPTIONS preflight failures on script.google.com).
 */
export async function pingAppsScript(
  webAppUrl: string,
  token = ''
): Promise<SheetsNetworkResult<{ spreadsheetName?: string; sheets?: string[]; serverTime?: string }>> {
  const check = validateAppsScriptUrl(webAppUrl);
  if (!check.valid || !check.normalizedUrl) {
    return { ok: false, error: check.error };
  }
  try {
    const res = await fetch(check.normalizedUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({ action: 'ping', token: token.trim() || undefined }),
    });
    if (!res.ok) {
      return { ok: false, error: `Máy chủ Apps Script trả về mã lỗi HTTP ${res.status}` };
    }
    const json = (await res.json()) as {
      ok?: boolean;
      error?: string;
      spreadsheetName?: string;
      sheets?: string[];
      serverTime?: string;
    };
    if (!json.ok) {
      return { ok: false, error: json.error || 'Apps Script từ chối yêu cầu kết nối' };
    }
    return { ok: true, data: json };
  } catch {
    return {
      ok: false,
      error:
        'Không thể kết nối tới Apps Script. Hãy kiểm tra quyền triển khai "Ai có quyền truy cập: Bất kỳ ai (Anyone)" và thử lại.',
    };
  }
}

export async function pushStateToAppsScript(
  webAppUrl: string,
  state: SyncablePosState,
  token = ''
): Promise<SheetsNetworkResult<{ spreadsheetName?: string; writtenTabs?: number; serverTime?: string }>> {
  const check = validateAppsScriptUrl(webAppUrl);
  if (!check.valid || !check.normalizedUrl) {
    return { ok: false, error: check.error };
  }
  try {
    const tables = buildSheetPayload(state);
    const res = await fetch(check.normalizedUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({
        action: 'push',
        token: token.trim() || undefined,
        tables,
      }),
    });
    if (!res.ok) {
      return { ok: false, error: `Lỗi HTTP ${res.status} khi ghi lên Google Sheets` };
    }
    const json = (await res.json()) as {
      ok?: boolean;
      error?: string;
      spreadsheetName?: string;
      writtenTabs?: number;
      serverTime?: string;
    };
    if (!json.ok) {
      return { ok: false, error: json.error || 'Apps Script không thể lưu dữ liệu' };
    }
    return { ok: true, data: json };
  } catch {
    return {
      ok: false,
      error: 'Không thể đẩy dữ liệu lên Google Sheets. Kiểm tra lại URL Web App và kết nối mạng.',
    };
  }
}

export async function pullStateFromAppsScript(
  webAppUrl: string,
  fallback: SyncablePosState,
  token = ''
): Promise<SheetsNetworkResult<{ state: SyncablePosState; spreadsheetName?: string; serverTime?: string }>> {
  const check = validateAppsScriptUrl(webAppUrl);
  if (!check.valid || !check.normalizedUrl) {
    return { ok: false, error: check.error };
  }
  try {
    const res = await fetch(check.normalizedUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({
        action: 'pull',
        token: token.trim() || undefined,
      }),
    });
    if (!res.ok) {
      return { ok: false, error: `Lỗi HTTP ${res.status} khi đọc dữ liệu từ Google Sheets` };
    }
    const json = (await res.json()) as {
      ok?: boolean;
      error?: string;
      spreadsheetName?: string;
      tables?: Partial<Record<keyof SheetTabPayload, unknown[][]>>;
      serverTime?: string;
    };
    if (!json.ok) {
      return { ok: false, error: json.error || 'Apps Script từ chối tải dữ liệu' };
    }
    const mergedState = parseSheetPayload(json.tables, fallback);
    return {
      ok: true,
      data: {
        state: mergedState,
        spreadsheetName: json.spreadsheetName,
        serverTime: json.serverTime,
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Không thể tải dữ liệu từ Google Sheets. Kiểm tra quyền triển khai Web App.',
    };
  }
}
