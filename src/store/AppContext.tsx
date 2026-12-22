import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AUTH_STAFF,
  DEFAULT_INVENTORY_CATEGORIES,
  INITIAL_AUDIT_LOGS,
  INITIAL_CUSTOMERS,
  INITIAL_INV_TRANSACTIONS,
  INITIAL_INVENTORY,
  INITIAL_KDS_TICKETS,
  INITIAL_ORDERS,
  INITIAL_PERMISSIONS,
  INITIAL_PRODUCTS,
  INITIAL_PROMOTIONS,
  INITIAL_SHIFT,
  INITIAL_STAFF,
  INITIAL_STOCKTAKE_ITEMS,
  INITIAL_TABLES,
} from '../data/seedData';
import {
  AuditLogEntry,
  AuthUser,
  CafeTable,
  CartItem,
  CompletedOrder,
  Customer,
  InventoryCategoryOption,
  InventoryItem,
  InventoryTransaction,
  KdsStatus,
  KdsTicket,
  MemberTier,
  OrderRecord,
  OrderType,
  PendingVoidAction,
  PermissionItem,
  Product,
  Promotion,
  ScreenId,
  ShiftState,
  StaffMember,
  StocktakeItem,
  ToastMessage,
} from '../types';
import { formatVND, getCurrentTimeHHMM, getInitials, makeId } from '../utils/format';
import {
  authenticateAccount,
  authenticateStaffPin,
  calculateCartTotals,
  getDefaultScreenForRole,
  validateManagerPin,
} from '../utils/posLogic';
import { buildClearedPosState, buildSeedPosState, ClearDataMode } from '../utils/dataReset';
import {
  pingAppsScript,
  pullStateFromAppsScript,
  pushStateToAppsScript,
  SheetsSyncConfig,
  SheetsSyncLog,
  validateAppsScriptUrl,
} from '../utils/sheetsSync';
import {
  buildLanSyncSignature,
  createLanBackup,
  fetchLanInfo,
  fetchLanState,
  getLanClientId,
  LanServerInfo,
  LanSyncStatus,
  mergeRemoteKdsTimers,
  pushLanState,
} from '../utils/lanSync';

interface PersistedState {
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
  inventoryCategories: InventoryCategoryOption[];
  sampleDataCleared: boolean;
}

const STORAGE_KEY = 'chill-coffee-pos-state-v1';
const THEME_KEY = 'chill-coffee-theme';
const USER_KEY = 'chill-coffee-user-v1';
const SHEETS_CONFIG_KEY = 'chill-coffee-sheets-config-v1';

function loadInitialSheetsConfig(): SheetsSyncConfig {
  try {
    const raw = localStorage.getItem(SHEETS_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SheetsSyncConfig>;
      return {
        webAppUrl: typeof parsed.webAppUrl === 'string' ? parsed.webAppUrl : '',
        autoSync: Boolean(parsed.autoSync),
        lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
        spreadsheetName: typeof parsed.spreadsheetName === 'string' ? parsed.spreadsheetName : null,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    webAppUrl: '',
    autoSync: true,
    lastSyncedAt: null,
    spreadsheetName: null,
  };
}

function normalizePersistedState(partial: Partial<PersistedState>): PersistedState {
  return {
    products: Array.isArray(partial.products) ? partial.products : INITIAL_PRODUCTS,
    tables: Array.isArray(partial.tables) ? partial.tables : INITIAL_TABLES,
    kdsTickets: Array.isArray(partial.kdsTickets) ? partial.kdsTickets : INITIAL_KDS_TICKETS,
    inventory: Array.isArray(partial.inventory) ? partial.inventory : INITIAL_INVENTORY,
    invTransactions: Array.isArray(partial.invTransactions) ? partial.invTransactions : INITIAL_INV_TRANSACTIONS,
    customers: Array.isArray(partial.customers) ? partial.customers : INITIAL_CUSTOMERS,
    promotions: Array.isArray(partial.promotions) ? partial.promotions : INITIAL_PROMOTIONS,
    shift: partial.shift && typeof partial.shift === 'object' ? partial.shift : INITIAL_SHIFT,
    auditLogs: Array.isArray(partial.auditLogs) ? partial.auditLogs : INITIAL_AUDIT_LOGS,
    staff: Array.isArray(partial.staff) ? partial.staff : INITIAL_STAFF,
    permissions: Array.isArray(partial.permissions) ? partial.permissions : INITIAL_PERMISSIONS,
    completedOrders: Array.isArray(partial.completedOrders) ? partial.completedOrders : [],
    orders: Array.isArray(partial.orders) ? partial.orders : INITIAL_ORDERS,
    stocktakeItems: Array.isArray(partial.stocktakeItems) ? partial.stocktakeItems : INITIAL_STOCKTAKE_ITEMS,
    nextOrderSeq: typeof partial.nextOrderSeq === 'number' ? partial.nextOrderSeq : 131,
    pointsRate: typeof partial.pointsRate === 'number' ? partial.pointsRate : 2500,
    pointRedeemValue: typeof partial.pointRedeemValue === 'number' ? partial.pointRedeemValue : 100,
    inventoryCategories:
      Array.isArray(partial.inventoryCategories) && partial.inventoryCategories.length > 0
        ? partial.inventoryCategories
        : DEFAULT_INVENTORY_CATEGORIES,
    sampleDataCleared: Boolean(partial.sampleDataCleared),
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.products && parsed.tables && parsed.kdsTickets) {
        return normalizePersistedState(parsed);
      }
    }
  } catch {
    // Fallback to seed data
  }
  return normalizePersistedState({});
}

