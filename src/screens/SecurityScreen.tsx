import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { MobileSecondaryHeader } from '../components/MobileSecondaryHeader';
import { useApp } from '../store/AppContext';
import { AuditActionType, AuditSeverity } from '../types';

type SecurityTab = 'audit' | 'staff' | 'permissions';

export const SecurityScreen: React.FC = () => {
  const { state, togglePermission, toggleStaffActive } = useApp();

  const [activeTab, setActiveTab] = useState<SecurityTab>('audit');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | '7days'>('all');
  const [staffFilter, setStaffFilter] = useState<string>('all');
  const [actionFilter, setActionFilter] = useState<'all' | AuditActionType>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | AuditSeverity>('all');
  const [highRiskOnly, setHighRiskOnly] = useState(false);
  const [quickPermExpanded, setQuickPermExpanded] = useState(true);

  const highRiskCount = useMemo(
    () => state.auditLogs.filter((l) => l.severity === 'high' && l.dateGroup === 'today').length,
    [state.auditLogs]
  );

  const filteredLogs = useMemo(() => {
    return state.auditLogs.filter((log) => {
      if (highRiskOnly && log.severity !== 'high') return false;
      if (dateFilter !== 'all' && log.dateGroup !== dateFilter) return false;
      if (staffFilter !== 'all' && log.staffId !== staffFilter) return false;
      if (actionFilter !== 'all' && log.actionType !== actionFilter) return false;
      if (severityFilter !== 'all' && log.severity !== severityFilter) return false;
      return true;
    });
  }, [state.auditLogs, highRiskOnly, dateFilter, staffFilter, actionFilter, severityFilter]);

  const quickPerms = useMemo(
    () => state.permissions.filter((p) => p.quickCashier !== undefined),
    [state.permissions]
  );

  return (
    <div className="flex-1 min-w-0 p-4 md:p-6 flex flex-col gap-5 overflow-y-auto">
      <MobileSecondaryHeader
        title="Cảnh báo & Bảo mật"
        subtitle={`${highRiskCount} rủi ro cao hôm nay`}
      />
      {/* Header */}
      <header className="flex flex-col gap-3">
        <div>
          <h1 className="font-headline text-2xl font-bold text-ink">
            Nhân sự &amp; Chống thất thoát
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Giám sát thao tác nhạy cảm (hủy món, chiết khấu, mở két) và quản lý phân quyền nhân viên
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-surface-soft gap-1 self-start overflow-x-auto max-w-full">
          {[
            { id: 'audit', label: 'Nhật ký chống thất thoát (Audit Log)', icon: ShieldAlert },
            { id: 'staff', label: 'Danh sách nhân viên', icon: Users },
            { id: 'permissions', label: 'Ma trận phân quyền', icon: Lock },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as SecurityTab)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'bg-roasted-coffee text-pure-white shadow-sm' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* TAB 1: AUDIT LOG */}
      {activeTab === 'audit' && (
        <div className="flex flex-col gap-4">
          {/* Risk Alert Banner */}
          <div className="rounded-2xl bg-error-bg border border-error/25 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-error/15 text-error-fg flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-error-fg">
                  Cảnh báo kiểm soát: Có {highRiskCount} thao tác rủi ro cao hôm nay
                </h2>
                <p className="text-xs text-error-fg/85 mt-0.5">
                  Bao gồm hủy món đã gửi bếp và mở két tiền mặt không gắn hóa đơn. Vui lòng đối chiếu camera quầy.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setHighRiskOnly((v) => !v)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                highRiskOnly
                  ? 'bg-error text-pure-white'
                  : 'bg-surface text-error-fg border border-error/30 hover:bg-error/10'
              }`}
            >
              {highRiskOnly ? 'Đang lọc: Rủi ro cao' : 'Lọc thao tác rủi ro cao'}
            </button>
          </div>

          {/* 4 Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}
              className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-roasted-coffee"
            >
              <option value="all">Tất cả thời gian</option>
              <option value="today">Hôm nay (19/12)</option>
              <option value="yesterday">Hôm qua (18/12)</option>
              <option value="7days">7 ngày qua</option>
            </select>

            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-roasted-coffee"
            >
              <option value="all">Tất cả nhân viên</option>
              {state.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.role})
                </option>
              ))}
            </select>

            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value as typeof actionFilter)}
              className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-roasted-coffee"
            >
              <option value="all">Mọi loại thao tác</option>
              <option value="cancel-item">Hủy món đã gửi bếp</option>
              <option value="discount">Chiết khấu thủ công</option>
              <option value="cash-drawer">Mở két không giao dịch</option>
              <option value="out-of-stock">Báo hết nguyên liệu</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as typeof severityFilter)}
              className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-roasted-coffee"
            >
              <option value="all">Mọi mức độ cảnh báo</option>
              <option value="high">Rủi ro cao</option>
              <option value="medium">Trung bình</option>
              <option value="low">Thông tin / Thấp</option>
            </select>
          </div>

          {/* Audit Table */}
          <section className="bg-surface rounded-2xl border border-line-soft shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-soft/70 text-[11px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Giờ</th>
                    <th className="py-3 px-4 font-semibold">Nhân viên</th>
                    <th className="py-3 px-4 font-semibold">Hành động</th>
                    <th className="py-3 px-4 font-semibold">Chi tiết / Giá trị</th>
                    <th className="py-3 px-4 font-semibold">Lý do ghi nhận</th>
                    <th className="py-3 px-4 font-semibold">Mức độ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft text-sm">
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-ink-subtle">
                        Không có nhật ký nào khớp bộ lọc.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-surface-tint/40">
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-ink tabular-nums whitespace-nowrap">
                          <div>{log.time}</div>
                          <div className="text-[11px] text-ink-subtle font-sans">
                            {log.dateGroup === 'today' ? 'Hôm nay' : 'Hôm qua'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-ink">{log.staffName}</td>
                        <td className="py-3.5 px-4 font-semibold text-ink">{log.actionLabel}</td>
                        <td className="py-3.5 px-4 font-mono text-xs text-accent font-semibold tabular-nums">
                          {log.targetSummary}
                        </td>
                        <td className="py-3.5 px-4 text-ink-muted">{log.reason}</td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {log.severity === 'high' && (
                            <span className="inline-flex px-2.5 py-1 rounded-lg text-xs font-bold bg-error-bg text-error-fg">
                              Rủi ro cao
                            </span>
                          )}
                          {log.severity === 'medium' && (
                            <span className="inline-flex px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-bg text-amber-fg">
                              Trung bình
                            </span>
                          )}
                          {log.severity === 'low' && (
                            <span className="inline-flex px-2.5 py-1 rounded-lg text-xs font-bold bg-sage-bg text-sage-fg">
                              Thấp
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Collapsible Quick Permissions */}
          <section className="bg-surface rounded-2xl border border-line-soft shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setQuickPermExpanded((v) => !v)}
              className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-surface-tint/40 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-accent" />
                <div>
                  <h3 className="font-headline text-sm font-bold text-ink">
                    Phân quyền nhanh (Vai trò Thu ngân)
                  </h3>
                  <p className="text-xs text-ink-subtle">
                    Bật/tắt quyền nhạy cảm áp dụng tức thời tại quầy POS
                  </p>
                </div>
              </div>
              {quickPermExpanded ? (
                <ChevronUp className="w-5 h-5 text-ink-muted" />
              ) : (
                <ChevronDown className="w-5 h-5 text-ink-muted" />
              )}
            </button>

            {quickPermExpanded && (
              <div className="px-5 pb-5 border-t border-line-soft flex flex-col divide-y divide-line-soft">
                {quickPerms.map((p) => (
                  <div key={p.id} className="py-3.5 flex items-center justify-between gap-4">
                    <span className="text-sm font-medium text-ink">{p.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(p.quickCashier)}
                      onClick={() => togglePermission(p.id, 'quickCashier')}
                      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                        p.quickCashier ? 'bg-sage-green' : 'bg-line'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 rounded-full bg-pure-white shadow transform transition-transform ${
                          p.quickCashier ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: STAFF LIST */}
      {activeTab === 'staff' && (
        <section className="bg-surface rounded-2xl border border-line-soft shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-soft/70 text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4 font-semibold">Nhân viên</th>
                  <th className="py-3 px-4 font-semibold">Vai trò</th>
                  <th className="py-3 px-4 font-semibold">Số điện thoại</th>
                  <th className="py-3 px-4 font-semibold">Ca làm việc</th>
                  <th className="py-3 px-4 font-semibold text-right">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft text-sm">
                {state.staff.map((s) => (
                  <tr key={s.id} className="hover:bg-surface-tint/40">
                    <td className="py-3.5 px-4 font-semibold text-ink">{s.name}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-lg text-xs font-semibold ${
                          s.role === 'Quản lý'
                            ? 'bg-deep-espresso text-warm-cream'
                            : s.role === 'Thu ngân'
                              ? 'bg-surface-tint text-accent'
                              : 'bg-sage-bg text-sage-fg'
                        }`}
                      >
                        {s.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-ink-muted tabular-nums">
                      {s.phone}
                    </td>
                    <td className="py-3.5 px-4 text-ink-muted">{s.shift}</td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2.5">
                        <span
                          className={`text-xs font-semibold ${
                            s.active ? 'text-sage-fg' : 'text-ink-subtle'
                          }`}
                        >
                          {s.active ? 'Đang làm việc' : 'Tạm khóa'}
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={s.active}
                          onClick={() => toggleStaffActive(s.id)}
                          className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                            s.active ? 'bg-sage-green' : 'bg-line'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 rounded-full bg-pure-white shadow transform transition-transform ${
                              s.active ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: PERMISSION MATRIX */}
      {activeTab === 'permissions' && (
        <section className="bg-surface rounded-2xl border border-line-soft shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-soft/70 text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4 font-semibold">Quyền thao tác</th>
                  <th className="py-3 px-4 font-semibold text-center">Quản lý</th>
                  <th className="py-3 px-4 font-semibold text-center">Thu ngân</th>
                  <th className="py-3 px-4 font-semibold text-center">Pha chế</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft text-sm">
                {state.permissions.map((perm) => (
                  <tr key={perm.id} className="hover:bg-surface-tint/40">
                    <td className="py-3.5 px-4 font-medium text-ink">
                      <span className="inline-flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-sage-green shrink-0" />
                        {perm.label}
                      </span>
                    </td>
                    {(['manager', 'cashier', 'barista'] as const).map((role) => (
                      <td key={role} className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={perm[role]}
                          onClick={() => togglePermission(perm.id, role)}
                          className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                            perm[role] ? 'bg-sage-green' : 'bg-line'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 rounded-full bg-pure-white shadow transform transition-transform ${
                              perm[role] ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
