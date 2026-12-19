import { Check, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useApp } from '../store/AppContext';
import { InventoryCategoryOption } from '../types';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface CategoryManagerModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (cat: InventoryCategoryOption) => void;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  open,
  onClose,
  onCreated,
}) => {
  const {
    state,
    addInventoryCategory,
    updateInventoryCategory,
    deleteInventoryCategory,
  } = useApp();

  const [newLabel, setNewLabel] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<InventoryCategoryOption | null>(null);

  const usageByCat = useMemo(() => {
    const map: Record<string, { inv: number; st: number }> = {};
    for (const c of state.inventoryCategories) {
      map[c.id] = { inv: 0, st: 0 };
    }
    for (const item of state.inventory) {
      if (!map[item.category]) map[item.category] = { inv: 0, st: 0 };
      map[item.category].inv += 1;
    }
    for (const item of state.stocktakeItems) {
      if (!map[item.category]) map[item.category] = { inv: 0, st: 0 };
      map[item.category].st += 1;
    }
    return map;
  }, [state.inventoryCategories, state.inventory, state.stocktakeItems]);

  if (!open) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    const created = addInventoryCategory(trimmed);
    if (created) {
      setNewLabel('');
      onCreated?.(created);
    }
  };

  const handleStartEdit = (cat: InventoryCategoryOption) => {
    setEditingId(cat.id);
    setEditingLabel(cat.label);
  };

  const handleSaveEdit = (id: string) => {
    if (updateInventoryCategory(id, editingLabel)) {
      setEditingId(null);
      setEditingLabel('');
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden flex flex-col max-h-[85vh]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-surface-tint text-accent flex items-center justify-center">
                <Tag className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-headline text-base font-bold text-ink">
                  Quản lý nhóm hàng
                </h2>
                <p className="text-[11px] text-ink-muted">
                  Dùng chung cho Kho nguyên liệu &amp; Kiểm kho cuối ca
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng quản lý nhóm hàng"
              className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-soft cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleAdd} className="p-4 border-b border-line-soft flex items-center gap-2">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="VD: Trái cây tươi, Đá viên, Bánh ngọt..."
              className="flex-1 min-w-0 rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:outline-none focus:border-roasted-coffee"
            />
            <button
              type="submit"
              disabled={!newLabel.trim()}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-sage-green hover:bg-sage-hover disabled:opacity-45 text-pure-white text-sm font-semibold shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm
            </button>
          </form>

          <div className="p-4 overflow-y-auto flex-1 space-y-2">
            {state.inventoryCategories.map((cat) => {
              const isEditing = editingId === cat.id;
              const usage = usageByCat[cat.id] ?? { inv: 0, st: 0 };
              const totalUsage = usage.inv + usage.st;
              return (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line-soft bg-canvas px-3 py-2.5"
                >
                  {isEditing ? (
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                      <input
                        type="text"
                        autoFocus
                        value={editingLabel}
                        onChange={(e) => setEditingLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveEdit(cat.id);
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                        className="flex-1 min-w-0 rounded-lg border border-roasted-coffee bg-surface px-2.5 py-1 text-sm text-ink focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(cat.id)}
                        aria-label="Lưu tên nhóm hàng"
                        className="p-1.5 rounded-lg bg-sage-green text-pure-white cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Hủy sửa"
                        className="p-1.5 rounded-lg border border-line text-ink-muted cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink truncate">{cat.label}</p>
                        <p className="text-[11px] text-ink-subtle">
                          {totalUsage === 0
                            ? 'Chưa có mặt hàng'
                            : `${usage.inv} kho • ${usage.st} kiểm kho`}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(cat)}
                          aria-label={`Đổi tên nhóm ${cat.label}`}
                          className="p-1.5 rounded-lg border border-line bg-surface text-ink-muted hover:text-ink hover:bg-surface-soft cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
                          aria-label={`Xóa nhóm ${cat.label}`}
                          className="p-1.5 rounded-lg border border-error/25 bg-error-bg/60 text-error-fg hover:bg-error-bg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <div className="px-5 py-3 border-t border-line-soft flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-roasted-coffee hover:bg-deep-espresso text-pure-white text-sm font-semibold cursor-pointer"
            >
              Xong
            </button>
          </div>
        </div>
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Xóa nhóm hàng"
        itemName={deleteTarget?.label ?? ''}
        description="Nếu đang có nguyên liệu thuộc nhóm này, hệ thống sẽ giữ lại để bạn chuyển nhóm trước khi xóa."
        onConfirm={() => {
          if (deleteTarget) deleteInventoryCategory(deleteTarget.id);
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
};
