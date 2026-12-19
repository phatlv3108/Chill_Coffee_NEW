import {
  AlertTriangle,
  ArrowDownToLine,
  ClipboardCheck,
  Package,
  Pencil,
  Plus,
  Search,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { CategoryManagerModal } from '../components/CategoryManagerModal';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { MobileSecondaryHeader } from '../components/MobileSecondaryHeader';
import { useApp } from '../store/AppContext';
import { InventoryCategory, InventoryItem, InventoryTransaction } from '../types';
import { formatVND } from '../utils/format';

type ViewTab = 'stock' | 'import' | 'stocktake' | 'waste';

function getStockStatus(item: InventoryItem): 'critical' | 'low' | 'ok' {
  if (item.stock <= item.minThreshold * 0.35 || item.stock <= 0) return 'critical';
  if (item.stock < item.minThreshold) return 'low';
  return 'ok';
}

export const InventoryScreen: React.FC = () => {
  const {
    state,
    adjustInventory,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    addInventoryCategory,
    setActiveScreen,
    pushToast,
  } = useApp();

  const [viewTab, setViewTab] = useState<ViewTab>('stock');
  const [catFilter, setCatFilter] = useState<'all' | InventoryCategory>('all');
  const [search, setSearch] = useState('');
  const [modalMode, setModalMode] = useState<InventoryTransaction['type'] | null>(null);
  const [targetItemId, setTargetItemId] = useState<string>(state.inventory[0]?.id ?? '');
  const [qtyInput, setQtyInput] = useState('5');
  const [noteInput, setNoteInput] = useState('');
  const [detailItem, setDetailItem] = useState<InventoryItem | null>(null);

  // Add / Edit Inventory Item modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [fCode, setFCode] = useState('');
  const [fName, setFName] = useState('');
  const [fCategory, setFCategory] = useState<InventoryCategory>('coffee');
  const [fStock, setFStock] = useState('0');
  const [fUnit, setFUnit] = useState('kg');
  const [fMin, setFMin] = useState('2');
  const [fMax, setFMax] = useState('20');
  const [fCost, setFCost] = useState('0');
  const [fSyncStocktake, setFSyncStocktake] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [showQuickAddCat, setShowQuickAddCat] = useState(false);
  const [quickCatName, setQuickCatName] = useState('');

  const catLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of state.inventoryCategories) map[c.id] = c.label;
    return map;
  }, [state.inventoryCategories]);

  const totalValue = useMemo(() => state.inventory.reduce((s, i) => s + i.stock * i.avgCost, 0), [state.inventory]);
  const lowCount = useMemo(() => state.inventory.filter((i) => getStockStatus(i) === 'low').length, [state.inventory]);
  const criticalCount = useMemo(() => state.inventory.filter((i) => getStockStatus(i) === 'critical').length, [state.inventory]);

  const filteredStock = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.inventory.filter(
      (i) =>
        (catFilter === 'all' || i.category === catFilter) &&
        (!q || i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q))
    );
  }, [state.inventory, catFilter, search]);

  const filteredTx = useMemo(() => {
    if (viewTab === 'stock') return [];
    const q = search.trim().toLowerCase();
    return state.invTransactions.filter(
      (t) =>
        t.type === viewTab &&
        (!q || t.itemName.toLowerCase().includes(q) || t.code.toLowerCase().includes(q))
    );
  }, [state.invTransactions, viewTab, search]);

  const openModal = (mode: InventoryTransaction['type'], itemId?: string) => {
    if (state.inventory.length === 0) {
      pushToast('Chưa có nguyên liệu nào. Hãy thêm nguyên liệu mới trước.', 'warning');
      openCreateItem();
      return;
    }
    const nextId = itemId ?? state.inventory[0]?.id ?? '';
    const item = state.inventory.find((i) => i.id === nextId);
    setModalMode(mode);
    setTargetItemId(nextId);
    setQtyInput(mode === 'stocktake' ? String(item?.stock ?? 0) : mode === 'import' ? '5' : '1');
    setNoteInput('');
  };

  const openCreateItem = () => {
    setEditingItem(null);
    setFCode(`NL-${String(state.inventory.length + 1).padStart(3, '0')}`);
    setFName('');
    setFCategory(state.inventoryCategories[0]?.id ?? 'coffee');
    setFStock('5');
    setFUnit('kg');
    setFMin('2');
    setFMax('20');
    setFCost('150000');
    setFSyncStocktake(true);
    setShowQuickAddCat(false);
    setQuickCatName('');
    setItemModalOpen(true);
  };

  const openEditItem = (item: InventoryItem) => {
    setEditingItem(item);
    setFCode(item.code);
    setFName(item.name);
    setFCategory(item.category);
    setFStock(String(item.stock));
    setFUnit(item.unit);
    setFMin(String(item.minThreshold));
    setFMax(String(item.maxCapacity));
    setFCost(String(item.avgCost));
    setFSyncStocktake(false);
    setShowQuickAddCat(false);
    setQuickCatName('');
    setItemModalOpen(true);
  };

  const handleQuickAddCategory = () => {
    const created = addInventoryCategory(quickCatName);
    if (created) {
      setFCategory(created.id);
      setQuickCatName('');
      setShowQuickAddCat(false);
    }
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fName.trim()) {
      pushToast('Vui lòng nhập tên nguyên liệu', 'warning');
      return;
    }
    const payload = {
      code: fCode.trim().toUpperCase() || `NL-${String(state.inventory.length + 1).padStart(3, '0')}`,
      name: fName.trim(),
      category: fCategory,
      categoryLabel: catLabelMap[fCategory] ?? 'Khác',
      stock: Math.max(0, Number(fStock) || 0),
      unit: fUnit.trim() || 'cái',
      minThreshold: Math.max(0, Number(fMin) || 0),
      maxCapacity: Math.max(1, Number(fMax) || Math.max(10, Number(fStock) || 10)),
      avgCost: Math.max(0, Number(fCost) || 0),
    };
    if (editingItem) {
      updateInventoryItem({ ...payload, id: editingItem.id });
    } else {
      addInventoryItem(payload, fSyncStocktake);
    }
    setItemModalOpen(false);
  };

  const handleSubmitModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalMode || !targetItemId) return;
    const qty = Number(qtyInput);
    if (Number.isNaN(qty) || qty < 0 || (modalMode !== 'stocktake' && qty === 0)) return;
    adjustInventory(targetItemId, modalMode, qty, noteInput.trim());
    setModalMode(null);
  };

  const activeModalItem = state.inventory.find((i) => i.id === targetItemId);

  return (
    <div className="flex-1 min-w-0 p-4 md:p-6 flex flex-col gap-5 overflow-y-auto">
      <MobileSecondaryHeader
        title="Kho nguyên liệu"
        subtitle={`${lowCount + criticalCount} mặt hàng sắp hết`}
        rightSlot={
          <button
            type="button"
            onClick={openCreateItem}
            className="h-9 px-2.5 rounded-xl bg-roasted-coffee text-pure-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm NL
          </button>
        }
      />
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-ink">Kho nguyên liệu</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Thêm, sửa, xóa nguyên liệu, theo dõi định mức tồn kho và lịch sử nhập – kiểm – hủy
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateItem}
            className="inline-flex items-center gap-2 rounded-xl bg-roasted-coffee px-4 py-2.5 text-sm font-semibold text-pure-white hover:bg-deep-espresso cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Thêm nguyên liệu
          </button>
          <button
            type="button"
            onClick={() => openModal('import')}
            className="inline-flex items-center gap-2 rounded-xl bg-sage-green px-4 py-2.5 text-sm font-semibold text-pure-white hover:bg-sage-hover cursor-pointer shadow-sm"
          >
            <ArrowDownToLine className="w-4 h-4" />
            Nhập kho
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen('stocktake')}
            className="inline-flex items-center gap-2 rounded-xl bg-surface border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-tint cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4 text-accent" />
            Kiểm kho
          </button>
          <button
            type="button"
            onClick={() => openModal('waste')}
            className="inline-flex items-center gap-2 rounded-xl bg-error-bg border border-error/20 px-4 py-2.5 text-sm font-semibold text-error-fg hover:opacity-90 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Xuất hủy
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-surface border border-line-soft p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Tổng giá trị tồn kho</p>
            <p className="font-headline text-2xl font-bold text-ink mt-2 tabular-nums">{formatVND(totalValue)}</p>
            <p className="text-xs text-ink-subtle mt-1">Tính theo giá vốn bình quân ({state.inventory.length} mã NL)</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-surface-tint flex items-center justify-center text-accent shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>
        <div className="rounded-2xl bg-amber-bg border border-amber-warm/30 p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-fg">Sắp hết hàng (Dưới định mức)</p>
            <p className="font-headline text-2xl font-bold text-amber-fg mt-2 tabular-nums">{lowCount} nguyên liệu</p>
            <p className="text-xs text-amber-fg/80 mt-1">Cần lên đơn nhập bổ sung sớm</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-warm/20 flex items-center justify-center text-amber-fg shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <div className="rounded-2xl bg-error-bg border border-error/25 p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-error-fg">Hết hàng / Sắp hết hạn</p>
            <p className="font-headline text-2xl font-bold text-error-fg mt-2 tabular-nums">{criticalCount} nguyên liệu</p>
            <p className="text-xs text-error-fg/80 mt-1">Ưu tiên nhập gấp trong ca</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-error/15 flex items-center justify-center text-error-fg shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto">
          {[
            { id: 'stock', label: 'Tất cả tồn kho' },
            { id: 'import', label: 'Phiếu nhập hàng' },
            { id: 'stocktake', label: 'Lịch sử kiểm kho' },
            { id: 'waste', label: 'Phiếu xuất hủy' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewTab(tab.id as ViewTab)}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap border cursor-pointer ${
                viewTab === tab.id
                  ? 'bg-roasted-coffee text-pure-white border-roasted-coffee'
                  : 'bg-surface text-ink-muted border-line-soft hover:bg-surface-tint hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {viewTab === 'stock' && (
            <div className="flex items-center gap-1.5">
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value as 'all' | InventoryCategory)}
                className="flex-1 rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink"
              >
                <option value="all">Tất cả phân loại</option>
                {state.inventoryCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setCatManagerOpen(true)}
                title="Quản lý nhóm hàng"
                aria-label="Quản lý nhóm hàng"
                className="h-[38px] px-2.5 rounded-xl border border-line bg-surface hover:bg-surface-tint text-ink-muted hover:text-ink inline-flex items-center gap-1 text-xs font-semibold shrink-0 cursor-pointer"
              >
                <Settings2 className="w-4 h-4" />
                <span className="hidden sm:inline">Nhóm hàng</span>
              </button>
            </div>
          )}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã hoặc tên NL..."
              className="w-full rounded-xl border border-line bg-surface pl-9 pr-3 py-2 text-sm text-ink"
            />
          </div>
        </div>
      </div>

      <section className="bg-surface rounded-2xl border border-line-soft shadow-sm overflow-hidden">
        {viewTab === 'stock' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-soft/70 text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4 font-semibold">Mã NL</th>
                  <th className="py-3 px-4 font-semibold">Tên nguyên liệu</th>
                  <th className="py-3 px-4 font-semibold">Phân loại</th>
                  <th className="py-3 px-4 font-semibold min-w-[180px]">Tồn thực tế</th>
                  <th className="py-3 px-4 font-semibold text-right">Định mức tối thiểu</th>
                  <th className="py-3 px-4 font-semibold text-right">Giá vốn TB</th>
                  <th className="py-3 px-4 font-semibold">Trạng thái</th>
                  <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft text-sm">
                {filteredStock.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 px-4 text-center">
                      <p className="text-sm font-semibold text-ink">Chưa có nguyên liệu nào</p>
                      <p className="text-xs text-ink-muted mt-1">
                        Nhấn &ldquo;Thêm nguyên liệu&rdquo; để tạo danh mục kho mới.
                      </p>
                      <button
                        type="button"
                        onClick={openCreateItem}
                        className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-roasted-coffee text-xs font-semibold text-pure-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Thêm nguyên liệu mới
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredStock.map((item) => {
                    const status = getStockStatus(item);
                    const pct = Math.min(100, Math.round((item.stock / Math.max(1, item.maxCapacity)) * 100));
                    return (
                      <tr key={item.id} className="hover:bg-surface-tint/40">
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-ink-muted">{item.code}</td>
                        <td className="py-3.5 px-4 font-semibold text-ink">{item.name}</td>
                        <td className="py-3.5 px-4 text-ink-muted">
                          {catLabelMap[item.category] ?? item.categoryLabel}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-mono font-bold text-ink tabular-nums">
                              {item.stock} {item.unit}
                            </span>
                            <span className="text-ink-subtle tabular-nums">{pct}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-surface-soft overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                status === 'critical' ? 'bg-error' : status === 'low' ? 'bg-amber-warm' : 'bg-sage-green'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-ink-muted tabular-nums">
                          {item.minThreshold} {item.unit}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-medium text-ink tabular-nums">
                          {formatVND(item.avgCost)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                              status === 'ok'
                                ? 'bg-sage-bg text-sage-fg'
                                : status === 'low'
                                  ? 'bg-amber-bg text-amber-fg'
                                  : 'bg-error-bg text-error-fg'
                            }`}
                          >
                            {status === 'ok' ? 'Ổn định' : status === 'low' ? 'Sắp hết' : 'Cảnh báo gấp'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {status === 'ok' ? (
                              <button
                                type="button"
                                onClick={() => setDetailItem(item)}
                                className="px-2.5 py-1.5 rounded-lg border border-line text-xs font-semibold text-ink hover:bg-surface-soft cursor-pointer"
                              >
                                Chi tiết
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openModal('import', item.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-roasted-coffee text-xs font-semibold text-pure-white hover:bg-deep-espresso cursor-pointer"
                              >
                                Nhập thêm
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditItem(item)}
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
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-soft/70 text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4 font-semibold">Mã phiếu</th>
                  <th className="py-3 px-4 font-semibold">Nguyên liệu</th>
                  <th className="py-3 px-4 font-semibold text-right">Biến động</th>
                  <th className="py-3 px-4 font-semibold">Ghi chú</th>
                  <th className="py-3 px-4 font-semibold">Nhân viên</th>
                  <th className="py-3 px-4 font-semibold text-right">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft text-sm">
                {filteredTx.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-ink-subtle">
                      Chưa có phiếu giao dịch kho nào ở mục này.
                    </td>
                  </tr>
                ) : (
                  filteredTx.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-accent">{tx.code}</td>
                      <td className="py-3 px-4 font-semibold text-ink">{tx.itemName}</td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-bold tabular-nums ${
                          tx.qtyDelta > 0 ? 'text-sage-fg' : 'text-error-fg'
                        }`}
                      >
                        {tx.qtyDelta > 0 ? `+${tx.qtyDelta}` : tx.qtyDelta} {tx.unit}
                      </td>
                      <td className="py-3 px-4 text-ink-muted">{tx.note}</td>
                      <td className="py-3 px-4 text-ink">{tx.staff}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-ink-subtle tabular-nums">
                        {tx.createdAt}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add / Edit Inventory Item Modal */}
      {itemModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setItemModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <h2 className="font-headline text-lg font-bold text-ink">
                {editingItem ? 'Chỉnh sửa nguyên liệu' : 'Thêm nguyên liệu mới'}
              </h2>
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-soft cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveItem} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Mã NL</span>
                  <input
                    type="text"
                    value={fCode}
                    onChange={(e) => setFCode(e.target.value.toUpperCase())}
                    placeholder="NL-009"
                    className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm font-bold text-ink uppercase"
                  />
                </label>
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-xs font-semibold text-ink-muted">Tên nguyên liệu *</span>
                  <input
                    type="text"
                    required
                    value={fName}
                    onChange={(e) => setFName(e.target.value)}
                    placeholder="VD: Hạt cà phê Arabica Đà Lạt"
                    className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-muted">Nhóm hàng / Phân loại</span>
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
                    onChange={(e) => setFCategory(e.target.value as InventoryCategory)}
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
                    placeholder="kg, lít, hộp, cái..."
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
                  <span className="text-xs font-semibold text-ink-muted">Tồn hiện tại</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={fStock}
                    onChange={(e) => setFStock(e.target.value)}
                    className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm font-bold text-ink tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Định mức tối thiểu</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={fMin}
                    onChange={(e) => setFMin(e.target.value)}
                    className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm text-ink tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Sức chứa tối đa</span>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    value={fMax}
                    onChange={(e) => setFMax(e.target.value)}
                    className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm text-ink tabular-nums"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Giá vốn bình quân / {fUnit || 'đơn vị'} (VNĐ)</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={fCost}
                  onChange={(e) => setFCost(e.target.value)}
                  className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm font-bold text-ink tabular-nums"
                />
              </label>

              {!editingItem && (
                <label className="flex items-center gap-2 rounded-xl bg-canvas border border-line-soft p-3 text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fSyncStocktake}
                    onChange={(e) => setFSyncStocktake(e.target.checked)}
                    className="w-4 h-4 accent-sage-green rounded cursor-pointer"
                  />
                  Đồng thời thêm vào danh sách Kiểm kho cuối ca
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-line text-sm text-ink-muted cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sage-green hover:bg-sage-hover text-sm font-semibold text-pure-white cursor-pointer"
                >
                  {editingItem ? 'Lưu thay đổi' : 'Thêm nguyên liệu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import / Stocktake / Waste Modal */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setModalMode(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <h2 className="font-headline text-lg font-bold text-ink">
                {modalMode === 'import' ? 'Lập phiếu nhập kho' : modalMode === 'stocktake' ? 'Kiểm kê thực tế' : 'Lập phiếu xuất hủy'}
              </h2>
              <button type="button" onClick={() => setModalMode(null)} className="p-1.5 rounded-lg text-ink-muted cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitModal} className="p-5 flex flex-col gap-4">
              <select
                value={targetItemId}
                onChange={(e) => setTargetItemId(e.target.value)}
                className="rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm text-ink"
              >
                {state.inventory.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.code} — {i.name} (Hiện có: {i.stock} {i.unit})
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.1"
                min={modalMode === 'stocktake' ? '0' : '0.1'}
                required
                value={qtyInput}
                onChange={(e) => setQtyInput(e.target.value)}
                placeholder={`Số lượng (${activeModalItem?.unit ?? ''})`}
                className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-sm font-bold text-ink tabular-nums"
              />
              <textarea
                rows={2}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Ghi chú / Lý do..."
                className="rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalMode(null)} className="px-4 py-2 rounded-xl border border-line text-sm text-ink-muted cursor-pointer">
                  Hủy
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-xl text-sm font-semibold text-pure-white cursor-pointer ${
                    modalMode === 'waste' ? 'bg-error' : 'bg-sage-green'
                  }`}
                >
                  Xác nhận lưu phiếu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setDetailItem(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <div>
                <p className="font-mono text-xs text-ink-subtle">{detailItem.code}</p>
                <h2 className="font-headline text-lg font-bold text-ink">{detailItem.name}</h2>
              </div>
              <button type="button" onClick={() => setDetailItem(null)} className="p-1.5 rounded-lg text-ink-muted cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 flex flex-col gap-3 text-sm">
              <div className="flex justify-between py-2 border-b border-line-soft">
                <span className="text-ink-muted">Phân loại</span>
                <span className="font-semibold text-ink">
                  {catLabelMap[detailItem.category] ?? detailItem.categoryLabel}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-line-soft">
                <span className="text-ink-muted">Tồn thực tế</span>
                <span className="font-mono font-bold text-ink tabular-nums">
                  {detailItem.stock} {detailItem.unit}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-line-soft">
                <span className="text-ink-muted">Định mức tối thiểu / tối đa</span>
                <span className="font-mono font-medium text-ink tabular-nums">
                  {detailItem.minThreshold} / {detailItem.maxCapacity} {detailItem.unit}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-line-soft">
                <span className="text-ink-muted">Giá trị tồn</span>
                <span className="font-mono font-bold text-accent tabular-nums">
                  {formatVND(detailItem.stock * detailItem.avgCost)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = detailItem;
                    setDetailItem(null);
                    setDeleteTarget(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-error-bg text-error-fg text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Xóa
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailItem;
                      setDetailItem(null);
                      openEditItem(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-line text-xs font-semibold text-ink cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = detailItem.id;
                      setDetailItem(null);
                      openModal('import', id);
                    }}
                    className="px-4 py-2 rounded-xl bg-sage-green text-xs font-semibold text-pure-white cursor-pointer"
                  >
                    Nhập thêm
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Xóa nguyên liệu khỏi kho"
        itemName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ''}
        description="Mục kiểm kho cuối ca liên kết với nguyên liệu này cũng sẽ được gỡ bỏ."
        onConfirm={() => {
          if (deleteTarget) deleteInventoryItem(deleteTarget.id);
        }}
        onClose={() => setDeleteTarget(null)}
      />

      <CategoryManagerModal
        open={catManagerOpen}
        onClose={() => setCatManagerOpen(false)}
        onCreated={(cat) => {
          if (itemModalOpen) setFCategory(cat.id);
        }}
      />
    </div>
  );
};
