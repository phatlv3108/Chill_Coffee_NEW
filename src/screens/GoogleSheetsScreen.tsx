import {
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  KeyRound,
  Link2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Unlink,
  Upload,
  XCircle,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ClearSampleDataModal } from '../components/ClearSampleDataModal';
import { MobileSecondaryHeader } from '../components/MobileSecondaryHeader';
import { useApp } from '../store/AppContext';
import { copyTextSafe } from '../utils/clipboard';
import {
  generateAppsScriptCode,
  SHEET_SCHEMA_OVERVIEW,
  validateAppsScriptUrl,
} from '../utils/sheetsSync';

export const GoogleSheetsScreen: React.FC = () => {
  const {
    state,
    sheetsConfig,
    sheetsToken,
    sheetsSyncStatus,
    sheetsLogs,
    updateSheetsConfig,
    setSheetsToken,
    testSheetsConnection,
    pushToGoogleSheets,
    pullFromGoogleSheets,
    disconnectSheets,
    restoreSampleData,
    pushToast,
  } = useApp();

  const [urlDraft, setUrlDraft] = useState<string>(sheetsConfig.webAppUrl);
  const [showToken, setShowToken] = useState<boolean>(false);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const [codeExpanded, setCodeExpanded] = useState<boolean>(false);
  const [clearModalOpen, setClearModalOpen] = useState<boolean>(false);

  const scriptCode = useMemo(() => generateAppsScriptCode(), []);

  const urlCheck = useMemo(() => {
    if (!urlDraft.trim()) return { valid: false, error: '' };
    return validateAppsScriptUrl(urlDraft);
  }, [urlDraft]);

  const isConnected = Boolean(sheetsConfig.webAppUrl && validateAppsScriptUrl(sheetsConfig.webAppUrl).valid);
  const isBusy = sheetsSyncStatus === 'syncing';

  const rowCounts: Record<string, number> = {
    Products: state.products.length,
    Orders: state.orders.length,
    Inventory: state.inventory.length,
    Stocktake: state.stocktakeItems.length,
    Customers: state.customers.length,
    Promotions: state.promotions.length,
    AuditLogs: state.auditLogs.length,
    StateMeta: 10,
  };

  const handleSaveAndTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateAppsScriptUrl(urlDraft);
    if (!res.valid || !res.normalizedUrl) {
      pushToast(res.error || 'URL Web App không hợp lệ', 'error');
      return;
    }
    updateSheetsConfig({ webAppUrl: res.normalizedUrl });
    await testSheetsConnection(res.normalizedUrl);
  };

  const handleCopyCode = async () => {
    const copied = await copyTextSafe(scriptCode);
    if (copied) {
      setCopiedScript(true);
      pushToast('Đã sao chép mã Apps Script (Code.gs)', 'success');
      window.setTimeout(() => setCopiedScript(false), 2200);
    } else {
      pushToast('Không thể sao chép tự động, hãy chọn và sao chép trực tiếp khung mã', 'warning');
    }
  };

  const handleDownloadCode = () => {
    const blob = new Blob([scriptCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ChillCoffee_GoogleSheets_Code.gs';
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Đã tải tệp ChillCoffee_GoogleSheets_Code.gs', 'success');
  };

  const handleDisconnect = () => {
    disconnectSheets();
    setUrlDraft('');
  };

  return (
    <div className="flex-1 min-w-0 p-4 md:p-6 pb-16 lg:pb-8 flex flex-col gap-5 overflow-y-auto">
      <MobileSecondaryHeader
        title="Google Sheets DB"
        subtitle={isConnected ? 'Đã kết nối Apps Script' : 'Chưa kết nối'}
      />

      {/* Desktop Header */}
      <header className="hidden lg:flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            Cơ sở dữ liệu đám mây
          </p>
          <h1 className="font-headline text-2xl font-bold text-ink mt-0.5">
            Kết nối Google Sheets (Apps Script)
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Dùng Google Sheet của riêng bạn làm database thời gian thực cho thực đơn, đơn hàng, kho, CRM và nhật ký bảo mật.
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs font-bold ${
            isConnected
              ? 'bg-sage-bg border-sage-green/40 text-sage-fg'
              : 'bg-surface border-line text-ink-muted'
          }`}
        >
          {isConnected ? <Cloud className="w-4 h-4" /> : <CloudOff className="w-4 h-4" />}
          {isBusy
            ? 'Đang đồng bộ...'
            : isConnected
              ? sheetsConfig.spreadsheetName
                ? `Đã nối: ${sheetsConfig.spreadsheetName}`
                : 'Đã cấu hình Apps Script'
              : 'Đang lưu cục bộ (Local)'}
        </div>
      </header>

      <div className="w-full max-w-6xl grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Column: Connection Form + 8-Tab Database Schema */}
        <div className="xl:col-span-7 space-y-5">
          {/* Connection Form Card */}
          <section className="rounded-3xl bg-surface border border-line p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-roasted-coffee text-pure-white flex items-center justify-center shrink-0">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-headline text-base font-bold text-ink">
                    Cấu hình Web App Apps Script
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {sheetsConfig.lastSyncedAt
                      ? `Đồng bộ gần nhất: ${sheetsConfig.lastSyncedAt}`
                      : 'Dán đường dẫn /exec sau khi triển khai Apps Script'}
                  </p>
                </div>
              </div>
              {isConnected && (
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-error-bg/70 hover:bg-error-bg text-error-fg text-xs font-semibold cursor-pointer"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  Ngắt kết nối
                </button>
              )}
            </div>

            <form onSubmit={handleSaveAndTest} className="space-y-3.5">
              <div>
                <label
                  htmlFor="apps-script-url"
                  className="block text-xs font-semibold text-ink-muted mb-1.5"
                >
                  URL Ứng dụng web (Google Apps Script Web App URL)
                </label>
                <div className="relative">
                  <Link2 className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="apps-script-url"
                    type="url"
                    value={urlDraft}
                    onChange={(e) => setUrlDraft(e.target.value)}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-canvas border border-line text-sm font-mono text-ink focus:outline-none focus:border-roasted-coffee"
                  />
                </div>
                {urlDraft.trim() && !urlCheck.valid && (
                  <p role="alert" className="text-xs font-medium text-error-fg mt-1.5">
                    {urlCheck.error}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="apps-script-token"
                  className="block text-xs font-semibold text-ink-muted mb-1.5"
                >
                  Mã bảo mật SYNC_TOKEN (Tuỳ chọn — chỉ giữ trong phiên hiện tại)
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="apps-script-token"
                    type={showToken ? 'text' : 'password'}
                    value={sheetsToken}
                    onChange={(e) => setSheetsToken(e.target.value)}
                    placeholder="Để trống nếu chưa cài SYNC_TOKEN trong Apps Script"
                    className="w-full h-11 pl-10 pr-11 rounded-xl bg-canvas border border-line text-sm text-ink focus:outline-none focus:border-roasted-coffee"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken((s) => !s)}
                    aria-label={showToken ? 'Ẩn mã bảo mật' : 'Hiện mã bảo mật'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Auto-Sync Toggle */}
              <div className="rounded-2xl bg-canvas border border-line-soft p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink">Tự động đồng bộ khi bán hàng</p>
                  <p className="text-xs text-ink-muted">
                    Tự động đẩy đơn hàng, tồn kho và nhật ký mới lên Google Sheets sau 2,5 giây
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sheetsConfig.autoSync}
                  aria-label="Bật hoặc tắt tự động đồng bộ Google Sheets"
                  onClick={() => updateSheetsConfig({ autoSync: !sheetsConfig.autoSync })}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                    sheetsConfig.autoSync ? 'bg-sage-green' : 'bg-line'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-pure-white shadow-xs transition-transform ${
                      sheetsConfig.autoSync ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={isBusy || !urlDraft.trim()}
                  className="h-11 px-4 rounded-xl bg-roasted-coffee hover:bg-deep-espresso disabled:opacity-50 text-pure-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isBusy ? 'animate-spin' : ''}`} />
                  Lưu &amp; Kiểm tra
                </button>
                <button
                  type="button"
                  disabled={isBusy || !isConnected}
                  onClick={() => void pushToGoogleSheets(false)}
                  className="h-11 px-4 rounded-xl bg-sage-green hover:bg-sage-hover disabled:opacity-45 text-pure-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Đẩy toàn bộ lên Sheet
                </button>
                <button
                  type="button"
                  disabled={isBusy || !isConnected}
                  onClick={() => void pullFromGoogleSheets()}
                  className="h-11 px-4 rounded-xl bg-surface-soft hover:bg-line/50 disabled:opacity-45 border border-line text-ink text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Tải từ Sheet về POS
                </button>
              </div>
            </form>

            <div className="rounded-xl bg-surface-tint border border-line-soft p-3 flex items-start gap-2.5 text-xs text-ink-muted">
              <ShieldCheck className="w-4 h-4 text-sage-fg shrink-0 mt-0.5" />
              <span>
                Chỉ kết nối qua HTTPS tới <strong>script.google.com</strong>, tự động bảo vệ ô dữ liệu tránh chèn công thức lạ và dùng khóa đồng thời (<code className="font-mono">LockService</code>) khi nhiều máy cùng ghi.
              </span>
            </div>
          </section>

          {/* Sample Data Management Card */}
          <section className="rounded-3xl bg-surface border border-line p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-error-bg text-error-fg flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-headline text-base font-bold text-ink">
                  Quản lý dữ liệu mẫu
                </h2>
                <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
                  {state.sampleDataCleared
                    ? 'Đang ở chế độ dữ liệu sạch (đã xóa dữ liệu mẫu). Bạn có thể đẩy bản sạch này lên Google Sheets hoặc khôi phục lại bản demo.'
                    : 'Xóa đơn hàng, khách hàng, nhật ký mẫu (hoặc xóa trắng toàn bộ) trước khi đồng bộ lên Google Sheet thật.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {state.sampleDataCleared && (
                <button
                  type="button"
                  onClick={restoreSampleData}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-surface border border-line hover:bg-surface-soft text-xs font-semibold text-ink cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-accent" />
                  Khôi phục mẫu
                </button>
              )}
              <button
                type="button"
                onClick={() => setClearModalOpen(true)}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-error-bg border border-error/25 hover:bg-error/15 text-xs font-bold text-error-fg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Xóa dữ liệu mẫu
              </button>
            </div>
          </section>

          {/* 8-Tab Database Schema Overview */}
          <section className="rounded-3xl bg-surface border border-line p-5 space-y-3.5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-headline text-base font-bold text-ink">
                  Cấu trúc 8 trang tính (Sheet Tabs) tự động tạo
                </h2>
                <p className="text-xs text-ink-muted">
                  Khi nhấn "Đẩy toàn bộ lên Sheet", Apps Script sẽ tự khởi tạo đủ 8 tab và đóng băng dòng tiêu đề.
                </p>
              </div>
              <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full bg-surface-soft font-mono text-[11px] font-bold text-ink">
                8 Tabs
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SHEET_SCHEMA_OVERVIEW.map((tab) => (
                <div
                  key={tab.name}
                  className="rounded-2xl bg-canvas border border-line-soft p-3 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-roasted-coffee dark:text-amber-warm">
                      {tab.name}
                    </span>
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-surface-soft text-ink-muted tabular-nums">
                      {rowCounts[tab.name] ?? 0} dòng
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-ink">{tab.label}</p>
                  <p className="text-[11px] text-ink-subtle leading-snug line-clamp-2">
                    {tab.columns}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Sync History */}
          {sheetsLogs.length > 0 && (
            <section className="rounded-3xl bg-surface border border-line p-5 space-y-3 shadow-xs">
              <h2 className="font-headline text-base font-bold text-ink">Lịch sử đồng bộ gần đây</h2>
              <div className="divide-y divide-line-soft">
                {sheetsLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div className="flex items-start gap-2 min-w-0">
                      {log.ok ? (
                        <CheckCircle2 className="w-4 h-4 text-sage-fg shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-error-fg shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{log.message}</p>
                        <p className="text-[11px] text-ink-subtle uppercase font-mono mt-0.5">
                          {log.direction}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-ink-subtle shrink-0">
                      {log.time}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Column: 4-Step Guide + Ready-to-Paste Code.gs */}
        <div className="xl:col-span-5 space-y-5">
          {/* 4-Step Guide */}
          <section className="rounded-3xl bg-deep-espresso text-warm-cream p-5 space-y-4 shadow-md">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-roasted-coffee flex items-center justify-center shrink-0">
                <FileCode2 className="w-4 h-4 text-amber-warm" />
              </div>
              <div>
                <h2 className="font-headline text-base font-bold text-warm-cream">
                  Hướng dẫn cài đặt trong 2 phút
                </h2>
                <p className="text-xs text-kds-muted">Không cần server riêng hay thẻ thanh toán</p>
              </div>
            </div>

            <ol className="space-y-3 text-xs text-warm-cream/90 leading-relaxed">
              <li className="flex gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-warm text-deep-espresso font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Tạo một bảng tính mới trên Google Sheets, chọn menu{' '}
                  <strong className="text-warm-cream">Tiện ích mở rộng (Extensions) → Apps Script</strong>.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-warm text-deep-espresso font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Xóa code mẫu trong file <code className="font-mono text-amber-warm">Code.gs</code>, nhấn{' '}
                  <strong className="text-warm-cream">Sao chép mã Code.gs</strong> bên dưới rồi dán vào và bấm Lưu.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-warm text-deep-espresso font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Chọn <strong className="text-warm-cream">Triển khai (Deploy) → Tùy chọn triển khai mới → Ứng dụng web (Web app)</strong>. Đặt <em>Thực thi với tư cách: Tôi</em> và <em>Ai có quyền truy cập: Bất kỳ ai (Anyone)</em>.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-warm text-deep-espresso font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                  4
                </span>
                <span>
                  Sao chép <strong className="text-warm-cream">URL ứng dụng web (/exec)</strong> dán sang ô bên trái, bấm <strong className="text-sage-tint">Lưu &amp; Kiểm tra</strong> rồi nhấn <strong className="text-sage-tint">Đẩy toàn bộ lên Sheet</strong>.
                </span>
              </li>
            </ol>
          </section>

          {/* Code.gs Box */}
          <section className="rounded-3xl bg-surface border border-line overflow-hidden shadow-xs flex flex-col">
            <div className="px-4 py-3.5 bg-surface-soft/60 border-b border-line flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-roasted-coffee dark:text-amber-warm" />
                <span className="font-mono text-xs font-bold text-ink">Code.gs (Apps Script)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="h-8 px-3 rounded-lg bg-roasted-coffee hover:bg-deep-espresso text-pure-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedScript ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedScript ? 'Đã chép' : 'Sao chép mã'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCode}
                  aria-label="Tải tệp Code.gs"
                  className="h-8 px-2.5 rounded-lg bg-surface border border-line hover:bg-surface-soft text-ink text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Tải .gs
                </button>
              </div>
            </div>

            <div className="relative bg-kds-bg text-kds-text">
              <pre
                className={`p-4 font-mono text-[11px] leading-relaxed overflow-x-auto ${
                  codeExpanded ? 'max-h-[520px]' : 'max-h-[280px]'
                } overflow-y-auto`}
              >
                <code>{scriptCode}</code>
              </pre>
              <button
                type="button"
                onClick={() => setCodeExpanded((e) => !e)}
                className="w-full py-2 bg-espresso-surface hover:bg-espresso-border text-warm-cream text-xs font-semibold border-t border-espresso-border cursor-pointer"
              >
                {codeExpanded ? 'Thu gọn mã nguồn' : 'Mở rộng toàn bộ mã Code.gs'}
              </button>
            </div>
          </section>
        </div>
      </div>
      <ClearSampleDataModal open={clearModalOpen} onClose={() => setClearModalOpen(false)} />
    </div>
  );
};
