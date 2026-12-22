import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Coffee,
  Database,
  Flame,
  Home,
  LayoutGrid,
  LogOut,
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
import { validateAppsScriptUrl } from '../utils/sheetsSync';
import { SafeImage } from './SafeImage';

const NAV_ITEMS: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Tổng quan', icon: Home },
  { id: 'pos', label: 'Bán hàng', icon: ShoppingBag },
  { id: 'tables', label: 'Sơ đồ bàn', icon: LayoutGrid },
  { id: 'orders', label: 'Đơn hàng', icon: ClipboardList },
  { id: 'kds', label: 'Pha chế', icon: Flame },
  { id: 'shifts', label: 'Ca làm', icon: Clock },
  { id: 'menu', label: 'Thực đơn', icon: BookOpen },
  { id: 'inventory', label: 'Kho NL', icon: Package },
  { id: 'stocktake', label: 'Kiểm kho', icon: ClipboardCheck },
  { id: 'crm', label: 'Khách hàng', icon: Users },
  { id: 'promotions', label: 'Khuyến mãi', icon: Tag },
  { id: 'reports', label: 'Báo cáo', icon: BarChart3 },
  { id: 'security', label: 'Bảo mật', icon: ShieldAlert },
  { id: 'sheets', label: 'Google Sheet', icon: Database },
];

export const NavRail: React.FC = () => {
  const {
    activeScreen,
    setActiveScreen,
    isDark,
    toggleTheme,
    state,
    currentUser,
    logoutToSwitchShift,
    sheetsConfig,
    lanSyncStatus,
    lanInfo,
  } = useApp();
  const pendingKds = state.kdsTickets.filter((t) => t.status !== 'done').length;
  const activeOrders = state.orders.filter((o) => o.status !== 'completed').length;
  const sheetsConnected = Boolean(sheetsConfig.webAppUrl && validateAppsScriptUrl(sheetsConfig.webAppUrl).valid);

  const lanDotClass =
    lanSyncStatus === 'connected'
      ? 'bg-emerald-400'
      : lanSyncStatus === 'connecting' || lanSyncStatus === 'syncing'
        ? 'bg-amber-warm animate-pulse'
        : lanSyncStatus === 'error'
          ? 'bg-error'
          : 'bg-kds-muted/60';
  const lanStatusLabel =
    lanSyncStatus === 'connected'
      ? 'Đã kết nối'
      : lanSyncStatus === 'syncing'
        ? 'Đang đồng bộ'
        : lanSyncStatus === 'connecting'
          ? 'Đang kết nối'
          : lanSyncStatus === 'error'
            ? 'Lỗi kết nối'
            : 'Ngoại tuyến cục bộ';
  const lanTooltip = lanInfo
    ? `LAN: ${lanStatusLabel} • ${lanInfo.connectedClients} thiết bị`
    : `LAN: ${lanStatusLabel}`;

  return (
    <aside className="hidden lg:flex bg-rail text-warm-cream w-24 min-h-screen shrink-0 flex-col items-center justify-between px-1.5 py-3.5 border-r border-espresso-border/60 gap-2">
      {/* Brand */}
      <button
        type="button"
        onClick={() => setActiveScreen('pos')}
        className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
      >
        <div className="w-10 h-10 rounded-xl bg-roasted-coffee flex items-center justify-center text-warm-cream shadow-sm group-hover:bg-amber-warm transition-colors">
          <Coffee className="w-5 h-5" />
        </div>
        <span className="font-headline text-[11px] font-bold tracking-tight text-warm-cream leading-none">
          Chill Coffee
        </span>
      </button>

      {/* Nav links */}
      <nav aria-label="Điều hướng chính" className="flex flex-col items-center gap-0.5 overflow-y-auto flex-1 w-full px-1 py-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeScreen === item.id;
          const badge =
            item.id === 'kds' ? pendingKds : item.id === 'orders' ? activeOrders : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveScreen(item.id)}
              title={item.label}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 w-full rounded-xl transition-colors cursor-pointer shrink-0 ${
                active
                  ? 'bg-roasted-coffee text-pure-white shadow-sm'
                  : 'text-kds-muted hover:bg-espresso-surface hover:text-warm-cream'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-medium leading-tight whitespace-nowrap">
                {item.label}
              </span>
              {badge > 0 && (
                <span className="absolute top-0.5 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-warm text-deep-espresso font-mono text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {badge}
                </span>
              )}
              {item.id === 'sheets' && sheetsConnected && (
                <span
                  aria-label="Google Sheets đã kết nối"
                  className="absolute top-1 right-1.5 w-2 h-2 rounded-full bg-sage-tint"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer actions */}
      <div className="flex flex-col items-center gap-2 shrink-0 pt-1 border-t border-espresso-border/50 w-full">
        <div
          title={lanTooltip}
          aria-label={lanTooltip}
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-espresso-surface/80 text-[10px] font-semibold text-kds-muted"
        >
          <span className={`w-2 h-2 rounded-full shrink-0 ${lanDotClass}`} />
          <span>LAN</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            title={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="w-8 h-8 rounded-lg bg-espresso-surface hover:bg-espresso-border flex items-center justify-center text-warm-cream transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-warm" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={logoutToSwitchShift}
            aria-label="Đổi ca hoặc khóa màn hình"
            title="Đổi ca / Khóa màn hình"
            className="w-8 h-8 rounded-lg bg-espresso-surface hover:bg-error/80 flex items-center justify-center text-warm-cream transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveScreen('shifts')}
          title={`${currentUser?.name ?? state.shift.cashierName} • ${state.shift.name}`}
          className="flex flex-col items-center gap-0.5 cursor-pointer"
        >
          <SafeImage
            src={STAFF_AVATAR_URL}
            alt={currentUser?.name ?? state.shift.cashierName}
            className="w-8 h-8 rounded-full object-cover border-2 border-amber-warm/60"
          />
          <span className="text-[9px] font-semibold text-kds-muted uppercase tracking-wide">
            {state.shift.isOpen ? 'Ca mở' : 'Ca đóng'}
          </span>
        </button>
      </div>
    </aside>
  );
};

