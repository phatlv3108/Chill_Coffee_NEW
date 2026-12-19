import {
  BarChart3,
  BookOpen,
  Clock,
  Coffee,
  Flame,
  LayoutGrid,
  Moon,
  Package,
  ShieldAlert,
  ShoppingBag,
  Sun,
  Tag,
  Users,
} from 'lucide-react';
import React from 'react';
import { STAFF_AVATAR_URL } from '../data/seedData';
import { useApp } from '../store/AppContext';
import { ScreenId } from '../types';
import { SafeImage } from './SafeImage';

const NAV_ITEMS: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'pos', label: 'Bán hàng', icon: ShoppingBag },
  { id: 'tables', label: 'Sơ đồ bàn', icon: LayoutGrid },
  { id: 'kds', label: 'Pha chế', icon: Flame },
  { id: 'shifts', label: 'Ca làm', icon: Clock },
  { id: 'menu', label: 'Thực đơn', icon: BookOpen },
  { id: 'inventory', label: 'Kho NL', icon: Package },
  { id: 'crm', label: 'Khách hàng', icon: Users },
  { id: 'promotions', label: 'Khuyến mãi', icon: Tag },
  { id: 'reports', label: 'Báo cáo', icon: BarChart3 },
  { id: 'security', label: 'Phân quyền', icon: ShieldAlert },
];

export const NavRail: React.FC = () => {
  const { activeScreen, setActiveScreen, isDark, toggleTheme, state } = useApp();
  const pendingKds = state.kdsTickets.filter((t) => t.status !== 'done').length;

  return (
    <aside className="bg-rail text-warm-cream lg:w-24 lg:min-h-screen shrink-0 flex lg:flex-col items-center justify-between px-3 py-2.5 lg:py-4 border-b lg:border-b-0 lg:border-r border-espresso-border/60 gap-2">
      {/* Brand */}
      <button
        type="button"
        onClick={() => setActiveScreen('pos')}
        className="flex lg:flex-col items-center gap-2 lg:gap-1 shrink-0 cursor-pointer group"
      >
        <div className="w-10 h-10 rounded-xl bg-roasted-coffee flex items-center justify-center text-warm-cream shadow-sm group-hover:bg-amber-warm transition-colors">
          <Coffee className="w-5 h-5" />
        </div>
        <span className="font-headline text-[11px] font-bold tracking-tight text-warm-cream leading-none">
          Chill Coffee
        </span>
      </button>

      {/* Nav links */}
      <nav className="flex lg:flex-col items-center gap-1 overflow-x-auto lg:overflow-y-auto flex-1 w-full lg:px-1.5 py-0.5 lg:py-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveScreen(item.id)}
              title={item.label}
              className={`relative flex flex-col items-center justify-center gap-1 px-2.5 lg:px-1 py-2 lg:w-full rounded-xl transition-colors cursor-pointer shrink-0 ${
                active
                  ? 'bg-roasted-coffee text-pure-white shadow-sm'
                  : 'text-kds-muted hover:bg-espresso-surface hover:text-warm-cream'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-tight whitespace-nowrap">
                {item.label}
              </span>
              {item.id === 'kds' && pendingKds > 0 && (
                <span className="absolute top-1 right-1 lg:right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-warm text-deep-espresso font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {pendingKds}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer actions */}
      <div className="flex lg:flex-col items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          className="w-9 h-9 rounded-xl bg-espresso-surface hover:bg-espresso-border flex items-center justify-center text-warm-cream transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-warm" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => setActiveScreen('shifts')}
          title={`${state.shift.cashierName} • ${state.shift.name}`}
          className="hidden lg:flex flex-col items-center gap-1 cursor-pointer"
        >
          <SafeImage
            src={STAFF_AVATAR_URL}
            alt={state.shift.cashierName}
            className="w-9 h-9 rounded-full object-cover border-2 border-amber-warm/60"
          />
          <span className="text-[9px] font-semibold text-kds-muted uppercase tracking-wide">
            {state.shift.isOpen ? 'Ca mở' : 'Ca đóng'}
          </span>
        </button>
      </div>
    </aside>
  );
};
