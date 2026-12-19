import {
  ArrowRightLeft,
  Clock,
  Coffee,
  Combine,
  CreditCard,
  Moon,
  Pencil,
  Plus,
  ShoppingBag,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { useApp } from '../store/AppContext';
import { CafeTable, TableArea } from '../types';
import { formatVND } from '../utils/format';

const AREA_TABS: { id: 'all' | TableArea; label: string }[] = [
  { id: 'all', label: 'Tất cả khu vực' },
  { id: 'floor1', label: 'Tầng 1' },
  { id: 'garden', label: 'Sân vườn' },
  { id: 'balcony', label: 'Ban công' },
];

export const TablesScreen: React.FC = () => {
  const {
    state,
    isDark,
    toggleTheme,
    setOrderType,
    setActiveScreen,
    openTableInPos,
    openCheckout,
    addTable,
    updateTable,
    deleteTable,
    transferTable,
    mergeTables,
    pushToast,
  } = useApp();

  const [area, setArea] = useState<'all' | TableArea>('all');
  const [selectedId, setSelectedId] = useState<string>('t-04');
  const [targetTableId, setTargetTableId] = useState<string>('t-01');

  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<CafeTable | null>(null);
  const [tName, setTName] = useState('');
  const [tArea, setTArea] = useState<TableArea>('floor1');
  const [tSeats, setTSeats] = useState('4');
  const [tShape, setTShape] = useState<'square' | 'round'>('square');
  const [deleteTarget, setDeleteTarget] = useState<CafeTable | null>(null);

  const openCreateTable = () => {
    setEditingTable(null);
    setTName(`Bàn ${String(state.tables.length + 1).padStart(2, '0')}`);
    setTArea(area === 'all' ? 'floor1' : area);
    setTSeats('4');
    setTShape('square');
    setTableModalOpen(true);
  };

  const openEditTable = (t: CafeTable) => {
    setEditingTable(t);
    setTName(t.name);
    setTArea(t.area);
    setTSeats(String(t.seats));
    setTShape(t.shape);
    setTableModalOpen(true);
  };

  const handleSaveTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tName.trim()) {
      pushToast('Vui lòng nhập tên bàn', 'warning');
      return;
    }
    const patch = {
      name: tName.trim(),
      area: tArea,
      seats: Math.max(1, Number(tSeats) || 2),
      shape: tShape,
    };
    if (editingTable) {
      updateTable(editingTable.id, patch);
    } else {
      const created = addTable(patch);
      setSelectedId(created.id);
    }
    setTableModalOpen(false);
  };

  const counts = useMemo(
    () => ({
      available: state.tables.filter((t) => t.status === 'available').length,
      occupied: state.tables.filter((t) => t.status === 'occupied').length,
      billing: state.tables.filter((t) => t.status === 'billing').length,
    }),
    [state.tables]
  );

  const visibleTables = useMemo(
    () => (area === 'all' ? state.tables : state.tables.filter((t) => t.area === area)),
    [state.tables, area]
  );

  const selectedTable: CafeTable | undefined = useMemo(
    () => state.tables.find((t) => t.id === selectedId) ?? state.tables[0],
    [state.tables, selectedId]
  );

  const tableTotal = (t: CafeTable) => t.items.reduce((s, i) => s + i.unitPrice * i.qty, 0);

  return (
    <div className="flex-1 min-w-0 p-4 md:p-6 pb-32 lg:pb-6 flex flex-col gap-4 md:gap-5 overflow-y-auto">
      {/* Mobile Top App Bar matching Sơ đồ bàn (Mobile) */}
      <div className="lg:hidden flex items-center justify-between gap-2 pb-1">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-deep-espresso text-warm-cream flex items-center justify-center">
            <Coffee className="w-4 h-4" />
          </div>
          <div>
            <h1 className="font-headline text-base font-bold text-ink leading-tight">Chill Coffee</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sage-fg">
              <span className="w-1.5 h-1.5 rounded-full bg-sage-green" />
              {state.shift.name} • Sơ đồ bàn
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          className="w-9 h-9 rounded-xl bg-surface border border-line flex items-center justify-center text-ink-muted cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-warm" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Desktop Header */}
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="hidden lg:block">
          <h1 className="font-headline text-2xl font-bold text-ink">Sơ đồ bàn</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Theo dõi bàn trống, khách đang ngồi, chuyển bàn và gộp hóa đơn theo khu vực
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="px-3 py-1.5 rounded-lg bg-surface border border-line-soft text-ink-muted tabular-nums">
            Trống: {counts.available}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-amber-bg text-amber-fg tabular-nums">
            Có khách: {counts.occupied}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-sage-bg text-sage-fg tabular-nums">
            Chờ thanh toán: {counts.billing}
          </span>
          <button
            type="button"
            onClick={openCreateTable}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-roasted-coffee hover:bg-deep-espresso text-pure-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm bàn
          </button>
        </div>
      </header>

      {/* Area Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {AREA_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setArea(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
              area === tab.id
                ? 'bg-roasted-coffee text-pure-white border-roasted-coffee'
                : 'bg-surface text-ink-muted border-line-soft hover:bg-surface-tint hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.8fr_1fr] gap-5 items-start">
        {/* Table Grid */}
        <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
          {visibleTables.map((t) => {
            const active = t.id === selectedTable?.id;
            const total = tableTotal(t);
            const cardTone =
              t.status === 'billing'
                ? 'bg-sage-bg border-sage-green/45'
                : t.status === 'occupied'
                  ? 'bg-amber-bg border-amber-warm/45'
                  : 'bg-surface border-line-soft';

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`p-4 text-left border transition-all cursor-pointer flex flex-col gap-2.5 min-h-[132px] ${
                  t.shape === 'round' ? 'rounded-3xl' : 'rounded-2xl'
                } ${cardTone} ${active ? 'ring-2 ring-roasted-coffee shadow-md' : 'hover:shadow-sm'}`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-headline text-base font-bold text-ink">{t.name}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted tabular-nums">
                    <Users className="w-3 h-3" />
                    {t.seats}
                  </span>
                </div>

                {t.status === 'available' ? (
                  <span className="mt-auto text-xs font-semibold text-ink-subtle">Bàn trống</span>
                ) : (
                  <div className="mt-auto flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px] text-ink-muted">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {t.minutesOpen ?? 1}p
                      </span>
                      <span className="font-mono">{t.orderNumber}</span>
                    </div>
                    <p className="font-mono text-sm font-bold text-accent tabular-nums">
                      {formatVND(total)}
                    </p>
                  </div>
                )}
              </button>
            );
          })}
        </section>

        {/* Right Detail Panel */}
        {selectedTable && (
          <aside className="bg-surface rounded-2xl border border-line-soft p-5 shadow-sm flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2 border-b border-line-soft pb-3">
              <div>
                <h2 className="font-headline text-xl font-bold text-ink">{selectedTable.name}</h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {selectedTable.seats} chỗ ngồi •{' '}
                  {selectedTable.status === 'available'
                    ? 'Sẵn sàng đón khách'
                    : selectedTable.status === 'billing'
                      ? 'Đang chờ thanh toán'
                      : `Đang phục vụ (${selectedTable.minutesOpen ?? 1} phút)`}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {selectedTable.orderNumber && (
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-surface-tint text-accent">
                    {selectedTable.orderNumber}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => openEditTable(selectedTable)}
                  aria-label={`Sửa ${selectedTable.name}`}
                  className="p-1.5 rounded-lg border border-line bg-canvas text-ink-muted hover:text-ink cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(selectedTable)}
                  aria-label={`Xóa ${selectedTable.name}`}
                  className="p-1.5 rounded-lg border border-error/25 bg-error-bg/60 text-error-fg hover:bg-error-bg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {selectedTable.items.length === 0 ? (
              <p className="text-sm text-ink-subtle py-6 text-center">
                Bàn hiện đang trống. Mở trên màn hình POS để bắt đầu gọi món.
              </p>
            ) : (
              <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
                {selectedTable.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between text-sm py-2 border-b border-line-soft/70 last:border-b-0"
                  >
                    <div>
                      <p className="font-semibold text-ink">
                        {item.qty}x {item.name} ({item.size})
                      </p>
                      <p className="text-xs text-ink-subtle">{item.sugar} {item.ice}</p>
                    </div>
                    <span className="font-mono text-xs font-bold text-accent tabular-nums">
                      {formatVND(item.unitPrice * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {selectedTable.items.length > 0 && (
              <div className="flex items-center justify-between pt-2 border-t border-line-soft">
                <span className="text-sm font-bold text-ink">Tạm tính</span>
                <span className="font-headline text-xl font-bold text-accent tabular-nums">
                  {formatVND(tableTotal(selectedTable))}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openTableInPos(selectedTable.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-roasted-coffee py-2.5 text-xs font-bold text-pure-white hover:bg-deep-espresso cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                {selectedTable.items.length > 0 ? 'Gọi thêm món' : 'Mở bàn POS'}
              </button>
              <button
                type="button"
                disabled={selectedTable.items.length === 0}
                onClick={() => openCheckout(selectedTable.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sage-green py-2.5 text-xs font-bold text-pure-white hover:bg-sage-hover disabled:opacity-45 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                Thanh toán
              </button>
            </div>

            {selectedTable.items.length > 0 && (
              <div className="border-t border-line-soft pt-4 flex flex-col gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">
                    Chuyển / Gộp sang bàn khác
                  </span>
                  <select
                    value={targetTableId}
                    onChange={(e) => setTargetTableId(e.target.value)}
                    className="rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-roasted-coffee"
                  >
                    {state.tables
                      .filter((t) => t.id !== selectedTable.id)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.status === 'available' ? 'Trống' : 'Có khách'})
                        </option>
                      ))}
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => transferTable(selectedTable.id, targetTableId)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-line bg-canvas py-2 text-xs font-semibold text-ink hover:bg-surface-tint cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-accent" />
                    Chuyển bàn
                  </button>
                  <button
                    type="button"
                    onClick={() => mergeTables(selectedTable.id, targetTableId)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-line bg-canvas py-2 text-xs font-semibold text-ink hover:bg-surface-tint cursor-pointer"
                  >
                    <Combine className="w-3.5 h-3.5 text-accent" />
                    Gộp bàn
                  </button>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Mobile Floating + Mang về FAB */}
      <button
        type="button"
        onClick={() => {
          setOrderType('takeaway');
          setActiveScreen('pos');
        }}
        className="lg:hidden fixed bottom-[76px] right-4 z-25 h-12 px-4 rounded-full bg-roasted-coffee hover:bg-deep-espresso text-pure-white font-semibold text-sm shadow-xl flex items-center gap-1.5 cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        Mang về
      </button>
      {/* Add / Edit Table Modal */}
      {tableModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setTableModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <h2 className="font-headline text-lg font-bold text-ink">
                {editingTable ? 'Chỉnh sửa bàn' : 'Thêm bàn mới'}
              </h2>
              <button type="button" onClick={() => setTableModalOpen(false)} className="p-1.5 rounded-lg text-ink-muted cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveTable} className="p-5 space-y-3.5">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Tên bàn *</span>
                <input
                  type="text"
                  required
                  value={tName}
                  onChange={(e) => setTName(e.target.value)}
                  placeholder="VD: Bàn 13"
                  className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-semibold text-ink"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Khu vực</span>
                  <select
                    value={tArea}
                    onChange={(e) => setTArea(e.target.value as TableArea)}
                    className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  >
                    <option value="floor1">Tầng 1</option>
                    <option value="garden">Sân vườn</option>
                    <option value="balcony">Ban công</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Số chỗ ngồi</span>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={tSeats}
                    onChange={(e) => setTSeats(e.target.value)}
                    className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm font-bold text-ink tabular-nums"
                  />
                </label>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Kiểu bàn</span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'square', label: 'Bàn vuông' },
                    { id: 'round', label: 'Bàn tròn' },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setTShape(s.id as 'square' | 'round')}
                      className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                        tShape === s.id
                          ? 'bg-roasted-coffee text-pure-white border-roasted-coffee'
                          : 'bg-canvas text-ink-muted border-line'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setTableModalOpen(false)} className="px-4 py-2 rounded-xl border border-line text-sm text-ink-muted cursor-pointer">
                  Hủy
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-sage-green text-sm font-semibold text-pure-white cursor-pointer">
                  {editingTable ? 'Lưu thay đổi' : 'Thêm bàn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Xóa bàn khỏi sơ đồ"
        itemName={deleteTarget?.name ?? ''}
        description={
          deleteTarget && deleteTarget.items.length > 0
            ? 'Lưu ý: Bàn này đang có món, hãy thanh toán hoặc chuyển bàn trước khi xóa.'
            : 'Bàn sẽ được xóa khỏi khu vực hiện tại.'
        }
        onConfirm={() => {
          if (deleteTarget) deleteTable(deleteTarget.id);
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};
