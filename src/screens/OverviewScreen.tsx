import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Database,
  Flame,
  LogOut,
  Moon,
  Package,
  ShieldAlert,
  Sun,
  Tag,
  TrendingUp,
  Users,
} from 'lucide-react';
import React, { useState } from 'react';
import { OVERVIEW_DATASETS } from '../data/seedData';
import { useApp } from '../store/AppContext';
import { ScreenId } from '../types';
import { formatVND } from '../utils/format';

type OverviewRange = keyof typeof OVERVIEW_DATASETS;

const QUICK_LINKS: {
  id: ScreenId;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}[] = [
  { id: 'stocktake', label: 'Kiểm kho cuối ca', desc: 'Chốt tồn & hao hụt', icon: ClipboardCheck, accentClass: 'bg-amber-bg text-amber-fg' },
  { id: 'shifts', label: 'Quản lý Ca', desc: 'Tiền két & thu chi', icon: Clock, accentClass: 'bg-sage-bg text-sage-fg' },
  { id: 'security', label: 'Cảnh báo & Bảo mật', desc: 'Nhật ký & phân quyền', icon: ShieldAlert, accentClass: 'bg-error-bg text-error-fg' },
  { id: 'menu', label: 'Thực đơn nhanh', desc: 'Bật/tắt món & COGS', icon: BookOpen, accentClass: 'bg-surface-tint text-roasted-coffee dark:text-amber-warm' },
  { id: 'crm', label: 'Khách hàng CRM', desc: 'Tích điểm & hạng thẻ', icon: Users, accentClass: 'bg-surface-soft text-ink' },
  { id: 'promotions', label: 'Khuyến mãi', desc: 'Voucher & Combo', icon: Tag, accentClass: 'bg-sage-bg text-sage-fg' },
  { id: 'kds', label: 'Quầy Pha chế', desc: 'Màn hình KDS', icon: Flame, accentClass: 'bg-amber-bg text-amber-fg' },
  { id: 'reports', label: 'Báo cáo chi tiết', desc: 'Doanh thu & P&L', icon: BarChart3, accentClass: 'bg-surface-soft text-ink' },
  { id: 'sheets', label: 'Google Sheets DB', desc: 'Đồng bộ Apps Script', icon: Database, accentClass: 'bg-sage-bg text-sage-fg' },
];

