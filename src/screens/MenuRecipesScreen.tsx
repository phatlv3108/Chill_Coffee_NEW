import { CheckCircle2, Plus, Save, Search, Trash2, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { MobileSecondaryHeader } from '../components/MobileSecondaryHeader';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../store/AppContext';
import { DrinkSize, Product, ProductCategory, RecipeIngredient } from '../types';
import { formatVND, makeId } from '../utils/format';

const CATEGORY_TABS: { id: ProductCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'coffee', label: 'Cà phê' },
  { id: 'tea', label: 'Trà trái cây' },
  { id: 'blended', label: 'Đá xay' },
  { id: 'matcha', label: 'Matcha' },
  { id: 'pastry', label: 'Bánh ngọt' },
];

const CATEGORY_LABELS: Record<Exclude<ProductCategory, 'all'>, string> = {
  coffee: 'Cà phê',
  tea: 'Trà trái cây',
  blended: 'Đá xay',
  matcha: 'Matcha',
  pastry: 'Bánh ngọt',
};

function calcCogs(ingredients: RecipeIngredient[]): number {
  return Math.round(ingredients.reduce((sum, item) => sum + item.qty * item.costPerUnit, 0));
}

export const MenuRecipesScreen: React.FC = () => {
  const { state, toggleProductAvailability, saveProduct, addNewProduct, deleteProduct, pushToast } = useApp();
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(
    () => state.products.find((p) => p.id === 'p-bac-xiu-kem-trung')?.id ?? state.products[0]?.id ?? ''
  );
  const [activeSize, setActiveSize] = useState<DrinkSize>('M');
  const [draft, setDraft] = useState<Product | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<Exclude<ProductCategory, 'all'>>('coffee');
  const [newPrice, setNewPrice] = useState('45000');

  const [ingModalOpen, setIngModalOpen] = useState(false);
  const [ingName, setIngName] = useState('');
  const [ingQty, setIngQty] = useState('20');
  const [ingUnit, setIngUnit] = useState('ml');
  const [ingCost, setIngCost] = useState('100');
  const [ingInvId, setIngInvId] = useState('');

  const selectedProduct = useMemo(
    () => state.products.find((p) => p.id === selectedId) ?? state.products[0] ?? null,
    [state.products, selectedId]
  );

  useEffect(() => {
    if (selectedProduct) {
      setDraft(JSON.parse(JSON.stringify(selectedProduct)) as Product);
      setIsDirty(false);
    } else {
      setDraft(null);
      setIsDirty(false);
    }
  }, [selectedProduct?.id]);

  useEffect(() => {
    if (selectedProduct && draft && selectedProduct.id === draft.id && selectedProduct.available !== draft.available) {
      setDraft((prev) => (prev ? { ...prev, available: selectedProduct.available } : prev));
    }
  }, [selectedProduct?.available]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products.filter((p) => {
      const matchCat = categoryFilter === 'all' || p.category === categoryFilter;
      const matchQuery = !q || p.name.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [state.products, categoryFilter, search]);

  const currentIngredients = draft ? draft.recipeBySize[activeSize] ?? [] : [];
  const currentPrice = draft ? draft.sizePrices[activeSize] : 0;
  const currentCogs = calcCogs(currentIngredients);
  const currentProfit = currentPrice - currentCogs;
  const currentMargin = currentPrice > 0 ? Math.round((currentProfit / currentPrice) * 100) : 0;

  const updateDraftField = <K extends keyof Product>(key: K, value: Product[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
    setIsDirty(true);
  };

  const updateSizePrice = (size: DrinkSize, raw: string) => {
    const val = Math.max(0, Number(raw.replace(/\D/g, '')) || 0);
    setDraft((prev) => {
      if (!prev) return prev;
      const nextPrices = { ...prev.sizePrices, [size]: val };
      return { ...prev, sizePrices: nextPrices, displayPrice: size === 'M' ? val : prev.displayPrice, basePrice: size === 'S' ? val : prev.basePrice };
    });
    setIsDirty(true);
  };

  const updateIngredient = (ingId: string, field: keyof RecipeIngredient, value: string | number) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const nextList = prev.recipeBySize[activeSize].map((ing) => (ing.id === ingId ? { ...ing, [field]: value } : ing));
      return { ...prev, recipeBySize: { ...prev.recipeBySize, [activeSize]: nextList } };
    });
    setIsDirty(true);
  };

  const removeIngredient = (ingId: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, recipeBySize: { ...prev.recipeBySize, [activeSize]: prev.recipeBySize[activeSize].filter((ing) => ing.id !== ingId) } };
    });
    setIsDirty(true);
  };

  const handleSave = () => {
    if (!draft) return;
    if (!draft.name.trim()) {
      pushToast('Tên món không được để trống', 'error');
      return;
    }
    saveProduct({ ...draft, name: draft.name.trim() });
    setIsDirty(false);
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Math.max(1000, Number(newPrice.replace(/\D/g, '')) || 0);
    if (!newName.trim()) {
      pushToast('Vui lòng nhập tên món mới', 'warning');
      return;
    }
    const created = addNewProduct(newName, newCat, price);
    setSelectedId(created.id);
    setActiveSize('M');
    setNewName('');
    setNewPrice('45000');
    setAddModalOpen(false);
  };

  const handleAddIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingName.trim()) {
      pushToast('Vui lòng nhập tên nguyên liệu', 'warning');
      return;
    }
    const newIng: RecipeIngredient = {
      id: makeId('ing'),
      inventoryId: ingInvId || undefined,
      name: ingName.trim(),
      qty: Math.max(0.1, Number(ingQty) || 1),
      unit: ingUnit.trim() || 'ml',
      costPerUnit: Math.max(0, Number(ingCost) || 0),
    };
    setDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, recipeBySize: { ...prev.recipeBySize, [activeSize]: [...prev.recipeBySize[activeSize], newIng] } };
    });
    setIsDirty(true);
    setIngName('');
    setIngQty('20');
    setIngUnit('ml');
    setIngCost('100');
    setIngInvId('');
    setIngModalOpen(false);
  };

  return (
    <div className="flex-1 min-w-0 p-4 md:p-6 flex flex-col gap-5 overflow-y-auto">
      <MobileSecondaryHeader
        title="Thực đơn nhanh"
        subtitle={`${state.products.filter((p) => p.available).length}/${state.products.length} món đang bán`}
      />
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-ink">Thực đơn &amp; Công thức</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Quản lý món bán, giá theo size và định lượng giá vốn nguyên liệu (COGS)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-roasted-coffee px-4 py-2.5 text-sm font-semibold text-pure-white shadow-sm hover:bg-deep-espresso transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Thêm món mới
        </button>
      </header>

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative w-full lg:w-80 shrink-0">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm món theo tên..."
            className="w-full rounded-xl border border-line bg-surface pl-10 pr-4 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-roasted-coffee/30 focus:border-roasted-coffee"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                categoryFilter === tab.id
                  ? 'bg-roasted-coffee text-pure-white border-roasted-coffee'
                  : 'bg-surface text-ink-muted border-line-soft hover:bg-surface-tint hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[2fr_3fr] gap-5 items-start">
        <section className="bg-surface rounded-2xl border border-line-soft p-3.5 shadow-sm flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-1 pb-1 border-b border-line-soft">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Danh sách món ({filteredProducts.length})
            </span>
            <span className="text-xs text-ink-subtle">Trạng thái bán</span>
          </div>
          <div className="flex flex-col gap-2 max-h-[620px] overflow-y-auto pr-1">
            {filteredProducts.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-ink-subtle">
                Chưa có món nào trong thực đơn. Nhấn &ldquo;Thêm món mới&rdquo; để bắt đầu.
              </div>
            ) : (
            filteredProducts.map((product) => {
              const isSelected = product.id === draft?.id;
              const priceM = product.sizePrices.M;
              const cogsM = calcCogs(product.recipeBySize.M);
              const marginM = priceM > 0 ? Math.round(((priceM - cogsM) / priceM) * 100) : 0;
              return (
                <div
                  key={product.id}
                  onClick={() => {
                    setSelectedId(product.id);
                    setActiveSize('M');
                  }}
                  className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-2 border-roasted-coffee bg-surface-tint shadow-sm'
                      : 'border-line-soft bg-surface hover:bg-surface-tint/60'
                  }`}
                >
                  <SafeImage
                    src={product.image}
                    alt={product.name}
                    className="w-14 h-14 rounded-xl object-cover shrink-0 border border-line-soft"
                    fallbackLabel={product.name}
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-ink truncate">{product.name}</h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-sm font-bold text-accent tabular-nums">{formatVND(product.displayPrice)}</span>
                      {product.available ? (
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md tabular-nums ${marginM >= 60 ? 'bg-sage-bg text-sage-fg' : 'bg-amber-bg text-amber-fg'}`}>
                          Lãi gộp {marginM}%
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-error-bg text-error-fg">Hết món</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={product.available}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleProductAvailability(product.id);
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${product.available ? 'bg-sage-green' : 'bg-line'}`}
                  >
                    <span className={`inline-block h-5 w-5 rounded-full bg-pure-white shadow transform transition-transform ${product.available ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
              );
            })
            )}
          </div>
        </section>

        {draft ? (
          <section className="bg-surface rounded-2xl border border-line-soft p-5 shadow-sm flex flex-col gap-5">
            <div className="flex flex-col sm:flex-row sm:items-start gap-4 pb-4 border-b border-line-soft">
              <SafeImage src={draft.image} alt={draft.name} className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-line-soft" fallbackLabel={draft.name} />
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-ink-muted">Tên món</span>
                  <input type="text" value={draft.name} onChange={(e) => updateDraftField('name', e.target.value)} className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-semibold text-ink focus:outline-none focus:border-roasted-coffee" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-ink-muted">Danh mục</span>
                  <select value={draft.category} onChange={(e) => updateDraftField('category', e.target.value as Exclude<ProductCategory, 'all'>)} className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-medium text-ink focus:outline-none focus:border-roasted-coffee">
                    {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="inline-flex p-1 rounded-xl bg-surface-soft gap-1 self-start">
                {(['S', 'M', 'L'] as DrinkSize[]).map((size) => (
                  <button key={size} type="button" onClick={() => setActiveSize(size)} className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${activeSize === size ? 'bg-roasted-coffee text-pure-white shadow-sm' : 'text-ink-muted hover:text-ink'}`}>
                    Size {size}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2">
                <span className="text-xs font-medium text-ink-muted whitespace-nowrap">Giá bán Size {activeSize}:</span>
                <input type="text" inputMode="numeric" value={currentPrice} onChange={(e) => updateSizePrice(activeSize, e.target.value)} className="w-28 rounded-xl border border-line bg-canvas px-3 py-1.5 text-right font-mono text-sm font-bold text-ink tabular-nums focus:outline-none focus:border-roasted-coffee" />
                <span className="text-xs font-semibold text-ink-muted">đ</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-surface-tint border border-line-soft p-3.5">
                <p className="text-xs font-medium text-ink-muted">Giá bán niêm yết</p>
                <p className="font-headline text-xl font-bold text-ink mt-1 tabular-nums">{formatVND(currentPrice)}</p>
              </div>
              <div className="rounded-xl bg-amber-bg border border-amber-warm/25 p-3.5">
                <p className="text-xs font-medium text-amber-fg">Giá vốn định lượng (COGS)</p>
                <p className="font-headline text-xl font-bold text-amber-fg mt-1 tabular-nums">{formatVND(currentCogs)}</p>
              </div>
              <div className="rounded-xl bg-sage-bg border border-sage-green/25 p-3.5">
                <p className="text-xs font-medium text-sage-fg">Lợi nhuận gộp</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="font-headline text-xl font-bold text-sage-fg tabular-nums">{formatVND(currentProfit)}</span>
                  <span className="text-xs font-bold text-sage-fg tabular-nums">({currentMargin}%)</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-ink">Định lượng nguyên liệu — Size {activeSize}</h2>
                <button type="button" onClick={() => setIngModalOpen(true)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline cursor-pointer">
                  <Plus className="w-3.5 h-3.5" />
                  Thêm nguyên liệu định lượng
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-line-soft">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-surface-soft/70 text-[11px] uppercase tracking-wider text-ink-muted">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Nguyên liệu</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Định lượng</th>
                      <th className="py-2.5 px-3 font-semibold">Đơn vị</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Đơn giá</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Thành tiền</th>
                      <th className="py-2.5 px-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-soft text-sm">
                    {currentIngredients.map((ing) => (
                      <tr key={ing.id} className="hover:bg-surface-tint/40">
                        <td className="py-2.5 px-3 font-medium text-ink">{ing.name}</td>
                        <td className="py-2.5 px-3 text-right">
                          <input type="number" min={0} step={1} value={ing.qty} onChange={(e) => updateIngredient(ing.id, 'qty', Math.max(0, Number(e.target.value) || 0))} className="w-16 rounded-lg border border-line bg-canvas px-2 py-1 text-right font-mono text-sm text-ink tabular-nums focus:outline-none focus:border-roasted-coffee" />
                        </td>
                        <td className="py-2.5 px-3 text-ink-muted text-xs font-medium">{ing.unit}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-ink-muted tabular-nums">{formatVND(ing.costPerUnit)}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-ink tabular-nums">{formatVND(ing.qty * ing.costPerUnit)}</td>
                        <td className="py-2.5 px-2 text-center">
                          <button type="button" onClick={() => removeIngredient(ing.id)} className="p-1.5 rounded-lg text-ink-subtle hover:text-error-fg hover:bg-error-bg cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-line-soft">
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                {isDirty ? (
                  <span className="font-medium text-amber-fg">Có thay đổi chưa lưu cho {draft.name}</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-sage-fg font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    Đã đồng bộ công thức với POS &amp; Kho
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(draft)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-error-bg border border-error/25 px-4 py-2.5 text-sm font-semibold text-error-fg hover:bg-error/15 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Xóa món
                </button>
                <button type="button" onClick={handleSave} className="inline-flex items-center justify-center gap-2 rounded-xl bg-sage-green px-5 py-2.5 text-sm font-semibold text-pure-white hover:bg-sage-hover transition-colors cursor-pointer shadow-sm">
                  <Save className="w-4 h-4" />
                  Lưu công thức
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="bg-surface rounded-2xl border border-line-soft p-10 shadow-sm flex flex-col items-center justify-center text-center gap-3">
            <p className="font-headline text-base font-bold text-ink">Chưa có món nào được chọn</p>
            <p className="text-xs text-ink-muted max-w-xs">
              Thêm món mới vào thực đơn để thiết lập giá theo size và định lượng giá vốn nguyên liệu.
            </p>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-roasted-coffee px-4 py-2 text-xs font-semibold text-pure-white hover:bg-deep-espresso cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm món mới
            </button>
          </section>
        )}
      </div>

      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <h2 className="font-headline text-lg font-bold text-ink">Thêm món mới vào thực đơn</h2>
              <button type="button" onClick={() => setAddModalOpen(false)} className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-soft cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAddProduct} className="p-5 flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Tên món</span>
                <input type="text" required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="VD: Cold Brew Cam Vàng" className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-roasted-coffee" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Danh mục</span>
                  <select value={newCat} onChange={(e) => setNewCat(e.target.value as Exclude<ProductCategory, 'all'>)} className="rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm text-ink">
                    {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>{label}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Giá bán Size M (đ)</span>
                  <input type="text" inputMode="numeric" value={newPrice} onChange={(e) => setNewPrice(e.target.value.replace(/\D/g, ''))} className="rounded-xl border border-line bg-canvas px-3 py-2.5 font-mono text-sm text-ink tabular-nums" />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAddModalOpen(false)} className="px-4 py-2 rounded-xl border border-line text-sm font-medium text-ink-muted cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-sage-green text-sm font-semibold text-pure-white hover:bg-sage-hover cursor-pointer">Tạo món</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {ingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <h2 className="font-headline text-lg font-bold text-ink">Thêm nguyên liệu — Size {activeSize}</h2>
              <button type="button" onClick={() => setIngModalOpen(false)} className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-soft cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAddIngredient} className="p-5 flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Liên kết kho (tùy chọn)</span>
                <select value={ingInvId} onChange={(e) => {
                  const id = e.target.value;
                  setIngInvId(id);
                  const inv = state.inventory.find((i) => i.id === id);
                  if (inv) {
                    setIngName(inv.name);
                    setIngUnit(inv.unit === 'kg' ? 'g' : inv.unit === 'hộp' ? 'ml' : inv.unit);
                    setIngCost(inv.unit === 'kg' || inv.unit === 'hộp' ? String(Math.round(inv.avgCost / 1000)) : String(inv.avgCost));
                  }
                }} className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink">
                  <option value="">-- Nhập thủ công --</option>
                  {state.inventory.map((i) => (
                    <option key={i.id} value={i.id}>{i.code} — {i.name}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Tên nguyên liệu</span>
                <input type="text" required value={ingName} onChange={(e) => setIngName(e.target.value)} className="rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink" />
              </label>
              <div className="grid grid-cols-3 gap-3">
                <input type="number" min={0.1} step={0.5} value={ingQty} onChange={(e) => setIngQty(e.target.value)} placeholder="SL" className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm text-ink tabular-nums" />
                <input type="text" value={ingUnit} onChange={(e) => setIngUnit(e.target.value)} placeholder="ml/g" className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink" />
                <input type="number" min={0} value={ingCost} onChange={(e) => setIngCost(e.target.value)} placeholder="Giá/đv" className="rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-sm text-ink tabular-nums" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIngModalOpen(false)} className="px-4 py-2 rounded-xl border border-line text-sm font-medium text-ink-muted cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-sage-green text-sm font-semibold text-pure-white hover:bg-sage-hover cursor-pointer">Thêm vào công thức</button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Xóa món khỏi thực đơn"
        itemName={deleteTarget?.name ?? ''}
        description="Món này sẽ không còn hiển thị trên màn hình bán hàng POS."
        onConfirm={() => {
          if (deleteTarget) {
            deleteProduct(deleteTarget.id);
            if (selectedId === deleteTarget.id) setSelectedId('');
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};
