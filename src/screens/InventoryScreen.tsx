import { AlertTriangle, ArrowDownToLine, ClipboardCheck, Package, Search, Trash2, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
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
  const { state, adjustInventory, setActiveScreen } = useApp();
  const [viewTab, setViewTab] = useState<ViewTab>('stock');
  const [catFilter, setCatFilter] = useState<'all' | InventoryCategory>('all');
  const [search, setSearch] = useState('');
  const [modalMode, setModalMode] = useState<InventoryTransaction['type'] | null>(null);
  const [targetItemId, setTargetItemId] = useState<string>(state.inventory[0]?.id ?? '');
  const [qtyInput, setQtyInput] = useState('5');
  const [noteInput, setNoteInput] = useState('');
  const [detailItem, setDetailItem] = useState<InventoryItem | null>(null);

  const totalValue = useMemo(() => state.inventory.reduce((s, i) => s + i.stock * i.avgCost, 0), [state.inventory]);
  const lowCount = useMemo(() => state.inventory.filter((i) => getStockStatus(i) === 'low').length, [state.inventory]);
  const criticalCount = useMemo(() => state.inventory.filter((i) => getStockStatus(i) === 'critical').length, [state.inventory]);

  const filteredStock = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.inventory.filter((i) => (catFilter === 'all' || i.category === catFilter) && (!q || i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q)));
  }, [state.inventory, catFilter, search]);

  const filteredTx = useMemo(() => {
    if (viewTab === 'stock') return [];
    const q = search.trim().toLowerCase();
    return state.invTransactions.filter((t) => t.type === viewTab && (!q || t.itemName.toLowerCase().includes(q) || t.code.toLowerCase().includes(q)));
  }, [state.invTransactions, viewTab, search]);

  const openModal = (mode: InventoryTransaction['type'], itemId?: string) => {
    const nextId = itemId ?? state.inventory[0]?.id ?? '';
    const item = state.inventory.find((i) => i.id === nextId);
    setModalMode(mode);
    setTargetItemId(nextId);
    setQtyInput(mode === 'stocktake' ? String(item?.stock ?? 0) : mode === 'import' ? '5' : '1');
    setNoteInput('');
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
            onClick={() => setActiveScreen('stocktake')}
            className="h-9 px-2.5 rounded-xl bg-amber-bg text-amber-fg text-xs font-bold cursor-pointer"
          >
            Kiểm kho
          </button>
        }
      />
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-ink">Kho nguyên liệu</h1>
          <p className="text-sm text-ink-muted mt-0.5">Theo dõi định mức tồn kho thực tế, cảnh báo hết hàng và lịch sử nhập – kiểm – hủy</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => openModal('import')} className="inline-flex items-center gap-2 rounded-xl bg-sage-green px-4 py-2.5 text-sm font-semibold text-pure-white hover:bg-sage-hover cursor-pointer shadow-sm"><ArrowDownToLine className="w-4 h-4" />Nhập kho</button>
          <button type="button" onClick={() => openModal('stocktake')} className="inline-flex items-center gap-2 rounded-xl bg-surface border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-tint cursor-pointer"><ClipboardCheck className="w-4 h-4 text-accent" />Kiểm kho</button>
          <button type="button" onClick={() => openModal('waste')} className="inline-flex items-center gap-2 rounded-xl bg-error-bg border border-error/20 px-4 py-2.5 text-sm font-semibold text-error-fg hover:opacity-90 cursor-pointer"><Trash2 className="w-4 h-4" />Xuất hủy</button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-surface border border-line-soft p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Tổng giá trị tồn kho</p>
            <p className="font-headline text-2xl font-bold text-ink mt-2 tabular-nums">{formatVND(totalValue)}</p>
            <p className="text-xs text-ink-subtle mt-1">Tính theo giá vốn bình quân ({state.inventory.length} mã NL)</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-surface-tint flex items-center justify-center text-accent shrink-0"><Package className="w-5 h-5" /></div>
        </div>
        <div className="rounded-2xl bg-amber-bg border border-amber-warm/30 p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-fg">Sắp hết hàng (Dưới định mức)</p>
            <p className="font-headline text-2xl font-bold text-amber-fg mt-2 tabular-nums">{lowCount} nguyên liệu</p>
            <p className="text-xs text-amber-fg/80 mt-1">Cần lên đơn nhập bổ sung sớm</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-warm/20 flex items-center justify-center text-amber-fg shrink-0"><AlertTriangle className="w-5 h-5" /></div>
        </div>
        <div className="rounded-2xl bg-error-bg border border-error/25 p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-error-fg">Hết hàng / Sắp hết hạn</p>
            <p className="font-headline text-2xl font-bold text-error-fg mt-2 tabular-nums">{criticalCount} nguyên liệu</p>
            <p className="text-xs text-error-fg/80 mt-1">Ưu tiên nhập gấp trong ca</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-error/15 flex items-center justify-center text-error-fg shrink-0"><AlertTriangle className="w-5 h-5" /></div>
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
            <button key={tab.id} type="button" onClick={() => setViewTab(tab.id as ViewTab)} className={`px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap border cursor-pointer ${viewTab === tab.id ? 'bg-roasted-coffee text-pure-white border-roasted-coffee' : 'bg-surface text-ink-muted border-line-soft hover:bg-surface-tint hover:text-ink'}`}>
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {viewTab === 'stock' && (
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value as 'all' | InventoryCategory)} className="rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink">
              <option value="all">Tất cả phân loại</option>
              <option value="coffee">Cà phê &amp; Trà</option>
              <option value="dairy">Sữa &amp; Kem béo</option>
              <option value="syrup">Siro</option>
              <option value="packaging">Bao bì</option>
            </select>
          )}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã hoặc tên NL..." className="w-full rounded-xl border border-line bg-surface pl-9 pr-3 py-2 text-sm text-ink" />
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
                {filteredStock.map((item) => {
                  const status = getStockStatus(item);
                  const pct = Math.min(100, Math.round((item.stock / Math.max(1, item.maxCapacity)) * 100));
                  return (
                    <tr key={item.id} className="hover:bg-surface-tint/40">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-ink-muted">{item.code}</td>
                      <td className="py-3.5 px-4 font-semibold text-ink">{item.name}</td>
                      <td className="py-3.5 px-4 text-ink-muted">{item.categoryLabel}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-mono font-bold text-ink tabular-nums">{item.stock} {item.unit}</span>
                          <span className="text-ink-subtle tabular-nums">{pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-surface-soft overflow-hidden">
                          <div className={`h-full rounded-full ${status === 'critical' ? 'bg-error' : status === 'low' ? 'bg-amber-warm' : 'bg-sage-green'}`} style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-ink-muted tabular-nums">{item.minThreshold} {item.unit}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-medium text-ink tabular-nums">{formatVND(item.avgCost)}</td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold ${status === 'ok' ? 'bg-sage-bg text-sage-fg' : status === 'low' ? 'bg-amber-bg text-amber-fg' : 'bg-error-bg text-error-fg'}`}>
                          {status === 'ok' ? 'Ổn định' : status === 'low' ? 'Sắp hết' : 'Cảnh báo gấp'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {status === 'ok' ? (
                          <button type="button" onClick={() => setDetailItem(item)} className="px-3 py-1.5 rounded-lg border border-line text-xs font-semibold text-ink hover:bg-surface-soft cursor-pointer">Chi tiết</button>
                        ) : (
                          <button type="button" onClick={() => openModal('import', item.id)} className="px-3 py-1.5 rounded-lg bg-roasted-coffee text-xs font-semibold text-pure-white hover:bg-deep-espresso cursor-pointer">Nhập thêm</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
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
                {filteredTx.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-accent">{tx.code}</td>
                    <td className="py-3 px-4 font-semibold text-ink">{tx.itemName}</td>
                    <td className={`py-3 px-4 text-right font-mono font-bold tabular-nums ${tx.qtyDelta > 0 ? 'text-sage-fg' : 'text-error-fg'}`}>{tx.qtyDelta > 0 ? `+${tx.qtyDelta}` : tx.qtyDelta} {tx.unit}</td>
                    <td className="py-3 px-4 text-ink-muted">{tx.note}</td>
                    <td className="py-3 px-4 text-ink">{tx.staff}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-ink-subtle tabular-nums">{tx.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <h2 className="font-headline text-lg font-bold text-ink">
                {modalMode === 'import' ? 'Lập phiếu nhập kho' : modalMode === 'stocktake' ? 'Kiểm kê thực tế' : 'Lập phiếu xuất hủy'}
              </h2>
              <button type="button" onClick={() => setModalMode(null)} className="p-1.5 rounded-lg text-ink-muted cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmitModal} className="p-5 flex flex-col gap-4">
              <select value={targetItemId} onChange={(e) => setTargetItemId(e.target.value)} className="rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm text-ink">
                {state.inventory.map((i) => (
                  <option key={i.id} value={i.id}>{i.code} — {i.name} (Hiện có: {i.stock} {i.unit})</option>
                ))}
              </select>
              <input type="number" step="0.1" min={modalMode === 'stocktake' ? '0' : '0.1'} required value={qtyInput} onChange={(e) => setQtyInput(e.target.value)} placeholder={`Số lượng (${activeModalItem?.unit ?? ''})`} className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-sm font-bold text-ink tabular-nums" />
              <textarea rows={2} value={noteInput} onChange={(e) => setNoteInput(e.target.value)} placeholder="Ghi chú / Lý do..." className="rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalMode(null)} className="px-4 py-2 rounded-xl border border-line text-sm text-ink-muted cursor-pointer">Hủy</button>
                <button type="submit" className={`px-5 py-2 rounded-xl text-sm font-semibold text-pure-white cursor-pointer ${modalMode === 'waste' ? 'bg-error' : 'bg-sage-green'}`}>Xác nhận lưu phiếu</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <div><p className="font-mono text-xs text-ink-subtle">{detailItem.code}</p><h2 className="font-headline text-lg font-bold text-ink">{detailItem.name}</h2></div>
              <button type="button" onClick={() => setDetailItem(null)} className="p-1.5 rounded-lg text-ink-muted cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 flex flex-col gap-3 text-sm">
              <div className="flex justify-between py-2 border-b border-line-soft"><span className="text-ink-muted">Tồn thực tế</span><span className="font-mono font-bold text-ink tabular-nums">{detailItem.stock} {detailItem.unit}</span></div>
              <div className="flex justify-between py-2 border-b border-line-soft"><span className="text-ink-muted">Giá trị tồn</span><span className="font-mono font-bold text-accent tabular-nums">{formatVND(detailItem.stock * detailItem.avgCost)}</span></div>
              <div className="flex justify-end pt-2">
                <button type="button" onClick={() => { const id = detailItem.id; setDetailItem(null); openModal('import', id); }} className="px-4 py-2 rounded-xl bg-sage-green text-sm font-semibold text-pure-white cursor-pointer">Nhập thêm</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
