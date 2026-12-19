import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Clock,
  Lock,
  Paperclip,
  Pencil,
  Play,
  Plus,
  QrCode,
  Receipt,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { MobileSecondaryHeader } from '../components/MobileSecondaryHeader';
import { SafeImage } from '../components/SafeImage';
import { STAFF_AVATAR_URL } from '../data/seedData';
import { useApp } from '../store/AppContext';
import { CashFlowEntry } from '../types';
import { formatVND } from '../utils/format';

const DENOMINATIONS = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000];

export const ShiftsScreen: React.FC = () => {
  const {
    state,
    setDenominationCount,
    setShiftVarianceNote,
    addCashFlow,
    updateCashFlow,
    deleteCashFlow,
    closeCurrentShift,
    reopenShift,
  } = useApp();

  const [rightTab, setRightTab] = useState<'flows' | 'history'>('flows');

  // Cash flow modal (create + edit)
  const [flowModalOpen, setFlowModalOpen] = useState(false);
  const [editingFlow, setEditingFlow] = useState<CashFlowEntry | null>(null);
  const [flowType, setFlowType] = useState<'in' | 'out'>('out');
  const [flowAmount, setFlowAmount] = useState('');
  const [flowTitle, setFlowTitle] = useState('');
  const [deleteFlowTarget, setDeleteFlowTarget] = useState<CashFlowEntry | null>(null);

  // Reopen shift modal
  const [openShiftModal, setOpenShiftModal] = useState(false);
  const [newCashier, setNewCashier] = useState(state.shift.cashierName);
  const [newOpening, setNewOpening] = useState('1500000');

  const netCashFlow = useMemo(
    () => state.shift.cashFlows.reduce((s, f) => s + (f.type === 'in' ? f.amount : -f.amount), 0),
    [state.shift.cashFlows]
  );

  const systemCash = state.shift.openingCash + state.shift.cashRevenue + netCashFlow;

  const countedCash = useMemo(
    () =>
      DENOMINATIONS.reduce(
        (sum, denom) => sum + denom * (state.shift.denominations[denom] ?? 0),
        0
      ),
    [state.shift.denominations]
  );

  const variance = countedCash - systemCash;

  const openAddFlow = (defaultType: 'in' | 'out' = 'out') => {
    setEditingFlow(null);
    setFlowType(defaultType);
    setFlowAmount('');
    setFlowTitle('');
    setFlowModalOpen(true);
  };

  const openEditFlow = (flow: CashFlowEntry) => {
    setEditingFlow(flow);
    setFlowType(flow.type);
    setFlowAmount(String(flow.amount));
    setFlowTitle(flow.title);
    setFlowModalOpen(true);
  };

  const handleSaveFlow = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.max(0, Number(flowAmount.replace(/\D/g, '')) || 0);
    if (!val || !flowTitle.trim()) return;
    if (editingFlow) {
      updateCashFlow(editingFlow.id, { type: flowType, amount: val, title: flowTitle.trim() });
    } else {
      addCashFlow(flowType, val, flowTitle.trim());
    }
    setEditingFlow(null);
    setFlowAmount('');
    setFlowTitle('');
    setFlowModalOpen(false);
  };

  const handleReopenShift = (e: React.FormEvent) => {
    e.preventDefault();
    const opening = Math.max(0, Number(newOpening.replace(/\D/g, '')) || 0);
    reopenShift(newCashier.trim() || 'Nguyễn Minh Anh', opening);
    setOpenShiftModal(false);
  };

  return (
    <div className="flex-1 min-w-0 p-4 md:p-6 pb-24 lg:pb-6 flex flex-col gap-5 overflow-y-auto">
      <MobileSecondaryHeader
        title="Quản lý Ca làm việc"
        subtitle={`${state.shift.name} • ${state.shift.cashierName}`}
      />
      {/* Header */}
      <header className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-headline text-2xl font-bold text-ink">Quản lý Ca làm việc</h1>
            {state.shift.isOpen ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-sage-bg text-sage-fg">
                <span className="w-2 h-2 rounded-full bg-sage-green animate-pulse" />
                {state.shift.name} đang mở • Từ {state.shift.startedAt}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-error-bg text-error-fg">
                <Lock className="w-3.5 h-3.5" />
                {state.shift.name} đã đóng
              </span>
            )}
          </div>
          <p className="text-sm text-ink-muted">
            Kiểm đếm tiền mặt cuối ca, quản lý phiếu thu chi phát sinh và đối soát két tự động
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2.5 rounded-xl bg-surface border border-line-soft px-3 py-1.5">
            <SafeImage
              src={STAFF_AVATAR_URL}
              alt={state.shift.cashierName}
              className="w-8 h-8 rounded-full object-cover"
            />
            <div className="text-left leading-tight">
              <p className="text-[11px] text-ink-subtle">Thu ngân trực ca</p>
              <p className="text-xs font-bold text-ink">{state.shift.cashierName}</p>
            </div>
          </div>

          {state.shift.isOpen ? (
            <>
              <button
                type="button"
                onClick={() => openAddFlow('out')}
                className="inline-flex items-center gap-2 rounded-xl bg-surface border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-tint transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-accent" />
                Phiếu Thu/Chi nhanh
              </button>
              <button
                type="button"
                onClick={() => closeCurrentShift()}
                className="inline-flex items-center gap-2 rounded-xl bg-roasted-coffee px-4 py-2.5 text-sm font-semibold text-pure-white hover:bg-deep-espresso transition-colors cursor-pointer shadow-sm"
              >
                <Lock className="w-4 h-4" />
                Chốt &amp; Đóng ca
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setOpenShiftModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-sage-green px-4 py-2.5 text-sm font-semibold text-pure-white hover:bg-sage-hover transition-colors cursor-pointer shadow-sm"
            >
              <Play className="w-4 h-4" />
              Mở ca mới
            </button>
          )}
        </div>
      </header>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-surface border border-line-soft p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Tiền đầu ca (Quỹ lẻ)
            </span>
            <Wallet className="w-4 h-4 text-accent" />
          </div>
          <p className="font-headline text-2xl font-bold text-ink mt-2 tabular-nums">
            {formatVND(state.shift.openingCash)}
          </p>
          <p className="text-xs text-ink-subtle mt-1">Bàn giao từ ca trước</p>
        </div>

        <div className="rounded-2xl bg-surface border border-line-soft p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Doanh thu Tiền mặt
            </span>
            <Banknote className="w-4 h-4 text-sage-fg" />
          </div>
          <p className="font-headline text-2xl font-bold text-sage-fg mt-2 tabular-nums">
            {formatVND(state.shift.cashRevenue)}
          </p>
          <p className="text-xs text-ink-subtle mt-1">Đã đồng bộ trực tiếp từ POS</p>
        </div>

        <div className="rounded-2xl bg-surface border border-line-soft p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Doanh thu VietQR / Thẻ
            </span>
            <QrCode className="w-4 h-4 text-accent" />
          </div>
          <p className="font-headline text-2xl font-bold text-ink mt-2 tabular-nums">
            {formatVND(state.shift.qrCardRevenue)}
          </p>
          <p className="text-xs text-ink-subtle mt-1">Đối soát qua ngân hàng &amp; mPOS</p>
        </div>

        <div className="rounded-2xl bg-surface border border-line-soft p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Thu / Chi phát sinh
            </span>
            <Receipt className="w-4 h-4 text-amber-fg" />
          </div>
          <p
            className={`font-headline text-2xl font-bold mt-2 tabular-nums ${
              netCashFlow < 0 ? 'text-error-fg' : netCashFlow > 0 ? 'text-sage-fg' : 'text-ink'
            }`}
          >
            {netCashFlow > 0 ? `+${formatVND(netCashFlow)}` : formatVND(netCashFlow)}
          </p>
          <p className="text-xs text-ink-subtle mt-1">{state.shift.cashFlows.length} phiếu trong ca</p>
        </div>
      </div>

      {/* Main 2-column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[11fr_9fr] gap-5 items-start">
        {/* Left: Denomination Counter & Reconciliation */}
        <section className="bg-surface rounded-2xl border border-line-soft p-5 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-line-soft">
            <h2 className="font-headline text-base font-bold text-ink">
              Kiểm đếm tiền mặt theo mệnh giá
            </h2>
            <span className="text-xs text-ink-subtle">Đơn vị: VNĐ</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
            {DENOMINATIONS.map((denom) => {
              const count = state.shift.denominations[denom] ?? 0;
              return (
                <div
                  key={denom}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line-soft bg-canvas px-3 py-2"
                >
                  <span className="font-mono text-sm font-semibold text-ink w-24 tabular-nums">
                    {formatVND(denom)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-ink-subtle">×</span>
                    <input
                      type="number"
                      min={0}
                      value={count}
                      disabled={!state.shift.isOpen}
                      onChange={(e) =>
                        setDenominationCount(denom, Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-16 rounded-lg border border-line bg-surface px-2 py-1 text-right font-mono text-sm font-bold text-ink tabular-nums focus:outline-none focus:border-roasted-coffee disabled:opacity-60"
                    />
                  </div>
                  <span className="font-mono text-xs font-semibold text-accent text-right w-24 tabular-nums">
                    {formatVND(denom * count)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Reconciliation Box */}
          <div className="rounded-2xl bg-surface-tint border border-line p-4 flex flex-col gap-2.5 mt-1">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-muted">Tiền mặt hệ thống tính</span>
              <span className="font-mono font-bold text-ink tabular-nums">
                {formatVND(systemCash)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-muted">Tiền thực đếm trong két</span>
              <span className="font-mono font-bold text-accent tabular-nums">
                {formatVND(countedCash)}
              </span>
            </div>
            <div className="h-px bg-line-soft my-0.5" />
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-ink">Chênh lệch đối soát</span>
              <span
                className={`font-headline text-xl font-bold tabular-nums px-3 py-0.5 rounded-lg ${
                  variance === 0
                    ? 'bg-sage-bg text-sage-fg'
                    : 'bg-error-bg text-error-fg'
                }`}
              >
                {variance > 0 ? `+${formatVND(variance)}` : formatVND(variance)}
              </span>
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink-muted">
              Ghi chú giải trình chênh lệch{' '}
              {variance !== 0 && <span className="text-error-fg">* (Bắt buộc khi có chênh lệch)</span>}
            </span>
            <textarea
              rows={2}
              value={state.shift.varianceNote}
              disabled={!state.shift.isOpen}
              onChange={(e) => setShiftVarianceNote(e.target.value)}
              placeholder="Ví dụ: Thối nhầm tiền lẻ đơn #0121 hoặc giữ lại tiền xu..."
              className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-roasted-coffee disabled:opacity-60"
            />
          </label>
        </section>

        {/* Right: Cash Flows / Shift History */}
        <section className="bg-surface rounded-2xl border border-line-soft p-5 shadow-sm flex flex-col gap-4">
          <div className="inline-flex p-1 rounded-xl bg-surface-soft gap-1 self-start">
            <button
              type="button"
              onClick={() => setRightTab('flows')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                rightTab === 'flows' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Nhật ký Thu / Chi trong ca
            </button>
            <button
              type="button"
              onClick={() => setRightTab('history')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                rightTab === 'history' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Lịch sử các ca trước
            </button>
          </div>

          {rightTab === 'flows' ? (
            <div className="flex flex-col gap-3">
              {state.shift.cashFlows.length === 0 ? (
                <div className="py-10 text-center text-sm text-ink-subtle">
                  Chưa có phiếu thu/chi phát sinh trong ca này.
                </div>
              ) : (
                state.shift.cashFlows.map((cf) => (
                  <div
                    key={cf.id}
                    className="rounded-xl border border-line-soft bg-canvas p-3.5 flex items-center gap-3"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        cf.type === 'in'
                          ? 'bg-sage-bg text-sage-fg'
                          : 'bg-error-bg text-error-fg'
                      }`}
                    >
                      {cf.type === 'in' ? (
                        <ArrowDownLeft className="w-5 h-5" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{cf.title}</p>
                      <div className="flex items-center gap-2 text-xs text-ink-subtle mt-0.5 flex-wrap">
                        <span>{cf.code}</span>
                        <span>•</span>
                        <span className="font-mono tabular-nums inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {cf.time}
                        </span>
                        {cf.hasAttachment && (
                          <span className="inline-flex items-center gap-0.5 text-accent">
                            <Paperclip className="w-3 h-3" />
                            Hóa đơn
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono text-sm font-bold tabular-nums ${
                          cf.type === 'in' ? 'text-sage-fg' : 'text-error-fg'
                        }`}
                      >
                        {cf.type === 'in' ? `+${formatVND(cf.amount)}` : `-${formatVND(cf.amount)}`}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!state.shift.isOpen}
                          onClick={() => openEditFlow(cf)}
                          aria-label={`Chỉnh sửa phiếu ${cf.code}`}
                          className="p-1.5 rounded-lg bg-surface border border-line hover:bg-surface-soft text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!state.shift.isOpen}
                          onClick={() => setDeleteFlowTarget(cf)}
                          aria-label={`Xóa phiếu ${cf.code}`}
                          className="p-1.5 rounded-lg bg-error-bg/70 border border-error/20 hover:bg-error/15 text-error-fg disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {state.shift.history.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-line-soft bg-canvas p-4 flex flex-col gap-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-ink">{h.title}</h3>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-md tabular-nums shrink-0 ${
                        h.variance === 0
                          ? 'bg-sage-bg text-sage-fg'
                          : 'bg-error-bg text-error-fg'
                      }`}
                    >
                      {h.variance === 0
                        ? 'Khớp 100%'
                        : `Lệch ${h.variance > 0 ? `+${formatVND(h.variance)}` : formatVND(h.variance)}`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span>Thu ngân: {h.cashier}</span>
                    <span className="font-mono font-semibold text-ink tabular-nums">
                      Két: {formatVND(h.drawerTotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Add / Edit Cash Flow Modal */}
      {flowModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <h2 className="font-headline text-lg font-bold text-ink">
                {editingFlow ? `Chỉnh sửa phiếu ${editingFlow.code}` : 'Lập phiếu Thu / Chi nhanh'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setFlowModalOpen(false);
                  setEditingFlow(null);
                }}
                className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-soft cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveFlow} className="p-5 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFlowType('out')}
                  className={`py-2.5 rounded-xl text-sm font-semibold border cursor-pointer ${
                    flowType === 'out'
                      ? 'bg-error-bg text-error-fg border-error/40'
                      : 'bg-canvas text-ink-muted border-line'
                  }`}
                >
                  Phiếu Chi tiền mặt
                </button>
                <button
                  type="button"
                  onClick={() => setFlowType('in')}
                  className={`py-2.5 rounded-xl text-sm font-semibold border cursor-pointer ${
                    flowType === 'in'
                      ? 'bg-sage-bg text-sage-fg border-sage-green/40'
                      : 'bg-canvas text-ink-muted border-line'
                  }`}
                >
                  Phiếu Thu bổ sung
                </button>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Số tiền (đ)</span>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  value={flowAmount}
                  onChange={(e) => setFlowAmount(e.target.value.replace(/\D/g, ''))}
                  placeholder="VD: 150000"
                  className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-sm font-bold text-ink tabular-nums focus:outline-none focus:border-roasted-coffee"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Nội dung / Lý do</span>
                <input
                  type="text"
                  required
                  value={flowTitle}
                  onChange={(e) => setFlowTitle(e.target.value)}
                  placeholder="VD: Mua đá bi hoặc bổ sung tiền lẻ"
                  className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-roasted-coffee"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setFlowModalOpen(false);
                    setEditingFlow(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-line text-sm font-medium text-ink-muted hover:bg-surface-soft cursor-pointer"
                >
                  Hủy
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-sage-green text-sm font-semibold text-pure-white hover:bg-sage-hover cursor-pointer">
                  {editingFlow ? 'Lưu thay đổi' : 'Lưu phiếu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reopen Shift Modal */}
      {openShiftModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <h2 className="font-headline text-lg font-bold text-ink">Mở ca làm việc mới</h2>
              <button type="button" onClick={() => setOpenShiftModal(false)} className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-soft cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleReopenShift} className="p-5 flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Nhân viên trực ca</span>
                <input
                  type="text"
                  required
                  value={newCashier}
                  onChange={(e) => setNewCashier(e.target.value)}
                  className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-roasted-coffee"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Tiền đầu ca / Quỹ lẻ (đ)</span>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  value={newOpening}
                  onChange={(e) => setNewOpening(e.target.value.replace(/\D/g, ''))}
                  className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-sm font-bold text-ink tabular-nums focus:outline-none focus:border-roasted-coffee"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpenShiftModal(false)} className="px-4 py-2 rounded-xl border border-line text-sm font-medium text-ink-muted hover:bg-surface-soft cursor-pointer">
                  Hủy
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-sage-green text-sm font-semibold text-pure-white hover:bg-sage-hover cursor-pointer">
                  Bắt đầu ca
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Mobile Sticky Bottom Actions matching Quản lý Ca làm việc (Mobile) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-line px-4 py-3 grid grid-cols-2 gap-2.5 shadow-[0_-4px_20px_rgba(44,30,22,0.08)]">
        <button
          type="button"
          onClick={() => openAddFlow('out')}
          className="h-11 rounded-xl bg-surface-soft border border-line text-ink font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Thu / Chi
        </button>
        {state.shift.isOpen ? (
          <button
            type="button"
            onClick={closeCurrentShift}
            className="h-11 rounded-xl bg-roasted-coffee hover:bg-deep-espresso text-pure-white font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            Chốt &amp; Đóng ca
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setOpenShiftModal(true)}
            className="h-11 rounded-xl bg-sage-green hover:bg-sage-hover text-pure-white font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Mở ca mới
          </button>
        )}
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteFlowTarget)}
        title="Xóa phiếu Thu / Chi"
        itemName={deleteFlowTarget ? `${deleteFlowTarget.code} — ${deleteFlowTarget.title}` : ''}
        description="Số dư tiền mặt hệ thống của ca hiện tại sẽ tự động tính lại sau khi xóa phiếu."
        onConfirm={() => {
          if (deleteFlowTarget) deleteCashFlow(deleteFlowTarget.id);
        }}
        onClose={() => setDeleteFlowTarget(null)}
      />
    </div>
  );
};
