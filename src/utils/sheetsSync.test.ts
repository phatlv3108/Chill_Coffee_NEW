import assert from 'node:assert/strict';
import test from 'node:test';
import {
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
  buildSheetPayload,
  escapeSheetCell,
  generateAppsScriptCode,
  parseSheetPayload,
  SyncablePosState,
  unescapeSheetCell,
  validateAppsScriptUrl,
} from './sheetsSync';

function makeSeedState(): SyncablePosState {
  return {
    products: INITIAL_PRODUCTS,
    tables: INITIAL_TABLES,
    kdsTickets: INITIAL_KDS_TICKETS,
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
  };
}

test('validateAppsScriptUrl accepts valid Google Apps Script deployment URLs and blocks unsafe ones', () => {
  const okExec = validateAppsScriptUrl(
    'https://script.google.com/macros/s/AKfycbx1234567890abcdef_XYZ/exec'
  );
  assert.equal(okExec.valid, true);
  assert.equal(
    okExec.normalizedUrl,
    'https://script.google.com/macros/s/AKfycbx1234567890abcdef_XYZ/exec'
  );

  // Strips query strings safely
  const okWithQuery = validateAppsScriptUrl(
    'https://script.google.com/macros/s/AKfycbx1234567890abcdef_XYZ/exec?foo=bar'
  );
  assert.equal(okWithQuery.valid, true);
  assert.equal(
    okWithQuery.normalizedUrl,
    'https://script.google.com/macros/s/AKfycbx1234567890abcdef_XYZ/exec'
  );

  // Rejects non-https, non-Google hosts, localhost, javascript:
  assert.equal(
    validateAppsScriptUrl('http://script.google.com/macros/s/AKfycbx1234567890/exec').valid,
    false
  );
  assert.equal(validateAppsScriptUrl('https://evil.example.com/macros/s/1234567890/exec').valid, false);
  assert.equal(validateAppsScriptUrl('http://127.0.0.1:8080/exec').valid, false);
  assert.equal(validateAppsScriptUrl('javascript:alert(1)').valid, false);
  assert.equal(validateAppsScriptUrl('').valid, false);
});

test('escapeSheetCell and unescapeSheetCell neutralize spreadsheet formula prefixes losslessly', () => {
  assert.equal(escapeSheetCell('=IMPORTXML("http://evil")'), `'=IMPORTXML("http://evil")`);
  assert.equal(escapeSheetCell('+SUM(A1:A5)'), `'+SUM(A1:A5)`);
  assert.equal(escapeSheetCell('-50000'), `'-50000`);
  assert.equal(escapeSheetCell('@cmd'), `'@cmd`);
  assert.equal(escapeSheetCell('Cà phê muối'), 'Cà phê muối');

  assert.equal(unescapeSheetCell(`'=IMPORTXML("http://evil")`), '=IMPORTXML("http://evil")');
  assert.equal(unescapeSheetCell('Cà phê muối'), 'Cà phê muối');
});

test('buildSheetPayload and parseSheetPayload round-trip all 8 tabs accurately', () => {
  const seed = makeSeedState();
  const payload = buildSheetPayload(seed);

  assert.equal(payload.Products.length, seed.products.length + 1);
  assert.equal(payload.Orders.length, seed.orders.length + 1);
  assert.equal(payload.Inventory.length, seed.inventory.length + 1);
  assert.equal(payload.Stocktake.length, seed.stocktakeItems.length + 1);
  assert.equal(payload.Customers.length, seed.customers.length + 1);
  assert.equal(payload.Promotions.length, seed.promotions.length + 1);
  assert.equal(payload.AuditLogs.length, seed.auditLogs.length + 1);
  assert.ok(payload.StateMeta.length >= 9);

  // Modify a product price & stock count inside the sheet rows and verify parse picks it up
  const editedRows = {
    ...payload,
    Products: payload.Products.map((row, idx) => (idx === 1 ? [...row.slice(0, 4), 45000, ...row.slice(5)] : row)),
    Inventory: payload.Inventory.map((row, idx) => (idx === 1 ? [...row.slice(0, 5), 5.5, ...row.slice(6)] : row)),
  };

  const restored = parseSheetPayload(editedRows, seed);
  assert.equal(restored.products[0].displayPrice, 45000);
  assert.equal(restored.inventory[0].stock, 5.5);
  assert.equal(restored.orders.length, seed.orders.length);
  assert.equal(restored.customers.length, seed.customers.length);
  assert.equal(restored.tables.length, seed.tables.length);
  assert.equal(restored.nextOrderSeq, seed.nextOrderSeq);
});

test('parseSheetPayload safely ignores malformed or empty payloads and blocks javascript: image URLs', () => {
  const seed = makeSeedState();
  const emptyResult = parseSheetPayload(undefined, seed);
  assert.equal(emptyResult.products.length, seed.products.length);

  const maliciousProducts = [
    ['id', 'name', 'category', 'basePrice', 'displayPrice', 'sizeS', 'sizeM', 'sizeL', 'available', 'isDrink', 'image', 'recipeJson'],
    ['p-1', '=1+1', 'coffee', 30000, 35000, 30000, 35000, 40000, true, true, 'javascript:alert(1)', '{}'],
    ['p-2', 'Trà đào', 'tea', 30000, 35000, 30000, 35000, 40000, true, true, 'data:text/html,<script>alert(1)</script>', '{}'],
  ];
  const parsed = parseSheetPayload({ Products: maliciousProducts }, seed);
  assert.equal(parsed.products[0].image, '');
  assert.equal(parsed.products[1].image, '');
});

test('generateAppsScriptCode produces valid doGet, doPost (ping/pull/push), LockService, and SYNC_TOKEN verification', () => {
  const code = generateAppsScriptCode();
  assert.match(code, /function doGet\(e\)/);
  assert.match(code, /function doPost\(e\)/);
  assert.match(code, /if \(action === 'pull'\)/);
  assert.match(code, /LockService\.getScriptLock\(\)/);
  assert.match(code, /SYNC_TOKEN/);
  assert.match(code, /Products/);
  assert.match(code, /StateMeta/);
});
