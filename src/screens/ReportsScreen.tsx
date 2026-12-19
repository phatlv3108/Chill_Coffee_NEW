import {
  BarChart3,
  Download,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { MobileSecondaryHeader } from '../components/MobileSecondaryHeader';
import { SafeImage } from '../components/SafeImage';
import { IMAGES, REPORT_DATASETS } from '../data/seedData';
import { useApp } from '../store/AppContext';
import { formatNumber, formatVND } from '../utils/format';

type RangeKey = 'today' | '7days' | 'month';

const TOP_DRINKS = [
  { name: 'Bạc xỉu kem trứng', qty: 248, revenue: 11160000, img: IMAGES.bacXiuKemTrung, share: 92 },
  { name: 'Cà phê muối', qty: 215, revenue: 8385000, img: IMAGES.caPheMuoi, share: 78 },
  { name: 'Trà sữa Oolong nướng', qty: 184, revenue: 9200000, img: IMAGES.traSuaOolongNuong, share: 68 },
  { name: 'Trà đào cam sả', qty: 162, revenue: 7290000, img: IMAGES.traDaoCamSa, share: 60 },
];

export const ReportsScreen: React.FC = () => {
  const { state, pushToast } = useApp();
  const [range, setRange] = useState<RangeKey>('7days');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const baseData = REPORT_DATASETS[range];
  const isCleared = Boolean(state.sampleDataCleared);

  const liveShiftRevenue = state.shift.cashRevenue + state.shift.qrCardRevenue;
  const completedRevenue = useMemo(
    () => state.completedOrders.reduce((s, o) => s + o.total, 0),
    [state.completedOrders]
  );

  const data = useMemo(() => {
    if (!isCleared) return baseData;
    const revenue = Math.max(completedRevenue, liveShiftRevenue);
    const orderCount = state.completedOrders.length;
    const cogs = Math.round(revenue * 0.35);
    const grossProfit = revenue - cogs;
    const vietqrAmt = state.completedOrders
      .filter((o) => o.paymentMethod === 'vietqr')
      .reduce((s, o) => s + o.total, 0);
    const cashAmt = state.completedOrders
      .filter((o) => o.paymentMethod === 'cash')
      .reduce((s, o) => s + o.total, 0);
    const cardAmt = state.completedOrders
      .filter((o) => o.paymentMethod === 'card')
      .reduce((s, o) => s + o.total, 0);
    const sumPay = vietqrAmt + cashAmt + cardAmt;
    const dineInOrders = state.completedOrders.filter((o) => o.channel === 'dine-in').length;
    const takeawayOrders = orderCount - dineInOrders;

    return {
      ...baseData,
      revenue,
      revenueDelta: orderCount > 0 ? `${orderCount} đơn` : '0%',
      grossProfit,
      grossMargin: revenue > 0 ? '65%' : '0%',
      orderCount,
      avgOrder: orderCount > 0 ? formatVND(Math.round(revenue / orderCount)) : '0đ',
      cogs,
      cogsPercent: revenue > 0 ? '35%' : '0%',
      peakNote: orderCount > 0 ? 'Dữ liệu thực tế trong phiên' : 'Chưa có đơn hàng nào được ghi nhận',
      avgNote: `TB: ${orderCount > 0 ? formatVND(Math.round(revenue / orderCount)) : '0đ'}/đơn`,
      bars: baseData.bars.map((bar) => ({
        ...bar,
        rev: 4,
        profit: 3,
        title: `${bar.label}: 0đ`,
      })),
      payMix: [
        {
          label: 'VietQR / Chuyển khoản',
          amount: vietqrAmt,
          pct: sumPay > 0 ? Math.round((vietqrAmt / sumPay) * 100) : 0,
          colorClass: 'bg-roasted-coffee',
        },
        {
          label: 'Tiền mặt',
          amount: cashAmt,
          pct: sumPay > 0 ? Math.round((cashAmt / sumPay) * 100) : 0,
          colorClass: 'bg-sage-green',
        },
        {
          label: 'Thẻ / Ví điện tử',
          amount: cardAmt,
          pct: sumPay > 0 ? Math.round((cardAmt / sumPay) * 100) : 0,
          colorClass: 'bg-amber-warm',
        },
      ],
      dineInPct: orderCount > 0 ? Math.round((dineInOrders / orderCount) * 100) : 0,
      dineInOrders,
      takeawayPct: orderCount > 0 ? Math.round((takeawayOrders / orderCount) * 100) : 0,
      takeawayOrders,
    };
  }, [isCleared, baseData, completedRevenue, liveShiftRevenue, state.completedOrders]);

  const topDrinks = useMemo(() => (isCleared ? [] : TOP_DRINKS), [isCleared]);

  const shiftVariance = useMemo(() => {
    const netFlow = state.shift.cashFlows.reduce((s, f) => s + (f.type === 'in' ? f.amount : -f.amount), 0);
    const systemCash = state.shift.openingCash + state.shift.cashRevenue + netFlow;
    const counted = Object.entries(state.shift.denominations).reduce(
      (s, [d, q]) => s + Number(d) * q,
      0
    );
    return counted - systemCash;
  }, [state.shift]);

  const handleExportCsv = () => {
    const rows = [
      ['Chỉ số', 'Giá trị'],
      ['Kỳ báo cáo', data.label],
      ['Tổng doanh thu (VND)', String(data.revenue)],
      ['Lợi nhuận gộp (VND)', String(data.grossProfit)],
      ['Tổng số đơn', String(data.orderCount)],
      ['Chi phí nguyên liệu COGS (VND)', String(data.cogs)],
      [],
      ['Món bán chạy', 'Số lượng', 'Doanh thu (VND)'],
      ...topDrinks.map((d) => [d.name, String(d.qty), String(d.revenue)]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chill-coffee-bao-cao-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(`Đã xuất file CSV báo cáo (${data.label})`, 'success');
  };

  return (
    <div className="flex-1 min-w-0 p-4 md:p-6 flex flex-col gap-5 overflow-y-auto">
      <MobileSecondaryHeader
        title="Báo cáo doanh thu"
        subtitle={data.label}
      />
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-ink">Báo cáo doanh thu</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Cập nhật lần cuối: 19/12/2026 • Đồng bộ giao dịch từ POS &amp; Quản lý ca
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 rounded-xl bg-surface-soft gap-1">
            {[
              { id: 'today', label: 'Hôm nay' },
              { id: '7days', label: '7 ngày qua' },
              { id: 'month', label: 'Tháng này' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id as RangeKey)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  range === opt.id
                    ? 'bg-roasted-coffee text-pure-white shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-surface border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-tint transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-accent" />
            Xuất báo cáo
          </button>
        </div>
      </header>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-surface border border-line-soft p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              {data.revenueLabel}
            </span>
            <Wallet className="w-4 h-4 text-accent" />
          </div>
          <p className="font-headline text-2xl font-bold text-ink mt-2 tabular-nums">
            {formatVND(data.revenue)}
          </p>
          <span className="inline-flex mt-1.5 text-xs font-bold px-2 py-0.5 rounded-md bg-sage-bg text-sage-fg tabular-nums">
            {data.revenueDelta} so với kỳ trước
          </span>
        </div>

        <div className="rounded-2xl bg-surface border border-line-soft p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Lợi nhuận gộp (ước tính)
            </span>
            <TrendingUp className="w-4 h-4 text-sage-fg" />
          </div>
          <p className="font-headline text-2xl font-bold text-sage-fg mt-2 tabular-nums">
            {formatVND(data.grossProfit)}
          </p>
          <p className="text-xs text-ink-subtle mt-1.5 tabular-nums">Biên lãi gộp TB: {data.grossMargin}</p>
        </div>

        <div className="rounded-2xl bg-surface border border-line-soft p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Tổng số đơn hàng
            </span>
            <ShoppingBag className="w-4 h-4 text-accent" />
          </div>
          <p className="font-headline text-2xl font-bold text-ink mt-2 tabular-nums">
            {formatNumber(data.orderCount)}
          </p>
          <p className="text-xs text-ink-subtle mt-1.5 tabular-nums">Giá trị TB: {data.avgOrder}</p>
        </div>

        <div className="rounded-2xl bg-surface border border-line-soft p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Chi phí nguyên liệu (COGS)
            </span>
            <BarChart3 className="w-4 h-4 text-amber-fg" />
          </div>
          <p className="font-headline text-2xl font-bold text-amber-fg mt-2 tabular-nums">
            {formatVND(data.cogs)}
          </p>
          <p className="text-xs text-ink-subtle mt-1.5 tabular-nums">Tỷ trọng: {data.cogsPercent}</p>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-5">
        {/* Grouped Bar Chart */}
        <section className="bg-surface rounded-2xl border border-line-soft p-5 shadow-sm flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="font-headline text-base font-bold text-ink">{data.chartTitle}</h2>
              <p className="text-xs text-ink-subtle">{data.chartSubtitle}</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-roasted-coffee" />
                Doanh thu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-sage-green" />
                Lãi gộp
              </span>
            </div>
          </div>

          <div className="relative h-64 pt-6 flex items-end justify-between gap-2 sm:gap-4 border-b border-line-soft px-2">
            {data.bars.map((bar, idx) => (
              <div
                key={bar.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="flex-1 flex flex-col items-center justify-end h-full relative group"
              >
                {hoveredIdx === idx && (
                  <div className="absolute -top-2 z-10 px-2 py-1 rounded-lg bg-deep-espresso text-warm-cream text-[11px] font-mono font-bold shadow-md whitespace-nowrap tabular-nums">
                    {bar.title}
                  </div>
                )}
                <div className="w-full flex items-end justify-center gap-1 h-[85%]">
                  <div
                    className="w-3.5 sm:w-5 rounded-t-md bg-roasted-coffee transition-all duration-300 group-hover:opacity-85"
                    style={{ height: `${bar.rev}%` }}
                  />
                  <div
                    className="w-3.5 sm:w-5 rounded-t-md bg-sage-green transition-all duration-300 group-hover:opacity-85"
                    style={{ height: `${bar.profit}%` }}
                  />
                </div>
                <span className="mt-2 pb-1 text-[11px] font-medium text-ink-muted tabular-nums">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted pt-1">
            <span className="font-semibold text-accent">{data.peakNote}</span>
            <span className="font-mono tabular-nums">{data.avgNote}</span>
          </div>
        </section>

        {/* Payment Mix & Channel Split */}
        <section className="bg-surface rounded-2xl border border-line-soft p-5 shadow-sm flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-3">
            <h2 className="font-headline text-base font-bold text-ink">Phương thức thanh toán</h2>
            <div className="h-4 rounded-full overflow-hidden flex gap-0.5 bg-surface-soft">
              {data.payMix.map((p) => (
                <div
                  key={p.label}
                  className={`${p.colorClass} h-full transition-all`}
                  style={{ width: `${p.pct}%` }}
                />
              ))}
            </div>
            <div className="flex flex-col gap-2.5 mt-1">
              {data.payMix.map((p) => (
                <div key={p.label} className="flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2 text-ink">
                    <span className={`w-2.5 h-2.5 rounded-full ${p.colorClass}`} />
                    {p.label}
                  </span>
                  <div className="text-right font-mono tabular-nums">
                    <span className="font-bold text-ink">{formatVND(p.amount)}</span>
                    <span className="text-xs text-ink-subtle ml-1.5">({p.pct}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-line-soft pt-4 flex flex-col gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Kênh phục vụ
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-surface-tint border border-line-soft p-3.5">
                <p className="text-xs font-medium text-ink-muted">Tại quán (Dine-in)</p>
                <p className="font-headline text-xl font-bold text-accent mt-1 tabular-nums">
                  {data.dineInPct}%
                </p>
                <p className="text-[11px] text-ink-subtle tabular-nums">{data.dineInOrders} đơn</p>
              </div>
              <div className="rounded-xl bg-sage-bg border border-sage-green/20 p-3.5">
                <p className="text-xs font-medium text-sage-fg">Mang về / Giao hàng</p>
                <p className="font-headline text-xl font-bold text-sage-fg mt-1 tabular-nums">
                  {data.takeawayPct}%
                </p>
                <p className="text-[11px] text-sage-fg/80 tabular-nums">{data.takeawayOrders} đơn</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-5">
        {/* Top Drinks */}
        <section className="bg-surface rounded-2xl border border-line-soft p-5 shadow-sm flex flex-col gap-3">
          <h2 className="font-headline text-base font-bold text-ink">Top đồ uống bán chạy</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="text-[11px] uppercase tracking-wider text-ink-muted border-b border-line-soft">
                <tr>
                  <th className="py-2.5 pr-3 font-semibold">Sản phẩm</th>
                  <th className="py-2.5 px-3 font-semibold text-right">SL bán</th>
                  <th className="py-2.5 pl-3 font-semibold text-right">Doanh thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft text-sm">
                {topDrinks.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-10 text-center text-xs text-ink-subtle">
                      Chưa có dữ liệu đồ uống bán ra. Hãy tạo đơn hàng đầu tiên tại màn hình POS.
                    </td>
                  </tr>
                ) : (
                  topDrinks.map((drink) => (
                    <tr key={drink.name}>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-3">
                          <SafeImage
                            src={drink.img}
                            alt={drink.name}
                            className="w-10 h-10 rounded-xl object-cover shrink-0 border border-line-soft"
                            fallbackLabel={drink.name}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-ink truncate">{drink.name}</p>
                            <div className="h-1.5 w-28 rounded-full bg-surface-soft overflow-hidden mt-1">
                              <div
                                className="h-full rounded-full bg-roasted-coffee"
                                style={{ width: `${drink.share}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-ink tabular-nums">
                        {drink.qty} ly
                      </td>
                      <td className="py-3 pl-3 text-right font-mono font-bold text-accent tabular-nums">
                        {formatVND(drink.revenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Live Shift Revenue Breakdown */}
        <section className="bg-surface rounded-2xl border border-line-soft p-5 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-base font-bold text-ink">Doanh thu theo ca (19/12)</h2>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sage-bg text-sage-fg">
              Đồng bộ trực tiếp
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-roasted-coffee/30 bg-surface-tint p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink">
                  {state.shift.name} ({state.shift.isOpen ? 'Đang mở' : 'Đã đóng'})
                </h3>
                <span className="font-mono text-sm font-bold text-accent tabular-nums">
                  {formatVND(liveShiftRevenue)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-ink-muted mt-1.5">
                <span>Thu ngân: {state.shift.cashierName}</span>
                <span
                  className={`font-semibold tabular-nums ${
                    shiftVariance === 0 ? 'text-sage-fg' : 'text-error-fg'
                  }`}
                >
                  {shiftVariance === 0 ? 'Két khớp' : `Lệch két: ${formatVND(shiftVariance)}`}
                </span>
              </div>
            </div>

            {state.shift.history.map((h) => (
              <div key={h.id} className="rounded-xl border border-line-soft bg-canvas p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">{h.title}</h3>
                  <span className="font-mono text-sm font-bold text-ink tabular-nums shrink-0">
                    {formatVND(h.drawerTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-ink-muted mt-1">
                  <span>Thu ngân: {h.cashier}</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      h.variance === 0 ? 'text-sage-fg' : 'text-error-fg'
                    }`}
                  >
                    {h.variance === 0 ? 'Khớp 100%' : `Lệch ${formatVND(h.variance)}`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
