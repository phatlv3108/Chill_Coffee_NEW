import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  MessageSquarePlus,
  Minus,
  Moon,
  Plus,
  Send,
  Sun,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useApp } from '../store/AppContext';
import { StocktakeCategory } from '../types';
import { formatVND } from '../utils/format';
import { calculateStocktakeSummary } from '../utils/posLogic';

type StocktakeFilter = 'all' | 'urgent' | StocktakeCategory;

export const StocktakeScreen: React.FC = () => {
  const {
    state,
    isDark,
    toggleTheme,
    goBackScreen,
    setActiveScreen,
    updateStocktakeCount,
    updateStocktakeReason,
    submitStocktakeReport,
  } = useApp();

  const [filter, setFilter] = useState<StocktakeFilter>('all');
  const [openReasonId, setOpenReasonId] = useState<string | null>(null);

  const summary = useMemo(
    () => calculateStocktakeSummary(state.stocktakeItems),
    [state.stocktakeItems]
  );

  const filteredItems = useMemo(() => {
    return state.stocktakeItems.filter((item) => {
      if (filter === 'all') return true;
      if (filter === 'urgent') return item.urgent;
      return item.category === filter;
    });
  }, [state.stocktakeItems, filter]);

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-canvas pb-32 lg:pb-24">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur-md border-b border-line px-4 lg:px-6 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={goBackScreen}
            aria-label="Quay lại"
            className="w-9 h-9 rounded-xl bg-surface-soft border border-line flex items-center justify-center text-ink shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="font-headline text-lg lg:text-2xl font-bold text-ink truncate">
              Kiểm kho cuối ca
            </h1>
            <p className="text-xs text-ink-muted truncate">
              {state.shift.name} • {state.shift.cashierName}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveScreen('inventory')}
            className="hidden sm:inline-flex h-9 px-3 rounded-xl bg-surface-soft border border-line text-xs font-semibold text-ink items-center gap-1.5 cursor-pointer"
          >
            Xem kho tổng
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="w-9 h-9 rounded-xl bg-surface-soft border border-line flex items-center justify-center text-ink-muted cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-warm" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="w-full max-w-4xl mx-auto px-4 lg:px-6 py-4 space-y-4">
        {/* Progress Bar Card */}
        <section className="rounded-2xl bg-surface border border-line p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-ink inline-flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4 text-roasted-coffee dark:text-amber-warm" />
              Tiến độ kiểm kê cuối ca
            </span>
            <span className="font-mono font-bold text-ink tabular-nums">
              {summary.checkedItems}/{summary.totalItems} nguyên liệu ({summary.progressPercent}%)
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-surface-soft overflow-hidden">
            <div
              style={{ width: `${summary.progressPercent}%` }}
              className="h-full bg-sage-green rounded-full transition-all duration-300"
            />
          </div>
          <div className="flex items-center gap-3 text-[11px] text-ink-muted flex-wrap">
            <span>Khớp tồn: <strong className="text-sage-fg">{summary.matchedCount}</strong></span>
            <span>Hao hụt: <strong className="text-error-fg">{summary.shortageCount}</strong></span>
            <span>Dư kho: <strong className="text-amber-fg">{summary.surplusCount}</strong></span>
          </div>
        </section>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'urgent', label: 'Cần kiểm gấp' },
              { id: 'coffee', label: 'Cà phê & Trà' },
              { id: 'dairy', label: 'Sữa & Kem' },
              { id: 'packaging', label: 'Bao bì' },
            ] as { id: StocktakeFilter; label: string }[]
          ).map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-roasted-coffee text-pure-white'
                    : 'bg-surface border border-line text-ink-muted hover:text-ink'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Checklist Cards */}
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const diff = Number((item.actual - item.expected).toFixed(2));
            const diffVnd = Math.round(diff * item.unitCost);
            const showReason = openReasonId === item.id || Boolean(item.reason);
            return (
              <article
                key={item.id}
                className="rounded-2xl bg-surface border border-line p-4 space-y-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-headline text-sm font-bold text-ink">{item.name}</h2>
                      {item.urgent && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-bg text-amber-fg text-[10px] font-bold">
                          Cần kiểm gấp
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Tồn hệ thống:{' '}
                      <strong className="font-mono text-ink tabular-nums">
                        {item.expected} {item.unit}
                      </strong>{' '}
                      • Đơn giá {formatVND(item.unitCost)}/{item.unit}
                    </p>
                  </div>

                  {/* Discrepancy Badge */}
                  {diff === 0 ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sage-bg text-sage-fg text-[11px] font-bold shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Khớp tồn kho
                    </span>
                  ) : diff < 0 ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-error-bg text-error-fg text-[11px] font-bold shrink-0 tabular-nums">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Hao hụt {diff} {item.unit} ({formatVND(diffVnd)})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-bg text-amber-fg text-[11px] font-bold shrink-0 tabular-nums">
                      Dư +{diff} {item.unit} (+{formatVND(diffVnd)})
                    </span>
                  )}
                </div>

                {/* Stepper Row */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs font-semibold text-ink-muted">Thực tế kiểm đếm</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateStocktakeCount(item.id, Math.max(0, item.actual - item.step))}
                      aria-label={`Giảm số lượng ${item.name}`}
                      className="w-10 h-10 rounded-xl bg-surface-soft hover:bg-line/60 border border-line flex items-center justify-center text-ink cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="min-w-[84px] h-10 px-3 rounded-xl bg-canvas border border-line flex items-center justify-center font-mono text-sm font-bold text-ink tabular-nums">
                      {item.actual} <span className="text-xs font-normal text-ink-muted ml-1">{item.unit}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateStocktakeCount(item.id, item.actual + item.step)}
                      aria-label={`Tăng số lượng ${item.name}`}
                      className="w-10 h-10 rounded-xl bg-roasted-coffee hover:bg-deep-espresso text-pure-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Reason Toggle / Input */}
                {diff !== 0 && (
                  <div className="pt-1">
                    {!showReason ? (
                      <button
                        type="button"
                        onClick={() => setOpenReasonId(item.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-roasted-coffee dark:text-amber-warm hover:underline cursor-pointer"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        + Thêm lý do hao hụt
                      </button>
                    ) : (
                      <input
                        type="text"
                        value={item.reason}
                        onChange={(e) => updateStocktakeReason(item.id, e.target.value)}
                        aria-label={`Lý do chênh lệch cho ${item.name}`}
                        placeholder="Nhập lý do hao hụt (vd: đổ khi pha, test máy)..."
                        className="w-full h-9 px-3 rounded-xl bg-canvas border border-line text-xs text-ink focus:outline-none focus:border-roasted-coffee"
                      />
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {/* Sticky Bottom Footer */}
      <div className="fixed bottom-0 inset-x-0 lg:left-24 z-30 bg-surface/95 backdrop-blur-md border-t border-line px-4 lg:px-6 py-3 shadow-[0_-4px_20px_rgba(44,30,22,0.1)]">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-ink-muted">Ước tính chênh lệch kho</p>
            <p
              className={`font-mono text-base font-bold tabular-nums ${
                summary.totalVarianceValue < 0
                  ? 'text-error-fg'
                  : summary.totalVarianceValue > 0
                    ? 'text-amber-fg'
                    : 'text-sage-fg'
              }`}
            >
              {summary.totalVarianceValue === 0
                ? '0đ (Khớp 100%)'
                : `${summary.totalVarianceValue > 0 ? '+' : ''}${formatVND(summary.totalVarianceValue)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={submitStocktakeReport}
            className="h-11 px-5 rounded-2xl bg-sage-green hover:bg-sage-hover text-pure-white text-sm font-semibold flex items-center gap-2 shadow-sm cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            Gửi phiếu kiểm kho
          </button>
        </div>
      </div>
    </div>
  );
};
