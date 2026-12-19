import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Printer,
  QrCode,
  Tag,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useApp } from '../store/AppContext';
import { formatVND } from '../utils/format';

const QUICK_CASH = [100000, 200000, 500000];

const VietQrSvg: React.FC = () => (
  <svg viewBox="0 0 180 180" className="w-44 h-44 mx-auto" role="img" aria-label="Mã VietQR thanh toán">
    <rect width="180" height="180" rx="12" fill="#FFFFFF" />
    {/* Finder patterns */}
    <rect x="14" y="14" width="44" height="44" rx="6" fill="#2C1E16" />
    <rect x="22" y="22" width="28" height="28" rx="4" fill="#FFFFFF" />
    <rect x="29" y="29" width="14" height="14" rx="2" fill="#2C1E16" />

    <rect x="122" y="14" width="44" height="44" rx="6" fill="#2C1E16" />
    <rect x="130" y="22" width="28" height="28" rx="4" fill="#FFFFFF" />
    <rect x="137" y="29" width="14" height="14" rx="2" fill="#2C1E16" />

    <rect x="14" y="122" width="44" height="44" rx="6" fill="#2C1E16" />
    <rect x="22" y="130" width="28" height="28" rx="4" fill="#FFFFFF" />
    <rect x="29" y="137" width="14" height="14" rx="2" fill="#2C1E16" />

    {/* Pseudo data modules */}
    {[
      [70, 16], [84, 16], [98, 16], [70, 30], [98, 30], [84, 44], [108, 44],
      [16, 70], [30, 70], [58, 70], [72, 70], [100, 70], [128, 70], [156, 70],
      [16, 84], [44, 84], [86, 84], [114, 84], [142, 84],
      [30, 98], [58, 98], [72, 98], [100, 98], [128, 98], [156, 98],
      [70, 122], [98, 122], [126, 122], [154, 122],
      [84, 136], [112, 136], [140, 136],
      [70, 150], [98, 150], [126, 150], [154, 150],
    ].map(([x, y], i) => (
      <rect key={i} x={x} y={y} width="10" height="10" rx="2" fill="#2C1E16" />
    ))}

    {/* Center emblem */}
    <rect x="76" y="76" width="28" height="28" rx="6" fill="#5C3A21" />
    <text x="90" y="94" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">
      CC
    </text>
  </svg>
);

