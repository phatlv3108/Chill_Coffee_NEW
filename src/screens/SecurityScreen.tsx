import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ClearSampleDataModal } from '../components/ClearSampleDataModal';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { MobileSecondaryHeader } from '../components/MobileSecondaryHeader';
import { useApp } from '../store/AppContext';
import { AuditActionType, AuditSeverity, StaffMember } from '../types';

type SecurityTab = 'audit' | 'staff' | 'permissions';

export const SecurityScreen: React.FC = () => {
  const {
    state,
    togglePermission,
    toggleStaffActive,
    addStaffMember,
    updateStaffMember,
    deleteStaffMember,
    restoreSampleData,
    pushToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<SecurityTab>('audit');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | '7days'>('all');
  const [staffFilter, setStaffFilter] = useState<string>('all');
  const [actionFilter, setActionFilter] = useState<'all' | AuditActionType>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | AuditSeverity>('all');
  const [highRiskOnly, setHighRiskOnly] = useState(false);
  const [quickPermExpanded, setQuickPermExpanded] = useState(true);
  const [clearModalOpen, setClearModalOpen] = useState(false);

  // Staff CRUD modal state
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<StaffMember['role']>('Thu ngân');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffShift, setStaffShift] = useState('Ca sáng (06:30 - 14:00)');
  const [staffPinRequired, setStaffPinRequired] = useState(true);
  const [staffActive, setStaffActive] = useState(true);
  const [deleteStaffTarget, setDeleteStaffTarget] = useState<StaffMember | null>(null);

  const openAddStaff = () => {
    setEditingStaff(null);
    setStaffName('');
    setStaffRole('Thu ngân');
    setStaffPhone('');
    setStaffShift('Ca sáng (06:30 - 14:00)');
    setStaffPinRequired(true);
    setStaffActive(true);
    setStaffModalOpen(true);
  };

  const openEditStaff = (member: StaffMember) => {
    setEditingStaff(member);
    setStaffName(member.name);
    setStaffRole(member.role);
    setStaffPhone(member.phone);
    setStaffShift(member.shift);
    setStaffPinRequired(member.pinRequired);
    setStaffActive(member.active);
    setStaffModalOpen(true);
  };

  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = staffName.trim();
    if (!trimmedName) {
      pushToast('Vui lòng nhập họ tên nhân viên', 'warning');
      return;
    }
    if (editingStaff) {
      updateStaffMember({
        ...editingStaff,
        name: trimmedName,
        role: staffRole,
        phone: staffPhone.trim(),
        shift: staffShift.trim() || 'Ca sáng (06:30 - 14:00)',
        pinRequired: staffPinRequired,
        active: staffActive,
      });
    } else {
      addStaffMember({
        name: trimmedName,
        role: staffRole,
        phone: staffPhone.trim(),
        shift: staffShift.trim() || 'Ca sáng (06:30 - 14:00)',
        pinRequired: staffPinRequired,
        active: staffActive,
      });
    }
    setStaffModalOpen(false);
    setEditingStaff(null);
  };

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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-headline text-2xl font-bold text-ink">
              Nhân sự &amp; Chống thất thoát
            </h1>
            <p className="text-sm text-ink-muted mt-0.5">
              Giám sát thao tác nhạy cảm (hủy món, chiết khấu, mở két) và quản lý phân quyền nhân viên
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {state.sampleDataCleared && (
              <button
                type="button"
                onClick={restoreSampleData}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-line hover:bg-surface-soft text-xs font-semibold text-ink cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-accent" />
                Khôi phục mẫu
              </button>
            )}
            <button
              type="button"
              onClick={() => setClearModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-error-bg border border-error/25 hover:bg-error/15 text-xs font-bold text-error-fg cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Xóa dữ liệu mẫu
            </button>
          </div>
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
          <div className="px-4 sm:px-5 py-3.5 border-b border-line-soft flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-sm font-bold text-ink">
                Danh sách nhân viên ({state.staff.length})
              </h2>
              <p className="text-xs text-ink-subtle mt-0.5">
                Thêm, chỉnh sửa thông tin, khóa tạm thời hoặc xóa tài khoản nhân sự
              </p>
            </div>
            <button
              type="button"
              onClick={openAddStaff}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sage-green hover:bg-sage-hover text-pure-white text-xs font-semibold shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm nhân viên
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-soft/70 text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4 font-semibold">Nhân viên</th>
                  <th className="py-3 px-4 font-semibold">Vai trò</th>
                  <th className="py-3 px-4 font-semibold">Số điện thoại</th>
                  <th className="py-3 px-4 font-semibold">Ca làm việc</th>
                  <th className="py-3 px-4 font-semibold text-right">Trạng thái</th>
                  <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft text-sm">
                {state.staff.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-ink-subtle">
                      Chưa có nhân viên nào. Nhấn &quot;Thêm nhân viên&quot; để bắt đầu.
                    </td>
                  </tr>
                ) : (
                  state.staff.map((s) => (
                    <tr key={s.id} className="hover:bg-surface-tint/40">
                      <td className="py-3.5 px-4 font-semibold text-ink">
                        <div>{s.name}</div>
                        {s.pinRequired && (
                          <div className="text-[11px] font-normal text-ink-subtle">
                            Yêu cầu mã PIN thao tác nhạy cảm
                          </div>
                        )}
                      </td>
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
                        {s.phone || '—'}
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
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditStaff(s)}
                            aria-label={`Chỉnh sửa ${s.name}`}
                            className="p-2 rounded-lg bg-canvas border border-line hover:bg-surface-soft text-ink-muted hover:text-ink cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteStaffTarget(s)}
                            aria-label={`Xóa ${s.name}`}
                            className="p-2 rounded-lg bg-error-bg/70 border border-error/20 hover:bg-error/15 text-error-fg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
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
      {/* Add / Edit Staff Modal */}
      {staffModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl bg-surface border border-line-soft shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-soft">
              <h2 className="font-headline text-lg font-bold text-ink">
                {editingStaff ? 'Chỉnh sửa nhân viên' : 'Thêm nhân viên mới'}
              </h2>
              <button
                type="button"
                onClick={() => setStaffModalOpen(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-soft cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveStaff} className="p-5 flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Họ tên nhân viên *</span>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="VD: Trần Thị Lan"
                  className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-roasted-coffee"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Vai trò</span>
                  <select
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value as StaffMember['role'])}
                    className="rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm text-ink focus:outline-none focus:border-roasted-coffee"
                  >
                    <option value="Thu ngân">Thu ngân</option>
                    <option value="Pha chế">Pha chế</option>
                    <option value="Quản lý">Quản lý</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-ink-muted">Số điện thoại</span>
                  <input
                    type="tel"
                    value={staffPhone}
                    onChange={(e) => setStaffPhone(e.target.value)}
                    placeholder="090xxxxxxx"
                    className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink focus:outline-none focus:border-roasted-coffee"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-ink-muted">Ca làm việc</span>
                <input
                  type="text"
                  value={staffShift}
                  onChange={(e) => setStaffShift(e.target.value)}
                  placeholder="Ca sáng (06:30 - 14:00)"
                  className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-roasted-coffee"
                />
              </label>

              <div className="flex flex-col gap-2.5 rounded-xl bg-canvas border border-line-soft p-3.5">
                <label className="flex items-center justify-between gap-3 text-sm text-ink cursor-pointer">
                  <span>Yêu cầu PIN khi thao tác nhạy cảm</span>
                  <input
                    type="checkbox"
                    checked={staffPinRequired}
                    onChange={(e) => setStaffPinRequired(e.target.checked)}
                    className="w-4 h-4 accent-roasted-coffee rounded"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 text-sm text-ink cursor-pointer">
                  <span>Trạng thái đang làm việc</span>
                  <input
                    type="checkbox"
                    checked={staffActive}
                    onChange={(e) => setStaffActive(e.target.checked)}
                    className="w-4 h-4 accent-sage-green rounded"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStaffModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-line text-sm font-medium text-ink-muted hover:bg-surface-soft cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sage-green text-sm font-semibold text-pure-white hover:bg-sage-hover cursor-pointer"
                >
                  {editingStaff ? 'Lưu thay đổi' : 'Thêm nhân viên'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteStaffTarget)}
        title="Xóa nhân viên"
        itemName={deleteStaffTarget?.name ?? ''}
        description="Nhân viên sẽ bị xóa khỏi danh sách nhân sự. Nhật ký thao tác cũ (nếu có) vẫn được giữ nguyên."
        onConfirm={() => {
          if (deleteStaffTarget) deleteStaffMember(deleteStaffTarget.id);
        }}
        onClose={() => setDeleteStaffTarget(null)}
      />

      <ClearSampleDataModal open={clearModalOpen} onClose={() => setClearModalOpen(false)} />
    </div>
  );
};
