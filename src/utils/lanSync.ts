import { KdsTicket } from '../types';
import { SyncablePosState } from './sheetsSync';

export type LanSyncStatus = 'connecting' | 'connected' | 'offline' | 'syncing' | 'error';

export interface LanServerInfo {
  port: number;
  hostname: string;
  localUrl: string;
  lanUrls: string[];
  connectedClients: number;
  version: number;
  updatedAt: string | null;
}

export interface LanStateResponse {
  ok: boolean;
  exists: boolean;
  version: number;
  updatedAt: string | null;
  state: Partial<SyncablePosState> | null;
  error?: string;
}

export interface LanPushResponse {
  ok: boolean;
  conflict?: boolean;
  version?: number;
  updatedAt?: string | null;
  state?: Partial<SyncablePosState> | null;
  status?: number;
  error?: string;
}

export interface LanBackupInfo {
  name: string;
  sizeBytes: number;
  updatedAt: string;
  type: string;
}

export interface LanBackupResult {
  ok: boolean;
  backup?: LanBackupInfo;
  error?: string;
}

const LAN_CLIENT_ID_KEY = 'chill-coffee-lan-client-id';
let memoryClientId: string | null = null;

const REMOTE_TIMER_DRIFT_THRESHOLD_SECONDS = 15;

function generateClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    try {
      return `client-${crypto.randomUUID()}`;
    } catch {
      // Fallback below
    }
  }
  return `client-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getLanClientId(): string {
  if (typeof sessionStorage !== 'undefined') {
    try {
      const existing = sessionStorage.getItem(LAN_CLIENT_ID_KEY);
      if (existing) return existing;
      const created = generateClientId();
      sessionStorage.setItem(LAN_CLIENT_ID_KEY, created);
      memoryClientId = created;
      return created;
    } catch {
      // Ignore storage access errors (private browsing, etc.)
    }
  }
  if (!memoryClientId) {
    memoryClientId = generateClientId();
  }
  return memoryClientId;
}

/**
 * Build a deterministic JSON signature of all business fields in the POS state
 * while stripping per-second KDS timer fields (`elapsedSeconds`, `elapsedMinutes`)
 * so the 1s frontend ticker does not spam `PUT /api/state`.
 */
export function buildLanSyncSignature(state: SyncablePosState): string {
  const kdsTickets = state.kdsTickets.map(
    ({ elapsedSeconds: _sec, elapsedMinutes: _min, ...rest }) => rest
  );

  return JSON.stringify({
    products: state.products,
    tables: state.tables,
    kdsTickets,
    inventory: state.inventory,
    invTransactions: state.invTransactions,
    customers: state.customers,
    promotions: state.promotions,
    shift: state.shift,
    auditLogs: state.auditLogs,
    staff: state.staff,
    permissions: state.permissions,
    completedOrders: state.completedOrders,
    orders: state.orders,
    stocktakeItems: state.stocktakeItems,
    nextOrderSeq: state.nextOrderSeq,
    pointsRate: state.pointsRate,
    pointRedeemValue: state.pointRedeemValue,
    inventoryCategories: state.inventoryCategories ?? [],
    sampleDataCleared: Boolean(state.sampleDataCleared),
  });
}

/**
 * Merge remote KDS tickets while preserving smooth local elapsed timers
 * for tickets that remain in the same active (non-done) status.
 */
export function mergeRemoteKdsTimers(
  localTickets: KdsTicket[],
  remoteTickets: KdsTicket[]
): KdsTicket[] {
  const localById = new Map<string, KdsTicket>();
  for (const ticket of localTickets) {
    localById.set(ticket.id, ticket);
  }

  return remoteTickets.map((remote) => {
    const local = localById.get(remote.id);
    if (!local) return remote;
    if (local.status === 'done' || remote.status === 'done') return remote;
    if (local.status !== remote.status) return remote;

    const localTotalSeconds = local.elapsedMinutes * 60 + local.elapsedSeconds;
    const remoteTotalSeconds = remote.elapsedMinutes * 60 + remote.elapsedSeconds;
    if (remoteTotalSeconds - localTotalSeconds > REMOTE_TIMER_DRIFT_THRESHOLD_SECONDS) {
      return remote;
    }

    return {
      ...remote,
      elapsedMinutes: local.elapsedMinutes,
      elapsedSeconds: local.elapsedSeconds,
    };
  });
}

export async function fetchLanState(): Promise<LanStateResponse> {
  try {
    const res = await fetch('/api/state', {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return {
        ok: false,
        exists: false,
        version: 0,
        updatedAt: null,
        state: null,
        error: `HTTP ${res.status}`,
      };
    }
    const data = (await res.json()) as Partial<LanStateResponse>;
    if (!data || data.ok !== true || typeof data.exists !== 'boolean' || typeof data.version !== 'number') {
      return {
        ok: false,
        exists: false,
        version: 0,
        updatedAt: null,
        state: null,
        error: 'Phản hồi /api/state không hợp lệ',
      };
    }
    return {
      ok: true,
      exists: data.exists,
      version: data.version,
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null,
      state: data.state && typeof data.state === 'object' ? data.state : null,
    };
  } catch (err) {
    return {
      ok: false,
      exists: false,
      version: 0,
      updatedAt: null,
      state: null,
      error: err instanceof Error ? err.message : 'Không thể kết nối máy chủ LAN',
    };
  }
}

export async function pushLanState(
  state: SyncablePosState,
  baseVersion: number,
  clientId: string,
  force = false
): Promise<LanPushResponse> {
  try {
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ state, baseVersion, clientId, force }),
    });

    const data = (await res.json().catch(() => null)) as Partial<LanPushResponse> | null;

    if (res.status === 409 && data && data.conflict) {
      return {
        ok: false,
        conflict: true,
        status: 409,
        version: typeof data.version === 'number' ? data.version : baseVersion,
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null,
        state: data.state && typeof data.state === 'object' ? data.state : null,
      };
    }

    if (res.ok && data && data.ok === true && typeof data.version === 'number') {
      return {
        ok: true,
        status: res.status,
        version: data.version,
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null,
      };
    }

    return {
      ok: false,
      status: res.status,
      error: data?.error ?? `HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Lỗi mạng khi đồng bộ LAN',
    };
  }
}

export async function fetchLanInfo(): Promise<LanServerInfo | null> {
  try {
    const res = await fetch('/api/lan-info', {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<LanServerInfo & { ok?: boolean }>;
    if (!data || data.ok !== true || typeof data.port !== 'number') {
      return null;
    }
    return {
      port: data.port,
      hostname: typeof data.hostname === 'string' ? data.hostname : '',
      localUrl: typeof data.localUrl === 'string' ? data.localUrl : '',
      lanUrls: Array.isArray(data.lanUrls)
        ? data.lanUrls.filter((u): u is string => typeof u === 'string')
        : [],
      connectedClients: typeof data.connectedClients === 'number' ? data.connectedClients : 0,
      version: typeof data.version === 'number' ? data.version : 0,
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null,
    };
  } catch {
    return null;
  }
}

export async function createLanBackup(): Promise<LanBackupResult> {
  try {
    const res = await fetch('/api/backups', {
      method: 'POST',
      headers: { Accept: 'application/json' },
    });
    const data = (await res.json().catch(() => null)) as Partial<LanBackupResult> | null;
    if (res.ok && data && data.ok === true && data.backup) {
      return { ok: true, backup: data.backup };
    }
    return {
      ok: false,
      error: data?.error ?? `HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Không thể tạo bản sao lưu trên máy chủ LAN',
    };
  }
}