function loadInitialUser(): AuthUser | null {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return AUTH_STAFF[0];
    }
    const raw = localStorage.getItem(USER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AuthUser;
      if (parsed && parsed.id && parsed.name) return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

interface AppContextValue {
  currentUser: AuthUser | null;
  authStaff: AuthUser[];
  loginWithPin: (staffId: string, pin: string) => { ok: boolean; error?: string };
  loginWithAccount: (identifier: string, password: string) => { ok: boolean; error?: string };
  loginBiometric: () => void;
  logoutToSwitchShift: () => void;
  activeScreen: ScreenId;
  previousScreen: ScreenId;
  setActiveScreen: (screen: ScreenId) => void;
  goBackScreen: () => void;
  isDark: boolean;
  toggleTheme: () => void;
  orderType: OrderType;
  setOrderType: (t: OrderType) => void;
  activeTableId: string;
  setActiveTableId: (id: string) => void;
  activeCart: CartItem[];
  activeOrderNumber: string;
  selectedCustomerId: string | null;
  setSelectedCustomerId: (id: string | null) => void;
  appliedPromoCode: string | null;
  setAppliedPromoCode: (code: string | null) => void;
  customizeProduct: Product | null;
  openCustomize: (p: Product) => void;
  closeCustomize: () => void;
  checkoutOpen: boolean;
  openCheckout: (tableId?: string) => void;
  closeCheckout: () => void;
  pendingVoid: PendingVoidAction | null;
  requestVoidWithPin: (action: PendingVoidAction) => void;
  closeVoidModal: () => void;
  confirmVoidWithPin: (pin: string, reason: string) => { valid: boolean; error?: string };
  addToCart: (item: Omit<CartItem, 'id'>) => void;
  updateCartQty: (itemId: string, delta: number) => void;
  setCartQty: (itemId: string, qty: number) => void;
  removeCartItem: (itemId: string) => void;
  clearCart: () => void;
  sendOrderToKitchen: () => void;
  completeCheckout: (method: 'cash' | 'vietqr' | 'card', printBill: boolean, printStickers: boolean) => void;
  openOrderCheckout: (orderId: string) => void;
  reprintOrderBill: (orderId: string) => void;
  deleteOrder: (orderId: string, reason?: string) => void;
  updateStocktakeCount: (itemId: string, actual: number) => void;
  updateStocktakeReason: (itemId: string, reason: string) => void;
  addStocktakeItem: (item: Omit<StocktakeItem, 'id'>, alsoAddToInventory?: boolean) => StocktakeItem;
  updateStocktakeItem: (item: StocktakeItem) => void;
  deleteStocktakeItem: (itemId: string) => void;
  submitStocktakeReport: () => void;
  openTableInPos: (tableId: string) => void;
  addTable: (table: Pick<CafeTable, 'name' | 'area' | 'seats' | 'shape'>) => CafeTable;
  updateTable: (tableId: string, patch: Pick<CafeTable, 'name' | 'area' | 'seats' | 'shape'>) => void;
  deleteTable: (tableId: string) => boolean;
  transferTable: (fromId: string, toId: string) => void;
  mergeTables: (fromId: string, intoId: string) => void;
  toggleKdsItemChecked: (ticketId: string, itemId: string) => void;
  setKdsTicketStatus: (ticketId: string, status: KdsStatus) => void;
  markProductOutOfStock: (productId: string, reason?: string) => void;
  toggleProductAvailability: (productId: string) => void;
  saveProduct: (product: Product) => void;
  addNewProduct: (name: string, category: Product['category'], price: number) => Product;
  deleteProduct: (productId: string) => void;
  adjustInventory: (itemId: string, type: InventoryTransaction['type'], qtyValue: number, note: string) => void;
  addInventoryItem: (item: Omit<InventoryItem, 'id'>, alsoAddToStocktake?: boolean) => InventoryItem;
  updateInventoryItem: (item: InventoryItem) => void;
  deleteInventoryItem: (itemId: string) => void;
  addInventoryCategory: (label: string) => InventoryCategoryOption | null;
  updateInventoryCategory: (id: string, label: string) => boolean;
  deleteInventoryCategory: (id: string) => boolean;
  addCustomer: (name: string, phone: string) => Customer;
  updateCustomer: (customerId: string, patch: Pick<Customer, 'name' | 'phone' | 'tier'>) => void;
  deleteCustomer: (customerId: string) => void;
  adjustCustomerPoints: (customerId: string, delta: number, reason: string) => void;
  updatePointsConfig: (earnRate: number, redeemValue: number) => void;
  giftVoucherToCustomer: (customerId: string, code: string) => void;
  togglePromotion: (promoId: string) => void;
  togglePromotionFlag: (promoId: string, key: 'applyDineInTakeaway' | 'limitPerOrder' | 'nonStackable') => void;
  createPromotion: (promo: Omit<Promotion, 'id' | 'usedCount'>) => void;
  updatePromotion: (promo: Promotion) => void;
  deletePromotion: (promoId: string) => void;
  setDenominationCount: (denom: number, count: number) => void;
  setShiftVarianceNote: (note: string) => void;
  addCashFlow: (type: 'in' | 'out', amount: number, title: string) => void;
  updateCashFlow: (flowId: string, patch: { type: 'in' | 'out'; amount: number; title: string }) => void;
  deleteCashFlow: (flowId: string) => void;
  closeCurrentShift: () => boolean;
  reopenShift: (cashierName: string, openingCash: number) => void;
  togglePermission: (permId: string, role: 'manager' | 'cashier' | 'barista' | 'quickCashier') => void;
  toggleStaffActive: (staffId: string) => void;
  addStaffMember: (member: Omit<StaffMember, 'id'>) => StaffMember;
  updateStaffMember: (member: StaffMember) => void;
  deleteStaffMember: (staffId: string) => void;
  logAudit: (entry: Omit<AuditLogEntry, 'id' | 'time' | 'dateGroup'>) => void;
  state: PersistedState;
  sheetsConfig: SheetsSyncConfig;
  sheetsToken: string;
  sheetsSyncStatus: 'idle' | 'syncing' | 'error';
  sheetsLogs: SheetsSyncLog[];
  updateSheetsConfig: (patch: Partial<SheetsSyncConfig>) => void;
  setSheetsToken: (token: string) => void;
  testSheetsConnection: (overrideUrl?: string) => Promise<boolean>;
  pushToGoogleSheets: (silent?: boolean) => Promise<boolean>;
  pullFromGoogleSheets: () => Promise<boolean>;
  disconnectSheets: () => void;
  clearSampleData: (mode: ClearDataMode, alsoPushSheets?: boolean) => Promise<void>;
  restoreSampleData: () => void;
  lanSyncStatus: LanSyncStatus;
  lanInfo: LanServerInfo | null;
  lanLastSyncedAt: string | null;
  refreshLanState: () => Promise<boolean>;
  triggerLanBackup: () => Promise<boolean>;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [sheetsConfig, setSheetsConfig] = useState<SheetsSyncConfig>(() => loadInitialSheetsConfig());
  const [sheetsToken, setSheetsToken] = useState<string>('');
  const [sheetsSyncStatus, setSheetsSyncStatus] = useState<'idle' | 'syncing' | 'error'>('idle');
  const [sheetsLogs, setSheetsLogs] = useState<SheetsSyncLog[]>([]);
  const skipNextAutoSyncRef = useRef<boolean>(true);
  const stateRef = useRef<PersistedState>(state);
  stateRef.current = state;

  const [lanSyncStatus, setLanSyncStatus] = useState<LanSyncStatus>('connecting');
  const [lanInfo, setLanInfo] = useState<LanServerInfo | null>(null);
  const [lanLastSyncedAt, setLanLastSyncedAt] = useState<string | null>(null);
  const [lanRetryTick, setLanRetryTick] = useState<number>(0);
  const lanClientIdRef = useRef<string>(getLanClientId());
  const serverVersionRef = useRef<number>(0);
  const lastSyncedSignatureRef = useRef<string>('');
  const lanReadyRef = useRef<boolean>(false);
  const forceNextLanPushRef = useRef<boolean>(false);
  const lanPushTimerRef = useRef<number | null>(null);
  const isHydratingFromLanRef = useRef<boolean>(false);
  const lanPushInFlightRef = useRef<boolean>(false);

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => loadInitialUser());
  const [activeScreen, setActiveScreenState] = useState<ScreenId>(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('screen') as ScreenId | null;
    if (requested) return requested;
    return 'pos';
  });
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('overview');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [takeawayCart, setTakeawayCart] = useState<CartItem[]>([]);
  const [deliveryCart, setDeliveryCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>('dine-in');
  const [activeTableId, setActiveTableId] = useState<string>('t-04');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>('CHILL15');
  const [customizeProduct, setCustomizeProduct] = useState<Product | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState<boolean>(false);
  const [pendingVoid, setPendingVoid] = useState<PendingVoidAction | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const setActiveScreen = useCallback((next: ScreenId) => {
    setActiveScreenState((prev) => {
      if (prev !== next) setPreviousScreen(prev);
      return next;
    });
  }, []);

  const goBackScreen = useCallback(() => {
    setActiveScreenState((prev) => {
      const target = previousScreen && previousScreen !== prev ? previousScreen : 'overview';
      return target;
    });
  }, [previousScreen]);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(USER_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setState((prev) => ({
        ...prev,
        kdsTickets: prev.kdsTickets.map((t) => {
          if (t.status === 'done') return t;
          const nextSec = t.elapsedSeconds + 1;
          if (nextSec >= 60) {
            return { ...t, elapsedMinutes: t.elapsedMinutes + 1, elapsedSeconds: 0 };
          }
          return { ...t, elapsedSeconds: nextSec };
        }),
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleTheme = useCallback(() => setIsDark((d) => !d), []);

  const loginWithPin = useCallback(
    (staffId: string, pin: string) => {
      const res = authenticateStaffPin(staffId, pin, AUTH_STAFF);
      if (!res.ok || !res.user) {
        return { ok: false, error: res.error };
      }
      setCurrentUser(res.user);
      setActiveScreenState(getDefaultScreenForRole(res.user.role));
      setState((prev) => ({
        ...prev,
        shift: { ...prev.shift, cashierName: res.user!.name },
      }));
      pushToast(`Xin chào ${res.user.name} (${res.user.role})`, 'success');
      return { ok: true };
    },
    [pushToast]
  );

  const loginWithAccount = useCallback(
    (identifier: string, password: string) => {
      const res = authenticateAccount(identifier, password, AUTH_STAFF);
      if (!res.ok || !res.user) {
        return { ok: false, error: res.error };
      }
      setCurrentUser(res.user);
      setActiveScreenState(getDefaultScreenForRole(res.user.role));
      pushToast(`Đăng nhập thành công: ${res.user.name}`, 'success');
      return { ok: true };
    },
    [pushToast]
  );

  const loginBiometric = useCallback(() => {
    const owner = AUTH_STAFF.find((s) => s.role === 'Quản trị') ?? AUTH_STAFF[0];
    setCurrentUser(owner);
    setActiveScreenState('overview');
    pushToast(`Xác thực sinh trắc học thành công • ${owner.name}`, 'success');
  }, [pushToast]);

  const logoutToSwitchShift = useCallback(() => {
    setCurrentUser(null);
    pushToast('Đã khóa màn hình để đổi ca nhân viên', 'info');
  }, [pushToast]);

  const activeTable = useMemo(
    () => state.tables.find((t) => t.id === activeTableId) ?? state.tables[0],
    [state.tables, activeTableId]
  );

  const activeCart = useMemo(() => {
    if (orderType === 'takeaway') return takeawayCart;
    if (orderType === 'delivery') return deliveryCart;
    return activeTable?.items ?? [];
  }, [orderType, takeawayCart, deliveryCart, activeTable]);

  const activeOrderNumber = useMemo(() => {
    if (orderType === 'dine-in' && activeTable?.orderNumber) return activeTable.orderNumber;
    return `#0${state.nextOrderSeq}`;
  }, [orderType, activeTable, state.nextOrderSeq]);

  const mutateActiveCart = useCallback(
    (updater: (items: CartItem[]) => CartItem[]) => {
      if (orderType === 'takeaway') {
        setTakeawayCart((prev) => updater(prev));
      } else if (orderType === 'delivery') {
        setDeliveryCart((prev) => updater(prev));
      } else {
        setState((prev) => ({
          ...prev,
          tables: prev.tables.map((t) => {
            if (t.id !== activeTableId) return t;
            const nextItems = updater(t.items);
            return {
              ...t,
              items: nextItems,
              status: nextItems.length === 0 ? 'available' : t.status === 'available' ? 'occupied' : t.status,
              minutesOpen: nextItems.length === 0 ? undefined : t.minutesOpen ?? 1,
              orderNumber:
                nextItems.length === 0
                  ? undefined
                  : t.orderNumber ?? `#0${prev.nextOrderSeq}`,
            };
          }),
        }));
      }
    },
    [orderType, activeTableId]
  );

  const logAudit = useCallback((entry: Omit<AuditLogEntry, 'id' | 'time' | 'dateGroup'>) => {
    setState((prev) => ({
      ...prev,
      auditLogs: [
        { ...entry, id: makeId('al'), time: getCurrentTimeHHMM(), dateGroup: 'today' },
        ...prev.auditLogs,
      ],
    }));
  }, []);

  const requestVoidWithPin = useCallback((action: PendingVoidAction) => {
    setPendingVoid(action);
  }, []);

  const closeVoidModal = useCallback(() => {
    setPendingVoid(null);
  }, []);

  const confirmVoidWithPin = useCallback(
    (pin: string, reason: string) => {
      if (!pendingVoid) return { valid: false, error: 'Không có yêu cầu hủy nào đang chờ' };
      const res = validateManagerPin(pin, AUTH_STAFF);
      if (!res.valid || !res.approverName) {
        return { valid: false, error: res.error };
      }
      pendingVoid.onApproved(reason, res.approverName);
      logAudit({
        staffId: currentUser?.id ?? 'anh',
        staffName: `${pendingVoid.staffName} (Duyệt: ${res.approverName})`,
        actionType: 'cancel-item',
        actionLabel: pendingVoid.actionTitle,
        targetSummary: `${pendingVoid.orderNumber} • -${formatVND(pendingVoid.amount)} (${pendingVoid.detailText})`,
        reason,
        severity: 'high',
      });
      setPendingVoid(null);
      pushToast(`Quản lý ${res.approverName} đã duyệt hủy • Ghi nhận nhật ký bảo mật`, 'warning');
      return { valid: true };
    },
    [pendingVoid, currentUser, logAudit, pushToast]
  );

  const addToCart = useCallback(
    (item: Omit<CartItem, 'id'>) => {
      const id = makeId('ci');
      mutateActiveCart((prev) => {
        const match = prev.find(
          (i) =>
            i.productId === item.productId &&
            i.size === item.size &&
            i.sugar === item.sugar &&
            i.ice === item.ice &&
            i.note === item.note &&
            i.toppings.map((t) => t.id).sort().join(',') ===
              item.toppings.map((t) => t.id).sort().join(',')
        );
        if (match) {
          return prev.map((i) => (i.id === match.id ? { ...i, qty: Math.min(99, i.qty + item.qty) } : i));
        }
        return [...prev, { ...item, id }];
      });
      pushToast(`Đã thêm ${item.qty}x ${item.name} (${item.size})`, 'success');
    },
    [mutateActiveCart, pushToast]
  );

  const updateCartQty = useCallback(
    (itemId: string, delta: number) => {
      mutateActiveCart((prev) =>
        prev.map((item) => (item.id === itemId ? { ...item, qty: item.qty + delta } : item)).filter((item) => item.qty > 0)
      );
    },
    [mutateActiveCart]
  );

  const setCartQty = useCallback(
    (itemId: string, qty: number) => {
      const safe = Math.max(1, Math.min(99, Math.round(qty) || 1));
      mutateActiveCart((prev) => prev.map((i) => (i.id === itemId ? { ...i, qty: safe } : i)));
    },
    [mutateActiveCart]
  );

  const removeCartItem = useCallback((itemId: string) => {
    mutateActiveCart((prev) => prev.filter((i) => i.id !== itemId));
  }, [mutateActiveCart]);

  const clearCart = useCallback(() => {
    if (activeCart.length === 0) return;
    mutateActiveCart(() => []);
    pushToast('Đã xóa giỏ hàng hiện tại', 'warning');
  }, [activeCart.length, mutateActiveCart, pushToast]);

  const sendOrderToKitchen = useCallback(() => {
    if (activeCart.length === 0) {
      pushToast('Chưa có món trong đơn để báo bếp', 'warning');
      return;
    }
    const orderNum = activeOrderNumber;
    const channelLabel =
      orderType === 'dine-in'
        ? `Tại quán - ${activeTable?.name ?? 'Bàn 04'}`
        : orderType === 'takeaway'
          ? 'Mang về'
          : 'Giao hàng';

    const newTicket: KdsTicket = {
      id: makeId('kds'),
      orderNumber: orderNum,
      channelLabel,
      createdTime: getCurrentTimeHHMM(),
      elapsedMinutes: 0,
      elapsedSeconds: 0,
      status: 'pending',
      items: activeCart.map((c) => {
        const mods = [c.sugar ? `${c.sugar} Đường` : '', c.ice || '', ...c.toppings.map((t) => `+${t.name}`)]
          .filter(Boolean)
          .join(' • ');
        return {
          id: makeId('ki'),
          qty: c.qty,
          name: c.name,
          size: `Size ${c.size}`,
          modifiers: mods || 'Tiêu chuẩn',
          note: c.note || undefined,
          checked: false,
        };
      }),
    };

    const totals = calculateCartTotals(activeCart);
    const itemsSummary = activeCart.map((c) => `${c.qty}x ${c.name} (${c.size})`).join(', ');
    const orderRecord: OrderRecord = {
      id: `ord-${orderNum.replace('#', '')}`,
      orderNumber: orderNum,
      channel: orderType,
      channelLabel:
        orderType === 'dine-in'
          ? `${activeTable?.name ?? 'Bàn 04'} • ${
              activeTable?.area === 'garden' ? 'Sân vườn' : activeTable?.area === 'balcony' ? 'Ban công' : 'Tầng 1'
            }`
          : orderType === 'takeaway'
            ? 'Mang về'
            : 'Giao hàng',
      tableId: orderType === 'dine-in' ? activeTableId : undefined,
      status: 'preparing',
      paid: false,
      createdTime: getCurrentTimeHHMM(),
      itemsSummary,
      itemCount: totals.itemCount,
      total: totals.total,
      items: activeCart,
    };

    setState((prev) => {
      const existingIdx = prev.orders.findIndex((o) => o.orderNumber === orderNum);
      const nextOrders =
        existingIdx >= 0
          ? prev.orders.map((o, idx) => (idx === existingIdx ? { ...o, ...orderRecord } : o))
          : [orderRecord, ...prev.orders];
      return {
        ...prev,
        kdsTickets: [newTicket, ...prev.kdsTickets],
        orders: nextOrders,
        nextOrderSeq: orderType === 'dine-in' && activeTable?.orderNumber ? prev.nextOrderSeq : prev.nextOrderSeq + 1,
        tables:
          orderType === 'dine-in'
            ? prev.tables.map((t) =>
                t.id === activeTableId
                  ? { ...t, status: 'occupied', orderNumber: orderNum, minutesOpen: t.minutesOpen ?? 1 }
                  : t
              )
            : prev.tables,
      };
    });
    pushToast(`Đã gửi phiếu ${orderNum} xuống Quầy Pha Chế (KDS)`, 'success');
  }, [activeCart, activeOrderNumber, orderType, activeTable, activeTableId, pushToast]);

  const completeCheckout = useCallback(
    (method: 'cash' | 'vietqr' | 'card', printBill: boolean, printStickers: boolean) => {
      if (activeCart.length === 0) {
        pushToast('Giỏ hàng trống, không thể thanh toán', 'warning');
        return;
      }

      const subtotal = activeCart.reduce((s, i) => s + i.unitPrice * i.qty, 0);
      const promo = appliedPromoCode
        ? state.promotions.find((p) => p.code === appliedPromoCode && p.enabled)
        : undefined;
      const discount =
        promo && promo.discountValue && (!promo.minOrder || subtotal >= promo.minOrder)
          ? Math.min(subtotal, promo.discountValue)
          : 0;
      const total = Math.max(0, subtotal - discount);
      const orderNum = activeOrderNumber;
      const pointsEarned = Math.floor(total / state.pointsRate);

      const completedOrder: CompletedOrder = {
        id: makeId('ord'),
        orderNumber: orderNum,
        channel: orderType,
        tableName: orderType === 'dine-in' ? activeTable?.name : undefined,
        items: activeCart,
        subtotal,
        discount,
        total,
        paymentMethod: method,
        customerId: selectedCustomerId ?? undefined,
        promoCode: promo?.code,
        createdAt: `19/12/2026 • ${getCurrentTimeHHMM()}`,
      };

      setState((prev) => {
        const invDeltas: Record<string, number> = {};
        activeCart.forEach((ci) => {
          const prod = prev.products.find((p) => p.id === ci.productId);
          const recipe = prod?.recipeBySize[ci.size] ?? [];
          recipe.forEach((ing) => {
            if (!ing.inventoryId) return;
            const scaled = ing.unit === 'bộ' ? ing.qty * ci.qty : (ing.qty * ci.qty) / 1000;
            invDeltas[ing.inventoryId] = (invDeltas[ing.inventoryId] ?? 0) + scaled;
          });
        });

        const nextInventory = prev.inventory.map((item) => {
          const deduct = invDeltas[item.id];
          if (!deduct) return item;
          return { ...item, stock: Math.max(0, Number((item.stock - deduct).toFixed(2))) };
        });

        const nextShift: ShiftState = {
          ...prev.shift,
          cashRevenue: method === 'cash' ? prev.shift.cashRevenue + total : prev.shift.cashRevenue,
          qrCardRevenue: method !== 'cash' ? prev.shift.qrCardRevenue + total : prev.shift.qrCardRevenue,
        };

        const summary = activeCart.map((c) => `${c.qty}x ${c.name}`).join(', ');
        const nextCustomers = selectedCustomerId
          ? prev.customers.map((c) => {
              if (c.id !== selectedCustomerId) return c;
              const nextPts = c.points + pointsEarned;
              const nextTier: MemberTier = nextPts >= 2000 ? 'vip' : nextPts >= 500 ? 'gold' : 'silver';
              return {
                ...c,
                points: nextPts,
                totalSpent: c.totalSpent + total,
                tier: nextTier,
                lastVisit: `Hôm nay, ${getCurrentTimeHHMM()}`,
                orders: [
                  { id: makeId('co'), dateTime: `19/12/2026 • ${getCurrentTimeHHMM()}`, summary, total, pointsEarned },
                  ...c.orders,
                ],
              };
            })
          : prev.customers;

        const nextPromos = promo
          ? prev.promotions.map((p) => (p.id === promo.id ? { ...p, usedCount: p.usedCount + 1 } : p))
          : prev.promotions;

        const nextTables =
          orderType === 'dine-in'
            ? prev.tables.map((t) =>
                t.id === activeTableId
                  ? { ...t, status: 'available' as const, items: [], minutesOpen: undefined, orderNumber: undefined }
                  : t
              )
            : prev.tables;

        const completedOrderRec: OrderRecord = {
          id: `ord-${orderNum.replace('#', '')}`,
          orderNumber: orderNum,
          channel: orderType,
          channelLabel:
            orderType === 'dine-in'
              ? `${activeTable?.name ?? 'Tại quán'} • ${
                  activeTable?.area === 'garden' ? 'Sân vườn' : activeTable?.area === 'balcony' ? 'Ban công' : 'Tầng 1'
                }`
              : orderType === 'takeaway'
                ? 'Mang về'
                : 'Giao hàng',
          status: 'completed',
          paid: true,
          paymentMethod: method,
          createdTime: getCurrentTimeHHMM(),
          itemsSummary: activeCart.map((c) => `${c.qty}x ${c.name} (${c.size})`).join(', '),
          itemCount: activeCart.reduce((s, i) => s + i.qty, 0),
          total,
          customerName: selectedCustomerId
            ? prev.customers.find((c) => c.id === selectedCustomerId)?.name
            : undefined,
          items: activeCart,
        };

        const existsInOrders = prev.orders.some((o) => o.orderNumber === orderNum);
        const nextOrders = existsInOrders
          ? prev.orders.map((o) => (o.orderNumber === orderNum ? { ...o, ...completedOrderRec } : o))
          : [completedOrderRec, ...prev.orders];

        return {
          ...prev,
          inventory: nextInventory,
          shift: nextShift,
          customers: nextCustomers,
          promotions: nextPromos,
          tables: nextTables,
          orders: nextOrders,
          completedOrders: [completedOrder, ...prev.completedOrders],
          nextOrderSeq: prev.nextOrderSeq + 1,
        };
      });

      if (orderType === 'takeaway') setTakeawayCart([]);
      if (orderType === 'delivery') setDeliveryCart([]);
      setSelectedCustomerId(null);
      setCheckoutOpen(false);

      const printMsg = [printBill ? 'In bill' : '', printStickers ? 'In tem ly' : ''].filter(Boolean).join(' + ');
      pushToast(
        `Thanh toán ${orderNum} thành công (${formatVND(total)})${printMsg ? ` • ${printMsg}` : ''}`,
        'success'
      );
    },
    [activeCart, appliedPromoCode, state.promotions, state.pointsRate, activeOrderNumber, orderType, activeTable, activeTableId, selectedCustomerId, pushToast]
  );

  const openTableInPos = useCallback((tableId: string) => {
    setOrderType('dine-in');
    setActiveTableId(tableId);
    setActiveScreen('pos');
  }, []);

  const openCheckout = useCallback((tableId?: string) => {
    if (tableId) {
      setOrderType('dine-in');
      setActiveTableId(tableId);
    }
    setCheckoutOpen(true);
  }, []);

  const openOrderCheckout = useCallback(
    (orderId: string) => {
      const ord = state.orders.find((o) => o.id === orderId);
      if (!ord) return;
      if (ord.tableId) {
        setOrderType('dine-in');
        setActiveTableId(ord.tableId);
        setCheckoutOpen(true);
      } else {
        setState((prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId ? { ...o, paid: true, status: 'completed', paymentMethod: 'vietqr' } : o
          ),
          shift: { ...prev.shift, qrCardRevenue: prev.shift.qrCardRevenue + ord.total },
        }));
        pushToast(`Đã thu tiền đơn ${ord.orderNumber} (${formatVND(ord.total)})`, 'success');
      }
    },
    [state.orders, pushToast]
  );

  const reprintOrderBill = useCallback(
    (orderId: string) => {
      const ord = state.orders.find((o) => o.id === orderId);
      if (!ord) return;
      pushToast(`Đang in lại hóa đơn ${ord.orderNumber} (${ord.channelLabel})`, 'info');
    },
    [state.orders, pushToast]
  );

  const updateStocktakeCount = useCallback((itemId: string, actual: number) => {
    const safe = Math.max(0, Number(actual.toFixed(2)));
    setState((prev) => ({
      ...prev,
      stocktakeItems: prev.stocktakeItems.map((item) =>
        item.id === itemId ? { ...item, actual: safe, checked: true } : item
      ),
    }));
  }, []);

  const updateStocktakeReason = useCallback((itemId: string, reason: string) => {
    setState((prev) => ({
      ...prev,
      stocktakeItems: prev.stocktakeItems.map((item) =>
        item.id === itemId ? { ...item, reason } : item
      ),
    }));
  }, []);

  const submitStocktakeReport = useCallback(() => {
    const staffName = currentUser?.name ?? state.shift.cashierName;
    const code = `KK-${String(Math.floor(100 + Math.random() * 899))}`;
    setState((prev) => {
      const changed = prev.stocktakeItems.filter((s) => Number((s.actual - s.expected).toFixed(2)) !== 0);
      const newTxs: InventoryTransaction[] = changed.map((s) => ({
        id: makeId('itx'),
        type: 'stocktake',
        code,
        itemName: s.name,
        qtyDelta: Number((s.actual - s.expected).toFixed(2)),
        unit: s.unit,
        note: s.reason || 'Kiểm kho cuối ca trên thiết bị di động',
        staff: staffName,
        createdAt: `19/12/2026 • ${getCurrentTimeHHMM()}`,
      }));
      const nextInventory = prev.inventory.map((inv) => {
        const match = prev.stocktakeItems.find((s) => s.inventoryId === inv.id && s.unit === inv.unit);
        return match ? { ...inv, stock: match.actual } : inv;
      });
      return {
        ...prev,
        inventory: nextInventory,
        invTransactions: [...newTxs, ...prev.invTransactions],
        stocktakeItems: prev.stocktakeItems.map((s) => ({ ...s, expected: s.actual, checked: true })),
      };
    });
    pushToast(`Đã gửi phiếu kiểm kho cuối ca ${code} thành công`, 'success');
  }, [currentUser, state.shift.cashierName, pushToast]);

  const transferTable = useCallback(
    (fromId: string, toId: string) => {
      if (fromId === toId) return;
      const fromT = state.tables.find((t) => t.id === fromId);
      const toT = state.tables.find((t) => t.id === toId);
      if (!fromT || !toT || fromT.items.length === 0) {
        pushToast('Bàn nguồn đang trống, không thể chuyển', 'warning');
        return;
      }
      if (toT.status !== 'available') {
        pushToast(`${toT.name} đang có khách, hãy chọn bàn trống hoặc dùng Gộp bàn`, 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        tables: prev.tables.map((t) => {
          if (t.id === fromId) return { ...t, status: 'available', items: [], minutesOpen: undefined, orderNumber: undefined };
          if (t.id === toId) return { ...t, status: fromT.status, items: fromT.items, minutesOpen: fromT.minutesOpen ?? 1, orderNumber: fromT.orderNumber };
          return t;
        }),
      }));
      setActiveTableId(toId);
      pushToast(`Đã chuyển đơn từ ${fromT.name} sang ${toT.name}`, 'success');
    },
    [state.tables, pushToast]
  );

  const mergeTables = useCallback(
    (fromId: string, intoId: string) => {
      if (fromId === intoId) return;
      const fromT = state.tables.find((t) => t.id === fromId);
      const intoT = state.tables.find((t) => t.id === intoId);
      if (!fromT || !intoT || fromT.items.length === 0) {
        pushToast('Chọn bàn có món để gộp', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        tables: prev.tables.map((t) => {
          if (t.id === fromId) return { ...t, status: 'available', items: [], minutesOpen: undefined, orderNumber: undefined };
          if (t.id === intoId) {
            return {
              ...t,
              status: t.status === 'billing' ? 'billing' : 'occupied',
              items: [...t.items, ...fromT.items],
              minutesOpen: Math.max(t.minutesOpen ?? 1, fromT.minutesOpen ?? 1),
              orderNumber: t.orderNumber ?? fromT.orderNumber,
            };
          }
          return t;
        }),
      }));
      setActiveTableId(intoId);
      pushToast(`Đã gộp ${fromT.name} vào ${intoT.name}`, 'success');
    },
    [state.tables, pushToast]
  );

  const toggleKdsItemChecked = useCallback((ticketId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      kdsTickets: prev.kdsTickets.map((t) =>
        t.id !== ticketId ? t : { ...t, items: t.items.map((i) => (i.id === itemId ? { ...i, checked: !i.checked } : i)) }
      ),
    }));
  }, []);

  const setKdsTicketStatus = useCallback(
    (ticketId: string, status: KdsStatus) => {
      const ticket = state.kdsTickets.find((t) => t.id === ticketId);
      setState((prev) => ({
        ...prev,
        kdsTickets: prev.kdsTickets.map((t) => (t.id === ticketId ? { ...t, status } : t)),
      }));
      if (ticket) {
        pushToast(
          status === 'done'
            ? `Hoàn thành phiếu ${ticket.orderNumber} (${ticket.channelLabel})`
            : status === 'preparing'
              ? `Đang pha chế phiếu ${ticket.orderNumber}`
              : `Đưa phiếu ${ticket.orderNumber} về hàng chờ`,
          status === 'done' ? 'success' : 'info'
        );
      }
    },
    [state.kdsTickets, pushToast]
  );

  const markProductOutOfStock = useCallback(
    (productId: string, reason = 'Quầy pha chế báo hết nguyên liệu') => {
      const prod = state.products.find((p) => p.id === productId);
      if (!prod) return;
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === productId ? { ...p, available: false } : p)),
      }));
      logAudit({
        staffId: 'nam',
        staffName: 'Lê Hoàng Nam (Pha chế)',
        actionType: 'out-of-stock',
        actionLabel: 'Báo hết nguyên liệu',
        targetSummary: prod.name,
        reason,
        severity: 'low',
      });
      pushToast(`Đã tạm ngừng bán: ${prod.name}`, 'warning');
    },
    [state.products, logAudit, pushToast]
  );

  const toggleProductAvailability = useCallback(
    (productId: string) => {
      const prod = state.products.find((p) => p.id === productId);
      if (!prod) return;
      const next = !prod.available;
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === productId ? { ...p, available: next } : p)),
      }));
      pushToast(`${prod.name}: ${next ? 'Đã mở bán lại' : 'Đã đánh dấu hết món'}`, next ? 'success' : 'warning');
    },
    [state.products, pushToast]
  );

  const saveProduct = useCallback(
    (updated: Product) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === updated.id ? updated : p)),
      }));
      pushToast(`Đã lưu công thức & giá vốn: ${updated.name}`, 'success');
    },
    [pushToast]
  );

  const addNewProduct = useCallback(
    (name: string, category: Product['category'], price: number): Product => {
      const newProd: Product = {
        id: makeId('p'),
        name: name.trim(),
        category,
        basePrice: Math.max(0, price - 5000),
        displayPrice: price,
        sizePrices: { S: Math.max(0, price - 5000), M: price, L: price + 7000 },
        image: '',
        available: true,
        isDrink: category !== 'pastry',
        recipeBySize: {
          S: [{ id: makeId('ing'), name: 'Ly & nắp tiêu chuẩn', qty: 1, unit: 'bộ', costPerUnit: 1000 }],
          M: [{ id: makeId('ing'), name: 'Ly & nắp tiêu chuẩn', qty: 1, unit: 'bộ', costPerUnit: 1000 }],
          L: [{ id: makeId('ing'), name: 'Ly & nắp tiêu chuẩn', qty: 1, unit: 'bộ', costPerUnit: 1200 }],
        },
      };
      setState((prev) => ({ ...prev, products: [newProd, ...prev.products] }));
      pushToast(`Đã thêm món mới: ${newProd.name}`, 'success');
      return newProd;
    },
    [pushToast]
  );

  const deleteProduct = useCallback(
    (productId: string) => {
      const target = stateRef.current.products.find((p) => p.id === productId);
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== productId),
      }));
      if (customizeProduct?.id === productId) setCustomizeProduct(null);
      if (target) pushToast(`Đã xóa món "${target.name}" khỏi thực đơn`, 'warning');
    },
    [customizeProduct, pushToast]
  );

  const adjustInventory = useCallback(
    (itemId: string, type: InventoryTransaction['type'], qtyValue: number, note: string) => {
      const target = state.inventory.find((i) => i.id === itemId);
      if (!target) return;
      const prefix = type === 'import' ? 'PN' : type === 'stocktake' ? 'KK' : 'XH';
      const code = `${prefix}-${String(Math.floor(100 + Math.random() * 899))}`;
      const newStock =
        type === 'import'
          ? Number((target.stock + Math.abs(qtyValue)).toFixed(2))
          : type === 'waste'
            ? Math.max(0, Number((target.stock - Math.abs(qtyValue)).toFixed(2)))
            : Math.max(0, Number(qtyValue.toFixed(2)));
      const delta = Number((newStock - target.stock).toFixed(2));

      setState((prev) => ({
        ...prev,
        inventory: prev.inventory.map((i) => (i.id === itemId ? { ...i, stock: newStock } : i)),
        stocktakeItems: prev.stocktakeItems.map((s) =>
          s.inventoryId === itemId ? { ...s, expected: newStock, actual: newStock } : s
        ),
        invTransactions: [
          {
            id: makeId('itx'),
            type,
            code,
            itemName: target.name,
            qtyDelta: delta,
            unit: target.unit,
            note: note || (type === 'import' ? 'Nhập bổ sung kho' : type === 'waste' ? 'Xuất hủy hao hụt' : 'Kiểm kê thực tế'),
            staff: prev.shift.cashierName,
            createdAt: `19/12/2026 • ${getCurrentTimeHHMM()}`,
          },
          ...prev.invTransactions,
        ],
      }));
      pushToast(`${code}: Đã cập nhật ${target.name} (${newStock} ${target.unit})`, type === 'waste' ? 'warning' : 'success');
    },
    [state.inventory, pushToast]
  );

  const addInventoryItem = useCallback(
    (item: Omit<InventoryItem, 'id'>, alsoAddToStocktake = true): InventoryItem => {
      const catLabel =
        stateRef.current.inventoryCategories.find((c) => c.id === item.category)?.label ??
        item.categoryLabel ??
        'Khác';
      const created: InventoryItem = {
        ...item,
        id: makeId('inv'),
        code: item.code.trim().toUpperCase() || `NL-${String(stateRef.current.inventory.length + 1).padStart(3, '0')}`,
        name: item.name.trim(),
        categoryLabel: catLabel,
        unit: item.unit.trim() || 'cái',
        stock: Math.max(0, Number(item.stock) || 0),
        minThreshold: Math.max(0, Number(item.minThreshold) || 0),
        maxCapacity: Math.max(1, Number(item.maxCapacity) || Math.max(10, Number(item.stock) || 10)),
        avgCost: Math.max(0, Number(item.avgCost) || 0),
      };
      const linkedStocktake: StocktakeItem = {
        id: makeId('st'),
        inventoryId: created.id,
        name: created.name,
        category: created.category,
        urgent: created.stock <= created.minThreshold,
        expected: created.stock,
        actual: created.stock,
        step: created.unit === 'kg' || created.unit === 'lít' ? 0.5 : 1,
        unit: created.unit,
        unitCost: created.avgCost,
        checked: false,
        reason: '',
      };
      setState((prev) => ({
        ...prev,
        inventory: [created, ...prev.inventory],
        stocktakeItems: alsoAddToStocktake ? [linkedStocktake, ...prev.stocktakeItems] : prev.stocktakeItems,
      }));
      pushToast(
        alsoAddToStocktake
          ? `Đã thêm nguyên liệu "${created.name}" vào Kho & Kiểm kho`
          : `Đã thêm nguyên liệu "${created.name}" vào Kho`,
        'success'
      );
      return created;
    },
    [pushToast]
  );

  const updateInventoryItem = useCallback(
    (item: InventoryItem) => {
      const catLabel =
        stateRef.current.inventoryCategories.find((c) => c.id === item.category)?.label ??
        item.categoryLabel ??
        'Khác';
      const normalizedItem: InventoryItem = { ...item, categoryLabel: catLabel };
      setState((prev) => ({
        ...prev,
        inventory: prev.inventory.map((i) => (i.id === item.id ? normalizedItem : i)),
        stocktakeItems: prev.stocktakeItems.map((s) =>
          s.inventoryId === item.id
            ? {
                ...s,
                name: normalizedItem.name,
                category: normalizedItem.category,
                unit: normalizedItem.unit,
                unitCost: normalizedItem.avgCost,
                expected: normalizedItem.stock,
                urgent: normalizedItem.stock <= normalizedItem.minThreshold,
              }
            : s
        ),
      }));
      pushToast(`Đã cập nhật nguyên liệu "${item.name}"`, 'success');
    },
    [pushToast]
  );

  const deleteInventoryItem = useCallback(
    (itemId: string) => {
      const target = stateRef.current.inventory.find((i) => i.id === itemId);
      setState((prev) => ({
        ...prev,
        inventory: prev.inventory.filter((i) => i.id !== itemId),
        stocktakeItems: prev.stocktakeItems.filter((s) => s.inventoryId !== itemId),
      }));
      if (target) pushToast(`Đã xóa nguyên liệu "${target.name}"`, 'warning');
    },
    [pushToast]
  );

  const addInventoryCategory = useCallback(
    (rawLabel: string): InventoryCategoryOption | null => {
      const label = rawLabel.trim();
      if (!label) {
        pushToast('Vui lòng nhập tên nhóm hàng', 'warning');
        return null;
      }
      const existing = stateRef.current.inventoryCategories.find(
        (c) => c.label.trim().toLowerCase() === label.toLowerCase()
      );
      if (existing) {
        pushToast(`Nhóm hàng "${existing.label}" đã tồn tại`, 'info');
        return existing;
      }
      const created: InventoryCategoryOption = {
        id: makeId('cat'),
        label,
      };
      setState((prev) => ({
        ...prev,
        inventoryCategories: [...prev.inventoryCategories, created],
      }));
      pushToast(`Đã thêm nhóm hàng "${created.label}"`, 'success');
      return created;
    },
    [pushToast]
  );

  const updateInventoryCategory = useCallback(
    (id: string, rawLabel: string): boolean => {
      const label = rawLabel.trim();
      if (!label) {
        pushToast('Tên nhóm hàng không được để trống', 'warning');
        return false;
      }
      const duplicate = stateRef.current.inventoryCategories.find(
        (c) => c.id !== id && c.label.trim().toLowerCase() === label.toLowerCase()
      );
      if (duplicate) {
        pushToast(`Nhóm hàng "${duplicate.label}" đã tồn tại`, 'warning');
        return false;
      }
      setState((prev) => ({
        ...prev,
        inventoryCategories: prev.inventoryCategories.map((c) =>
          c.id === id ? { ...c, label } : c
        ),
        inventory: prev.inventory.map((i) =>
          i.category === id ? { ...i, categoryLabel: label } : i
        ),
      }));
      pushToast(`Đã đổi tên nhóm hàng thành "${label}"`, 'success');
      return true;
    },
    [pushToast]
  );

  const deleteInventoryCategory = useCallback(
    (id: string): boolean => {
      if (stateRef.current.inventoryCategories.length <= 1) {
        pushToast('Cần giữ lại ít nhất 1 nhóm hàng', 'warning');
        return false;
      }
      const target = stateRef.current.inventoryCategories.find((c) => c.id === id);
      if (!target) return false;
      const usedInInv = stateRef.current.inventory.filter((i) => i.category === id).length;
      const usedInSt = stateRef.current.stocktakeItems.filter((s) => s.category === id).length;
      if (usedInInv > 0 || usedInSt > 0) {
        pushToast(
          `Không thể xóa "${target.label}" vì đang có ${usedInInv} mặt hàng kho & ${usedInSt} mục kiểm kho sử dụng`,
          'warning'
        );
        return false;
      }
      setState((prev) => ({
        ...prev,
        inventoryCategories: prev.inventoryCategories.filter((c) => c.id !== id),
      }));
      pushToast(`Đã xóa nhóm hàng "${target.label}"`, 'warning');
      return true;
    },
    [pushToast]
  );

  const addStocktakeItem = useCallback(
    (item: Omit<StocktakeItem, 'id'>, alsoAddToInventory = true): StocktakeItem => {
      let linkedInventoryId = item.inventoryId;
      let nextInventory: InventoryItem | null = null;

      if (alsoAddToInventory && !linkedInventoryId) {
        linkedInventoryId = makeId('inv');
        const categoryLabel =
          stateRef.current.inventoryCategories.find((c) => c.id === item.category)?.label ?? 'Khác';
        nextInventory = {
          id: linkedInventoryId,
          code: `NL-${String(stateRef.current.inventory.length + 1).padStart(3, '0')}`,
          name: item.name.trim(),
          category: item.category,
          categoryLabel,
          stock: Math.max(0, Number(item.expected) || 0),
          unit: item.unit.trim() || 'cái',
          minThreshold: Math.max(1, Math.round((Number(item.expected) || 5) * 0.3)),
          maxCapacity: Math.max(10, Math.round((Number(item.expected) || 10) * 1.5)),
          avgCost: Math.max(0, Number(item.unitCost) || 0),
        };
      }

      const created: StocktakeItem = {
        ...item,
        id: makeId('st'),
        inventoryId: linkedInventoryId,
        name: item.name.trim(),
        unit: item.unit.trim() || 'cái',
        expected: Math.max(0, Number(item.expected) || 0),
        actual: Math.max(0, Number(item.actual) || 0),
        step: Math.max(0.1, Number(item.step) || 1),
        unitCost: Math.max(0, Number(item.unitCost) || 0),
        checked: false,
        reason: item.reason.trim(),
      };

      setState((prev) => ({
        ...prev,
        stocktakeItems: [created, ...prev.stocktakeItems],
        inventory: nextInventory ? [nextInventory, ...prev.inventory] : prev.inventory,
      }));
      pushToast(
        nextInventory
          ? `Đã thêm "${created.name}" vào Kiểm kho & đồng bộ Kho tổng`
          : `Đã thêm "${created.name}" vào danh sách Kiểm kho`,
        'success'
      );
      return created;
    },
    [pushToast]
  );

  const updateStocktakeItem = useCallback(
    (item: StocktakeItem) => {
      const catLabel =
        stateRef.current.inventoryCategories.find((c) => c.id === item.category)?.label;
      setState((prev) => ({
        ...prev,
        stocktakeItems: prev.stocktakeItems.map((s) => (s.id === item.id ? item : s)),
        inventory: item.inventoryId
          ? prev.inventory.map((i) =>
              i.id === item.inventoryId
                ? {
                    ...i,
                    name: item.name,
                    category: item.category,
                    categoryLabel: catLabel ?? i.categoryLabel,
                    unit: item.unit,
                    avgCost: item.unitCost,
                  }
                : i
            )
          : prev.inventory,
      }));
      pushToast(`Đã cập nhật mục kiểm kho "${item.name}"`, 'success');
    },
    [pushToast]
  );

  const deleteStocktakeItem = useCallback(
    (itemId: string) => {
      const target = stateRef.current.stocktakeItems.find((s) => s.id === itemId);
      setState((prev) => ({
        ...prev,
        stocktakeItems: prev.stocktakeItems.filter((s) => s.id !== itemId),
      }));
      if (target) pushToast(`Đã xóa "${target.name}" khỏi danh sách kiểm kho`, 'warning');
    },
    [pushToast]
  );

  const addTable = useCallback(
    (table: Pick<CafeTable, 'name' | 'area' | 'seats' | 'shape'>): CafeTable => {
      const created: CafeTable = {
        id: makeId('tbl'),
        name: table.name.trim(),
        area: table.area,
        seats: Math.max(1, Math.round(table.seats) || 2),
        shape: table.shape,
        status: 'available',
        items: [],
      };
      setState((prev) => ({ ...prev, tables: [...prev.tables, created] }));
      pushToast(`Đã thêm ${created.name} (${created.seats} chỗ)`, 'success');
      return created;
    },
    [pushToast]
  );

  const updateTable = useCallback(
    (tableId: string, patch: Pick<CafeTable, 'name' | 'area' | 'seats' | 'shape'>) => {
      setState((prev) => ({
        ...prev,
        tables: prev.tables.map((t) =>
          t.id === tableId
            ? { ...t, name: patch.name.trim(), area: patch.area, seats: Math.max(1, Math.round(patch.seats) || 2), shape: patch.shape }
            : t
        ),
      }));
      pushToast(`Đã cập nhật thông tin ${patch.name.trim()}`, 'success');
    },
    [pushToast]
  );

  const deleteTable = useCallback(
    (tableId: string): boolean => {
      const target = stateRef.current.tables.find((t) => t.id === tableId);
      if (!target) return false;
      if (target.items.length > 0 || target.status !== 'available') {
        pushToast(`Không thể xóa ${target.name} khi đang có khách hoặc đơn chờ thanh toán`, 'error');
        return false;
      }
      const remaining = stateRef.current.tables.filter((t) => t.id !== tableId);
      setState((prev) => ({ ...prev, tables: prev.tables.filter((t) => t.id !== tableId) }));
      if (activeTableId === tableId && remaining[0]) {
        setActiveTableId(remaining[0].id);
      }
      pushToast(`Đã xóa ${target.name}`, 'warning');
      return true;
    },
    [activeTableId, pushToast]
  );

  const deleteOrder = useCallback(
    (orderId: string, reason = 'Hủy đơn theo phê duyệt Quản lý') => {
      const target = stateRef.current.orders.find((o) => o.id === orderId);
      if (!target) return;
      setState((prev) => ({
        ...prev,
        orders: prev.orders.filter((o) => o.id !== orderId),
        kdsTickets: prev.kdsTickets.filter((k) => k.orderNumber !== target.orderNumber),
        tables: target.tableId && !target.paid
          ? prev.tables.map((t) =>
              t.id === target.tableId && t.orderNumber === target.orderNumber
                ? { ...t, status: 'available', items: [], orderNumber: undefined, minutesOpen: undefined }
                : t
            )
          : prev.tables,
      }));
      logAudit({
        staffId: currentUser?.id ?? 'ql',
        staffName: currentUser?.name ?? 'Quản lý',
        actionType: 'cancel-item',
        actionLabel: 'Hủy / Xóa đơn hàng',
        targetSummary: `${target.orderNumber} • -${formatVND(target.total)} (${target.channelLabel})`,
        reason,
        severity: 'high',
      });
      pushToast(`Đã xóa đơn ${target.orderNumber}`, 'warning');
    },
    [currentUser, logAudit, pushToast]
  );

  const addCustomer = useCallback(
    (name: string, phone: string): Customer => {
      const c: Customer = {
        id: makeId('cust'),
        name: name.trim(),
        initials: getInitials(name),
        phone: phone.trim(),
        tier: 'silver',
        points: 0,
        totalSpent: 0,
        lastVisit: `Hôm nay, ${getCurrentTimeHHMM()}`,
        favorites: [],
        orders: [],
      };
      setState((prev) => ({ ...prev, customers: [c, ...prev.customers] }));
      pushToast(`Đã thêm khách hàng: ${c.name}`, 'success');
      return c;
    },
    [pushToast]
  );

  const updateCustomer = useCallback(
    (customerId: string, patch: Pick<Customer, 'name' | 'phone' | 'tier'>) => {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId
            ? {
                ...c,
                name: patch.name.trim(),
                initials: getInitials(patch.name),
                phone: patch.phone.trim(),
                tier: patch.tier,
              }
            : c
        ),
      }));
      pushToast(`Đã cập nhật thông tin khách hàng "${patch.name.trim()}"`, 'success');
    },
    [pushToast]
  );

  const deleteCustomer = useCallback(
    (customerId: string) => {
      const target = stateRef.current.customers.find((c) => c.id === customerId);
      setState((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== customerId),
      }));
      if (selectedCustomerId === customerId) setSelectedCustomerId(null);
      if (target) pushToast(`Đã xóa khách hàng "${target.name}"`, 'warning');
    },
    [selectedCustomerId, pushToast]
  );

  const adjustCustomerPoints = useCallback(
    (customerId: string, delta: number, reason: string) => {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => {
          if (c.id !== customerId) return c;
          const nextPts = Math.max(0, c.points + delta);
          const nextTier: MemberTier = nextPts >= 2000 ? 'vip' : nextPts >= 500 ? 'gold' : 'silver';
          return { ...c, points: nextPts, tier: nextTier };
        }),
      }));
      pushToast(`Đã điều chỉnh ${delta > 0 ? `+${delta}` : delta} điểm (${reason})`, 'success');
    },
    [pushToast]
  );

  const updatePointsConfig = useCallback(
    (earnRate: number, redeemValue: number) => {
      setState((prev) => ({ ...prev, pointsRate: Math.max(100, earnRate), pointRedeemValue: Math.max(10, redeemValue) }));
      pushToast('Đã lưu cài đặt quy đổi điểm thành viên', 'success');
    },
    [pushToast]
  );

  const giftVoucherToCustomer = useCallback(
    (customerId: string, code: string) => {
      const cust = state.customers.find((c) => c.id === customerId);
      if (!cust) return;
      pushToast(`Đã gửi mã ưu đãi ${code} tới ${cust.name} (${cust.phone})`, 'success');
    },
    [state.customers, pushToast]
  );

  const togglePromotion = useCallback((promoId: string) => {
    setState((prev) => ({
      ...prev,
      promotions: prev.promotions.map((p) => (p.id === promoId ? { ...p, enabled: !p.enabled } : p)),
    }));
  }, []);

  const togglePromotionFlag = useCallback(
    (promoId: string, key: 'applyDineInTakeaway' | 'limitPerOrder' | 'nonStackable') => {
      setState((prev) => ({
        ...prev,
        promotions: prev.promotions.map((p) => (p.id === promoId ? { ...p, [key]: !p[key] } : p)),
      }));
    },
    []
  );

  const createPromotion = useCallback(
    (promo: Omit<Promotion, 'id' | 'usedCount'>) => {
      setState((prev) => ({
        ...prev,
        promotions: [{ ...promo, id: makeId('promo'), usedCount: 0 }, ...prev.promotions],
      }));
      pushToast(`Đã tạo & kích hoạt: ${promo.title}`, 'success');
    },
    [pushToast]
  );

  const updatePromotion = useCallback(
    (promo: Promotion) => {
      setState((prev) => ({
        ...prev,
        promotions: prev.promotions.map((p) => (p.id === promo.id ? promo : p)),
      }));
      pushToast(`Đã cập nhật ưu đãi: ${promo.title}`, 'success');
    },
    [pushToast]
  );

  const deletePromotion = useCallback(
    (promoId: string) => {
      const target = stateRef.current.promotions.find((p) => p.id === promoId);
      setState((prev) => ({
        ...prev,
        promotions: prev.promotions.filter((p) => p.id !== promoId),
      }));
      if (target?.code && appliedPromoCode === target.code) {
        setAppliedPromoCode(null);
      }
      if (target) pushToast(`Đã xóa ưu đãi "${target.title}"`, 'warning');
    },
    [appliedPromoCode, pushToast]
  );

  const setDenominationCount = useCallback((denom: number, count: number) => {
    setState((prev) => ({
      ...prev,
      shift: { ...prev.shift, denominations: { ...prev.shift.denominations, [denom]: Math.max(0, Math.round(count) || 0) } },
    }));
  }, []);

  const setShiftVarianceNote = useCallback((note: string) => {
    setState((prev) => ({ ...prev, shift: { ...prev.shift, varianceNote: note } }));
  }, []);

  const addCashFlow = useCallback(
    (type: 'in' | 'out', amount: number, title: string) => {
      const code = `${type === 'out' ? 'Phiếu chi #PC' : 'Phiếu thu #PT'}-${String(Math.floor(44 + Math.random() * 50))}`;
      setState((prev) => ({
        ...prev,
        shift: {
          ...prev.shift,
          cashFlows: [
            { id: makeId('cf'), type, amount: Math.abs(amount), title, code, time: getCurrentTimeHHMM(), hasAttachment: false },
            ...prev.shift.cashFlows,
          ],
        },
      }));
      pushToast(`Đã lập ${code}: ${type === 'out' ? '-' : '+'}${formatVND(amount)}`, 'success');
    },
    [pushToast]
  );

  const updateCashFlow = useCallback(
    (flowId: string, patch: { type: 'in' | 'out'; amount: number; title: string }) => {
      setState((prev) => ({
        ...prev,
        shift: {
          ...prev.shift,
          cashFlows: prev.shift.cashFlows.map((cf) =>
            cf.id === flowId
              ? { ...cf, type: patch.type, amount: Math.abs(patch.amount), title: patch.title.trim() }
              : cf
          ),
        },
      }));
      pushToast(`Đã cập nhật phiếu thu/chi "${patch.title.trim()}"`, 'success');
    },
    [pushToast]
  );

  const deleteCashFlow = useCallback(
    (flowId: string) => {
      const target = stateRef.current.shift.cashFlows.find((cf) => cf.id === flowId);
      setState((prev) => ({
        ...prev,
        shift: {
          ...prev.shift,
          cashFlows: prev.shift.cashFlows.filter((cf) => cf.id !== flowId),
        },
      }));
      if (target) pushToast(`Đã xóa ${target.code}`, 'warning');
    },
    [pushToast]
  );

  const closeCurrentShift = useCallback((): boolean => {
    const netFlow = state.shift.cashFlows.reduce((s, f) => s + (f.type === 'in' ? f.amount : -f.amount), 0);
    const systemCash = state.shift.openingCash + state.shift.cashRevenue + netFlow;
    const countedCash = Object.entries(state.shift.denominations).reduce((s, [denom, qty]) => s + Number(denom) * qty, 0);
    const diff = countedCash - systemCash;
    if (diff !== 0 && !state.shift.varianceNote.trim()) {
      pushToast('Vui lòng nhập ghi chú giải trình chênh lệch tiền mặt trước khi đóng ca', 'error');
      return false;
    }

    setState((prev) => ({
      ...prev,
      shift: {
        ...prev.shift,
        isOpen: false,
        history: [
          {
            id: makeId('sh'),
            title: `${prev.shift.name} • 19/12 (${prev.shift.startedAt} - ${getCurrentTimeHHMM()})`,
            cashier: prev.shift.cashierName,
            drawerTotal: countedCash,
            variance: diff,
          },
          ...prev.shift.history,
        ],
      },
    }));
    pushToast(`Đã chốt & đóng ${state.shift.name} thành công`, 'success');
    return true;
  }, [state.shift, pushToast]);

  const reopenShift = useCallback(
    (cashierName: string, openingCash: number) => {
      const hour = new Date().getHours();
      const shiftName = hour < 13 ? 'Ca sáng' : hour < 18 ? 'Ca chiều' : 'Ca tối';
      setState((prev) => ({
        ...prev,
        shift: {
          ...prev.shift,
          name: shiftName,
          cashierName,
          startedAt: getCurrentTimeHHMM(),
          isOpen: true,
          openingCash,
          cashRevenue: 0,
          qrCardRevenue: 0,
          cashFlows: [],
          varianceNote: '',
        },
      }));
      pushToast(`Đã mở ${shiftName} mới (${cashierName})`, 'success');
    },
    [pushToast]
  );

  const togglePermission = useCallback(
    (permId: string, role: 'manager' | 'cashier' | 'barista' | 'quickCashier') => {
      setState((prev) => ({
        ...prev,
        permissions: prev.permissions.map((p) => (p.id === permId ? { ...p, [role]: !p[role] } : p)),
      }));
    },
    []
  );

  const toggleStaffActive = useCallback((staffId: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === staffId ? { ...s, active: !s.active } : s)),
    }));
  }, []);

  const addStaffMember = useCallback(
    (member: Omit<StaffMember, 'id'>): StaffMember => {
      const created: StaffMember = {
        ...member,
        id: makeId('staff'),
        name: member.name.trim(),
        phone: member.phone.trim(),
        shift: member.shift.trim() || 'Ca sáng (06:30 - 14:00)',
      };
      setState((prev) => ({ ...prev, staff: [...prev.staff, created] }));
      pushToast(`Đã thêm nhân viên "${created.name}"`, 'success');
      return created;
    },
    [pushToast]
  );

  const updateStaffMember = useCallback(
    (member: StaffMember) => {
      setState((prev) => ({
        ...prev,
        staff: prev.staff.map((s) => (s.id === member.id ? { ...member, name: member.name.trim(), phone: member.phone.trim() } : s)),
      }));
      pushToast(`Đã cập nhật thông tin "${member.name.trim()}"`, 'success');
    },
    [pushToast]
  );

  const deleteStaffMember = useCallback(
    (staffId: string) => {
      const target = stateRef.current.staff.find((s) => s.id === staffId);
      setState((prev) => ({
        ...prev,
        staff: prev.staff.filter((s) => s.id !== staffId),
      }));
      if (target) pushToast(`Đã xóa nhân viên "${target.name}"`, 'warning');
    },
    [pushToast]
  );

  useEffect(() => {
    try {
      localStorage.setItem(SHEETS_CONFIG_KEY, JSON.stringify(sheetsConfig));
    } catch {
      // Ignore storage errors
    }
  }, [sheetsConfig]);

  const appendSheetsLog = useCallback(
    (direction: SheetsSyncLog['direction'], ok: boolean, message: string) => {
      setSheetsLogs((prev) => [
        { id: makeId('slog'), time: getCurrentTimeHHMM(), direction, ok, message },
        ...prev.slice(0, 14),
      ]);
    },
    []
  );

  const updateSheetsConfig = useCallback((patch: Partial<SheetsSyncConfig>) => {
    setSheetsConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const testSheetsConnection = useCallback(
    async (overrideUrl?: string): Promise<boolean> => {
      const targetUrl = overrideUrl ?? sheetsConfig.webAppUrl;
      setSheetsSyncStatus('syncing');
      const res = await pingAppsScript(targetUrl, sheetsToken);
      if (res.ok) {
        const sheetName = res.data?.spreadsheetName ?? 'Google Sheet';
        setSheetsSyncStatus('idle');
        setSheetsConfig((prev) => ({
          ...prev,
          webAppUrl: validateAppsScriptUrl(targetUrl).normalizedUrl ?? prev.webAppUrl,
          spreadsheetName: sheetName,
          lastSyncedAt: `19/12/2026 • ${getCurrentTimeHHMM()}`,
        }));
        appendSheetsLog('ping', true, `Kết nối thành công tới "${sheetName}"`);
        pushToast(`Kết nối thành công tới Google Sheet: ${sheetName}`, 'success');
        return true;
      }
      setSheetsSyncStatus('error');
      const msg = res.error ?? 'Kết nối Google Sheets thất bại';
      appendSheetsLog('ping', false, msg);
      pushToast(msg, 'error');
      return false;
    },
    [sheetsConfig.webAppUrl, sheetsToken, appendSheetsLog, pushToast]
  );

  const pushToGoogleSheets = useCallback(
    async (silent = false): Promise<boolean> => {
      const urlCheck = validateAppsScriptUrl(sheetsConfig.webAppUrl);
      if (!urlCheck.valid || !urlCheck.normalizedUrl) {
        if (!silent) pushToast(urlCheck.error ?? 'Chưa cấu hình URL Apps Script', 'warning');
        return false;
      }
      setSheetsSyncStatus('syncing');
      const res = await pushStateToAppsScript(urlCheck.normalizedUrl, stateRef.current, sheetsToken);
      if (res.ok) {
        const tabs = res.data?.writtenTabs ?? 8;
        const sheetName = res.data?.spreadsheetName ?? sheetsConfig.spreadsheetName ?? 'Google Sheet';
        setSheetsSyncStatus('idle');
        setSheetsConfig((prev) => ({
          ...prev,
          spreadsheetName: sheetName,
          lastSyncedAt: `19/12/2026 • ${getCurrentTimeHHMM()}`,
        }));
        appendSheetsLog('push', true, `Đã đồng bộ ${tabs} bảng lên "${sheetName}"`);
        if (!silent) {
          pushToast(`Đã đẩy toàn bộ ${tabs} bảng dữ liệu lên Google Sheets`, 'success');
        }
        return true;
      }
      setSheetsSyncStatus('error');
      const msg = res.error ?? 'Không thể đẩy dữ liệu lên Google Sheets';
      appendSheetsLog('push', false, msg);
      if (!silent) pushToast(msg, 'error');
      return false;
    },
    [sheetsConfig.webAppUrl, sheetsConfig.spreadsheetName, sheetsToken, appendSheetsLog, pushToast]
  );

  const pullFromGoogleSheets = useCallback(async (): Promise<boolean> => {
    const urlCheck = validateAppsScriptUrl(sheetsConfig.webAppUrl);
    if (!urlCheck.valid || !urlCheck.normalizedUrl) {
      pushToast(urlCheck.error ?? 'Chưa cấu hình URL Apps Script', 'warning');
      return false;
    }
    setSheetsSyncStatus('syncing');
    const res = await pullStateFromAppsScript(urlCheck.normalizedUrl, stateRef.current, sheetsToken);
    if (res.ok && res.data) {
      skipNextAutoSyncRef.current = true;
      forceNextLanPushRef.current = true;
      setState({
        ...res.data.state,
        inventoryCategories:
          Array.isArray(res.data.state.inventoryCategories) && res.data.state.inventoryCategories.length > 0
            ? res.data.state.inventoryCategories
            : stateRef.current.inventoryCategories,
        sampleDataCleared: Boolean(res.data.state.sampleDataCleared),
      });
      const sheetName = res.data.spreadsheetName ?? sheetsConfig.spreadsheetName ?? 'Google Sheet';
      setSheetsSyncStatus('idle');
      setSheetsConfig((prev) => ({
        ...prev,
        spreadsheetName: sheetName,
        lastSyncedAt: `19/12/2026 • ${getCurrentTimeHHMM()}`,
      }));
      appendSheetsLog('pull', true, `Đã tải dữ liệu mới nhất từ "${sheetName}"`);
      pushToast(`Đã tải dữ liệu từ Google Sheet: ${sheetName}`, 'success');
      return true;
    }
    setSheetsSyncStatus('error');
    const msg = res.error ?? 'Không thể tải dữ liệu từ Google Sheets';
    appendSheetsLog('pull', false, msg);
    pushToast(msg, 'error');
    return false;
  }, [sheetsConfig.webAppUrl, sheetsConfig.spreadsheetName, sheetsToken, appendSheetsLog, pushToast]);

  const disconnectSheets = useCallback(() => {
    setSheetsConfig({
      webAppUrl: '',
      autoSync: true,
      lastSyncedAt: null,
      spreadsheetName: null,
    });
    setSheetsToken('');
    setSheetsSyncStatus('idle');
    pushToast('Đã ngắt kết nối Google Sheets • Chuyển về lưu cục bộ', 'info');
  }, [pushToast]);

  const clearSampleData = useCallback(
    async (mode: ClearDataMode, alsoPushSheets = false) => {
      const clearedBase = buildClearedPosState(
        stateRef.current,
        mode,
        currentUser?.name
      );
      const clearedState: PersistedState = {
        ...clearedBase,
        inventoryCategories:
          clearedBase.inventoryCategories && clearedBase.inventoryCategories.length > 0
            ? clearedBase.inventoryCategories
            : stateRef.current.inventoryCategories,
        sampleDataCleared: true,
      };
      skipNextAutoSyncRef.current = true;
      forceNextLanPushRef.current = true;
      setState(clearedState);
      stateRef.current = clearedState;
      setTakeawayCart([]);
      setDeliveryCart([]);
      setSelectedCustomerId(null);
      setAppliedPromoCode(null);
      setCustomizeProduct(null);
      setCheckoutOpen(false);

      if (alsoPushSheets) {
        const urlCheck = validateAppsScriptUrl(sheetsConfig.webAppUrl);
        if (urlCheck.valid && urlCheck.normalizedUrl) {
          setSheetsSyncStatus('syncing');
          const res = await pushStateToAppsScript(
            urlCheck.normalizedUrl,
            clearedState,
            sheetsToken
          );
          if (res.ok) {
            const tabs = res.data?.writtenTabs ?? 8;
            const sheetName = res.data?.spreadsheetName ?? sheetsConfig.spreadsheetName ?? 'Google Sheet';
            setSheetsSyncStatus('idle');
            setSheetsConfig((prev) => ({
              ...prev,
              spreadsheetName: sheetName,
              lastSyncedAt: `19/12/2026 • ${getCurrentTimeHHMM()}`,
            }));
            appendSheetsLog('push', true, `Đã cập nhật bản dữ liệu sạch (${tabs} bảng) lên "${sheetName}"`);
            pushToast(
              mode === 'all'
                ? 'Đã xóa trắng dữ liệu mẫu và đồng bộ lên Google Sheets'
                : 'Đã xóa giao dịch mẫu và đồng bộ lên Google Sheets',
              'success'
            );
            return;
          }
          setSheetsSyncStatus('error');
          const msg = res.error ?? 'Đã xóa cục bộ nhưng chưa thể đẩy lên Google Sheets';
          appendSheetsLog('push', false, msg);
          pushToast(msg, 'warning');
          return;
        }
      }

      pushToast(
        mode === 'all'
          ? 'Đã xóa trắng toàn bộ dữ liệu mẫu. Bạn có thể tự nhập thực đơn & kho mới.'
          : 'Đã xóa giao dịch & lịch sử mẫu. Thực đơn, kho và nhân sự được giữ nguyên.',
        'success'
      );
    },
    [
      currentUser?.name,
      sheetsConfig.webAppUrl,
      sheetsConfig.spreadsheetName,
      sheetsToken,
      appendSheetsLog,
      pushToast,
    ]
  );

  const restoreSampleData = useCallback(() => {
    const seedBase = buildSeedPosState();
    const seedState: PersistedState = {
      ...seedBase,
      inventoryCategories: seedBase.inventoryCategories ?? DEFAULT_INVENTORY_CATEGORIES,
      sampleDataCleared: false,
    };
    forceNextLanPushRef.current = true;
    setState(seedState);
    stateRef.current = seedState;
    setTakeawayCart([]);
    setDeliveryCart([]);
    setSelectedCustomerId(null);
    setAppliedPromoCode('CHILL15');
    setCustomizeProduct(null);
    setCheckoutOpen(false);
    setActiveTableId('t-04');
    pushToast('Đã khôi phục toàn bộ dữ liệu mẫu ban đầu', 'success');
  }, [pushToast]);

  // Debounced auto-sync triggered ONLY on meaningful business mutations (ignores 1s KDS elapsed timer)
  const businessSyncSignature = useMemo(
    () =>
      JSON.stringify({
        products: state.products,
        orders: state.orders,
        inventory: state.inventory,
        inventoryCategories: state.inventoryCategories,
        stocktakeItems: state.stocktakeItems,
        customers: state.customers,
        promotions: state.promotions,
        staff: state.staff,
        auditLogs: state.auditLogs,
        shift: state.shift,
        tables: state.tables,
        completedOrdersCount: state.completedOrders.length,
        nextOrderSeq: state.nextOrderSeq,
        sampleDataCleared: state.sampleDataCleared,
      }),
    [
      state.products,
      state.orders,
      state.inventory,
      state.inventoryCategories,
      state.stocktakeItems,
      state.customers,
      state.promotions,
      state.staff,
      state.auditLogs,
      state.shift,
      state.tables,
      state.completedOrders.length,
      state.nextOrderSeq,
      state.sampleDataCleared,
    ]
  );

  useEffect(() => {
    if (skipNextAutoSyncRef.current) {
      skipNextAutoSyncRef.current = false;
      return;
    }
    if (!sheetsConfig.autoSync || !validateAppsScriptUrl(sheetsConfig.webAppUrl).valid) {
      return;
    }
    const timer = window.setTimeout(() => {
      void pushToGoogleSheets(true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [businessSyncSignature, sheetsConfig.autoSync, sheetsConfig.webAppUrl, pushToGoogleSheets]);

  const applyRemoteLanState = useCallback(
    (remoteState: Partial<PersistedState>, version: number, updatedAt: string | null) => {
      const normalized = normalizePersistedState(remoteState);
      const merged: PersistedState = {
        ...normalized,
        kdsTickets: mergeRemoteKdsTimers(stateRef.current.kdsTickets, normalized.kdsTickets),
      };
      const nextSignature = buildLanSyncSignature(merged);
      serverVersionRef.current = version;
      lastSyncedSignatureRef.current = nextSignature;
      skipNextAutoSyncRef.current = true;
      isHydratingFromLanRef.current = true;
      stateRef.current = merged;
      setState(merged);
      setLanLastSyncedAt(updatedAt ?? new Date().toISOString());
      setLanSyncStatus('connected');
    },
    []
  );

  const refreshLanState = useCallback(async (): Promise<boolean> => {
    const [res, info] = await Promise.all([fetchLanState(), fetchLanInfo()]);
    if (info) {
      setLanInfo(info);
    }
    if (!res.ok) {
      setLanSyncStatus(lanReadyRef.current ? 'error' : 'offline');
      return false;
    }
    lanReadyRef.current = true;
    if (res.exists && res.state) {
      const normalizedIncoming = normalizePersistedState(res.state);
      const incomingSignature = buildLanSyncSignature(normalizedIncoming);
      if (
        res.version !== serverVersionRef.current ||
        incomingSignature !== lastSyncedSignatureRef.current
      ) {
        applyRemoteLanState(res.state, res.version, res.updatedAt);
      } else {
        setLanSyncStatus('connected');
        if (res.updatedAt) setLanLastSyncedAt(res.updatedAt);
      }
    } else {
      setLanSyncStatus('connected');
    }
    return true;
  }, [applyRemoteLanState]);

  const triggerLanBackup = useCallback(async (): Promise<boolean> => {
    const res = await createLanBackup();
    if (res.ok && res.backup) {
      pushToast(`Đã tạo bản sao lưu LAN: ${res.backup.name}`, 'success');
      return true;
    }
    pushToast(res.error ?? 'Không thể tạo bản sao lưu trên máy chủ LAN', 'error');
    return false;
  }, [pushToast]);

  // Initial LAN bootstrap + SSE realtime subscription
  useEffect(() => {
    let cancelled = false;
    let eventSource: EventSource | null = null;
    let sseErrored = false;
    const clientId = lanClientIdRef.current;

    const bootstrap = async () => {
      const [stateRes, infoRes] = await Promise.all([fetchLanState(), fetchLanInfo()]);
      if (cancelled) return;

      if (infoRes) {
        setLanInfo(infoRes);
      }

      if (!stateRes.ok) {
        lanReadyRef.current = false;
        setLanSyncStatus('offline');
        return;
      }

      lanReadyRef.current = true;

      if (stateRes.exists && stateRes.state) {
        applyRemoteLanState(stateRes.state, stateRes.version, stateRes.updatedAt);
      } else {
        const initialSig = buildLanSyncSignature(stateRef.current);
        const pushRes = await pushLanState(stateRef.current, 0, clientId, false);
        if (cancelled) return;
        if (pushRes.ok && typeof pushRes.version === 'number') {
          serverVersionRef.current = pushRes.version;
          lastSyncedSignatureRef.current = initialSig;
          setLanLastSyncedAt(pushRes.updatedAt ?? new Date().toISOString());
          setLanSyncStatus('connected');
        } else if (pushRes.conflict && pushRes.state && typeof pushRes.version === 'number') {
          applyRemoteLanState(pushRes.state, pushRes.version, pushRes.updatedAt ?? null);
        } else {
          setLanSyncStatus('error');
        }
      }

      if (cancelled || typeof EventSource === 'undefined') return;

      eventSource = new EventSource(`/api/events?clientId=${encodeURIComponent(clientId)}`);

      eventSource.onopen = () => {
        if (cancelled) return;
        if (sseErrored) {
          sseErrored = false;
          void refreshLanState();
        }
      };

      eventSource.addEventListener('connected', (event: MessageEvent) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse(event.data) as {
            connectedClients?: number;
            version?: number;
            updatedAt?: string | null;
          };
          setLanSyncStatus('connected');
          if (typeof payload.connectedClients === 'number') {
            setLanInfo((prev) =>
              prev ? { ...prev, connectedClients: payload.connectedClients! } : prev
            );
          }
          if (payload.updatedAt) {
            setLanLastSyncedAt(payload.updatedAt);
          }
        } catch {
          // Ignore malformed SSE payload
        }
      });

      eventSource.addEventListener('clients', (event: MessageEvent) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse(event.data) as { connectedClients?: number };
          if (typeof payload.connectedClients === 'number') {
            setLanInfo((prev) =>
              prev ? { ...prev, connectedClients: payload.connectedClients! } : prev
            );
          }
        } catch {
          // Ignore malformed SSE payload
        }
      });

      eventSource.addEventListener('state', (event: MessageEvent) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse(event.data) as {
            clientId?: string;
            version?: number;
            updatedAt?: string | null;
            state?: Partial<PersistedState> | null;
          };
          if (payload.clientId === clientId) return;
          if (!payload.state || typeof payload.version !== 'number') return;
          if (payload.version < serverVersionRef.current) return;
          applyRemoteLanState(payload.state, payload.version, payload.updatedAt ?? null);
        } catch {
          // Ignore malformed SSE payload
        }
      });

      eventSource.onerror = () => {
        if (cancelled) return;
        sseErrored = true;
        if (lanReadyRef.current) {
          setLanSyncStatus('error');
        }
      };
    };

    void bootstrap();

    return () => {
      cancelled = true;
      if (eventSource) {
        eventSource.close();
      }
      if (lanPushTimerRef.current !== null) {
        window.clearTimeout(lanPushTimerRef.current);
        lanPushTimerRef.current = null;
      }
    };
  }, [applyRemoteLanState, refreshLanState]);

  // Refresh LAN state when phone wakes up or reconnects to Wi-Fi
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && lanReadyRef.current) {
        void refreshLanState();
      }
    };
    const handleOnline = () => {
      if (lanReadyRef.current) {
        void refreshLanState();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
    };
  }, [refreshLanState]);

  // Debounced LAN push triggered ONLY on meaningful business mutations (ignores 1s KDS timer)
  const lanSyncSignature = useMemo(() => buildLanSyncSignature(state), [state]);

  useEffect(() => {
    if (!lanReadyRef.current) return;
    if (lanSyncSignature === lastSyncedSignatureRef.current) {
      isHydratingFromLanRef.current = false;
      return;
    }
    if (isHydratingFromLanRef.current) {
      isHydratingFromLanRef.current = false;
      return;
    }
    if (lanPushInFlightRef.current) return;

    if (lanPushTimerRef.current !== null) {
      window.clearTimeout(lanPushTimerRef.current);
      lanPushTimerRef.current = null;
    }

    lanPushTimerRef.current = window.setTimeout(() => {
      lanPushTimerRef.current = null;
      if (!lanReadyRef.current || lanPushInFlightRef.current) return;

      const snapshot = stateRef.current;
      const sentSignature = buildLanSyncSignature(snapshot);
      if (sentSignature === lastSyncedSignatureRef.current) return;

      const force = forceNextLanPushRef.current;
      forceNextLanPushRef.current = false;
      lanPushInFlightRef.current = true;
      setLanSyncStatus('syncing');

      void pushLanState(snapshot, serverVersionRef.current, lanClientIdRef.current, force)
        .then((res) => {
          lanPushInFlightRef.current = false;
          if (res.ok && typeof res.version === 'number') {
            serverVersionRef.current = res.version;
            lastSyncedSignatureRef.current = sentSignature;
            setLanLastSyncedAt(res.updatedAt ?? new Date().toISOString());
            setLanSyncStatus('connected');

            const latestSignature = buildLanSyncSignature(stateRef.current);
            if (latestSignature !== sentSignature) {
              setLanRetryTick((tick) => tick + 1);
            }
            return;
          }
          if (res.conflict && res.state && typeof res.version === 'number') {
            applyRemoteLanState(res.state, res.version, res.updatedAt ?? null);
            pushToast('Đã đồng bộ dữ liệu mới nhất từ thiết bị khác', 'info');
            return;
          }
          setLanSyncStatus('error');
        })
        .catch(() => {
          lanPushInFlightRef.current = false;
          setLanSyncStatus('error');
        });
    }, 200);

    return () => {
      if (lanPushTimerRef.current !== null) {
        window.clearTimeout(lanPushTimerRef.current);
        lanPushTimerRef.current = null;
      }
    };
  }, [lanSyncSignature, lanRetryTick, applyRemoteLanState, pushToast]);

  const value: AppContextValue = {
    currentUser,
    authStaff: AUTH_STAFF,
    loginWithPin,
    loginWithAccount,
    loginBiometric,
    logoutToSwitchShift,
    activeScreen,
    previousScreen,
    setActiveScreen,
    goBackScreen,
    isDark,
    toggleTheme,
    orderType,
    setOrderType,
    activeTableId,
    setActiveTableId,
    activeCart,
    activeOrderNumber,
    selectedCustomerId,
    setSelectedCustomerId,
    appliedPromoCode,
    setAppliedPromoCode,
    customizeProduct,
    openCustomize: setCustomizeProduct,
    closeCustomize: () => setCustomizeProduct(null),
    checkoutOpen,
    openCheckout,
    closeCheckout: () => setCheckoutOpen(false),
    pendingVoid,
    requestVoidWithPin,
    closeVoidModal,
    confirmVoidWithPin,
    addToCart,
    updateCartQty,
    setCartQty,
    removeCartItem,
    clearCart,
    sendOrderToKitchen,
    completeCheckout,
    openOrderCheckout,
    reprintOrderBill,
    deleteOrder,
    updateStocktakeCount,
    updateStocktakeReason,
    addStocktakeItem,
    updateStocktakeItem,
    deleteStocktakeItem,
    submitStocktakeReport,
    openTableInPos,
    addTable,
    updateTable,
    deleteTable,
    transferTable,
    mergeTables,
    toggleKdsItemChecked,
    setKdsTicketStatus,
    markProductOutOfStock,
    toggleProductAvailability,
    saveProduct,
    addNewProduct,
    deleteProduct,
    adjustInventory,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    addInventoryCategory,
    updateInventoryCategory,
    deleteInventoryCategory,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    adjustCustomerPoints,
    updatePointsConfig,
    giftVoucherToCustomer,
    togglePromotion,
    togglePromotionFlag,
    createPromotion,
    updatePromotion,
    deletePromotion,
    setDenominationCount,
    setShiftVarianceNote,
    addCashFlow,
    updateCashFlow,
    deleteCashFlow,
    closeCurrentShift,
    reopenShift,
    togglePermission,
    toggleStaffActive,
    addStaffMember,
    updateStaffMember,
    deleteStaffMember,
    logAudit,
    state,
    sheetsConfig,
    sheetsToken,
    sheetsSyncStatus,
    sheetsLogs,
    updateSheetsConfig,
    setSheetsToken,
    testSheetsConnection,
    pushToGoogleSheets,
    pullFromGoogleSheets,
    disconnectSheets,
    clearSampleData,
    restoreSampleData,
    lanSyncStatus,
    lanInfo,
    lanLastSyncedAt,
    refreshLanState,
    triggerLanBackup,
    toasts,
    dismissToast,
    pushToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
