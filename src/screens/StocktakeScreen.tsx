import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  MessageSquarePlus,
  Minus,
  Moon,
  Pencil,
  Plus,
  Send,
  Settings2,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { CategoryManagerModal } from '../components/CategoryManagerModal';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { useApp } from '../store/AppContext';
import { StocktakeCategory, StocktakeItem } from '../types';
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
    addStocktakeItem,
    updateStocktakeItem,
    deleteStocktakeItem,
    addInventoryCategory,
    submitStocktakeReport,
    pushToast,
  } = useApp();

  const [filter, setFilter] = useState<StocktakeFilter>('all');
  const [openReasonId, setOpenReasonId] = useState<string | null>(null);

  // Add / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StocktakeItem | null>(null);
  const [fName, setFName] = useState('');
  const [fCategory, setFCategory] = useState<StocktakeCategory>('coffee');
  const [fExpected, setFExpected] = useState('10');
  const [fActual, setFActual] = useState('10');
  const [fStep, setFStep] = useState('1');
  const [fUnit, setFUnit] = useState('kg');
  const [fCost, setFCost] = useState('120000');
  const [fUrgent, setFUrgent] = useState(false);
  const [fSyncInventory, setFSyncInventory] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<StocktakeItem | null>(null);
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [showQuickAddCat, setShowQuickAddCat] = useState(false);
  const [quickCatName, setQuickCatName] = useState('');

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

  const openCreateModal = () => {
    setEditingItem(null);
    setFName('');
    setFCategory(state.inventoryCategories[0]?.id ?? 'coffee');
    setFExpected('5');
    setFActual('5');
    setFStep('1');
    setFUnit('kg');
    setFCost('120000');
    setFUrgent(false);
    setFSyncInventory(true);
    setShowQuickAddCat(false);
    setQuickCatName('');
    setModalOpen(true);
  };

  const openEditModal = (item: StocktakeItem) => {
    setEditingItem(item);
    setFName(item.name);
    setFCategory(item.category);
    setFExpected(String(item.expected));
    setFActual(String(item.actual));
    setFStep(String(item.step));
    setFUnit(item.unit);
    setFCost(String(item.unitCost));
    setFUrgent(item.urgent);
    setFSyncInventory(false);
    setShowQuickAddCat(false);
    setQuickCatName('');
    setModalOpen(true);
  };

  const handleQuickAddCategory = () => {
    const created = addInventoryCategory(quickCatName);
    if (created) {
      setFCategory(created.id);
      setQuickCatName('');
      setShowQuickAddCat(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fName.trim()) {
      pushToast('Vui lòng nhập tên nguyên liệu cần kiểm kho', 'warning');
      return;
    }
    const payload: Omit<StocktakeItem, 'id'> = {
      inventoryId: editingItem?.inventoryId,
      name: fName.trim(),
      category: fCategory,
      urgent: fUrgent,
      expected: Math.max(0, Number(fExpected) || 0),
      actual: Math.max(0, Number(fActual) || 0),
      step: Math.max(0.1, Number(fStep) || 1),
      unit: fUnit.trim() || 'cái',
      unitCost: Math.max(0, Number(fCost) || 0),
      checked: editingItem ? editingItem.checked : false,
      reason: editingItem ? editingItem.reason : '',
    };
    if (editingItem) {
      updateStocktakeItem({ ...payload, id: editingItem.id });
    } else {
      addStocktakeItem(payload, fSyncInventory);
    }
    setModalOpen(false);
  };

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
            onClick={openCreateModal}
            className="h-9 px-3 rounded-xl bg-roasted-coffee hover:bg-deep-espresso text-pure-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Thêm nguyên liệu</span>
            <span className="sm:hidden">Thêm NL</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('inventory')}
            className="hidden md:inline-flex h-9 px-3 rounded-xl bg-surface-soft border border-line text-xs font-semibold text-ink items-center gap-1.5 cursor-pointer"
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
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'urgent', label: 'Cần kiểm gấp' },
            ...state.inventoryCategories.map((c) => ({ id: c.id, label: c.label })),
          ].map((chip) => {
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
          <button
            type="button"
            onClick={() => setCatManagerOpen(true)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-xs font-semibold shrink-0 border border-dashed border-line bg-surface text-accent hover:bg-surface-tint cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5" />
            Quản lý nhóm
          </button>
        </div>

        {/* Checklist Cards */}
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl bg-surface border border-line p-10 text-center space-y-3">
            <p className="font-headline text-base font-bold text-ink">
              Chưa có nguyên liệu nào trong danh sách kiểm kho
            </p>
            <p className="text-xs text-ink-muted max-w-sm mx-auto">
              Nhấn &ldquo;Thêm nguyên liệu&rdquo; để tạo danh sách cần kiểm đếm cuối ca (có thể đồng bộ thẳng sang Kho tổng).
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-roasted-coffee text-pure-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm nguyên liệu mới
            </button>
          </div>
        ) : (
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

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        aria-label={`Sửa ${item.name}`}
                        className="p-1.5 rounded-lg border border-line bg-canvas text-ink-muted hover:text-ink hover:bg-surface-soft cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Xóa ${item.name}`}
                        className="p-1.5 rounded-lg border border-error/25 bg-error-bg/60 text-error-fg hover:bg-error-bg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Discrepancy Badge */}
                  <div>
                    {diff === 0 ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sage-bg text-sage-fg text-[11px] font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Khớp tồn kho
                      </span>
                    ) : diff < 0 ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-error-bg text-error-fg text-[11px] font-bold tabular-nums">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Hao hụt {diff} {item.unit} ({formatVND(diffVnd)})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-bg text-amber-fg text-[11px] font-bold tabular-nums">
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
                        onClick={() => updateStocktakeCount(item.id, Math.max(0, Number((item.actual - item.step).toFixed(2))))}
                        aria-label={`Giảm số lượng ${item.name}`}
                        className="w-10 h-10 rounded-xl bg-surface-soft hover:bg-line/60 border border-line flex items-center justify-center text-ink cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <div className="flex items-center h-10 px-2.5 rounded-xl bg-canvas border border-line gap-1">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          aria-label={`Số lượng thực tế ${item.name}`}
                          value={item.actual}
                          onChange={(e) => updateStocktakeCount(item.id, Math.max(0, Number(e.target.value) || 0))}
                          className="w-14 bg-transparent text-center font-mono text-sm font-bold text-ink tabular-nums focus:outline-none"
                        />
                        <span className="text-xs text-ink-muted">{item.unit}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateStocktakeCount(item.id, Number((item.actual + item.step).toFixed(2)))}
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
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <h2 className="font-headline text-lg font-bold text-ink">
                {editingItem ? 'Sửa nguyên liệu kiểm kho' : 'Thêm nguyên liệu kiểm kho'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-soft cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3.5">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Tên nguyên liệu *</span>
                <input
                  type="text"
                  required
                  value={fName}
                  onChange={(e) => setFName(e.target.value)}
                  placeholder="VD: Sữa đặc Ngôi Sao Phương Nam"
                  className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-muted">Nhóm hàng</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setShowQuickAddCat((v) => !v)}
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-sage-fg hover:underline cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Thêm nhóm
                      </button>
                      <span className="text-ink-subtle text-[11px]">•</span>
                      <button
                        type="button"
                        onClick={() => setCatManagerOpen(true)}
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                      >
                        Quản lý
                      </button>
                    </div>
                  </div>
                  <select
                    value={fCategory}
                    onChange={(e) => setFCategory(e.target.value as StocktakeCategory)}
                    className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  >
                    {state.inventoryCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Đơn vị tính *</span>
                  <input
                    type="text"
                    required
                    value={fUnit}
                    onChange={(e) => setFUnit(e.target.value)}
                    placeholder="kg, lon, hộp, cái..."
                    className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  />
                </label>
              </div>

              {showQuickAddCat && (
                <div className="flex items-center gap-2 rounded-xl bg-surface-soft/70 border border-line p-2.5">
                  <input
                    type="text"
                    autoFocus
                    value={quickCatName}
                    onChange={(e) => setQuickCatName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleQuickAddCategory();
                      }
                    }}
                    placeholder="Tên nhóm hàng mới (VD: Trái cây tươi, Đá viên...)"
                    className="flex-1 min-w-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink focus:outline-none focus:border-roasted-coffee"
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddCategory}
                    className="px-3 py-1.5 rounded-lg bg-sage-green hover:bg-sage-hover text-pure-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Thêm
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickAddCat(false);
                      setQuickCatName('');
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-line text-ink-muted text-xs shrink-0 cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Tồn hệ thống</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={fExpected}
                    onChange={(e) => {
                      setFExpected(e.target.value);
                      if (!editingItem) setFActual(e.target.value);
                    }}
                    className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm font-bold text-ink tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Thực tế</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={fActual}
                    onChange={(e) => setFActual(e.target.value)}
                    className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm font-bold text-ink tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Bước nhảy +/-</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={fStep}
                    onChange={(e) => setFStep(e.target.value)}
                    className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm text-ink tabular-nums"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Đơn giá vốn / {fUnit || 'đơn vị'} (VNĐ)</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={fCost}
                  onChange={(e) => setFCost(e.target.value)}
                  className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm font-bold text-ink tabular-nums"
                />
              </label>

              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2 rounded-xl bg-amber-bg/60 border border-amber-warm/30 p-3 text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fUrgent}
                    onChange={(e) => setFUrgent(e.target.checked)}
                    className="w-4 h-4 accent-roasted-coffee rounded cursor-pointer"
                  />
                  Đánh dấu &ldquo;Cần kiểm gấp&rdquo; cuối ca
                </label>
                {!editingItem && (
                  <label className="flex items-center gap-2 rounded-xl bg-canvas border border-line-soft p-3 text-xs text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fSyncInventory}
                      onChange={(e) => setFSyncInventory(e.target.checked)}
                      className="w-4 h-4 accent-sage-green rounded cursor-pointer"
                    />
                    Đồng thời thêm nguyên liệu này vào Kho tổng
                  </label>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-line text-sm text-ink-muted cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sage-green hover:bg-sage-hover text-sm font-semibold text-pure-white cursor-pointer"
                >
                  {editingItem ? 'Lưu thay đổi' : 'Thêm vào kiểm kho'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
            disabled={state.stocktakeItems.length === 0}
            onClick={submitStocktakeReport}
            className="h-11 px-5 rounded-2xl bg-sage-green hover:bg-sage-hover disabled:opacity-45 text-pure-white text-sm font-semibold flex items-center gap-2 shadow-sm cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            Gửi phiếu kiểm kho
          </button>
        </div>
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Xóa mục kiểm kho"
        itemName={deleteTarget?.name ?? ''}
        description="Mục này sẽ được gỡ khỏi danh sách kiểm kho cuối ca (tồn kho tổng vẫn giữ nguyên)."
        onConfirm={() => {
          if (deleteTarget) deleteStocktakeItem(deleteTarget.id);
        }}
        onClose={() => setDeleteTarget(null)}
      />

      <CategoryManagerModal
        open={catManagerOpen}
        onClose={() => setCatManagerOpen(false)}
        onCreated={(cat) => {
          if (modalOpen) setFCategory(cat.id);
        }}
      />
    </div>
  );
};
