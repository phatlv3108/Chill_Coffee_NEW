import {
  CheckCircle2,
  Clock,
  Flame,
  RotateCcw,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { MobileSecondaryHeader } from '../components/MobileSecondaryHeader';
import { useApp } from '../store/AppContext';
import { KdsStatus } from '../types';
import { formatElapsed } from '../utils/format';

export const KdsScreen: React.FC = () => {
  const {
    state,
    isDark,
    toggleKdsItemChecked,
    setKdsTicketStatus,
    markProductOutOfStock,
  } = useApp();

  const [tab, setTab] = useState<'active' | 'done'>('active');

  const tickets = useMemo(() => {
    return state.kdsTickets.filter((t) => (tab === 'done' ? t.status === 'done' : t.status !== 'done'));
  }, [state.kdsTickets, tab]);

  const counts = useMemo(
    () => ({
      active: state.kdsTickets.filter((t) => t.status !== 'done').length,
      done: state.kdsTickets.filter((t) => t.status === 'done').length,
    }),
    [state.kdsTickets]
  );

  const firstAvailableProduct = state.products.find((p) => p.available);

  return (
    <div
      className={`flex-1 min-w-0 p-4 md:p-6 pb-24 lg:pb-6 flex flex-col gap-5 overflow-y-auto ${
        isDark ? 'bg-kds-bg text-kds-text' : 'bg-warm-cream text-deep-espresso'
      }`}
    >
      <MobileSecondaryHeader
        title="Pha chế (KDS)"
        subtitle={`${counts.active} phiếu đang chờ pha`}
      />
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-roasted-coffee text-pure-white flex items-center justify-center shadow-sm">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-headline text-2xl font-bold text-ink">
              Pha chế (KDS)
            </h1>
            <p className="text-xs text-ink-muted mt-0.5">
              Cập nhật thời gian thực từ quầy thu ngân • Chạm vào từng món để đánh dấu hoàn tất
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 rounded-xl bg-surface-soft gap-1">
            <button
              type="button"
              onClick={() => setTab('active')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                tab === 'active'
                  ? 'bg-roasted-coffee text-pure-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Đang chờ / Pha ({counts.active})
            </button>
            <button
              type="button"
              onClick={() => setTab('done')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                tab === 'done'
                  ? 'bg-sage-green text-pure-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Đã xong ({counts.done})
            </button>
          </div>

          {firstAvailableProduct && (
            <button
              type="button"
              onClick={() => markProductOutOfStock(firstAvailableProduct.id)}
              className="px-3.5 py-2 rounded-xl border border-error/30 bg-error-bg text-xs font-bold text-error-fg hover:opacity-90 cursor-pointer"
            >
              Báo hết món nhanh
            </button>
          )}
        </div>
      </header>

      {/* Ticket Grid */}
      {tickets.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-16 text-ink-subtle gap-2 bg-surface rounded-2xl border border-line-soft">
          <CheckCircle2 className="w-10 h-10 text-sage-green opacity-60" />
          <p className="text-sm font-medium">
            {tab === 'active' ? 'Tất cả phiếu đã được pha chế xong!' : 'Chưa có phiếu hoàn thành nào.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 items-start">
          {tickets.map((ticket) => {
            const overdue = ticket.elapsedMinutes >= 10 && ticket.status !== 'done';
            const warning = ticket.elapsedMinutes >= 5 && ticket.elapsedMinutes < 10 && ticket.status !== 'done';
            const borderTone = overdue
              ? 'border-kds-red border-2'
              : warning
                ? 'border-kds-amber border-2'
                : ticket.status === 'preparing'
                  ? 'border-roasted-coffee border-2'
                  : 'border-line-soft border';

            return (
              <article
                key={ticket.id}
                className={`rounded-2xl bg-surface shadow-sm overflow-hidden flex flex-col ${borderTone}`}
              >
                {/* Ticket header */}
                <div
                  className={`px-4 py-3 flex items-center justify-between gap-2 ${
                    overdue
                      ? 'bg-error-bg text-error-fg'
                      : warning
                        ? 'bg-amber-bg text-amber-fg'
                        : 'bg-surface-soft text-ink'
                  }`}
                >
                  <div>
                    <h2 className="font-mono text-lg font-bold leading-none tabular-nums">
                      {ticket.orderNumber}
                    </h2>
                    <p className="text-xs font-semibold mt-1 opacity-90">{ticket.channelLabel}</p>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {formatElapsed(ticket.elapsedMinutes, ticket.elapsedSeconds)}
                    </span>
                    <p className="text-[10px] opacity-80 mt-0.5 tabular-nums">Lúc {ticket.createdTime}</p>
                  </div>
                </div>

                {/* Items */}
                <div className="p-4 flex flex-col gap-2.5">
                  {ticket.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleKdsItemChecked(ticket.id, item.id)}
                      className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                        item.checked
                          ? 'bg-sage-bg/70 border-sage-green/40 line-through opacity-75'
                          : 'bg-canvas border-line-soft hover:border-roasted-coffee/50'
                      }`}
                    >
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-base font-bold text-accent tabular-nums">
                          {item.qty}x
                        </span>
                        <span className="text-sm font-bold text-ink">{item.name}</span>
                        <span className="text-xs text-ink-muted ml-auto">{item.size}</span>
                      </div>
                      <p className="text-xs text-ink-muted mt-1">{item.modifiers}</p>
                      {item.note && (
                        <p className="text-xs font-semibold text-amber-fg mt-1">
                          ★ {item.note}
                        </p>
                      )}
                    </button>
                  ))}
                </div>

                {/* Ticket actions */}
                <div className="px-4 pb-4 pt-1 flex gap-2">
                  {ticket.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => setKdsTicketStatus(ticket.id, 'preparing' as KdsStatus)}
                      className="flex-1 rounded-xl bg-roasted-coffee py-2.5 text-xs font-bold text-pure-white hover:bg-deep-espresso cursor-pointer"
                    >
                      Bắt đầu pha
                    </button>
                  )}
                  {ticket.status !== 'done' ? (
                    <button
                      type="button"
                      onClick={() => setKdsTicketStatus(ticket.id, 'done' as KdsStatus)}
                      className="flex-1 rounded-xl bg-sage-green py-2.5 text-xs font-bold text-pure-white hover:bg-sage-hover cursor-pointer"
                    >
                      Hoàn tất
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setKdsTicketStatus(ticket.id, 'pending' as KdsStatus)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-canvas py-2.5 text-xs font-bold text-ink hover:bg-surface-tint cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Gọi lại
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
