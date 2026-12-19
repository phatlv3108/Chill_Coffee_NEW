import { Award, Crown, Gift, Pencil, Plus, Search, Settings2, SlidersHorizontal, Trash2, Users, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { MobileSecondaryHeader } from '../components/MobileSecondaryHeader';
import { useApp } from '../store/AppContext';
import { Customer, MemberTier } from '../types';
import { formatNumber, formatVND } from '../utils/format';

const TIER_LABEL: Record<MemberTier, string> = { silver: 'Hạng Bạc', gold: 'Hạng Vàng', vip: 'VIP Chill' };
const TIER_BADGE: Record<MemberTier, string> = {
  silver: 'bg-surface-soft text-ink-muted',
  gold: 'bg-amber-bg text-amber-fg',
  vip: 'bg-deep-espresso text-warm-cream border border-amber-warm/60',
};

export const CrmScreen: React.FC = () => {
  const { state, addCustomer, updateCustomer, deleteCustomer, adjustCustomerPoints, updatePointsConfig, giftVoucherToCustomer } = useApp();
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | MemberTier>('all');
  const [selectedId, setSelectedId] = useState<string>(state.customers[0]?.id ?? '');
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [configOpen, setConfigOpen] = useState(false);
  const [earnRate, setEarnRate] = useState(String(state.pointsRate));
  const [redeemVal, setRedeemVal] = useState(String(state.pointRedeemValue));
  const [pointsModalOpen, setPointsModalOpen] = useState(false);
  const [pointsDelta, setPointsDelta] = useState('50');
  const [pointsReason, setPointsReason] = useState('Cộng điểm chăm sóc khách hàng');
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState(state.promotions.find((p) => p.code)?.code ?? 'CHILL15');
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editTier, setEditTier] = useState<MemberTier>('silver');
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.customers.filter((c) => (tierFilter === 'all' || c.tier === tierFilter) && (!q || c.name.toLowerCase().includes(q) || c.phone.replace(/\s+/g, '').includes(q.replace(/\s+/g, ''))));
  }, [state.customers, tierFilter, search]);

  const selectedCustomer = useMemo(() => state.customers.find((c) => c.id === selectedId) ?? state.customers[0] ?? null, [state.customers, selectedId]);
  const silverCount = state.customers.filter((c) => c.tier === 'silver').length;
  const goldCount = state.customers.filter((c) => c.tier === 'gold').length;
  const vipCount = state.customers.filter((c) => c.tier === 'vip').length;
  const totalDisplay = state.sampleDataCleared ? state.customers.length : 1242 + state.customers.length;
  const silverDisplay = state.sampleDataCleared ? silverCount : 810 + (silverCount - 2);
  const goldDisplay = state.sampleDataCleared ? goldCount : 346 + (goldCount - 2);
  const vipDisplay = state.sampleDataCleared ? vipCount : 86 + (vipCount - 2);
  const activeVoucherList = useMemo(() => state.promotions.filter((p) => Boolean(p.code)), [state.promotions]);

  return (
    <div className="flex-1 min-w-0 p-4 md:p-6 flex flex-col gap-5 overflow-y-auto">
      <MobileSecondaryHeader
        title="Khách hàng & CRM"
        subtitle={`${state.customers.length} hội viên gần đây`}
      />
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-ink">Khách hàng &amp; Hạng thành viên</h1>
          <p className="text-sm text-ink-muted mt-0.5">Tích điểm tự động khi thanh toán POS, phân hạng thành viên và chăm sóc khách quen</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => { setEarnRate(String(state.pointsRate)); setRedeemVal(String(state.pointRedeemValue)); setConfigOpen(true); }} className="inline-flex items-center gap-2 rounded-xl bg-surface border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-tint cursor-pointer"><Settings2 className="w-4 h-4 text-accent" />Cài đặt quy đổi điểm</button>
          <button type="button" onClick={() => setAddOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-roasted-coffee px-4 py-2.5 text-sm font-semibold text-pure-white hover:bg-deep-espresso cursor-pointer shadow-sm"><Plus className="w-4 h-4" />Thêm khách hàng</button>
        </div>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-surface border border-line-soft p-4 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase text-ink-muted">Tổng thành viên</span><Users className="w-4 h-4 text-accent" /></div>
          <p className="font-headline text-2xl font-bold text-ink mt-2 tabular-nums">{formatNumber(totalDisplay)}</p>
        </div>
        <div className="rounded-2xl bg-surface border border-line-soft p-4 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase text-ink-muted">Hạng Bạc</span><Award className="w-4 h-4 text-ink-subtle" /></div>
          <p className="font-headline text-2xl font-bold text-ink mt-2 tabular-nums">{formatNumber(silverDisplay)}</p>
        </div>
        <div className="rounded-2xl bg-amber-bg border border-amber-warm/30 p-4 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase text-amber-fg">Hạng Vàng</span><Award className="w-4 h-4 text-amber-fg" /></div>
          <p className="font-headline text-2xl font-bold text-amber-fg mt-2 tabular-nums">{formatNumber(goldDisplay)}</p>
        </div>
        <div className="rounded-2xl bg-deep-espresso border border-amber-warm/60 p-4 shadow-sm text-warm-cream">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase text-amber-warm">Hạng VIP Chill</span><Crown className="w-4 h-4 text-amber-warm" /></div>
          <p className="font-headline text-2xl font-bold text-warm-cream mt-2 tabular-nums">{formatNumber(vipDisplay)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.85fr_1fr] gap-5 items-start">
        <section className="bg-surface rounded-2xl border border-line-soft shadow-sm overflow-hidden">
          <div className="p-4 border-b border-line-soft flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nhập SĐT hoặc tên khách hàng..." className="w-full rounded-xl border border-line bg-canvas pl-9 pr-3 py-2 text-sm text-ink" />
            </div>
            <select value={tierFilter} onChange={(e) => setTierFilter(e.target.value as 'all' | MemberTier)} className="rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink">
              <option value="all">Tất cả hạng</option>
              <option value="vip">VIP Chill</option>
              <option value="gold">Hạng Vàng</option>
              <option value="silver">Hạng Bạc</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-soft/70 text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4 font-semibold">Khách hàng</th>
                  <th className="py-3 px-4 font-semibold">Hạng</th>
                  <th className="py-3 px-4 font-semibold text-right">Điểm tích lũy</th>
                  <th className="py-3 px-4 font-semibold text-right">Tổng chi tiêu</th>
                  <th className="py-3 px-4 font-semibold text-right">Lần cuối ghé</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft text-sm">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-xs text-ink-subtle">
                      Chưa có khách hàng nào. Nhấn &ldquo;Thêm khách hàng&rdquo; để tạo hội viên mới.
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((c) => (
                    <tr key={c.id} onClick={() => setSelectedId(c.id)} className={`cursor-pointer ${c.id === selectedCustomer?.id ? 'bg-surface-tint' : 'hover:bg-surface-tint/50'}`}>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-roasted-coffee text-pure-white font-bold text-xs flex items-center justify-center shrink-0">{c.initials}</div>
                          <div><p className="font-semibold text-ink">{c.name}</p><p className="font-mono text-xs text-ink-subtle tabular-nums">{c.phone}</p></div>
                        </div>
                      </td>
                      <td className="py-3 px-4"><span className={`inline-flex px-2.5 py-0.5 rounded-lg text-xs font-semibold ${TIER_BADGE[c.tier]}`}>{TIER_LABEL[c.tier]}</span></td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-accent tabular-nums">{formatNumber(c.points)}</td>
                      <td className="py-3 px-4 text-right font-mono font-medium text-ink tabular-nums">{formatVND(c.totalSpent)}</td>
                      <td className="py-3 px-4 text-right text-xs text-ink-muted tabular-nums">{c.lastVisit}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {selectedCustomer && (
          <aside className="bg-surface rounded-2xl border border-line-soft p-5 shadow-sm flex flex-col gap-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-14 h-14 rounded-2xl bg-roasted-coffee text-pure-white font-headline font-bold text-lg flex items-center justify-center shrink-0">{selectedCustomer.initials}</div>
                <div className="min-w-0">
                  <h2 className="font-headline text-lg font-bold text-ink truncate">{selectedCustomer.name}</h2>
                  <div className="flex items-center gap-2 mt-1 flex-wrap"><span className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${TIER_BADGE[selectedCustomer.tier]}`}>{TIER_LABEL[selectedCustomer.tier]}</span><span className="font-mono text-xs text-ink-muted tabular-nums">{selectedCustomer.phone}</span></div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label={`Sửa ${selectedCustomer.name}`}
                  onClick={() => {
                    setEditingCustomer(selectedCustomer);
                    setEditName(selectedCustomer.name);
                    setEditPhone(selectedCustomer.phone);
                    setEditTier(selectedCustomer.tier);
                  }}
                  className="p-1.5 rounded-lg border border-line bg-canvas text-ink-muted hover:text-ink cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Xóa ${selectedCustomer.name}`}
                  onClick={() => setDeleteTarget(selectedCustomer)}
                  className="p-1.5 rounded-lg border border-error/25 bg-error-bg/60 text-error-fg hover:bg-error-bg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="rounded-xl bg-surface-tint border border-line-soft p-4 flex items-center justify-between">
              <div><p className="text-xs text-ink-muted">Điểm khả dụng</p><p className="font-headline text-2xl font-bold text-accent tabular-nums mt-0.5">{formatNumber(selectedCustomer.points)} điểm</p></div>
              <div className="text-right"><p className="text-xs text-ink-muted">Quy đổi</p><p className="font-mono text-sm font-bold text-sage-fg tabular-nums mt-0.5">≈ {formatVND(selectedCustomer.points * state.pointRedeemValue)}</p></div>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase text-ink-muted mb-2">Món yêu thích</h3>
              <div className="flex flex-wrap gap-2">{selectedCustomer.favorites.map((fav) => (<span key={fav} className="px-3 py-1 rounded-lg bg-surface-soft text-xs font-medium text-ink">{fav}</span>))}</div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => setVoucherModalOpen(true)} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-roasted-coffee py-2.5 text-xs font-semibold text-pure-white cursor-pointer"><Gift className="w-4 h-4" />Tặng Voucher</button>
              <button type="button" onClick={() => setPointsModalOpen(true)} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface py-2.5 text-xs font-semibold text-ink cursor-pointer"><SlidersHorizontal className="w-4 h-4 text-accent" />Điều chỉnh điểm</button>
            </div>
            <div className="border-t border-line-soft pt-4 flex flex-col gap-2.5 max-h-60 overflow-y-auto">
              {selectedCustomer.orders.map((ord) => (
                <div key={ord.id} className="rounded-xl border border-line-soft bg-canvas p-3">
                  <div className="flex justify-between text-xs text-ink-subtle"><span className="font-mono tabular-nums">{ord.dateTime}</span><span className="font-semibold text-sage-fg tabular-nums">+{ord.pointsEarned} điểm</span></div>
                  <p className="text-sm font-medium text-ink mt-0.5">{ord.summary}</p>
                  <p className="font-mono text-xs font-bold text-accent text-right tabular-nums">{formatVND(ord.total)}</p>
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>

      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft"><h2 className="font-headline text-lg font-bold text-ink">Thêm khách hàng mới</h2><button type="button" onClick={() => setAddOpen(false)} className="cursor-pointer"><X className="w-5 h-5" /></button></div>
            <form onSubmit={(e) => { e.preventDefault(); if (!newName.trim() || !newPhone.trim()) return; const c = addCustomer(newName, newPhone); setSelectedId(c.id); setNewName(''); setNewPhone(''); setAddOpen(false); }} className="p-5 flex flex-col gap-4">
              <input type="text" required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Họ và tên" className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink" />
              <input type="tel" required value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="Số điện thoại" className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink" />
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 rounded-xl border border-line text-sm cursor-pointer">Hủy</button><button type="submit" className="px-5 py-2 rounded-xl bg-sage-green text-sm font-semibold text-pure-white cursor-pointer">Lưu khách hàng</button></div>
            </form>
          </div>
        </div>
      )}

      {configOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft"><h2 className="font-headline text-lg font-bold text-ink">Cài đặt quy đổi điểm</h2><button type="button" onClick={() => setConfigOpen(false)} className="cursor-pointer"><X className="w-5 h-5" /></button></div>
            <form onSubmit={(e) => { e.preventDefault(); updatePointsConfig(Number(earnRate) || 2500, Number(redeemVal) || 100); setConfigOpen(false); }} className="p-5 flex flex-col gap-4">
              <input type="number" min={100} value={earnRate} onChange={(e) => setEarnRate(e.target.value)} className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink tabular-nums" />
              <input type="number" min={10} value={redeemVal} onChange={(e) => setRedeemVal(e.target.value)} className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink tabular-nums" />
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setConfigOpen(false)} className="px-4 py-2 rounded-xl border border-line text-sm cursor-pointer">Hủy</button><button type="submit" className="px-5 py-2 rounded-xl bg-sage-green text-sm font-semibold text-pure-white cursor-pointer">Lưu cài đặt</button></div>
            </form>
          </div>
        </div>
      )}

      {pointsModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft"><h2 className="font-headline text-lg font-bold text-ink">Điều chỉnh điểm</h2><button type="button" onClick={() => setPointsModalOpen(false)} className="cursor-pointer"><X className="w-5 h-5" /></button></div>
            <form onSubmit={(e) => { e.preventDefault(); adjustCustomerPoints(selectedCustomer.id, Number(pointsDelta) || 0, pointsReason); setPointsModalOpen(false); }} className="p-5 flex flex-col gap-4">
              <input type="number" required value={pointsDelta} onChange={(e) => setPointsDelta(e.target.value)} className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-sm font-bold text-ink tabular-nums" />
              <input type="text" value={pointsReason} onChange={(e) => setPointsReason(e.target.value)} className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink" />
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setPointsModalOpen(false)} className="px-4 py-2 rounded-xl border border-line text-sm cursor-pointer">Hủy</button><button type="submit" className="px-5 py-2 rounded-xl bg-sage-green text-sm font-semibold text-pure-white cursor-pointer">Áp dụng</button></div>
            </form>
          </div>
        </div>
      )}

      {voucherModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft"><h2 className="font-headline text-lg font-bold text-ink">Tặng Voucher</h2><button type="button" onClick={() => setVoucherModalOpen(false)} className="cursor-pointer"><X className="w-5 h-5" /></button></div>
            <form onSubmit={(e) => { e.preventDefault(); giftVoucherToCustomer(selectedCustomer.id, selectedVoucher); setVoucherModalOpen(false); }} className="p-5 flex flex-col gap-4">
              <select value={selectedVoucher} onChange={(e) => setSelectedVoucher(e.target.value)} className="rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm text-ink">
                {activeVoucherList.map((p) => (<option key={p.id} value={p.code}>{p.code} — {p.title}</option>))}
              </select>
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setVoucherModalOpen(false)} className="px-4 py-2 rounded-xl border border-line text-sm cursor-pointer">Hủy</button><button type="submit" className="px-5 py-2 rounded-xl bg-roasted-coffee text-sm font-semibold text-pure-white cursor-pointer">Gửi Voucher</button></div>
            </form>
          </div>
        </div>
      )}
      {editingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs" onClick={() => setEditingCustomer(null)}>
          <div className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <h2 className="font-headline text-lg font-bold text-ink">Chỉnh sửa khách hàng</h2>
              <button type="button" onClick={() => setEditingCustomer(null)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editName.trim() || !editPhone.trim()) return;
                updateCustomer(editingCustomer.id, { name: editName, phone: editPhone, tier: editTier });
                setEditingCustomer(null);
              }}
              className="p-5 flex flex-col gap-3.5"
            >
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Họ và tên</span>
                <input type="text" required value={editName} onChange={(e) => setEditName(e.target.value)} className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Số điện thoại</span>
                <input type="tel" required value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Hạng thành viên</span>
                <select value={editTier} onChange={(e) => setEditTier(e.target.value as MemberTier)} className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink">
                  <option value="silver">Hạng Bạc</option>
                  <option value="gold">Hạng Vàng</option>
                  <option value="vip">VIP Chill</option>
                </select>
              </label>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setEditingCustomer(null)} className="px-4 py-2 rounded-xl border border-line text-sm cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-sage-green text-sm font-semibold text-pure-white cursor-pointer">Lưu thay đổi</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Xóa khách hàng CRM"
        itemName={deleteTarget ? `${deleteTarget.name} (${deleteTarget.phone})` : ''}
        description="Lịch sử tích điểm của khách hàng này sẽ bị xóa khỏi danh sách hội viên."
        onConfirm={() => {
          if (deleteTarget) deleteCustomer(deleteTarget.id);
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};
