import {
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Moon,
  Plus,
  Printer,
  Search,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useApp } from '../store/AppContext';
import { OrderRecord, OrderStatusFilter } from '../types';
import { formatVND } from '../utils/format';
import { filterOrders, getOrderStatusCounts } from '../utils/posLogic';

export const OrdersScreen: React.FC = () => {
  const {
    state,
    currentUser,
    isDark,
    toggleTheme,
    setActiveScreen,
    openOrderCheckout,
    reprintOrderBill,
    requestVoidWithPin,
    pushToast,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('all');
  const [search, setSearch] = useState<string>('');
  const [detailOrder, setDetailOrder] = useState<OrderRecord | null>(null);

  const counts = useMemo(() => getOrderStatusCounts(state.orders), [state.orders]);
  const filteredOrders = useMemo(
    () => filterOrders(state.orders, statusFilter, search),
    [state.orders, statusFilter, search]
  );

  const unpaidTotal = useMemo(
    () => state.orders.filter((o) => !o.paid).reduce((s, o) => s + o.total, 0),
    [state.orders]
  );
  const paidTotal = useMemo(
    () => state.orders.filter((o) => o.paid).reduce((s, o) => s + o.total, 0),
    [state.orders]
  );

  const handleRequestVoidOrder = (order: OrderRecord) => {
    setDetailOrder(null);
    requestVoidWithPin({
      actionTitle: 'Hủy đơn hàng đã gửi bếp',
      detailText: `${order.channelLabel} (${order.itemCount} món)`,
      orderNumber: order.orderNumber,
      amount: order.total,
      staffName: currentUser?.name ?? state.shift.cashierName,
      onApproved: () => {
        pushToast(`Đã duyệt hủy đơn ${order.orderNumber} theo yêu cầu Quản lý`, 'warning');
      },
    });
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-canvas pb-24 lg:pb-8">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur-md border-b border-line px-4 lg:px-6 py-3.5 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-xl lg:text-2xl font-bold text-ink">Đơn hàng</h1>
          <p className="text-xs text-ink-muted">
            {counts.preparing + counts.unpaid} đơn đang xử lý • {state.shift.name}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="w-9 h-9 rounded-xl bg-surface-soft border border-line flex items-center justify-center text-ink-muted cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-warm" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('pos')}
            className="h-9 px-3.5 rounded-xl bg-roasted-coffee hover:bg-deep-espresso text-pure-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tạo đơn
          </button>
        </div>
      </header>

      <div className="w-full max-w-6xl mx-auto px-4 lg:px-6 py-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Tìm kiếm đơn hàng"
            placeholder="Tìm mã đơn (#0128), bàn, khách hàng hoặc món..."
            className="w-full h-11 pl-10 pr-4 rounded-2xl bg-surface border border-line text-sm text-ink focus:outline-none focus:border-roasted-coffee"
          />
        </div>

        {/* Status Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: `Tất cả (${counts.all})` },
              { id: 'preparing', label: `Đang pha chế (${counts.preparing})` },
              { id: 'unpaid', label: `Chờ thanh toán (${counts.unpaid})` },
              { id: 'completed', label: `Hoàn tất (${counts.completed})` },
            ] as { id: OrderStatusFilter; label: string }[]
          ).map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-roasted-coffee text-pure-white shadow-xs'
                    : 'bg-surface border border-line text-ink-muted hover:text-ink'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-surface border border-line p-3">
            <p className="text-[11px] text-ink-muted">Đang phục vụ</p>
            <p className="font-mono text-base font-bold text-ink tabular-nums mt-0.5">
              {counts.preparing + counts.unpaid} đơn
            </p>
          </div>
          <div className="rounded-2xl bg-amber-bg/70 border border-amber-warm/30 p-3">
            <p className="text-[11px] text-amber-fg">Chưa thu</p>
            <p className="font-mono text-base font-bold text-amber-fg tabular-nums mt-0.5">
              {formatVND(unpaidTotal)}
            </p>
          </div>
          <div className="rounded-2xl bg-sage-bg/70 border border-sage-green/30 p-3">
            <p className="text-[11px] text-sage-fg">Đã thu ca này</p>
            <p className="font-mono text-base font-bold text-sage-fg tabular-nums mt-0.5">
              {formatVND(paidTotal)}
            </p>
          </div>
        </div>

        {/* Order Cards */}
        {filteredOrders.length === 0 ? (
          <div className="rounded-2xl bg-surface border border-line p-10 text-center">
            <p className="text-sm font-semibold text-ink">Không tìm thấy đơn hàng phù hợp</p>
            <p className="text-xs text-ink-muted mt-1">Thử đổi bộ lọc trạng thái hoặc từ khóa khác.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {filteredOrders.map((order) => (
              <article
                key={order.id}
                className="rounded-2xl bg-surface border border-line p-4 flex flex-col justify-between gap-3 shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-bold text-ink">
                        {order.orderNumber}
                      </span>
                      <span className="text-xs font-semibold text-ink-muted">
                        • {order.channelLabel}
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                        order.status === 'completed'
                          ? 'bg-sage-bg text-sage-fg'
                          : order.status === 'unpaid'
                            ? 'bg-error-bg text-error-fg'
                            : 'bg-amber-bg text-amber-fg'
                      }`}
                    >
                      {order.status === 'completed'
                        ? 'Hoàn tất'
                        : order.status === 'unpaid'
                          ? 'Chờ thanh toán'
                          : 'Đang pha chế'}
                    </span>
                  </div>

                  <p className="text-xs text-ink-muted leading-relaxed">{order.itemsSummary}</p>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-ink-subtle">
                      <Clock className="w-3.5 h-3.5" />
                      {order.createdTime} • {order.itemCount} món
                      {order.paid && (
                        <span className="inline-flex items-center gap-1 text-sage-fg font-semibold ml-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {order.paymentMethod === 'cash'
                            ? 'Tiền mặt'
                            : order.paymentMethod === 'card'
                              ? 'Thẻ/Ví'
                              : 'VietQR'}
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-base font-bold text-ink tabular-nums">
                      {formatVND(order.total)}
                    </span>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex items-center gap-2 pt-2.5 border-t border-line-soft">
                  {!order.paid && (
                    <button
                      type="button"
                      onClick={() => openOrderCheckout(order.id)}
                      className="flex-1 h-9 rounded-xl bg-sage-green hover:bg-sage-hover text-pure-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      Thu tiền
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDetailOrder(order)}
                    className="flex-1 h-9 rounded-xl bg-surface-soft hover:bg-line/50 text-ink text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Xem chi tiết
                  </button>
                  <button
                    type="button"
                    onClick={() => reprintOrderBill(order.id)}
                    aria-label={`In lại bill đơn ${order.orderNumber}`}
                    className="h-9 px-3 rounded-xl bg-canvas border border-line hover:bg-surface-soft text-ink-muted hover:text-ink text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">In lại bill</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {detailOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-detail-title"
          className="fixed inset-0 z-40 bg-deep-espresso/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-surface border border-line p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 id="order-detail-title" className="font-headline text-lg font-bold text-ink">
                  Chi tiết đơn {detailOrder.orderNumber}
                </h2>
                <p className="text-xs text-ink-muted">
                  {detailOrder.channelLabel} • {detailOrder.createdTime}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                aria-label="Đóng chi tiết đơn hàng"
                className="w-8 h-8 rounded-xl bg-surface-soft flex items-center justify-center text-ink-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-canvas border border-line-soft p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-muted">Khách hàng</span>
                <span className="font-semibold text-ink">{detailOrder.customerName ?? 'Khách lẻ'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Danh sách món ({detailOrder.itemCount})</span>
                <span className="font-semibold text-ink text-right max-w-[65%]">
                  {detailOrder.itemsSummary}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-line-soft text-sm">
                <span className="font-bold text-ink">Tổng cộng</span>
                <span className="font-mono font-bold text-roasted-coffee dark:text-amber-warm tabular-nums">
                  {formatVND(detailOrder.total)}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {!detailOrder.paid && (
                <button
                  type="button"
                  onClick={() => {
                    const id = detailOrder.id;
                    setDetailOrder(null);
                    openOrderCheckout(id);
                  }}
                  className="w-full h-11 rounded-xl bg-sage-green hover:bg-sage-hover text-pure-white text-sm font-semibold cursor-pointer"
                >
                  Thanh toán ngay ({formatVND(detailOrder.total)})
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    reprintOrderBill(detailOrder.id);
                    setDetailOrder(null);
                  }}
                  className="h-10 rounded-xl bg-surface-soft text-ink text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  In lại hóa đơn
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestVoidOrder(detailOrder)}
                  className="h-10 rounded-xl bg-error-bg text-error-fg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Hủy đơn (PIN)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
