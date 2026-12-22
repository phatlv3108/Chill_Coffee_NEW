import assert from 'node:assert/strict';
import test from 'node:test';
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
import { KdsTicket } from '../types';
import { buildLanSyncSignature, mergeRemoteKdsTimers } from './lanSync';
import { SyncablePosState } from './sheetsSync';

function makeSeedState(): SyncablePosState {
  return {
    products: INITIAL_PRODUCTS,
    tables: INITIAL_TABLES,
    kdsTickets: INITIAL_KDS_TICKETS.map((t) => ({
      ...t,
      items: t.items.map((i) => ({ ...i })),
    })),
    inventory: INITIAL_INVENTORY,
    invTransactions: INITIAL_INV_TRANSACTIONS,
    customers: INITIAL_CUSTOMERS,
    promotions: INITIAL_PROMOTIONS,
    shift: INITIAL_SHIFT,
    auditLogs: INITIAL_AUDIT_LOGS,
    staff: INITIAL_STAFF,
    permissions: INITIAL_PERMISSIONS,
    completedOrders: [],
    orders: INITIAL_ORDERS,
    stocktakeItems: INITIAL_STOCKTAKE_ITEMS,
    nextOrderSeq: 131,
    pointsRate: 2500,
    pointRedeemValue: 100,
    inventoryCategories: DEFAULT_INVENTORY_CATEGORIES,
    sampleDataCleared: false,
  };
}

test('buildLanSyncSignature ignores KDS elapsedSeconds and elapsedMinutes changes', () => {
  const base = makeSeedState();
  const ticked: SyncablePosState = {
    ...base,
    kdsTickets: base.kdsTickets.map((ticket, index) =>
      index === 0
        ? {
            ...ticket,
            elapsedMinutes: ticket.elapsedMinutes + 3,
            elapsedSeconds: (ticket.elapsedSeconds + 45) % 60,
          }
        : ticket
    ),
  };

  assert.equal(buildLanSyncSignature(base), buildLanSyncSignature(ticked));
});

test('buildLanSyncSignature changes on KDS item check, ticket status, new order, and table edits', () => {
  const base = makeSeedState();
  const baseSig = buildLanSyncSignature(base);

  const itemChecked: SyncablePosState = {
    ...base,
    kdsTickets: base.kdsTickets.map((ticket, idx) =>
      idx === 0
        ? {
            ...ticket,
            items: ticket.items.map((item, iIdx) =>
              iIdx === 0 ? { ...item, checked: !item.checked } : item
            ),
          }
        : ticket
    ),
  };
  assert.notEqual(buildLanSyncSignature(itemChecked), baseSig);

  const statusChanged: SyncablePosState = {
    ...base,
    kdsTickets: base.kdsTickets.map((ticket, idx) =>
      idx === 0 ? { ...ticket, status: ticket.status === 'pending' ? 'preparing' : 'done' } : ticket
    ),
  };
  assert.notEqual(buildLanSyncSignature(statusChanged), baseSig);

  const orderAdded: SyncablePosState = {
    ...base,
    orders: [
      {
        id: 'ord-test-999',
        orderNumber: '#0999',
        channel: 'takeaway',
        channelLabel: 'Mang về',
        status: 'preparing',
        paid: false,
        createdTime: '12:00',
        itemsSummary: '1x Cà phê sữa đá (M)',
        itemCount: 1,
        total: 35000,
      },
      ...base.orders,
    ],
  };
  assert.notEqual(buildLanSyncSignature(orderAdded), baseSig);

  const tableEdited: SyncablePosState = {
    ...base,
    tables: base.tables.map((t, idx) => (idx === 0 ? { ...t, name: 'Bàn VIP 01' } : t)),
  };
  assert.notEqual(buildLanSyncSignature(tableEdited), baseSig);
});

test('mergeRemoteKdsTimers keeps local timer for unchanged active tickets and uses remote on status change or new ticket', () => {
  const local: KdsTicket[] = [
    {
      id: 'kds-1',
      orderNumber: '#0101',
      channelLabel: 'Bàn 01',
      createdTime: '10:00',
      elapsedMinutes: 4,
      elapsedSeconds: 32,
      status: 'preparing',
      items: [{ id: 'i1', qty: 1, name: 'Latte', size: 'Size M', modifiers: 'Ít đá', checked: false }],
    },
    {
      id: 'kds-2',
      orderNumber: '#0102',
      channelLabel: 'Mang về',
      createdTime: '10:02',
      elapsedMinutes: 2,
      elapsedSeconds: 10,
      status: 'pending',
      items: [{ id: 'i2', qty: 1, name: 'Trà đào', size: 'Size L', modifiers: 'Tiêu chuẩn', checked: false }],
    },
    {
      id: 'kds-3',
      orderNumber: '#0103',
      channelLabel: 'Bàn 03',
      createdTime: '09:50',
      elapsedMinutes: 1,
      elapsedSeconds: 5,
      status: 'preparing',
      items: [{ id: 'i3', qty: 2, name: 'Bạc xỉu', size: 'Size M', modifiers: 'Tiêu chuẩn', checked: false }],
    },
  ];

  const remote: KdsTicket[] = [
    {
      ...local[0],
      elapsedMinutes: 4,
      elapsedSeconds: 35,
      items: [{ ...local[0].items[0], checked: true }],
    },
    {
      ...local[1],
      status: 'done',
      elapsedMinutes: 5,
      elapsedSeconds: 40,
    },
    {
      ...local[2],
      elapsedMinutes: 3,
      elapsedSeconds: 0,
    },
    {
      id: 'kds-4',
      orderNumber: '#0104',
      channelLabel: 'Giao hàng',
      createdTime: '10:05',
      elapsedMinutes: 0,
      elapsedSeconds: 12,
      status: 'pending',
      items: [{ id: 'i4', qty: 1, name: 'Matcha Latte', size: 'Size M', modifiers: '50% Đường', checked: false }],
    },
  ];

  const merged = mergeRemoteKdsTimers(local, remote);
  assert.equal(merged.length, 4);

  // Same active ticket: keeps smooth local timer while accepting remote item check
  assert.equal(merged[0].elapsedMinutes, 4);
  assert.equal(merged[0].elapsedSeconds, 32);
  assert.equal(merged[0].items[0].checked, true);

  // Status changed to done: takes remote timer and status
  assert.equal(merged[1].status, 'done');
  assert.equal(merged[1].elapsedMinutes, 5);
  assert.equal(merged[1].elapsedSeconds, 40);

  // Remote significantly ahead (>15s): adopts remote timer
  assert.equal(merged[2].elapsedMinutes, 3);
  assert.equal(merged[2].elapsedSeconds, 0);

  // Brand-new ticket: keeps remote timer
  assert.equal(merged[3].id, 'kds-4');
  assert.equal(merged[3].elapsedMinutes, 0);
  assert.equal(merged[3].elapsedSeconds, 12);
});
