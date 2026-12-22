import { BarChart3, ClipboardList, Flame, LayoutGrid, ShoppingBag } from 'lucide-react';
import React from 'react';
import { useApp } from '../store/AppContext';
import { ScreenId } from '../types';

const MOBILE_TABS: {
  id: ScreenId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'tables', label: 'Bàn', icon: LayoutGrid },
  { id: 'pos', label: 'Gọi món', icon: ShoppingBag },
  { id: 'orders', label: 'Đơn hàng', icon: ClipboardList },
  { id: 'kds', label: 'Pha chế', icon: Flame },
  { id: 'overview', label: 'Tổng quan', icon: BarChart3 },
];

export const MobileBottomNav: React.FC = () => {
  const { activeScreen, setActiveScreen, state, activeCart } = useApp();

  const unpaidOrders = state.orders.filter((o) => o.status !== 'completed').length;
  const pendingKds = state.kdsTickets.filter((t) => t.status !== 'done').length;
  const cartCount = activeCart.reduce((s, i) => s + i.qty, 0);

  return (
    <nav
      aria-label="Điều hướng chính di động"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-line px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(44,30,22,0.08)]"
    >
      <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeScreen === tab.id;
          const badge =
            tab.id === 'orders' && unpaidOrders > 0
              ? unpaidOrders
              : tab.id === 'kds' && pendingKds > 0
                ? pendingKds
                : tab.id === 'pos' && cartCount > 0
                  ? cartCount
                  : 0;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveScreen(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors cursor-pointer ${
                active
                  ? 'text-roasted-coffee dark:text-amber-warm bg-surface-tint font-bold'
                  : 'text-ink-muted hover:text-ink font-medium'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10.5px] leading-tight whitespace-nowrap">{tab.label}</span>
              {badge > 0 && (
                <span className="absolute top-0.5 right-1.5 sm:right-3 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-warm text-deep-espresso font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
