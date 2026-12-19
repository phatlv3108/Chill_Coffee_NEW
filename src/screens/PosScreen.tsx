import {
  ArrowRight,
  ChefHat,
  Minus,
  Moon,
  Plus,
  Search,
  ShoppingBag,
  Sun,
  Tag,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../store/AppContext';
import { CartItem, OrderType, ProductCategory } from '../types';
import { formatVND } from '../utils/format';

const CATEGORY_PILLS: { id: ProductCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'coffee', label: 'Cà phê' },
  { id: 'tea', label: 'Trà trái cây' },
  { id: 'blended', label: 'Đá xay' },
  { id: 'matcha', label: 'Matcha' },
  { id: 'pastry', label: 'Bánh ngọt' },
];

export const PosScreen: React.FC = () => {
  const {
    state,
    currentUser,
    isDark,
    toggleTheme,
    orderType,
    setOrderType,
    activeTableId,
    setActiveTableId,
    activeCart,
    activeOrderNumber,
    selectedCustomerId,
    setSelectedCustomerId,
    appliedPromoCode,
    setAppliedPromoCode,
    openCustomize,
    openCheckout,
    updateCartQty,
    removeCartItem,
    clearCart,
    sendOrderToKitchen,
    requestVoidWithPin,
    setActiveScreen,
  } = useApp();

  const [category, setCategory] = useState<ProductCategory>('all');
  const [search, setSearch] = useState('');
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products.filter((p) => {
      const matchCat = category === 'all' || p.category === category;
      const matchQ = !q || p.name.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [state.products, category, search]);

  const subtotal = useMemo(
    () => activeCart.reduce((s, item) => s + item.unitPrice * item.qty, 0),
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
  const totalItemCount = useMemo(
    () => activeCart.reduce((s, item) => s + item.qty, 0),
    [activeCart]
  );
  const activeTable = state.tables.find((t) => t.id === activeTableId);
  const isKitchenSentOrder = Boolean(
    orderType === 'dine-in' &&
      activeTable?.orderNumber &&
      state.kdsTickets.some((t) => t.orderNumber === activeTable.orderNumber)
  );

  const handleRemoveItem = (item: CartItem) => {
    if (isKitchenSentOrder) {
      requestVoidWithPin({
        actionTitle: 'Hủy món đã gửi bếp',
        detailText: `${item.qty}x ${item.name} (${item.size})`,
        orderNumber: activeOrderNumber,
        amount: item.unitPrice * item.qty,
        staffName: currentUser?.name ?? state.shift.cashierName,
        onApproved: () => {
          removeCartItem(item.id);
        },
      });
    } else {
      removeCartItem(item.id);
    }
  };

  return (
    <div className="flex-1 min-w-0 flex flex-col xl:flex-row min-h-screen xl:h-screen xl:overflow-hidden">
      {/* Left: Catalog */}
      <section className="flex-1 min-w-0 flex flex-col p-4 md:p-5 gap-3.5 md:gap-4 pb-36 xl:pb-5 xl:overflow-y-auto">
        {/* Top bar */}
        <header className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="font-headline text-xl md:text-2xl font-bold text-ink leading-tight">
                {orderType === 'dine-in' ? `Gọi món • ${activeTable?.name ?? 'Bàn 04'}` : orderType === 'takeaway' ? 'Gọi món • Mang về' : 'Gọi món • Giao hàng'}
              </h1>
              <p className="text-xs text-ink-muted mt-0.5">
                {state.shift.name} • Thu ngân: {currentUser?.name ?? state.shift.cashierName}
              </p>
            </div>
            <div className="flex items-center gap-1.5 lg:hidden">
              <button
                type="button"
                onClick={() => setActiveScreen('tables')}
                className="h-9 px-3 rounded-xl bg-surface border border-line text-xs font-semibold text-ink cursor-pointer"
              >
                Đổi bàn
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
                className="w-9 h-9 rounded-xl bg-surface border border-line flex items-center justify-center text-ink-muted cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4 text-amber-warm" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Tìm món nhanh"
              placeholder="Tìm món nhanh (VD: cà phê muối, trà đào)..."
              className="w-full rounded-xl border border-line bg-surface pl-10 pr-4 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-roasted-coffee/25 focus:border-roasted-coffee"
            />
          </div>
        </header>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORY_PILLS.map((pill) => {
            const active = category === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setCategory(pill.id)}
                className={`px-3.5 md:px-4 py-2 rounded-full md:rounded-xl text-xs md:text-sm font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                  active
                    ? 'bg-roasted-coffee text-pure-white border-roasted-coffee shadow-sm'
                    : 'bg-surface text-ink-muted border-line-soft hover:bg-surface-tint hover:text-ink'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* Mobile Compact Single-Column Product List (< md) matching Gọi món (Mobile) */}
        <div className="flex flex-col gap-2.5 md:hidden">
          {filteredProducts.map((prod) => {
            const inCartItems = activeCart.filter((c) => c.productId === prod.id);
            const inCartQty = inCartItems.reduce((s, c) => s + c.qty, 0);
            const firstCartItem = inCartItems[0];
            return (
              <div
                key={prod.id}
                className={`rounded-2xl bg-surface border border-line-soft p-2.5 flex items-center gap-3 shadow-xs ${
                  !prod.available ? 'opacity-60' : ''
                }`}
              >
                <button
                  type="button"
                  disabled={!prod.available}
                  onClick={() => openCustomize(prod)}
                  className="w-[68px] h-[68px] rounded-xl overflow-hidden bg-surface-soft shrink-0 relative cursor-pointer disabled:cursor-not-allowed"
                >
                  <SafeImage
                    src={prod.image}
                    alt={prod.name}
                    className="w-full h-full object-cover"
                    fallbackLabel={prod.name}
                  />
                </button>
                <button
                  type="button"
                  disabled={!prod.available}
                  onClick={() => openCustomize(prod)}
                  className="flex-1 min-w-0 text-left cursor-pointer disabled:cursor-not-allowed"
                >
                  <h3 className="text-sm font-bold text-ink truncate">{prod.name}</h3>
                  <p className="font-mono text-sm font-bold text-accent tabular-nums mt-0.5">
                    {formatVND(prod.displayPrice)}
                  </p>
                  {!prod.available && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-error-bg text-error-fg text-[10px] font-bold">
                      Hết món
                    </span>
                  )}
                </button>

                {prod.available && (
                  inCartQty > 0 && firstCartItem ? (
                    <div className="inline-flex items-center gap-1.5 bg-surface-soft rounded-xl p-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          firstCartItem.qty === 1
                            ? handleRemoveItem(firstCartItem)
                            : updateCartQty(firstCartItem.id, -1)
                        }
                        aria-label={`Giảm ${prod.name}`}
                        className="w-7 h-7 rounded-lg bg-surface text-ink flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono text-xs font-bold text-ink w-5 text-center tabular-nums">
                        {inCartQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => openCustomize(prod)}
                        aria-label={`Thêm ${prod.name}`}
                        className="w-7 h-7 rounded-lg bg-roasted-coffee text-pure-white flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openCustomize(prod)}
                      aria-label={`Chọn ${prod.name}`}
                      className="w-9 h-9 rounded-xl bg-roasted-coffee text-pure-white flex items-center justify-center shrink-0 cursor-pointer shadow-xs"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  )
                )}
              </div>
            );
          })}
        </div>

        {/* Desktop & Tablet Product Grid (md+) */}
        <div className="hidden md:grid md:grid-cols-3 2xl:grid-cols-4 gap-3.5 pb-4">
          {filteredProducts.map((prod) => (
            <button
              key={prod.id}
              type="button"
              disabled={!prod.available}
              onClick={() => openCustomize(prod)}
              className={`group text-left bg-surface rounded-2xl border border-line-soft overflow-hidden shadow-sm transition-all flex flex-col ${
                prod.available
                  ? 'hover:border-roasted-coffee/50 hover:shadow-md cursor-pointer active:scale-[0.98]'
                  : 'opacity-55 cursor-not-allowed'
              }`}
            >
              <div className="relative aspect-square w-full overflow-hidden bg-surface-soft">
                <SafeImage
                  src={prod.image}
                  alt={prod.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  fallbackLabel={prod.name}
                />
                {!prod.available && (
                  <div className="absolute inset-0 bg-deep-espresso/55 flex items-center justify-center">
                    <span className="px-3 py-1 rounded-lg bg-error text-pure-white text-xs font-bold">
                      Hết món
                    </span>
                  </div>
                )}
              </div>
              <div className="p-3 flex flex-col gap-1 flex-1">
                <h3 className="text-sm font-bold text-ink leading-snug line-clamp-2">
                  {prod.name}
                </h3>
                <div className="mt-auto pt-1 flex items-center justify-between">
                  <span className="font-headline text-base font-bold text-accent tabular-nums">
                    {formatVND(prod.displayPrice)}
                  </span>
                  {prod.available && (
                    <span className="w-7 h-7 rounded-lg bg-surface-tint text-roasted-coffee dark:text-amber-warm flex items-center justify-center group-hover:bg-roasted-coffee group-hover:text-pure-white transition-colors">
                      <Plus className="w-4 h-4" />
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Mobile Floating Sage Cart Bar (< xl) */}
      {totalItemCount > 0 && (
        <div className="xl:hidden fixed bottom-[72px] inset-x-3 z-25">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="w-full max-w-lg mx-auto h-13 px-4 rounded-2xl bg-sage-green hover:bg-sage-hover text-pure-white shadow-xl flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded-lg bg-pure-white/20 font-mono text-xs font-bold tabular-nums">
                {totalItemCount} món
              </span>
              <span className="text-sm font-bold">Xem đơn hàng</span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums">
              <span>{formatVND(total)}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* Right: Cart Panel (Drawer modal on < xl when opened, fixed side panel on xl+) */}
      <aside
        className={`${
          mobileCartOpen
            ? 'fixed inset-0 z-40 bg-surface flex flex-col'
            : 'hidden xl:flex'
        } xl:static xl:w-[390px] 2xl:w-[420px] shrink-0 bg-surface xl:border-l border-line-soft flex-col shadow-lg xl:shadow-none`}
      >
        {/* Cart header */}
        <div className="p-4 border-b border-line-soft flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-accent" />
              <h2 className="font-headline text-base font-bold text-ink tabular-nums">
                Đơn {activeOrderNumber}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearCart}
                disabled={activeCart.length === 0}
                className="inline-flex items-center gap-1 text-xs font-semibold text-error-fg hover:underline disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Xóa đơn
              </button>
              {mobileCartOpen && (
                <button
                  type="button"
                  onClick={() => setMobileCartOpen(false)}
                  aria-label="Đóng giỏ hàng"
                  className="xl:hidden w-8 h-8 rounded-xl bg-surface-soft flex items-center justify-center text-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Order type switch */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-surface-soft">
            {(
              [
                { id: 'dine-in', label: 'Tại quán' },
                { id: 'takeaway', label: 'Mang về' },
                { id: 'delivery', label: 'Giao hàng' },
              ] as { id: OrderType; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOrderType(opt.id)}
                className={`py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  orderType === opt.id
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Table & Customer pickers */}
          <div className="grid grid-cols-2 gap-2">
            {orderType === 'dine-in' ? (
              <select
                value={activeTableId}
                onChange={(e) => setActiveTableId(e.target.value)}
                className="rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-roasted-coffee"
              >
                {state.tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} {t.items.length > 0 ? `(${t.items.length} món)` : '(Trống)'}
                  </option>
                ))}
              </select>
            ) : (
              <button
                type="button"
                onClick={() => setActiveScreen('tables')}
                className="rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
              >
                Xem sơ đồ bàn
              </button>
            )}

            <div className="relative flex items-center">
              <UserPlus className="w-3.5 h-3.5 text-ink-subtle absolute left-2.5 pointer-events-none" />
              <select
                value={selectedCustomerId ?? ''}
                onChange={(e) => setSelectedCustomerId(e.target.value || null)}
                className="w-full rounded-xl border border-line bg-canvas pl-8 pr-2 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-roasted-coffee"
              >
                <option value="">Khách lẻ</option>
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5 min-h-[200px]">
          {activeCart.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-ink-subtle gap-2">
              <ShoppingBag className="w-10 h-10 opacity-35" />
              <p className="text-sm font-medium">Chưa có món nào trong giỏ</p>
              <p className="text-xs">Chọn đồ uống bên trái để thêm vào đơn {activeTable?.name && orderType === 'dine-in' ? activeTable.name : ''}</p>
            </div>
          ) : (
            activeCart.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-line-soft bg-canvas p-3 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-ink leading-snug">
                      {item.name} <span className="text-xs font-semibold text-ink-muted">({item.size})</span>
                    </h4>
                    <p className="text-[11px] text-ink-subtle mt-0.5 leading-snug">
                      {[item.sugar && `${item.sugar} đường`, item.ice, ...item.toppings.map((t) => `+${t.name}`)]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                    {item.note && (
                      <p className="text-[11px] font-medium text-amber-fg mt-0.5">
                        Ghi chú: {item.note}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item)}
                    className="p-1 text-ink-subtle hover:text-error-fg cursor-pointer"
                    aria-label={isKitchenSentOrder ? `Hủy món ${item.name} (cần mã PIN)` : `Xóa ${item.name}`}
                    title={isKitchenSentOrder ? 'Hủy món đã gửi bếp (Cần mã PIN Quản lý)' : 'Xóa món'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5 bg-surface rounded-lg border border-line-soft p-0.5">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, -1)}
                      className="w-6 h-6 rounded-md flex items-center justify-center text-ink hover:bg-surface-soft cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono text-xs font-bold text-ink w-6 text-center tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, 1)}
                      className="w-6 h-6 rounded-md flex items-center justify-center text-ink hover:bg-surface-soft cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="font-mono text-sm font-bold text-accent tabular-nums">
                    {formatVND(item.unitPrice * item.qty)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cart Footer */}
        <div className="p-4 border-t border-line-soft bg-surface flex flex-col gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2">
            <Tag className="w-4 h-4 text-accent shrink-0" />
            <select
              value={appliedPromoCode ?? ''}
              onChange={(e) => setAppliedPromoCode(e.target.value || null)}
              className="flex-1 bg-transparent text-xs font-semibold text-ink focus:outline-none"
            >
              <option value="">Chọn mã khuyến mãi</option>
              {state.promotions
                .filter((p) => p.code && p.enabled)
                .map((p) => (
                  <option key={p.id} value={p.code}>
                    {p.code} (-{formatVND(p.discountValue ?? 0)})
                  </option>
                ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5 text-sm">
            <div className="flex justify-between text-ink-muted">
              <span>Tạm tính</span>
              <span className="font-mono tabular-nums">{formatVND(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sage-fg">
                <span>Giảm giá ({activePromo?.code})</span>
                <span className="font-mono font-semibold tabular-nums">-{formatVND(discount)}</span>
              </div>
            )}
            <div className="flex justify-between items-baseline pt-1 border-t border-line-soft">
              <span className="font-bold text-ink">Tổng cộng</span>
              <span className="font-headline text-2xl font-bold text-accent tabular-nums">
                {formatVND(total)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={sendOrderToKitchen}
              disabled={activeCart.length === 0}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-roasted-coffee bg-surface-tint py-3 text-sm font-bold text-roasted-coffee dark:text-amber-warm hover:bg-coffee-soft dark:hover:bg-kds-surface disabled:opacity-45 cursor-pointer transition-colors"
            >
              <ChefHat className="w-4 h-4" />
              Báo bếp
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileCartOpen(false);
                openCheckout();
              }}
              disabled={activeCart.length === 0}
              className="rounded-xl bg-sage-green py-3 text-sm font-bold text-pure-white hover:bg-sage-hover disabled:opacity-45 cursor-pointer transition-colors shadow-sm"
            >
              Thanh toán
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
