import { Clock, Copy, Gift, Pencil, Plus, Sparkles, Tag, Trash2, X } from 'lucide-react';
import React, { useMemo, useRef, useState } from 'react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { MobileSecondaryHeader } from '../components/MobileSecondaryHeader';
import { useApp } from '../store/AppContext';
import { PromoStatus, PromoType, Promotion } from '../types';
import { formatVND } from '../utils/format';
import { copyTextSafe } from '../utils/clipboard';

export const PromotionsScreen: React.FC = () => {
  const {
    state,
    togglePromotion,
    createPromotion,
    updatePromotion,
    deletePromotion,
    pushToast,
  } = useApp();

  const [statusTab, setStatusTab] = useState<PromoStatus>('active');
  const [typeFilter, setTypeFilter] = useState<'all' | PromoType>('all');
  const formNameRef = useRef<HTMLInputElement>(null);

  const [editingPromo, setEditingPromo] = useState<Promotion | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Promotion | null>(null);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<PromoType>('combo');
  const [promoStatus, setPromoStatus] = useState<PromoStatus>('active');
  const [code, setCode] = useState('');
  const [amount, setAmount] = useState('59000');
  const [limit, setLimit] = useState('100');
  const [schedule, setSchedule] = useState('14:00 - 17:00 • Hằng ngày');
  const [applyDineInTakeaway, setApplyDineInTakeaway] = useState(true);
  const [limitPerOrder, setLimitPerOrder] = useState(true);
  const [nonStackable, setNonStackable] = useState(true);

  const counts = useMemo(
    () => ({
      active: state.promotions.filter((p) => p.status === 'active').length,
      upcoming: state.promotions.filter((p) => p.status === 'upcoming').length,
      ended: state.promotions.filter((p) => p.status === 'ended').length,
    }),
    [state.promotions]
  );

  const filtered = useMemo(
    () =>
      state.promotions.filter(
        (p) => p.status === statusTab && (typeFilter === 'all' || p.type === typeFilter)
      ),
    [state.promotions, statusTab, typeFilter]
  );

  const resetForm = () => {
    setEditingPromo(null);
    setTitle('');
    setType('combo');
    setPromoStatus('active');
    setCode('');
    setAmount('59000');
    setLimit('100');
    setSchedule('14:00 - 17:00 • Hằng ngày');
    setApplyDineInTakeaway(true);
    setLimitPerOrder(true);
    setNonStackable(true);
  };

  const startEdit = (promo: Promotion) => {
    setEditingPromo(promo);
    setTitle(promo.title);
    setType(promo.type);
    setPromoStatus(promo.status);
    setCode(promo.code ?? '');
    setAmount(
      String(
        promo.type === 'combo'
          ? promo.comboPrice ?? 0
          : promo.discountValue ?? 0
      )
    );
    setLimit(String(promo.limitCount ?? ''));
    setSchedule(promo.schedule ?? '14:00 - 17:00 • Hằng ngày');
    setApplyDineInTakeaway(promo.applyDineInTakeaway ?? true);
    setLimitPerOrder(promo.limitPerOrder ?? true);
    setNonStackable(promo.nonStackable ?? true);
    formNameRef.current?.focus();
    formNameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleCopy = (promoCode: string) => {
    void copyTextSafe(promoCode).then((copied) => {
      if (copied) {
        pushToast(`Đã sao chép mã ưu đãi: ${promoCode}`, 'info');
      } else {
        pushToast(`Không thể sao chép tự động, vui lòng chép mã: ${promoCode}`, 'warning');
      }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const numericAmount = Math.max(0, Number(amount.replace(/\D/g, '')) || 0);
    const numericLimit = Math.max(0, Number(limit.replace(/\D/g, '')) || 0);
    const payload = {
      type,
      badge: type === 'combo' ? 'COMBO' : type === 'voucher' ? 'MÃ VOUCHER' : 'KHUNG GIỜ VÀNG',
      title: title.trim(),
      status: promoStatus,
      enabled: editingPromo ? editingPromo.enabled : true,
      code:
        type === 'voucher'
          ? code.trim().toUpperCase() || `CHILL${Math.floor(10 + Math.random() * 89)}`
          : undefined,
      discountValue: type === 'voucher' ? numericAmount : undefined,
      minOrder: type === 'voucher' ? Math.max(50000, numericAmount * 3) : undefined,
      comboPrice: type === 'combo' ? numericAmount : undefined,
      originalPrice: type === 'combo' ? Math.round(numericAmount * 1.25) : undefined,
      savingsPercent: type === 'combo' ? 20 : undefined,
      schedule: type === 'happy-hour' ? schedule.trim() || '14:00 - 17:00 • Hằng ngày' : undefined,
      limitCount: numericLimit > 0 ? numericLimit : undefined,
      applyDineInTakeaway,
      limitPerOrder,
      nonStackable,
    };

    if (editingPromo) {
      updatePromotion({ ...editingPromo, ...payload });
    } else {
      createPromotion(payload);
    }
    setStatusTab(promoStatus);
    setTypeFilter('all');
    resetForm();
  };

  return (
    <div className="flex-1 min-w-0 p-4 md:p-6 flex flex-col gap-5 overflow-y-auto">
      <MobileSecondaryHeader
        title="Khuyến mãi & Combo"
        subtitle={`${counts.active} ưu đãi đang chạy`}
      />
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-ink">
            Chương trình Khuyến mãi &amp; Combo
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Thêm, sửa, xóa mã voucher, combo tiết kiệm và khung giờ vàng đồng bộ ngay trên màn hình POS
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            formNameRef.current?.focus();
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-roasted-coffee px-4 py-2.5 text-sm font-semibold text-pure-white hover:bg-deep-espresso cursor-pointer shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tạo ưu đãi mới
        </button>
      </header>

      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-surface-soft gap-1 self-start overflow-x-auto">
          {[
            { id: 'active', label: `Đang chạy (${counts.active})` },
            { id: 'upcoming', label: `Sắp diễn ra (${counts.upcoming})` },
            { id: 'ended', label: `Đã kết thúc (${counts.ended})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusTab(tab.id as PromoStatus)}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer ${
                statusTab === tab.id ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 overflow-x-auto">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'voucher', label: 'Mã giảm giá' },
            { id: 'combo', label: 'Combo' },
            { id: 'happy-hour', label: 'Happy Hour' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setTypeFilter(pill.id as 'all' | PromoType)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border cursor-pointer ${
                typeFilter === pill.id
                  ? 'bg-roasted-coffee text-pure-white border-roasted-coffee'
                  : 'bg-surface text-ink-muted border-line-soft hover:text-ink'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.65fr_1fr] gap-5 items-start">
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.length === 0 ? (
            <div className="md:col-span-2 rounded-2xl bg-surface border border-line-soft p-10 text-center">
              <p className="text-sm font-semibold text-ink">Không có chương trình ưu đãi nào ở mục này</p>
              <p className="text-xs text-ink-muted mt-1">
                Dùng biểu mẫu bên cạnh để tạo Combo, Voucher hoặc Khung giờ vàng mới.
              </p>
            </div>
          ) : (
            filtered.map((promo) => {
              const pct = promo.limitCount ? Math.min(100, Math.round((promo.usedCount / promo.limitCount) * 100)) : 0;
              return (
                <article
                  key={promo.id}
                  className={`bg-surface rounded-2xl border p-5 shadow-sm flex flex-col gap-3.5 ${
                    editingPromo?.id === promo.id ? 'border-roasted-coffee ring-1 ring-roasted-coffee/40' : 'border-line-soft'
                  } ${promo.enabled ? '' : 'opacity-75'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                        promo.type === 'happy-hour'
                          ? 'bg-amber-bg text-amber-fg'
                          : promo.type === 'combo'
                            ? 'bg-sage-bg text-sage-fg'
                            : 'bg-surface-tint text-accent'
                      }`}
                    >
                      {promo.type === 'happy-hour' ? (
                        <Clock className="w-3 h-3" />
                      ) : promo.type === 'combo' ? (
                        <Sparkles className="w-3 h-3" />
                      ) : (
                        <Tag className="w-3 h-3" />
                      )}
                      {promo.badge}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Sửa ${promo.title}`}
                        onClick={() => startEdit(promo)}
                        className="p-1.5 rounded-lg border border-line bg-canvas text-ink-muted hover:text-ink cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Xóa ${promo.title}`}
                        onClick={() => setDeleteTarget(promo)}
                        className="p-1.5 rounded-lg border border-error/25 bg-error-bg/60 text-error-fg hover:bg-error-bg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={promo.enabled}
                        onClick={() => togglePromotion(promo.id)}
                        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                          promo.enabled ? 'bg-sage-green' : 'bg-line'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 rounded-full bg-pure-white shadow transform transition-transform ${
                            promo.enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-headline text-base font-bold text-ink leading-snug">{promo.title}</h3>
                  {promo.schedule && (
                    <p className="text-xs text-ink-muted inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-warm shrink-0" />
                      {promo.schedule}
                    </p>
                  )}
                  {promo.comboPrice !== undefined && (
                    <div className="flex items-baseline gap-2">
                      <span className="font-headline text-xl font-bold text-accent tabular-nums">
                        {formatVND(promo.comboPrice)}
                      </span>
                      {promo.originalPrice && (
                        <span className="text-xs line-through text-ink-subtle tabular-nums">
                          {formatVND(promo.originalPrice)}
                        </span>
                      )}
                      {promo.savingsPercent && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-sage-bg text-sage-fg tabular-nums">
                          -{promo.savingsPercent}%
                        </span>
                      )}
                    </div>
                  )}
                  {promo.code && (
                    <div className="flex items-center justify-between rounded-xl border border-dashed border-roasted-coffee/50 bg-surface-tint/60 px-3 py-2">
                      <span className="font-mono text-sm font-bold text-accent tracking-wider">{promo.code}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(promo.code!)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-roasted-coffee dark:text-amber-warm hover:underline cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Sao chép
                      </button>
                    </div>
                  )}
                  <div className="mt-auto pt-2 border-t border-line-soft">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-ink-muted">Đã sử dụng</span>
                      <span className="font-mono font-semibold text-ink tabular-nums">
                        {promo.limitCount ? `${promo.usedCount} / ${promo.limitCount} lượt` : `${promo.usedCount} lượt`}
                      </span>
                    </div>
                    {promo.limitCount && (
                      <div className="h-2 rounded-full bg-surface-soft overflow-hidden">
                        <div className="h-full rounded-full bg-roasted-coffee" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>

        <aside className="bg-surface rounded-2xl border border-line-soft p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-line-soft">
            <div className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-accent" />
              <h2 className="font-headline text-base font-bold text-ink">
                {editingPromo ? 'Chỉnh sửa ưu đãi' : 'Tạo Combo / Khuyến mãi nhanh'}
              </h2>
            </div>
            {editingPromo && (
              <button
                type="button"
                onClick={resetForm}
                aria-label="Hủy chỉnh sửa"
                className="p-1 rounded-lg text-ink-muted hover:bg-surface-soft cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-ink-muted">Tên chương trình *</span>
              <input
                ref={formNameRef}
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Tên chương trình..."
                className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink"
              />
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'combo', label: 'Combo' },
                { id: 'voucher', label: 'Mã giảm' },
                { id: 'happy-hour', label: 'Giờ vàng' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setType(opt.id as PromoType)}
                  className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    type === opt.id
                      ? 'bg-roasted-coffee text-pure-white border-roasted-coffee'
                      : 'bg-canvas text-ink-muted border-line'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-ink-muted">Trạng thái</span>
              <select
                value={promoStatus}
                onChange={(e) => setPromoStatus(e.target.value as PromoStatus)}
                className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
              >
                <option value="active">Đang chạy</option>
                <option value="upcoming">Sắp diễn ra</option>
                <option value="ended">Đã kết thúc</option>
              </select>
            </label>
            {type === 'voucher' && (
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Mã Voucher</span>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="VD: CHILL20"
                  className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-sm font-bold text-ink uppercase"
                />
              </label>
            )}
            {type === 'happy-hour' && (
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Khung giờ áp dụng</span>
                <input
                  type="text"
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  placeholder="14:00 - 17:00 • Hằng ngày"
                  className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink"
                />
              </label>
            )}
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">
                  {type === 'combo' ? 'Giá combo (đ)' : 'Mức giảm (đ)'}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                  placeholder="Giá / Mức giảm"
                  className="rounded-xl border border-line bg-canvas px-3 py-2.5 font-mono text-sm font-bold text-ink tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Giới hạn lượt</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={limit}
                  onChange={(e) => setLimit(e.target.value.replace(/\D/g, ''))}
                  placeholder="Để trống = ∞"
                  className="rounded-xl border border-line bg-canvas px-3 py-2.5 font-mono text-sm text-ink tabular-nums"
                />
              </label>
            </div>
            <div className="flex flex-col gap-2.5 pt-2 border-t border-line-soft">
              {[
                { label: 'Áp dụng tại quán & mang về', checked: applyDineInTakeaway, set: setApplyDineInTakeaway },
                { label: 'Giới hạn 1 mã / đơn hàng', checked: limitPerOrder, set: setLimitPerOrder },
                { label: 'Không cộng dồn ưu đãi khác', checked: nonStackable, set: setNonStackable },
              ].map((rule) => (
                <div key={rule.label} className="flex items-center justify-between text-xs text-ink">
                  <span>{rule.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.checked}
                    onClick={() => rule.set(!rule.checked)}
                    className={`relative inline-flex h-5 w-9 rounded-full border-2 border-transparent cursor-pointer ${
                      rule.checked ? 'bg-sage-green' : 'bg-line'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-pure-white shadow transform transition-transform ${
                        rule.checked ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-2">
              {editingPromo && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-3 rounded-xl border border-line bg-canvas text-xs font-semibold text-ink cursor-pointer"
                >
                  Hủy
                </button>
              )}
              <button
                type="submit"
                className="flex-1 rounded-xl bg-sage-green py-3 text-sm font-semibold text-pure-white hover:bg-sage-hover cursor-pointer shadow-sm"
              >
                {editingPromo ? 'Lưu thay đổi ưu đãi' : 'Lưu & Kích hoạt ưu đãi'}
              </button>
            </div>
          </form>
        </aside>
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Xóa chương trình khuyến mãi"
        itemName={deleteTarget?.title ?? ''}
        description="Ưu đãi này sẽ bị gỡ khỏi danh sách và không thể áp dụng khi thanh toán POS."
        onConfirm={() => {
          if (deleteTarget) {
            if (editingPromo?.id === deleteTarget.id) resetForm();
            deletePromotion(deleteTarget.id);
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};
