import {
  ArrowRight,
  Clock,
  Coffee,
  Delete,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Lock,
  Moon,
  Printer,
  ShieldCheck,
  Sun,
  UserCheck,
  Wifi,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { IMAGES } from '../data/seedData';
import { useApp } from '../store/AppContext';
import { SafeImage } from '../components/SafeImage';

export const LoginScreen: React.FC = () => {
  const { authStaff, loginWithPin, loginWithAccount, loginBiometric, state, isDark, toggleTheme, pushToast } = useApp();

  // Desktop defaults to PIN quick-switch; mobile defaults to Account or PIN toggle
  const [desktopTab, setDesktopTab] = useState<'pin' | 'account'>('pin');
  const [mobileTab, setMobileTab] = useState<'account' | 'pin'>('account');
  const [selectedStaffId, setSelectedStaffId] = useState<string>(authStaff[0]?.id ?? 'anh');
  const [pin, setPin] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');

  const [identifier, setIdentifier] = useState<string>('owner@chillcoffee.vn');
  const [password, setPassword] = useState<string>('chill2026');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [accountError, setAccountError] = useState<string>('');
  const [nowText, setNowText] = useState<string>(() =>
    new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowText(
        new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const selectedStaff = authStaff.find((s) => s.id === selectedStaffId) ?? authStaff[0];
  const occupiedTables = state.tables.filter((t) => t.status !== 'available').length;
  const activeOrders = state.orders.filter((o) => o.status !== 'completed').length;

  const submitPin = (nextPin: string, staffId = selectedStaffId) => {
    const res = loginWithPin(staffId, nextPin);
    if (!res.ok) {
      setPinError(res.error ?? 'Mã PIN không đúng');
    } else {
      setPin('');
      setPinError('');
    }
  };

  const handleDigit = (digit: string) => {
    if (pin.length >= 6) return;
    const next = pin + digit;
    setPin(next);
    setPinError('');
    if (next.length === 6) {
      window.setTimeout(() => submitPin(next), 120);
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setPinError('');
  };

  const handleClear = () => {
    setPin('');
    setPinError('');
  };

  const handleAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = loginWithAccount(identifier, password);
    if (!res.ok) {
      setAccountError(res.error ?? 'Đăng nhập thất bại');
    } else {
      setAccountError('');
    }
  };

  const keypadRows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
  ];

  return (
    <div className="min-h-screen w-full bg-canvas text-ink">
      {/* ================= DESKTOP SPLIT-SCREEN (>= lg) ================= */}
      <div className="hidden lg:grid lg:grid-cols-12 min-h-screen">
        {/* Left 45% (5 cols): Deep Espresso Brand & Live Store Status */}
        <section className="lg:col-span-5 relative bg-deep-espresso text-warm-cream flex flex-col justify-between p-10 overflow-hidden">
          <SafeImage
            src={IMAGES.caPheMuoi}
            alt="Chill Coffee Roastery"
            className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-deep-espresso/90 via-deep-espresso/85 to-deep-espresso/95 pointer-events-none" />

          {/* Top Brand */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-roasted-coffee border border-amber-warm/30 flex items-center justify-center shadow-lg">
                <Coffee className="w-6 h-6 text-warm-cream" />
              </div>
              <div>
                <h1 className="font-headline text-xl font-bold tracking-tight text-warm-cream">
                  Chill Coffee
                </h1>
                <p className="text-xs text-kds-muted">Chi nhánh Quận 1 • POS Thu ngân</p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
              className="w-10 h-10 rounded-xl bg-espresso-surface/90 border border-espresso-border text-warm-cream flex items-center justify-center hover:bg-espresso-border transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-warm" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {/* Center Clock & Live Store Status */}
          <div className="relative z-10 my-auto space-y-6">
            <div>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sage-green/20 border border-sage-green/40 text-sage-tint text-xs font-semibold mb-4">
                <span className="w-2 h-2 rounded-full bg-sage-tint animate-pulse" />
                {state.shift.name} đang mở • Bắt đầu {state.shift.startedAt}
              </span>
              <div className="font-mono text-6xl font-bold tracking-tight tabular-nums text-warm-cream">
                {nowText}
              </div>
              <p className="text-sm text-kds-muted mt-2">Thứ Bảy, 19 tháng 12, 2026</p>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="rounded-2xl bg-espresso-surface/80 border border-espresso-border/80 p-4 backdrop-blur-sm">
                <p className="text-xs text-kds-muted">Bàn đang phục vụ</p>
                <p className="font-mono text-2xl font-bold text-warm-cream mt-1 tabular-nums">
                  {occupiedTables} / {state.tables.length}
                </p>
                <p className="text-[11px] text-amber-warm mt-1">Tầng 1 • Sân vườn • Ban công</p>
              </div>
              <div className="rounded-2xl bg-espresso-surface/80 border border-espresso-border/80 p-4 backdrop-blur-sm">
                <p className="text-xs text-kds-muted">Đơn đang xử lý</p>
                <p className="font-mono text-2xl font-bold text-warm-cream mt-1 tabular-nums">
                  {activeOrders} đơn
                </p>
                <p className="text-[11px] text-sage-tint mt-1">Đồng bộ KDS thời gian thực</p>
              </div>
            </div>

            <div className="rounded-2xl bg-espresso-surface/65 border border-espresso-border/70 p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-warm/20 text-amber-warm flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-kds-muted">Thu ngân ca hiện tại</p>
                <p className="text-sm font-semibold text-warm-cream truncate">
                  {state.shift.cashierName}
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Hardware Status */}
          <div className="relative z-10 flex items-center justify-between pt-6 border-t border-espresso-border/70 text-xs text-kds-muted">
            <span className="inline-flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5 text-sage-tint" />
              Máy chủ POS: Trực tuyến
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Printer className="w-3.5 h-3.5 text-sage-tint" />
              Máy in Quầy & Tem: Sẵn sàng
            </span>
          </div>
        </section>

        {/* Right 55% (7 cols): Quick PIN Switch & Manager Account */}
        <section className="lg:col-span-7 bg-canvas flex flex-col justify-center items-center p-10 overflow-y-auto">
          <div className="w-full max-w-[540px] space-y-6">
            <div>
              <h2 className="font-headline text-2xl font-bold text-ink">
                Đăng nhập &amp; Đổi ca nhanh
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                Chọn nhân viên và nhập mã PIN 6 số để vào quầy, hoặc dùng tài khoản Quản lý.
              </p>
            </div>

            {/* Segmented Switch */}
            <div
              role="tablist"
              aria-label="Phương thức đăng nhập máy tính"
              className="grid grid-cols-2 p-1 rounded-2xl bg-surface-soft border border-line"
            >
              <button
                type="button"
                role="tab"
                aria-selected={desktopTab === 'pin'}
                onClick={() => {
                  setDesktopTab('pin');
                  setPinError('');
                }}
                className={`py-2.5 px-4 rounded-xl text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  desktopTab === 'pin'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <KeyRound className="w-4 h-4" />
                Đăng nhập nhanh (Mã PIN)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={desktopTab === 'account'}
                onClick={() => {
                  setDesktopTab('account');
                  setAccountError('');
                }}
                className={`py-2.5 px-4 rounded-xl text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  desktopTab === 'account'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Lock className="w-4 h-4" />
                Tài khoản Quản lý
              </button>
            </div>

            {desktopTab === 'pin' ? (
              <div className="space-y-5">
                {/* 2x2 Staff Selector */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle mb-2.5">
                    Chọn nhân viên vào ca
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {authStaff.map((staff) => {
                      const active = staff.id === selectedStaffId;
                      return (
                        <button
                          key={staff.id}
                          type="button"
                          onClick={() => {
                            setSelectedStaffId(staff.id);
                            setPin('');
                            setPinError('');
                          }}
                          className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'bg-surface border-roasted-coffee ring-2 ring-roasted-coffee/20 shadow-sm'
                              : 'bg-surface/70 border-line hover:bg-surface'
                          }`}
                        >
                          <div
                            className={`w-11 h-11 rounded-full flex items-center justify-center font-headline font-bold text-sm shrink-0 ${
                              active
                                ? 'bg-roasted-coffee text-pure-white'
                                : 'bg-surface-soft text-ink'
                            }`}
                          >
                            {staff.initials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-ink truncate">{staff.name}</p>
                            <div className="flex items-center justify-between gap-1 mt-0.5">
                              <span className="text-[11px] font-medium text-ink-muted">
                                {staff.role}
                              </span>
                              <span className="font-mono text-[10px] text-ink-subtle">
                                PIN: {staff.pin}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6-dot PIN Display */}
                <div className="rounded-2xl bg-surface border border-line p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-ink-muted">
                      Nhập mã PIN của <strong className="text-ink">{selectedStaff.name}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => submitPin(selectedStaff.pin, selectedStaff.id)}
                      className="text-xs font-semibold text-roasted-coffee dark:text-amber-warm hover:underline cursor-pointer"
                    >
                      Điền nhanh ({selectedStaff.pin})
                    </button>
                  </div>

                  <div className="flex items-center justify-center gap-3.5 py-2" aria-label={`Đã nhập ${pin.length} trên 6 số PIN`}>
                    {[0, 1, 2, 3, 4, 5].map((idx) => {
                      const filled = idx < pin.length;
                      return (
                        <div
                          key={idx}
                          className={`w-11 h-12 rounded-xl border-2 flex items-center justify-center transition-all ${
                            filled
                              ? 'border-roasted-coffee bg-surface-tint'
                              : 'border-line bg-canvas'
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded-full transition-transform ${
                              filled ? 'bg-roasted-coffee scale-100' : 'bg-line scale-75'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {pinError && (
                    <p role="alert" className="text-xs font-medium text-error-fg text-center mt-2.5">
                      {pinError}
                    </p>
                  )}

                  {/* Large 64px Touch Keypad */}
                  <div className="grid grid-cols-3 gap-2.5 mt-4">
                    {keypadRows.flat().map((digit) => (
                      <button
                        key={digit}
                        type="button"
                        onClick={() => handleDigit(digit)}
                        className="h-14 rounded-xl bg-canvas hover:bg-surface-soft active:scale-[0.98] border border-line font-mono text-2xl font-bold text-ink transition-all cursor-pointer"
                      >
                        {digit}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleClear}
                      className="h-14 rounded-xl bg-surface-soft hover:bg-line/60 border border-line text-sm font-semibold text-ink-muted transition-colors cursor-pointer"
                    >
                      Xóa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDigit('0')}
                      className="h-14 rounded-xl bg-canvas hover:bg-surface-soft active:scale-[0.98] border border-line font-mono text-2xl font-bold text-ink transition-all cursor-pointer"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      onClick={handleBackspace}
                      aria-label="Xóa một ký tự PIN"
                      className="h-14 rounded-xl bg-surface-soft hover:bg-line/60 border border-line flex items-center justify-center text-ink-muted transition-colors cursor-pointer"
                    >
                      <Delete className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Desktop Manager Account Form */
              <form
                onSubmit={handleAccountSubmit}
                className="rounded-2xl bg-surface border border-line p-6 space-y-4 shadow-sm"
              >
                <div>
                  <label htmlFor="desktop-login-id" className="block text-xs font-semibold text-ink-muted mb-1.5">
                    Số điện thoại hoặc Email quản trị
                  </label>
                  <input
                    id="desktop-login-id"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="owner@chillcoffee.vn"
                    className="w-full h-12 px-4 rounded-xl bg-canvas border border-line text-sm text-ink focus:outline-none focus:border-roasted-coffee"
                  />
                </div>
                <div>
                  <label htmlFor="desktop-login-pw" className="block text-xs font-semibold text-ink-muted mb-1.5">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <input
                      id="desktop-login-pw"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-12 pl-4 pr-11 rounded-xl bg-canvas border border-line text-sm text-ink focus:outline-none focus:border-roasted-coffee"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {accountError && (
                  <p role="alert" className="text-xs font-medium text-error-fg">
                    {accountError}
                  </p>
                )}

                <div className="rounded-xl bg-surface-tint border border-line-soft p-3.5 flex items-start gap-2.5 text-xs text-ink-muted">
                  <ShieldCheck className="w-4 h-4 text-roasted-coffee dark:text-amber-warm shrink-0 mt-0.5" />
                  <span>
                    Hệ thống tự động điều hướng theo phân quyền: <strong>Chủ quán → Tổng quan</strong>,{' '}
                    <strong>Thu ngân → POS</strong>, <strong>Pha chế → KDS</strong>.
                  </span>
                </div>

                <button
                  type="submit"
                  className="w-full h-12 rounded-xl bg-roasted-coffee hover:bg-deep-espresso text-pure-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  Đăng nhập hệ thống
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </section>
      </div>

      {/* ================= MOBILE LOGIN (< lg) ================= */}
      <div className="lg:hidden min-h-screen flex flex-col justify-between px-5 py-7 max-w-md mx-auto">
        <div className="space-y-6">
          {/* Top bar */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-fg bg-sage-bg px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-sage-green" />
              Quận 1 • {state.shift.name}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Giao diện sáng' : 'Giao diện tối'}
              className="w-9 h-9 rounded-xl bg-surface border border-line flex items-center justify-center text-ink-muted cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-warm" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {/* Centered Brand */}
          <div className="text-center space-y-2 pt-1">
            <div className="w-16 h-16 rounded-2xl bg-deep-espresso text-warm-cream mx-auto flex items-center justify-center shadow-md">
              <Coffee className="w-8 h-8" />
            </div>
            <h1 className="font-headline text-2xl font-bold text-ink">Chill Coffee</h1>
            <p className="text-xs text-ink-muted">Đăng nhập để quản lý ca &amp; bán hàng</p>
          </div>

          {/* Segmented Toggle */}
          <div
            role="tablist"
            aria-label="Phương thức đăng nhập di động"
            className="grid grid-cols-2 p-1 rounded-2xl bg-surface-soft border border-line"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'account'}
              onClick={() => setMobileTab('account')}
              className={`py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                mobileTab === 'account' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
              }`}
            >
              Tài khoản
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'pin'}
              onClick={() => setMobileTab('pin')}
              className={`py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                mobileTab === 'pin' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
              }`}
            >
              Mã PIN nhanh
            </button>
          </div>

          {mobileTab === 'account' ? (
            <form onSubmit={handleAccountSubmit} className="space-y-4">
              <div>
                <label htmlFor="mobile-login-id" className="block text-xs font-semibold text-ink-muted mb-1.5">
                  Số điện thoại / Email
                </label>
                <input
                  id="mobile-login-id"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="0901 222 888 hoặc email"
                  className="w-full h-12 px-4 rounded-xl bg-surface border border-line text-sm text-ink focus:outline-none focus:border-roasted-coffee"
                />
              </div>

              <div>
                <label htmlFor="mobile-login-pw" className="block text-xs font-semibold text-ink-muted mb-1.5">
                  Mật khẩu
                </label>
                <div className="relative">
                  <input
                    id="mobile-login-pw"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-12 pl-4 pr-11 rounded-xl bg-surface border border-line text-sm text-ink focus:outline-none focus:border-roasted-coffee"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-ink-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded accent-roasted-coffee"
                  />
                  Ghi nhớ đăng nhập
                </label>
                <button
                  type="button"
                  onClick={() => pushToast('Liên hệ Quản lý cửa hàng để cấp lại mật khẩu', 'info')}
                  className="font-semibold text-roasted-coffee dark:text-amber-warm cursor-pointer"
                >
                  Quên mật khẩu?
                </button>
              </div>

              {accountError && (
                <p role="alert" className="text-xs font-medium text-error-fg">
                  {accountError}
                </p>
              )}

              <div className="rounded-xl bg-surface-tint border border-line-soft p-3 flex items-start gap-2.5 text-xs text-ink-muted">
                <UserCheck className="w-4 h-4 text-roasted-coffee dark:text-amber-warm shrink-0 mt-0.5" />
                <span>Tự động điều hướng màn hình Chủ quán, Thu ngân hoặc Pha chế theo tài khoản.</span>
              </div>

              <button
                type="submit"
                className="w-full h-[52px] rounded-2xl bg-roasted-coffee hover:bg-deep-espresso text-pure-white font-semibold text-base flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                Đăng nhập
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Horizontal staff selector */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {authStaff.map((s) => {
                  const active = s.id === selectedStaffId;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSelectedStaffId(s.id);
                        setPin('');
                        setPinError('');
                      }}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'bg-roasted-coffee text-pure-white border-roasted-coffee'
                          : 'bg-surface text-ink border-line'
                      }`}
                    >
                      {s.name} ({s.pin})
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-center gap-2.5 py-2">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className={`w-10 h-11 rounded-xl border-2 flex items-center justify-center ${
                      idx < pin.length ? 'border-roasted-coffee bg-surface-tint' : 'border-line bg-surface'
                    }`}
                  >
                    <span
                      className={`w-3 h-3 rounded-full ${
                        idx < pin.length ? 'bg-roasted-coffee' : 'bg-line'
                      }`}
                    />
                  </div>
                ))}
              </div>

              {pinError && (
                <p role="alert" className="text-xs font-medium text-error-fg text-center">
                  {pinError}
                </p>
              )}

              <div className="grid grid-cols-3 gap-2">
                {keypadRows.flat().map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDigit(d)}
                    className="h-12 rounded-xl bg-surface border border-line font-mono text-xl font-bold text-ink active:bg-surface-soft cursor-pointer"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleClear}
                  className="h-12 rounded-xl bg-surface-soft border border-line text-xs font-semibold text-ink-muted cursor-pointer"
                >
                  Xóa
                </button>
                <button
                  type="button"
                  onClick={() => handleDigit('0')}
                  className="h-12 rounded-xl bg-surface border border-line font-mono text-xl font-bold text-ink active:bg-surface-soft cursor-pointer"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handleBackspace}
                  aria-label="Xóa số"
                  className="h-12 rounded-xl bg-surface-soft border border-line flex items-center justify-center text-ink-muted cursor-pointer"
                >
                  <Delete className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Biometric Quick Pill */}
          <button
            type="button"
            onClick={loginBiometric}
            className="w-full py-3 px-4 rounded-2xl bg-surface border border-line hover:bg-surface-soft text-sm font-semibold text-ink flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Fingerprint className="w-5 h-5 text-roasted-coffee dark:text-amber-warm" />
            Đăng nhập nhanh bằng Sinh trắc học
          </button>
        </div>

        {/* Footer Status */}
        <footer className="pt-6 text-center text-[11px] text-ink-subtle">
          Chill Coffee POS v2.4 • Kết nối máy chủ ổn định
        </footer>
      </div>
    </div>
  );
};
