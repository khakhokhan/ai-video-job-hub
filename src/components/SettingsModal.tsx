import React, { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Cloud,
  Database,
  KeyRound,
  Loader2,
  RotateCcw,
  Save,
  Send,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { AppSettings, SettingsUpdatePayload } from '../types';
import { DEFAULT_CUSTOM_TEMPLATE } from '../utils/promptBuilder';
import {
  getConfiguredGasUrl,
  isLiveGoogleSheetsMode,
  isServerMode,
  resetDemoDatabase,
  setConfiguredGasUrl,
  testGasConnection,
} from '../services/api';

interface SettingsModalProps {
  settings: AppSettings;
  onClose: () => void;
  onSaveSettings: (payload: SettingsUpdatePayload) => Promise<void>;
  onTestTelegram: (botToken: string, chatId: string) => Promise<string>;
  onReloadAll: () => Promise<void>;
}

const TEMPLATE_TOKENS = [
  '{{ma_job}}',
  '{{khach_hang}}',
  '{{tieu_de}}',
  '{{so_luong}}',
  '{{khung_hinh}}',
  '{{thoi_luong}}',
  '{{cong_cu_ai}}',
  '{{uu_tien}}',
  '{{deadline}}',
  '{{ho_so_khach}}',
  '{{yeu_cau}}',
  '{{link_video}}',
  '{{link_hinh_anh}}',
  '{{link_canh_tram}}',
  '{{link_mau}}',
  '{{link_yeu_to}}',
  '{{ghi_chu_sua}}',
  '{{preset_skill}}',
  '{{chi_dan_preset}}',
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onClose,
  onSaveSettings,
  onTestTelegram,
  onReloadAll,
}) => {
  const [tab, setTab] = useState<'general' | 'telegram' | 'prompt' | 'sheets'>('general');

  // General & Accounts
  const [monthlyTargetVideos, setMonthlyTargetVideos] = useState(
    settings.monthlyTargetVideos || 120
  );
  const [monthlyBudgetVnd, setMonthlyBudgetVnd] = useState(settings.monthlyBudgetVnd || 6500000);
  const [workerUsername, setWorkerUsername] = useState(settings.workerUsername || 'admin');
  const [workerDisplayName, setWorkerDisplayName] = useState(
    settings.workerDisplayName || 'Admin / Editor AI'
  );
  const [workerNewPassword, setWorkerNewPassword] = useState('');
  const [partnerUsername, setPartnerUsername] = useState(settings.partnerUsername || 'doitac');
  const [partnerDisplayName, setPartnerDisplayName] = useState(
    settings.partnerDisplayName || 'Đối tác giao Job'
  );
  const [partnerNewPassword, setPartnerNewPassword] = useState('');

  // Telegram
  const [telegramEnabled, setTelegramEnabled] = useState(Boolean(settings.telegramEnabled));
  const [telegramBotToken, setTelegramBotToken] = useState(settings.telegramBotToken || '');
  const [telegramWorkerChatId, setTelegramWorkerChatId] = useState(
    settings.telegramWorkerChatId || ''
  );
  const [telegramPartnerChatId, setTelegramPartnerChatId] = useState(
    settings.telegramPartnerChatId || ''
  );
  const [telegramNotifyNewJob, setTelegramNotifyNewJob] = useState(
    settings.telegramNotifyNewJob !== false
  );
  const [telegramNotifyRevision, setTelegramNotifyRevision] = useState(
    settings.telegramNotifyRevision !== false
  );
  const [telegramNotifyDelivery, setTelegramNotifyDelivery] = useState(
    settings.telegramNotifyDelivery !== false
  );
  const [testingTg, setTestingTg] = useState(false);
  const [tgResult, setTgResult] = useState<{ ok: boolean; msg: string } | null>(null);

  // Prompt & Gemini AI
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [clearGeminiKey, setClearGeminiKey] = useState(false);
  const [geminiModel, setGeminiModel] = useState(settings.geminiModel || 'gemini-2.5-flash');
  const [customPromptTemplate, setCustomPromptTemplate] = useState(
    settings.customPromptTemplate || ''
  );

  // Sheets connection
  const [gasUrl, setGasUrl] = useState(getConfiguredGasUrl());
  const [testingGas, setTestingGas] = useState(false);
  const [gasFeedback, setGasFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setSaveFeedback(null);
    try {
      const payload: SettingsUpdatePayload = {
        monthlyTargetVideos: Math.max(1, Number(monthlyTargetVideos || 120)),
        monthlyBudgetVnd: Math.max(0, Number(monthlyBudgetVnd || 0)),
        workerUsername: workerUsername.trim(),
        workerDisplayName: workerDisplayName.trim(),
        partnerUsername: partnerUsername.trim(),
        partnerDisplayName: partnerDisplayName.trim(),
        telegramEnabled,
        telegramBotToken: telegramBotToken.trim(),
        telegramWorkerChatId: telegramWorkerChatId.trim(),
        telegramPartnerChatId: telegramPartnerChatId.trim(),
        telegramNotifyNewJob,
        telegramNotifyRevision,
        telegramNotifyDelivery,
        geminiApiKey: clearGeminiKey ? '' : geminiApiKey.trim() || '__KEEP__',
        geminiModel: geminiModel.trim() || 'gemini-2.5-flash',
        customPromptTemplate,
      };
      if (workerNewPassword.trim()) payload.workerNewPassword = workerNewPassword.trim();
      if (partnerNewPassword.trim()) payload.partnerNewPassword = partnerNewPassword.trim();

      await onSaveSettings(payload);
      setWorkerNewPassword('');
      setPartnerNewPassword('');
      setGeminiApiKey('');
      setClearGeminiKey(false);
      setSaveFeedback({ ok: true, msg: 'Đã lưu toàn bộ cài đặt thành công!' });
    } catch (err) {
      setSaveFeedback({
        ok: false,
        msg: err instanceof Error ? err.message : 'Lưu cài đặt thất bại.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestTelegramClick = async () => {
    setTgResult(null);
    setTestingTg(true);
    try {
      const msg = await onTestTelegram(telegramBotToken.trim(), telegramWorkerChatId.trim());
      setTgResult({ ok: true, msg });
    } catch (err) {
      setTgResult({
        ok: false,
        msg: err instanceof Error ? err.message : 'Gửi tin thử thất bại.',
      });
    } finally {
      setTestingTg(false);
    }
  };

  const handleSaveGasUrl = async () => {
    setGasFeedback(null);
    const trimmed = gasUrl.trim();
    if (!trimmed) {
      setConfiguredGasUrl('');
      setGasFeedback({ ok: true, msg: 'Đã chuyển sang Chế độ Demo cục bộ.' });
      await onReloadAll();
      return;
    }
    setTestingGas(true);
    try {
      await testGasConnection(trimmed);
      setConfiguredGasUrl(trimmed);
      setGasFeedback({
        ok: true,
        msg: 'Kết nối Google Sheets thành công! Hãy đăng nhập lại nếu vừa đổi Sheet.',
      });
    } catch (err) {
      setGasFeedback({
        ok: false,
        msg: err instanceof Error ? err.message : 'Không kết nối được URL Apps Script.',
      });
    } finally {
      setTestingGas(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-white dark:bg-[#131823] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden animate-modal-in"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Cài đặt hệ thống (Chỉ dành cho Admin)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Quản lý KPI 120 video, tài khoản 2 bên, Telegram Bot, Gemini AI & Google Sheets.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 border-b border-slate-200 dark:border-slate-800 flex gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: 'general', label: 'KPI & Tài khoản', icon: <KeyRound className="w-3.5 h-3.5" /> },
            { id: 'telegram', label: 'Telegram Bot', icon: <Bot className="w-3.5 h-3.5" /> },
            { id: 'prompt', label: 'Prompt Antigravity & AI', icon: <Sparkles className="w-3.5 h-3.5" /> },
            ...(!isServerMode()
              ? [{ id: 'sheets', label: 'Google Sheets', icon: <Database className="w-3.5 h-3.5" /> }]
              : []),
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer ${
                tab === t.id
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'general' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Mục tiêu số video / tháng
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={monthlyTargetVideos}
                    onChange={(e) => setMonthlyTargetVideos(Number(e.target.value) || 120)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Ngân sách gói tháng (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={monthlyBudgetVnd}
                    onChange={(e) => setMonthlyBudgetVnd(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-500/5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  Tài khoản của Bạn (Admin / Editor)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Tên đăng nhập
                    </label>
                    <input
                      type="text"
                      value={workerUsername}
                      onChange={(e) => setWorkerUsername(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Tên hiển thị
                    </label>
                    <input
                      type="text"
                      value={workerDisplayName}
                      onChange={(e) => setWorkerDisplayName(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Đổi mật khẩu mới (để trống nếu giữ cũ)
                    </label>
                    <input
                      type="password"
                      value={workerNewPassword}
                      onChange={(e) => setWorkerNewPassword(e.target.value)}
                      placeholder="Ít nhất 4 ký tự..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-teal-200/80 dark:border-teal-500/30 bg-teal-50/40 dark:bg-teal-500/5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                  Tài khoản Đối tác giao Job
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Tên đăng nhập Đối tác
                    </label>
                    <input
                      type="text"
                      value={partnerUsername}
                      onChange={(e) => setPartnerUsername(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Tên hiển thị Đối tác
                    </label>
                    <input
                      type="text"
                      value={partnerDisplayName}
                      onChange={(e) => setPartnerDisplayName(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Đổi mật khẩu Đối tác
                    </label>
                    <input
                      type="password"
                      value={partnerNewPassword}
                      onChange={(e) => setPartnerNewPassword(e.target.value)}
                      placeholder="Ít nhất 4 ký tự..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'telegram' && (
            <div className="space-y-4">
              <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Bật thông báo tự động qua Telegram Bot
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Chạy qua Google Apps Script — gửi trực tiếp về điện thoại, không lộ token.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={telegramEnabled}
                  onChange={(e) => setTelegramEnabled(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600 cursor-pointer"
                />
              </label>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Telegram Bot Token (tạo miễn phí tại @BotFather)
                  </label>
                  <input
                    type="text"
                    value={telegramBotToken}
                    onChange={(e) => setTelegramBotToken(e.target.value)}
                    placeholder="VD: 7123456789:AAHxxxxxxxxxxxxxxxxxxxxxxxx"
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Chat ID của Bạn (nhận báo Job mới & Yêu cầu sửa)
                    </label>
                    <input
                      type="text"
                      value={telegramWorkerChatId}
                      onChange={(e) => setTelegramWorkerChatId(e.target.value)}
                      placeholder="VD: 123456789 (lấy qua @userinfobot)"
                      className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Chat ID Đối tác / Nhóm (tùy chọn — báo khi trả bài)
                    </label>
                    <input
                      type="text"
                      value={telegramPartnerChatId}
                      onChange={(e) => setTelegramPartnerChatId(e.target.value)}
                      placeholder="VD: -1001987654321 (để trống nếu không cần)"
                      className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={telegramNotifyNewJob}
                      onChange={(e) => setTelegramNotifyNewJob(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Báo khi có Job mới
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={telegramNotifyRevision}
                      onChange={(e) => setTelegramNotifyRevision(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Báo khi Đối tác yêu cầu sửa
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={telegramNotifyDelivery}
                      onChange={(e) => setTelegramNotifyDelivery(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    Báo cho Đối tác khi trả bài
                  </label>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={testingTg}
                    onClick={handleTestTelegramClick}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-300 dark:border-indigo-500/40 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-100 cursor-pointer disabled:opacity-50"
                  >
                    {testingTg ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    Gửi tin nhắn thử Telegram
                  </button>
                  {tgResult && (
                    <span
                      className={`text-xs font-medium ${
                        tgResult.ok
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {tgResult.msg}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'prompt' && (
            <div className="space-y-4">
              {/* Gemini API Key Section */}
              <div className="p-4 rounded-2xl border border-violet-200/80 dark:border-violet-500/30 bg-violet-50/40 dark:bg-violet-500/5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                    Gemini API Key (cho nút "Viết sâu hơn bằng AI")
                  </h3>
                  {settings.hasGeminiApiKey && !clearGeminiKey && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Đã cấu hình Key
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-8">
                    <input
                      type="password"
                      value={geminiApiKey}
                      onChange={(e) => {
                        setGeminiApiKey(e.target.value);
                        setClearGeminiKey(false);
                      }}
                      placeholder={
                        settings.hasGeminiApiKey
                          ? '•••••••• (để trống để giữ nguyên key hiện tại, hoặc dán key mới)'
                          : 'Dán Gemini API Key miễn phí từ aistudio.google.com...'
                      }
                      className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <select
                      value={geminiModel}
                      onChange={(e) => setGeminiModel(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      <option value="gemini-2.5-flash">gemini-2.5-flash (Nhanh & Free)</option>
                      <option value="gemini-2.5-pro">gemini-2.5-pro (Sâu hơn)</option>
                      <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                    </select>
                  </div>
                </div>
                {settings.hasGeminiApiKey && (
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={clearGeminiKey}
                      onChange={(e) => setClearGeminiKey(e.target.checked)}
                    />
                    Xóa Gemini API Key hiện tại khi bấm Lưu
                  </label>
                )}
              </div>

              {/* Custom Prompt Template */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Mẫu ghép Prompt Antigravity tức thì (để trống = dùng mẫu chuẩn mặc định)
                  </label>
                  <button
                    type="button"
                    onClick={() => setCustomPromptTemplate(DEFAULT_CUSTOM_TEMPLATE)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Nạp mẫu chuẩn vào khung để sửa
                  </button>
                </div>

                {/* Clickable placeholders */}
                <div className="flex flex-wrap gap-1">
                  {TEMPLATE_TOKENS.map((tok) => (
                    <button
                      key={tok}
                      type="button"
                      onClick={() =>
                        setCustomPromptTemplate((prev) => (prev ? `${prev}\n${tok}` : tok))
                      }
                      className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 text-[10px] font-mono text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      {tok}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={10}
                  value={customPromptTemplate}
                  onChange={(e) => setCustomPromptTemplate(e.target.value)}
                  placeholder="Để trống để sử dụng mẫu Prompt chuẩn Antigravity (đã bao gồm đủ 5 nhóm Link Drive + Link cảnh trám + Hồ sơ khách hàng)..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs text-slate-800 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}

          {tab === 'sheets' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Đường dẫn Google Apps Script Web App (/exec)
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isLiveGoogleSheetsMode()
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                    }`}
                  >
                    {isLiveGoogleSheetsMode() ? 'Đang nối Google Sheets thật' : 'Chế độ Demo cục bộ'}
                  </span>
                </div>

                <input
                  type="url"
                  value={gasUrl}
                  onChange={(e) => setGasUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={testingGas}
                    onClick={handleSaveGasUrl}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {testingGas ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Cloud className="w-3.5 h-3.5" />}
                    Kiểm tra & Áp dụng URL
                  </button>

                  {!isLiveGoogleSheetsMode() && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (window.confirm('Khôi phục lại 5 Job mẫu Chị Kim / Chị Mai / Chị Thu?')) {
                          resetDemoDatabase();
                          await onReloadAll();
                          setGasFeedback({ ok: true, msg: 'Đã khôi phục dữ liệu mẫu!' });
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset dữ liệu Demo
                    </button>
                  )}
                </div>

                {gasFeedback && (
                  <p
                    className={`text-xs font-medium ${
                      gasFeedback.ok
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {gasFeedback.msg}
                  </p>
                )}
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed space-y-1.5">
                <p className="font-bold text-slate-700 dark:text-slate-200">
                  Mẹo khi deploy lên Vercel / GitHub Pages gửi đối tác:
                </p>
                <p>
                  Dán URL <code>/exec</code> vào biến môi trường <code>VITE_GAS_URL</code> trên Vercel để đối tác mở link web là tự kết nối thẳng Google Sheets của bạn mà không cần nhập tay URL này.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs font-semibold">
            {saveFeedback && (
              <span
                className={
                  saveFeedback.ok
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }
              >
                {saveFeedback.msg}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            >
              Đóng
            </button>
            {tab !== 'sheets' && (
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Lưu cài đặt
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