export const OverviewScreen: React.FC = () => {
  const { state, currentUser, setActiveScreen, isDark, toggleTheme, logoutToSwitchShift } = useApp();
  const [range, setRange] = useState<OverviewRange>('today');

  const baseDs = OVERVIEW_DATASETS[range];
  const sessionAddedRevenue = state.completedOrders.reduce((s, o) => s + o.total, 0);
  const completedCount = state.completedOrders.length;
  const isCleared = Boolean(state.sampleDataCleared);

  const liveCash = state.shift.cashRevenue;
  const liveQr = state.shift.qrCardRevenue;
  const liveTotal = Math.max(sessionAddedRevenue, liveCash + liveQr);
  const vietqrCompleted = state.completedOrders
    .filter((o) => o.paymentMethod === 'vietqr')
    .reduce((s, o) => s + o.total, 0);
  const cardCompleted = state.completedOrders
    .filter((o) => o.paymentMethod === 'card')
    .reduce((s, o) => s + o.total, 0);
  const cashCompleted = state.completedOrders
    .filter((o) => o.paymentMethod === 'cash')
    .reduce((s, o) => s + o.total, 0);
  const paySum = vietqrCompleted + cardCompleted + cashCompleted;

  const ds = isCleared
    ? {
        label: baseDs.label,
        revenue: liveTotal,
        orders: completedCount,
        delta: completedCount > 0 ? `${completedCount} đơn thực tế` : 'Chưa có giao dịch',
        avgTicket: completedCount > 0 ? formatVND(Math.round(liveTotal / completedCount)) : '0đ',
        grossProfit: Math.round(liveTotal * 0.65),
        hourlyBars: baseDs.hourlyBars.map((bar) => ({
          ...bar,
          value: '0',
          pct: 4,
          peak: false,
        })),
        payMix:
          paySum > 0
            ? {
                vietqr: Math.round((vietqrCompleted / paySum) * 100),
                cash: Math.round((cashCompleted / paySum) * 100),
                card: Math.max(
                  0,
                  100 -
                    Math.round((vietqrCompleted / paySum) * 100) -
                    Math.round((cashCompleted / paySum) * 100)
                ),
              }
            : { vietqr: 0, cash: 0, card: 0 },
      }
    : baseDs;

  const displayRevenue = isCleared
    ? ds.revenue
    : range === 'today'
      ? baseDs.revenue + sessionAddedRevenue
      : baseDs.revenue;
  const displayOrders = isCleared
    ? ds.orders
    : range === 'today'
      ? baseDs.orders + completedCount
      : baseDs.orders;
  const lowStockItems = state.inventory.filter((i) => i.stock <= i.minThreshold);
  const recentAudit = state.auditLogs.slice(0, 4);

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-canvas pb-24 lg:pb-8">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur-md border-b border-line px-4 lg:px-6 py-3.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            Chill Coffee • Quận 1
          </p>
          <h1 className="font-headline text-xl lg:text-2xl font-bold text-ink truncate">
            Tổng quan vận hành
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="w-9 h-9 rounded-xl bg-surface-soft border border-line flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-warm" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={logoutToSwitchShift}
            className="h-9 px-3 rounded-xl bg-surface-soft border border-line text-xs font-semibold text-ink hover:bg-line/40 flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{currentUser?.name ?? 'Đổi ca'}</span>
            <span className="sm:hidden">Đổi ca</span>
          </button>
        </div>
      </header>

      <div className="w-full max-w-6xl mx-auto px-4 lg:px-6 py-4 lg:py-6 space-y-5">
        {/* Date Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(['today', 'yesterday', '7days', 'month'] as OverviewRange[]).map((key) => {
            const active = range === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-deep-espresso text-warm-cream shadow-xs'
                    : 'bg-surface border border-line text-ink-muted hover:text-ink'
                }`}
              >
                {OVERVIEW_DATASETS[key].label}
              </button>
            );
          })}
        </div>

        {/* Hero Dark Espresso Revenue Card */}
        <section className="rounded-3xl bg-deep-espresso text-warm-cream p-5 lg:p-6 shadow-md relative overflow-hidden">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-kds-muted">
                Doanh thu thuần ({ds.label})
              </p>
              <p className="font-mono text-3xl lg:text-4xl font-bold tracking-tight tabular-nums mt-1">
                {formatVND(displayRevenue)}
              </p>
              <div className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-full bg-sage-green/25 text-sage-tint text-xs font-semibold">
                <TrendingUp className="w-3.5 h-3.5" />
                {ds.delta}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveScreen('reports')}
              className="px-3 py-1.5 rounded-xl bg-espresso-surface border border-espresso-border text-xs font-semibold text-warm-cream hover:bg-espresso-border flex items-center gap-1 cursor-pointer shrink-0"
            >
              Chi tiết
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5 mt-5 pt-4 border-t border-espresso-border/80">
            <div>
              <p className="text-[11px] text-kds-muted">Tổng đơn</p>
              <p className="font-mono text-[15px] sm:text-lg font-bold tabular-nums mt-0.5">{displayOrders}</p>
            </div>
            <div>
              <p className="text-[11px] text-kds-muted">TB mỗi đơn</p>
              <p className="font-mono text-[15px] sm:text-lg font-bold tabular-nums mt-0.5">{ds.avgTicket}</p>
            </div>
            <div>
              <p className="text-[11px] text-kds-muted">Lợi nhuận gộp</p>
              <p className="font-mono text-[15px] sm:text-lg font-bold tabular-nums text-sage-tint mt-0.5">
                {formatVND(ds.grossProfit)}
              </p>
            </div>
          </div>
        </section>

        {/* Low-Stock Alert Banner */}
        {lowStockItems.length > 0 && (
          <button
            type="button"
            onClick={() => setActiveScreen('stocktake')}
            className="w-full text-left rounded-2xl bg-amber-bg border border-amber-warm/40 p-4 flex items-center justify-between gap-3 hover:opacity-95 transition-opacity cursor-pointer"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-warm/20 text-amber-fg flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-amber-fg">
                  Cảnh báo tồn kho thấp ({lowStockItems.length} nguyên liệu)
                </p>
                <p className="text-xs text-ink-muted truncate mt-0.5">
                  {lowStockItems.map((i) => `${i.name} (${i.stock} ${i.unit})`).join(' • ')}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-fg shrink-0">
              Kiểm kho
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        )}

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Hourly Bar Chart */}
          <section className="lg:col-span-7 rounded-2xl bg-surface border border-line p-4 lg:p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-headline text-base font-bold text-ink">
                  Doanh thu theo khung giờ
                </h2>
                <p className="text-xs text-ink-muted">
                  {isCleared && displayOrders === 0
                    ? 'Chưa có dữ liệu giao dịch'
                    : 'Cao điểm 09:00 – 10:00 & 15:00'}
                </p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-surface-soft text-ink-muted">
                7h – 22h
              </span>
            </div>

            <div className="flex items-end justify-between gap-2 h-40 pt-4">
              {ds.hourlyBars.map((bar) => (
                <div key={bar.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="font-mono text-[10px] font-semibold text-ink-subtle tabular-nums">
                    {bar.value}
                  </span>
                  <div className="w-full max-w-[34px] flex-1 flex items-end">
                    <div
                      style={{ height: `${bar.pct}%` }}
                      className={`w-full rounded-t-lg transition-all ${
                        bar.peak
                          ? 'bg-roasted-coffee dark:bg-amber-warm'
                          : 'bg-coffee-border/80 dark:bg-espresso-border'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-ink-muted">{bar.label}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Payment Mix Breakdown */}
          <section className="lg:col-span-5 rounded-2xl bg-surface border border-line p-4 lg:p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="font-headline text-base font-bold text-ink">
                Tỷ trọng thanh toán
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Phân bổ doanh thu theo phương thức thu tiền
              </p>

              {/* Stacked Bar */}
              <div className="h-4 w-full rounded-full overflow-hidden flex mt-4 bg-surface-soft">
                <div style={{ width: `${ds.payMix.vietqr}%` }} className="bg-roasted-coffee h-full" />
                <div style={{ width: `${ds.payMix.cash}%` }} className="bg-sage-green h-full" />
                <div style={{ width: `${ds.payMix.card}%` }} className="bg-amber-warm h-full" />
              </div>

              <div className="space-y-2.5 mt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-ink">
                    <span className="w-2.5 h-2.5 rounded-full bg-roasted-coffee" />
                    VietQR / Chuyển khoản
                  </span>
                  <span className="font-mono font-bold text-ink tabular-nums">{ds.payMix.vietqr}%</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-ink">
                    <span className="w-2.5 h-2.5 rounded-full bg-sage-green" />
                    Tiền mặt tại quầy
                  </span>
                  <span className="font-mono font-bold text-ink tabular-nums">{ds.payMix.cash}%</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-ink">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-warm" />
                    Thẻ / Ví điện tử
                  </span>
                  <span className="font-mono font-bold text-ink tabular-nums">{ds.payMix.card}%</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-canvas border border-line-soft p-3 flex items-center justify-between text-xs">
              <span className="text-ink-muted">Ca hiện tại: {state.shift.name}</span>
              <button
                type="button"
                onClick={() => setActiveScreen('shifts')}
                className="font-semibold text-roasted-coffee dark:text-amber-warm hover:underline cursor-pointer"
              >
                Đối soát két →
              </button>
            </div>
          </section>
        </div>

        {/* Quick Management Shortcuts (Mobile + Desktop) */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-headline text-base font-bold text-ink">Quản lý nhanh</h2>
            <button
              type="button"
              onClick={() => setActiveScreen('inventory')}
              className="text-xs font-semibold text-roasted-coffee dark:text-amber-warm flex items-center gap-1 cursor-pointer"
            >
              <Package className="w-3.5 h-3.5" />
              Kho nguyên liệu
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveScreen(item.id)}
                  className="p-3.5 rounded-2xl bg-surface border border-line hover:border-roasted-coffee/50 text-left flex items-start gap-3 transition-all cursor-pointer"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.accentClass}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink leading-snug">{item.label}</p>
                    <p className="text-[11px] text-ink-muted truncate mt-0.5">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Recent Activity & Voided Items */}
        <section className="rounded-2xl bg-surface border border-line p-4 lg:p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-headline text-base font-bold text-ink">
                Hoạt động &amp; Hủy món gần đây
              </h2>
              <p className="text-xs text-ink-muted">Đồng bộ từ Nhật ký chống thất thoát</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveScreen('security')}
              className="text-xs font-semibold text-roasted-coffee dark:text-amber-warm hover:underline cursor-pointer"
            >
              Xem tất cả →
            </button>
          </div>

          <div className="divide-y divide-line-soft">
            {recentAudit.map((log) => (
              <div key={log.id} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        log.severity === 'high'
                          ? 'bg-error-bg text-error-fg'
                          : log.severity === 'medium'
                            ? 'bg-amber-bg text-amber-fg'
                            : 'bg-surface-soft text-ink-muted'
                      }`}
                    >
                      {log.actionLabel}
                    </span>
                    <span className="font-mono text-xs text-ink-subtle">{log.time}</span>
                  </div>
                  <p className="text-sm font-semibold text-ink mt-1">{log.targetSummary}</p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {log.staffName} • Lý do: {log.reason}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
