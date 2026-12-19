import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import React from 'react';
import { useApp } from '../store/AppContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 w-[340px] max-w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((t) => {
        const toneClasses =
          t.tone === 'success'
            ? 'bg-sage-green text-pure-white border-sage-hover'
            : t.tone === 'error'
              ? 'bg-error text-pure-white border-kds-red'
              : t.tone === 'warning'
                ? 'bg-amber-warm text-pure-white border-amber-dark'
                : 'bg-deep-espresso text-warm-cream border-espresso-border';

        const Icon =
          t.tone === 'success' ? CheckCircle2 : t.tone === 'error' || t.tone === 'warning' ? AlertCircle : Info;

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-3 rounded-xl border shadow-lg text-sm font-medium ${toneClasses}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1 leading-snug">{t.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="opacity-75 hover:opacity-100 cursor-pointer"
              aria-label="Đóng thông báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
