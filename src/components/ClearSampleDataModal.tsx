import { AlertTriangle, CheckCircle2, CloudUpload, RotateCcw, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useApp } from '../store/AppContext';
import { ClearDataMode } from '../utils/dataReset';
import { validateAppsScriptUrl } from '../utils/sheetsSync';

interface ClearSampleDataModalProps {
  open: boolean;
  onClose: () => void;
}

export const ClearSampleDataModal: React.FC<ClearSampleDataModalProps> = ({ open, onClose }) => {
  const { state, sheetsConfig, clearSampleData, restoreSampleData } = useApp();
  const [mode, setMode] = useState<ClearDataMode>('transactions');
  const [confirmed, setConfirmed] = useState(false);
  const [alsoPushSheets, setAlsoPushSheets] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isSheetsConnected = Boolean(
    sheetsConfig.webAppUrl && validateAppsScriptUrl(sheetsConfig.webAppUrl).valid
  );

  useEffect(() => {
    if (open) {
      setMode('transactions');
      setConfirmed(false);
      setAlsoPushSheets(false);
      setSubmitting(false);
    }
  }, [open]);

  if (!open) return null;

  const handleConfirmClear = async () => {
    if (!confirmed || submitting) return;
    setSubmitting(true);
    try {
      await clearSampleData(mode, isSheetsConnected && alsoPushSheets);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestore = () => {
    if (submitting) return;
    restoreSampleData();
    onClose();
  };

  const counts = [
    { label: 'Đơn hàng', value: state.orders.length + state.completedOrders.length },
    { label: 'Khách hàng', value: state.customers.length },
    { label: 'Nhật ký bảo mật', value: state.auditLogs.length },
    { label: 'Món thực đơn', value: state.products.length },
    { label: 'Nguyên liệu kho', value: state.inventory.length },
    { label: 'Khuyến mãi', value: state.promotions.length },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clear-sample-data-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-3xl bg-surface border border-line shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-line-soft flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-error-bg text-error-fg flex items-center justify-center shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h2 id="clear-sample-data-title" className="font-headline text-lg font-bold text-ink">
                Xóa dữ liệu mẫu
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Chọn phạm vi làm sạch dữ liệu để bắt đầu vận hành quán thực tế
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="p-1.5 rounded-xl text-ink-muted hover:bg-surface-soft cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Live data summary */}
          <div className="rounded-2xl bg-canvas border border-line-soft p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle mb-2">
              Dữ liệu hiện có trong máy
            </p>
            <div className="grid grid-cols-3 gap-2">
              {counts.map((item) => (
                <div key={item.label} className="rounded-xl bg-surface border border-line-soft px-3 py-2">
                  <p className="text-[11px] text-ink-muted truncate">{item.label}</p>
                  <p className="font-mono text-sm font-bold text-ink tabular-nums mt-0.5">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Preset radio options */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setMode('transactions')}
              className={`w-full text-left rounded-2xl border-2 p-4 transition-colors cursor-pointer ${
                mode === 'transactions'
                  ? 'border-roasted-coffee bg-surface-tint'
                  : 'border-line-soft bg-surface hover:bg-surface-soft/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-ink">
                      Xóa giao dịch &amp; lịch sử mẫu
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-sage-bg text-sage-fg text-[10px] font-bold">
                      Khuyên dùng
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                    Xóa đơn hàng, vé pha chế KDS, khách hàng CRM, nhật ký bảo mật, phiếu kho; reset bàn trống &amp; ca hiện tại về 0đ. <strong>Giữ lại thực đơn, kho nguyên liệu, khuyến mãi và tài khoản nhân sự.</strong>
                  </p>
                </div>
                <span
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                    mode === 'transactions'
                      ? 'border-roasted-coffee bg-roasted-coffee text-pure-white'
                      : 'border-line'
                  }`}
                >
                  {mode === 'transactions' && <CheckCircle2 className="w-3.5 h-3.5" />}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('all')}
              className={`w-full text-left rounded-2xl border-2 p-4 transition-colors cursor-pointer ${
                mode === 'all'
                  ? 'border-error bg-error-bg/45'
                  : 'border-line-soft bg-surface hover:bg-surface-soft/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-sm font-bold text-ink">
                    Xóa trắng toàn bộ dữ liệu mẫu
                  </span>
                  <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                    Xóa cả thực đơn, kho nguyên liệu, danh sách kiểm kho và khuyến mãi để tự nhập mới từ đầu. <strong>Vẫn giữ sơ đồ bàn trống và tài khoản đăng nhập.</strong>
                  </p>
                </div>
                <span
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                    mode === 'all'
                      ? 'border-error bg-error text-pure-white'
                      : 'border-line'
                  }`}
                >
                  {mode === 'all' && <CheckCircle2 className="w-3.5 h-3.5" />}
                </span>
              </div>
            </button>
          </div>

          {/* Optional Google Sheets push */}
          {isSheetsConnected && (
            <label className="flex items-start gap-2.5 rounded-2xl bg-sage-bg/70 border border-sage-green/30 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={alsoPushSheets}
                onChange={(e) => setAlsoPushSheets(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-sage-green rounded cursor-pointer"
              />
              <span className="text-xs text-ink leading-relaxed">
                <strong className="inline-flex items-center gap-1 text-sage-fg">
                  <CloudUpload className="w-3.5 h-3.5" />
                  Đồng thời cập nhật bản sạch lên Google Sheets
                </strong>
                <br />
                Nếu bỏ chọn, dữ liệu trên Google Sheet sẽ được giữ nguyên như hiện tại.
              </span>
            </label>
          )}

          {/* Confirmation warning */}
          <label className="flex items-start gap-2.5 rounded-2xl bg-amber-bg/70 border border-amber-warm/35 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-roasted-coffee rounded cursor-pointer"
            />
            <span className="text-xs text-ink leading-relaxed">
              <strong className="inline-flex items-center gap-1 text-amber-fg">
                <AlertTriangle className="w-3.5 h-3.5" />
                Tôi hiểu thao tác này sẽ xóa dữ liệu hiện tại
              </strong>
              <br />
              Bạn vẫn có thể nhấn &ldquo;Khôi phục dữ liệu mẫu&rdquo; bất cứ lúc nào nếu muốn xem lại bản demo.
            </span>
          </label>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-line-soft bg-canvas flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <button
            type="button"
            onClick={handleRestore}
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-line bg-surface hover:bg-surface-soft text-xs font-semibold text-ink cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5 text-accent" />
            Khôi phục dữ liệu mẫu
          </button>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl border border-line bg-surface hover:bg-surface-soft text-xs font-semibold text-ink cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => void handleConfirmClear()}
              disabled={!confirmed || submitting}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-error hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-pure-white cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {submitting ? 'Đang xóa...' : 'Xác nhận xóa dữ liệu'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