export const CheckoutModal: React.FC = () => {
  const {
    checkoutOpen,
    closeCheckout,
    activeCart,
    activeOrderNumber,
    orderType,
    activeTableId,
    state,
    appliedPromoCode,
    setAppliedPromoCode,
    sendOrderToKitchen,
    completeCheckout,
  } = useApp();

  const [method, setMethod] = useState<'vietqr' | 'cash' | 'card'>('vietqr');
  const [cashGiven, setCashGiven] = useState<string>('200000');
  const [printBill, setPrintBill] = useState(true);
  const [printStickers, setPrintStickers] = useState(true);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const subtotal = useMemo(
    () => activeCart.reduce((sum, i) => sum + i.unitPrice * i.qty, 0),
    [activeCart]
  );

  const activePromo = useMemo(
    () =>
      appliedPromoCode
        ? state.promotions.find((p) => p.code === appliedPromoCode && p.enabled)
        : undefined,
    [appliedPromoCode, state.promotions]
  );

  const discount =
    activePromo && activePromo.discountValue && (!activePromo.minOrder || subtotal >= activePromo.minOrder)
      ? Math.min(subtotal, activePromo.discountValue)
      : 0;

  const total = Math.max(0, subtotal - discount);
  const numericCash = Number(cashGiven.replace(/\D/g, '')) || 0;
  const change = numericCash - total;

  if (!checkoutOpen) return null;

  const activeTable = state.tables.find((t) => t.id === activeTableId);
  const channelTitle =
    orderType === 'dine-in'
      ? activeTable?.name ?? 'Bàn 04'
      : orderType === 'takeaway'
        ? 'Mang về'
        : 'Giao hàng';
  const totalItemCount = activeCart.reduce((s, i) => s + i.qty, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Thanh toán đơn ${activeOrderNumber}`}
      className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-black/60 p-0 lg:p-4 backdrop-blur-xs"
    >
      <div className="w-full lg:max-w-4xl h-[96vh] lg:h-auto lg:max-h-[92vh] rounded-t-3xl lg:rounded-3xl bg-surface border border-line-soft shadow-2xl overflow-hidden flex flex-col lg:flex-row">
        {/* Mobile Top Bar matching Thanh toán (Mobile) */}
        <div className="lg:hidden flex items-center justify-between gap-2 px-4 py-3 border-b border-line-soft bg-surface shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={closeCheckout}
              aria-label="Quay lại"
              className="w-9 h-9 rounded-xl bg-surface-soft flex items-center justify-center text-ink cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h2 className="font-headline text-base font-bold text-ink truncate">
                Thanh toán • {channelTitle}
              </h2>
              <p className="text-[11px] text-ink-muted font-mono">{activeOrderNumber}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={sendOrderToKitchen}
            className="h-9 px-3 rounded-xl bg-surface-tint border border-roasted-coffee/30 text-roasted-coffee dark:text-amber-warm text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <ChefHat className="w-3.5 h-3.5" />
            Gửi bếp trước
          </button>
        </div>

        {/* Left: Summary (Collapsible card on mobile, always expanded on lg+) */}
        <div className="lg:w-[44%] bg-surface-tint/40 border-b lg:border-b-0 lg:border-r border-line-soft p-4 lg:p-5 flex flex-col gap-3 lg:gap-4 lg:overflow-y-auto shrink-0">
          {/* Mobile Collapsible Header */}
          <button
            type="button"
            onClick={() => setMobileSummaryOpen((o) => !o)}
            className="lg:hidden w-full flex items-center justify-between text-left cursor-pointer"
          >
            <div>
              <p className="text-xs font-semibold text-ink-muted">
                Tóm tắt đơn ({totalItemCount} món)
              </p>
              <p className="font-headline text-lg font-bold text-accent tabular-nums">
                {formatVND(total)}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-roasted-coffee dark:text-amber-warm">
              {mobileSummaryOpen ? 'Thu gọn' : 'Chi tiết'}
              {mobileSummaryOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </span>
          </button>

          <div className="hidden lg:flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-accent">
                Thanh toán hóa đơn
              </p>
              <h2 className="font-headline text-xl font-bold text-ink mt-0.5 tabular-nums">
                Đơn {activeOrderNumber}
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                {orderType === 'dine-in'
                  ? `Tại quán • ${activeTable?.name ?? 'Bàn 04'}`
                  : orderType === 'takeaway'
                    ? 'Mang về'
                    : 'Giao hàng'}
              </p>
            </div>
          </div>

          <div className={`${mobileSummaryOpen ? 'flex' : 'hidden'} lg:flex flex-col gap-2 max-h-48 lg:max-h-56 overflow-y-auto pr-1`}>
            {activeCart.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 text-sm py-2 border-b border-line-soft/70 last:border-b-0"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-ink">
                    {item.qty}x {item.name} ({item.size})
                  </p>
                  <p className="text-xs text-ink-subtle">
                    {[item.sugar && `${item.sugar} đường`, item.ice, ...item.toppings.map((t) => `+${t.name}`)]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-ink shrink-0 tabular-nums">
                  {formatVND(item.unitPrice * item.qty)}
                </span>
              </div>
            ))}
          </div>

          {/* Voucher selector */}
          <div className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2">
            <Tag className="w-4 h-4 text-accent shrink-0" />
            <select
              value={appliedPromoCode ?? ''}
              onChange={(e) => setAppliedPromoCode(e.target.value || null)}
              className="flex-1 bg-transparent text-xs font-semibold text-ink focus:outline-none"
            >
              <option value="">Không áp dụng mã giảm giá</option>
              {state.promotions
                .filter((p) => p.code && p.enabled)
                .map((p) => (
                  <option key={p.id} value={p.code}>
                    {p.code} — {p.title}
                  </option>
                ))}
            </select>
          </div>

          {/* Totals */}
          <div className="mt-auto rounded-2xl bg-surface border border-line-soft p-4 flex flex-col gap-2">
            <div className="flex justify-between text-sm text-ink-muted">
              <span>Tạm tính</span>
              <span className="font-mono tabular-nums">{formatVND(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm text-sage-fg">
              <span>Khuyến mãi {activePromo?.code ? `(${activePromo.code})` : ''}</span>
              <span className="font-mono font-semibold tabular-nums">
                -{formatVND(discount)}
              </span>
            </div>
            <div className="h-px bg-line-soft my-1" />
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-bold text-ink">Cần thanh toán</span>
              <span className="font-headline text-2xl font-bold text-accent tabular-nums">
                {formatVND(total)}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Payment method */}
        <div className="lg:w-[56%] p-5 flex flex-col gap-4 overflow-y-auto">
          <div className="hidden lg:flex items-center justify-between">
            <h3 className="font-headline text-base font-bold text-ink">
              Phương thức thanh toán
            </h3>
            <button
              type="button"
              onClick={closeCheckout}
              className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-soft cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {[
              { id: 'vietqr', label: 'VietQR', icon: QrCode },
              { id: 'cash', label: 'Tiền mặt', icon: Banknote },
              { id: 'card', label: 'Thẻ / Ví', icon: CreditCard },
            ].map((m) => {
              const Icon = m.icon;
              const active = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id as 'vietqr' | 'cash' | 'card')}
                  className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-roasted-coffee text-pure-white border-roasted-coffee shadow-sm'
                      : 'bg-canvas text-ink-muted border-line hover:text-ink'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Method Body */}
          {method === 'vietqr' && (
            <div className="rounded-2xl bg-canvas border border-line-soft p-5 text-center flex flex-col gap-2.5">
              <div className="inline-flex items-center gap-2 mx-auto px-3 py-1 rounded-full bg-sage-bg text-sage-fg text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-sage-green animate-pulse" />
                Đang chờ xác nhận chuyển khoản VietQR...
              </div>
              <div className="bg-pure-white p-3 rounded-2xl border border-line-soft w-fit mx-auto shadow-xs">
                <VietQrSvg />
              </div>
              <p className="text-sm font-bold text-ink">CHILL COFFEE • VIETCOMBANK</p>
              <p className="font-mono text-xs text-ink-muted tabular-nums">
                STK: 1029 3847 56 • Nội dung: CHILL {activeOrderNumber.replace('#', '')}
              </p>
              <p className="text-xs font-semibold text-sage-fg">
                Quét mã để chuyển chính xác {formatVND(total)}
              </p>
            </div>
          )}

          {method === 'cash' && (
            <div className="rounded-2xl bg-canvas border border-line-soft p-5 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink-muted">Tiền khách đưa (đ)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={cashGiven}
                  onChange={(e) => setCashGiven(e.target.value.replace(/\D/g, ''))}
                  className="rounded-xl border border-line bg-surface px-4 py-3 font-mono text-xl font-bold text-ink tabular-nums focus:outline-none focus:border-roasted-coffee"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCashGiven(String(total))}
                  className="px-3 py-1.5 rounded-lg bg-surface border border-line text-xs font-semibold text-ink hover:bg-surface-tint cursor-pointer tabular-nums"
                >
                  Đúng tiền ({formatVND(total)})
                </button>
                {QUICK_CASH.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCashGiven(String(amt))}
                    className="px-3 py-1.5 rounded-lg bg-surface border border-line text-xs font-semibold text-ink hover:bg-surface-tint cursor-pointer tabular-nums"
                  >
                    {formatVND(amt)}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-line-soft">
                <span className="text-sm font-medium text-ink-muted">Tiền thối lại</span>
                <span
                  className={`font-headline text-xl font-bold tabular-nums ${
                    change < 0 ? 'text-error-fg' : 'text-sage-fg'
                  }`}
                >
                  {change < 0 ? `Thiếu ${formatVND(Math.abs(change))}` : formatVND(change)}
                </span>
              </div>
            </div>
          )}

          {method === 'card' && (
            <div className="rounded-2xl bg-canvas border border-line-soft p-8 text-center flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-surface-tint text-accent flex items-center justify-center">
                <CreditCard className="w-7 h-7" />
              </div>
              <p className="text-sm font-bold text-ink">Chạm / Quẹt thẻ trên máy mPOS</p>
              <p className="text-xs text-ink-muted max-w-xs">
                Hỗ trợ Visa, Mastercard, Napas, Apple Pay và Momo. Xác nhận hoàn tất sau khi máy in biên lai.
              </p>
            </div>
          )}

          {/* Print Options */}
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={printBill}
                onChange={(e) => setPrintBill(e.target.checked)}
                className="accent-roasted-coffee w-4 h-4"
              />
              <Printer className="w-3.5 h-3.5 text-ink-muted" />
              In hóa đơn (Bill)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={printStickers}
                onChange={(e) => setPrintStickers(e.target.checked)}
                className="accent-roasted-coffee w-4 h-4"
              />
              In tem dán ly
            </label>
          </div>

          <button
            type="button"
            disabled={method === 'cash' && change < 0}
            onClick={() => completeCheckout(method, printBill, printStickers)}
            className="mt-auto w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sage-green py-3.5 text-sm font-bold text-pure-white hover:bg-sage-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-sm"
          >
            <CheckCircle2 className="w-5 h-5" />
            Xác nhận đã thu {formatVND(total)}
          </button>
        </div>
      </div>
    </div>
  );
};
