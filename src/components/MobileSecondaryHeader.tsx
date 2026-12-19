import { ArrowLeft, Moon, Sun } from 'lucide-react';
import React from 'react';
import { useApp } from '../store/AppContext';

interface MobileSecondaryHeaderProps {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}

export const MobileSecondaryHeader: React.FC<MobileSecondaryHeaderProps> = ({
  title,
  subtitle,
  rightSlot,
}) => {
  const { goBackScreen, isDark, toggleTheme } = useApp();

  return (
    <div className="lg:hidden sticky top-0 z-20 -mx-4 md:-mx-6 -mt-4 md:-mt-6 mb-3 px-4 py-3 bg-surface/95 backdrop-blur-md border-b border-line flex items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={goBackScreen}
          aria-label="Quay lại"
          className="w-9 h-9 rounded-xl bg-surface-soft border border-line flex items-center justify-center text-ink shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <h1 className="font-headline text-base font-bold text-ink truncate leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[11px] text-ink-muted truncate">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {rightSlot}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          className="w-9 h-9 rounded-xl bg-surface-soft border border-line flex items-center justify-center text-ink-muted cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-warm" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
