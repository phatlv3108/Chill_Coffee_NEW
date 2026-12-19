import {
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
import { CafeTable, ShiftState } from '../types';
import { getCurrentTimeHHMM } from './format';
import { SyncablePosState } from './sheetsSync';

export type ClearDataMode = 'transactions' | 'all';

function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function buildEmptyShift(cashierName = 'Quản lý'): ShiftState {
  const hour = new Date().getHours();
  const name = hour < 13 ? 'Ca sáng' : hour < 18 ? 'Ca chiều' : 'Ca tối';
  return {
    name,
    cashierName,
    startedAt: getCurrentTimeHHMM(),
    isOpen: true,
    openingCash: 0,
    cashRevenue: 0,
    qrCardRevenue: 0,
    cashFlows: [],
    denominations: {
      500000: 0,
      200000: 0,
      100000: 0,
      50000: 0,
      20000: 0,
      10000: 0,
      5000: 0,
      2000: 0,
      1000: 0,
    },
    varianceNote: '',
    history: [],
  };
}

export function resetTablesToAvailable(tables: CafeTable[]): CafeTable[] {
  return tables.map((t) => ({
    ...t,
    status: 'available',
    items: [],
    orderNumber: undefined,
    minutesOpen: undefined,
  }));
}

/**
 * Clears sample/demo data while keeping staff login accounts, permissions, and floor layout intact.
 */
export function buildClearedPosState(
  current: SyncablePosState,
  mode: ClearDataMode,
  cashierName?: string
): SyncablePosState {
  const invById = new Map(current.inventory.map((item) => [item.id, item]));
  const resetStocktake =
    mode === 'all'
      ? []
      : current.stocktakeItems.map((item) => {
          const linked = item.inventoryId ? invById.get(item.inventoryId) : undefined;
          const baseStock = linked ? linked.stock : item.expected;
          return {
            ...item,
            expected: baseStock,
            actual: baseStock,
            checked: false,
            reason: '',
          };
        });

  return {
    ...current,
    products: mode === 'all' ? [] : cloneValue(current.products),
    inventory: mode === 'all' ? [] : cloneValue(current.inventory),
    promotions: mode === 'all' ? [] : cloneValue(current.promotions),
    stocktakeItems: resetStocktake,
    tables: resetTablesToAvailable(current.tables),
    orders: [],
    completedOrders: [],
    kdsTickets: [],
    invTransactions: [],
    customers: [],
    auditLogs: [],
    shift: buildEmptyShift(cashierName || current.shift.cashierName || 'Quản lý'),
    nextOrderSeq: 1,
    inventoryCategories: current.inventoryCategories
      ? cloneValue(current.inventoryCategories)
      : cloneValue(DEFAULT_INVENTORY_CATEGORIES),
    sampleDataCleared: true,
  };
}

/**
 * Restores a clean deep copy of the original demo dataset.
 */
export function buildSeedPosState(): SyncablePosState {
  return {
    products: cloneValue(INITIAL_PRODUCTS),
    tables: cloneValue(INITIAL_TABLES),
    kdsTickets: cloneValue(INITIAL_KDS_TICKETS),
    inventory: cloneValue(INITIAL_INVENTORY),
    invTransactions: cloneValue(INITIAL_INV_TRANSACTIONS),
    customers: cloneValue(INITIAL_CUSTOMERS),
    promotions: cloneValue(INITIAL_PROMOTIONS),
    shift: cloneValue(INITIAL_SHIFT),
    auditLogs: cloneValue(INITIAL_AUDIT_LOGS),
    staff: cloneValue(INITIAL_STAFF),
    permissions: cloneValue(INITIAL_PERMISSIONS),
    completedOrders: [],
    orders: cloneValue(INITIAL_ORDERS),
    stocktakeItems: cloneValue(INITIAL_STOCKTAKE_ITEMS),
    nextOrderSeq: 131,
    pointsRate: 2500,
    pointRedeemValue: 100,
    inventoryCategories: cloneValue(DEFAULT_INVENTORY_CATEGORIES),
    sampleDataCleared: false,
  };
}
