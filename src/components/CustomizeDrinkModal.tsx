import { Minus, Plus, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ICE_LEVELS, SUGAR_LEVELS, TOPPINGS } from '../data/seedData';
import { useApp } from '../store/AppContext';
import { DrinkSize, ToppingOption } from '../types';
import { formatVND } from '../utils/format';
import { SafeImage } from './SafeImage';

export const CustomizeDrinkModal: React.FC = () => {
  const { customizeProduct, closeCustomize, addToCart } = useApp();

  const [size, setSize] = useState<DrinkSize>('M');
  const [sugar, setSugar] = useState<string>('50%');
  const [ice, setIce] = useState<string>('Ít đá');
  const [selectedToppings, setSelectedToppings] = useState<ToppingOption[]>([]);
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (customizeProduct) {
      setSize('M');
      setSugar('50%');
      setIce('Ít đá');
      setSelectedToppings([]);
      setNote('');
      setQty(1);
    }
  }, [customizeProduct]);

  if (!customizeProduct) return null;

  const toggleTopping = (t: ToppingOption) => {
    setSelectedToppings((prev) =>
      prev.some((x) => x.id === t.id) ? prev.filter((x) => x.id !== t.id) : [...prev, t]
    );
  };

  const basePrice = customizeProduct.sizePrices[size];
  const toppingsTotal = selectedToppings.reduce((s, t) => s + t.price, 0);
  const unitPrice = basePrice + toppingsTotal;
  const lineTotal = unitPrice * qty;

  const handleConfirm = () => {
    addToCart({
      productId: customizeProduct.id,
      name: customizeProduct.name,
      size,
      sugar: customizeProduct.isDrink ? sugar : '',
      ice: customizeProduct.isDrink ? ice : '',
      toppings: customizeProduct.isDrink ? selectedToppings : [],
      note: note.trim(),
      unitPrice,
      qty,
    });
    closeCustomize();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Tùy chỉnh ${customizeProduct.name}`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-xs"
    >
      <div className="w-full sm:max-w-2xl max-h-[92vh] rounded-t-3xl sm:rounded-3xl bg-surface border border-line-soft shadow-2xl flex flex-col overflow-hidden">
        {/* Mobile Bottom-Sheet Drag Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-surface-tint/40">
          <span className="w-10 h-1.5 rounded-full bg-coffee-border" />
        </div>
        {/* Header */}
        <div className="flex items-start gap-4 p-4 sm:p-5 border-b border-line-soft bg-surface-tint/40">
          <SafeImage
            src={customizeProduct.image}
            alt={customizeProduct.name}
            className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-line-soft"
            fallbackLabel={customizeProduct.name}
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              Tùy chỉnh món
            </p>
            <h2 className="font-headline text-xl font-bold text-ink mt-0.5 truncate">
              {customizeProduct.name}
            </h2>
            <p className="font-mono text-sm font-bold text-ink-muted tabular-nums mt-1">
              Giá gốc Size M: {formatVND(customizeProduct.sizePrices.M)}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCustomize}
            className="p-2 rounded-xl text-ink-muted hover:bg-surface-soft cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
          {/* Size */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2.5">
              Chọn kích cỡ (Size)
            </h3>
            <div className="grid grid-cols-3 gap-2.5">
              {(['S', 'M', 'L'] as DrinkSize[]).map((s) => {
                const active = size === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={`rounded-xl border px-3 py-3 text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-roasted-coffee text-pure-white border-roasted-coffee shadow-sm'
                        : 'bg-canvas text-ink border-line hover:bg-surface-tint'
                    }`}
                  >
                    <div className="text-sm font-bold">Size {s}</div>
                    <div
                      className={`font-mono text-xs mt-0.5 tabular-nums ${
                        active ? 'text-warm-cream/90' : 'text-ink-muted'
                      }`}
                    >
                      {formatVND(customizeProduct.sizePrices[s])}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {customizeProduct.isDrink && (
            <>
              {/* Sugar */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2.5">
                  Lượng đường
                </h3>
                <div className="grid grid-cols-5 gap-2">
                  {SUGAR_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSugar(lvl)}
                      className={`py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        sugar === lvl
                          ? 'bg-roasted-coffee text-pure-white border-roasted-coffee'
                          : 'bg-canvas text-ink-muted border-line hover:text-ink'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ice */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2.5">
                  Lượng đá
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ICE_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setIce(lvl)}
                      className={`py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        ice === lvl
                          ? 'bg-roasted-coffee text-pure-white border-roasted-coffee'
                          : 'bg-canvas text-ink-muted border-line hover:text-ink'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toppings */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2.5">
                  Topping thêm
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TOPPINGS.map((t) => {
                    const checked = selectedToppings.some((x) => x.id === t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleTopping(t)}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm transition-colors cursor-pointer ${
                          checked
                            ? 'bg-surface-tint border-roasted-coffee text-ink font-semibold'
                            : 'bg-canvas border-line-soft text-ink hover:bg-surface-tint/50'
                        }`}
                      >
                        <span>{t.name}</span>
                        <span className="font-mono text-xs font-bold text-accent tabular-nums">
                          +{formatVND(t.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Note */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Ghi chú pha chế
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Không lấy ống hút, pha đậm trà..."
              className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-roasted-coffee"
            />
          </label>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-line-soft bg-surface flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div className="inline-flex items-center gap-3 bg-surface-soft rounded-xl p-1 self-start">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="w-9 h-9 rounded-lg bg-surface text-ink flex items-center justify-center hover:bg-surface-tint cursor-pointer"
              aria-label="Giảm số lượng"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="font-mono text-base font-bold text-ink w-7 text-center tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(99, q + 1))}
              className="w-9 h-9 rounded-lg bg-surface text-ink flex items-center justify-center hover:bg-surface-tint cursor-pointer"
              aria-label="Tăng số lượng"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 sm:flex-none rounded-xl bg-sage-green px-6 py-3 text-sm font-bold text-pure-white hover:bg-sage-hover transition-colors cursor-pointer shadow-sm tabular-nums"
          >
            Thêm vào đơn • {formatVND(lineTotal)}
          </button>
        </div>
      </div>
    </div>
  );
};
