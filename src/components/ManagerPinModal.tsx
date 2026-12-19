import { Delete, ShieldAlert, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useApp } from '../store/AppContext';
import { formatVND } from '../utils/format';

const VOID_REASONS = [
  'Khách đổi ý',
  'Khách chờ lâu',
  'Bấm nhầm món',
  'Hết nguyên liệu',
];

export const ManagerPinModal: React.FC = () => {
  const { pendingVoid, closeVoidModal, confirmVoidWithPin } = useApp();
  const [selectedReason, setSelectedReason] = useState<string>(VOID_REASONS[0]);
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (pendingVoid) {
      setSelectedReason(VOID_REASONS[0]);
      setPin('');
      setError('');
    }
  }, [pendingVoid]);

  useEffect(() => {
    if (!pendingVoid) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeVoidModal();
      } else if (/^\d$/.test(e.key)) {
        setPin((prev) => (prev.length < 6 ? prev + e.key : prev));
        setError('');
      } else if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
        setError('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingVoid, closeVoidModal]);

  if (!pendingVoid) return null;

  const handleDigit = (d: string) => {
    if (pin.length >= 6) return;
    setPin((prev) => prev + d);
    setError('');
  };

  const handleConfirm = () => {
    if (!selectedReason.trim()) {
      setError('Vui lòng chọn lý do hủy món');
      return;
    }
    const res = confirmVoidWithPin(pin, selectedReason);
    if (!res.valid) {
      setError(res.error ?? 'Mã PIN Quản lý không hợp lệ');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manager-pin-title"
      className="fixed inset-0 z-50 bg-deep-espresso/70 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-[420px] rounded-3xl bg-surface border border-line shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-error-bg text-error-fg flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 id="manager-pin-title" className="font-headline text-lg font-bold text-ink">
                Xác nhận mã PIN Quản lý
              </h2>
              <p className="text-xs text-ink-muted">
                Thao tác nhạy cảm yêu cầu phê duyệt chống thất thoát
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeVoidModal}
            aria-label="Đóng xác nhận mã PIN"
            className="w-8 h-8 rounded-xl bg-surface-soft hover:bg-line/50 flex items-center justify-center text-ink-muted cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pb-5 space-y-4 overflow-y-auto">
          {/* Action Summary Red-Cream Box */}
          <div className="rounded-2xl bg-error-bg/45 border border-error/25 p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-muted">Thao tác</span>
              <span className="font-bold text-error-fg">{pendingVoid.actionTitle}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-muted">Chi tiết</span>
              <span className="font-semibold text-ink text-right">
                {pendingVoid.orderNumber} • {pendingVoid.detailText} (-{formatVND(pendingVoid.amount)})
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-muted">Nhân viên thực hiện</span>
              <span className="font-semibold text-ink">{pendingVoid.staffName}</span>
            </div>
          </div>

          {/* Mandatory Reason Chips */}
          <div>
            <p className="text-xs font-semibold text-ink-muted mb-2">
              Lý do hủy món <span className="text-error-fg">*</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {VOID_REASONS.map((reason) => {
                const active = selectedReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setSelectedReason(reason)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-roasted-coffee text-pure-white border-roasted-coffee'
                        : 'bg-canvas text-ink-muted border-line hover:text-ink'
                    }`}
                  >
                    {reason}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6-Dot PIN Display */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-ink-muted">Nhập mã PIN 6 chữ số</span>
              <button
                type="button"
                onClick={() => {
                  setPin('888888');
                  setError('');
                }}
                className="text-[11px] font-semibold text-roasted-coffee dark:text-amber-warm hover:underline cursor-pointer"
              >
                Mã mẫu: 888888
              </button>
            </div>
            <div className="flex items-center justify-center gap-2.5" aria-label={`Đã nhập ${pin.length} trên 6 chữ số`}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className={`w-10 h-11 rounded-xl border-2 flex items-center justify-center ${
                    i < pin.length ? 'border-roasted-coffee bg-surface-tint' : 'border-line bg-canvas'
                  }`}
                >
                  <span
                    className={`w-3 h-3 rounded-full ${
                      i < pin.length ? 'bg-roasted-coffee' : 'bg-line'
                    }`}
                  />
                </div>
              ))}
            </div>
            {error && (
              <p role="alert" className="text-xs font-medium text-error-fg text-center mt-2">
                {error}
              </p>
            )}
          </div>

          {/* 3x4 Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigit(d)}
                className="h-12 rounded-xl bg-canvas hover:bg-surface-soft border border-line font-mono text-xl font-bold text-ink cursor-pointer"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPin('');
                setError('');
              }}
              className="h-12 rounded-xl bg-surface-soft border border-line text-xs font-semibold text-ink-muted cursor-pointer"
            >
              Xóa
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-12 rounded-xl bg-canvas hover:bg-surface-soft border border-line font-mono text-xl font-bold text-ink cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setPin((p) => p.slice(0, -1))}
              aria-label="Xóa một số PIN"
              className="h-12 rounded-xl bg-surface-soft border border-line flex items-center justify-center text-ink-muted cursor-pointer"
            >
              <Delete className="w-4 h-4" />
            </button>
          </div>

          {/* Footer Buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={closeVoidModal}
              className="h-11 rounded-xl bg-surface-soft hover:bg-line/50 text-ink font-semibold text-sm cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="h-11 rounded-xl bg-error hover:opacity-95 text-pure-white font-semibold text-sm cursor-pointer"
            >
              Xác nhận duyệt hủy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
