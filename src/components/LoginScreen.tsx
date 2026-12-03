import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Database,
  Eye,
  EyeOff,
  Film,
  KeyRound,
  Link2,
  Loader2,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import {
  apiLogin,
  getBackendMode,
  getConfiguredGasUrl,
  isLiveGoogleSheetsMode,
  isServerMode,
  setConfiguredGasUrl,
  testGasConnection,
} from '../services/api';
import { SessionUser } from '../types';

interface LoginScreenProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onLoginSuccess: (session: SessionUser) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  darkMode,
  onToggleDarkMode,
  onLoginSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [showGasConfig, setShowGasConfig] = useState(false);
  const [gasUrlInput, setGasUrlInput] = useState(getConfiguredGasUrl());
  const [testingGas, setTestingGas] = useState(false);
  const [gasStatus, setGasStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [liveMode, setLiveMode] = useState(isLiveGoogleSheetsMode());
  const serverMode = isServerMode();
  const backendMode = getBackendMode();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }
    setLoading(true);
    try {
      const session = await apiLogin(username, password);
      onLoginSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError('');
    setLoading(true);
    try {
      const session = await apiLogin(u, p);
      onLoginSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGasUrl = async () => {
    setGasStatus(null);
    const trimmed = gasUrlInput.trim();
    if (!trimmed) {
      setConfiguredGasUrl('');
      setLiveMode(false);
      setGasStatus({ type: 'ok', msg: 'Đã chuyển về Chế độ Demo cục bộ trên trình duyệt.' });
      return;
    }
    if (!trimmed.startsWith('https://script.google.com/')) {
      setGasStatus({
        type: 'err',
        msg: 'URL phải bắt đầu bằng https://script.google.com/macros/s/.../exec',
      });
      return;
    }
    setTestingGas(true);
    try {
      await testGasConnection(trimmed);
      setConfiguredGasUrl(trimmed);
      setLiveMode(true);
      setGasStatus({
        type: 'ok',
        msg: 'Kết nối Google Sheets (Apps Script) thành công! Hãy đăng nhập tài khoản thật của bạn.',
      });
    } catch (err) {
      setGasStatus({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Không thể kết nối tới URL này.',
      });
    } finally {
      setTestingGas(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F7F8FA] dark:bg-[#0B0E14] px-4 py-6 relative overflow-hidden">
      {/* Subtle decorative backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[680px] h-[360px] rounded-full bg-indigo-500/10 dark:bg-indigo-500/15 blur-3xl" />
        <div className="absolute -bottom-32 right-1/4 w-[420px] h-[320px] rounded-full bg-teal-500/8 dark:bg-teal-500/10 blur-3xl" />
      </div>

      {/* Top minimal bar */}
      <div className="relative z-10 max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-500/30">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-sm tracking-tight text-slate-900 dark:text-white leading-none">
              AI Video Job Hub
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Cổng giao & nhận 120 Video AI / tháng
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleDarkMode}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          title={darkMode ? 'Chuyển nền Sáng' : 'Chuyển nền Tối'}
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Center login card */}
      <main className="relative z-10 my-auto py-8 flex justify-center">
        <div className="w-full max-w-[430px]">
          <div className="bg-white dark:bg-[#131823] border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-black/40 p-6 sm:p-7">
            {/* Mode status pill */}
            <div className="flex items-center justify-between gap-2 mb-5">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
                  liveMode
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30'
                    : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    liveMode ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                {backendMode === 'server'
                  ? 'Hệ thống trực tuyến · Database ổn định'
                  : liveMode
                  ? 'Google Sheets Trực tuyến'
                  : 'Chế độ Demo cục bộ'}
              </span>

              {!serverMode && (
                <button
                  type="button"
                  onClick={() => setShowGasConfig((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  {liveMode ? 'Đổi link Sheet' : 'Nối Google Sheets'}
                </button>
              )}
            </div>

            <div className="mb-6">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                Đăng nhập hệ thống
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Dùng tài khoản <strong className="text-slate-700 dark:text-slate-200">Đối tác</strong> để gửi & duyệt Job, hoặc tài khoản{' '}
                <strong className="text-slate-700 dark:text-slate-200">Admin</strong> để nhận Job & sinh Prompt Antigravity.
              </p>
            </div>

            {/* Optional Google Sheets connection panel */}
            {showGasConfig && (
              <div className="mb-5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 space-y-2.5 animate-modal-in">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Link2 className="w-3.5 h-3.5 text-indigo-500" />
                  URL Web App Google Apps Script (/exec)
                </div>
                <input
                  type="url"
                  value={gasUrlInput}
                  onChange={(e) => setGasUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={testingGas}
                    onClick={handleSaveGasUrl}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 transition cursor-pointer"
                  >
                    {testingGas ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Cloud className="w-3.5 h-3.5" />
                    )}
                    Kiểm tra & Lưu kết nối
                  </button>
                  {liveMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setGasUrlInput('');
                        setConfiguredGasUrl('');
                        setLiveMode(false);
                        setGasStatus({ type: 'ok', msg: 'Đã quay lại Chế độ Demo.' });
                      }}
                      className="text-xs px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Dùng Demo
                    </button>
                  )}
                </div>
                {gasStatus && (
                  <p
                    className={`text-xs ${
                      gasStatus.type === 'ok'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {gasStatus.msg}
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Tên đăng nhập
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="VD: doitac hoặc admin"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Mật khẩu
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu..."
                    className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    tabIndex={-1}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 rounded-xl px-3.5 py-2.5">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-semibold text-sm shadow-sm shadow-indigo-500/25 disabled:opacity-60 transition cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang xác thực...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    Đăng nhập
                  </>
                )}
              </button>
            </form>

            {/* Quick demo login helper — ONLY shown in Local Demo mode */}
            {!liveMode && (
              <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Dùng thử nhanh 2 vai trò (Chế độ Demo)
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickDemoLogin('doitac', 'doitac123')}
                    className="flex flex-col items-start p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-teal-400 dark:hover:border-teal-500/60 hover:bg-teal-50/40 dark:hover:bg-teal-500/10 transition text-left cursor-pointer"
                  >
                    <span className="text-xs font-bold text-teal-700 dark:text-teal-300">
                      Vai trò Đối tác
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      doitac / doitac123
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickDemoLogin('admin', 'admin123')}
                    className="flex flex-col items-start p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-indigo-400 dark:hover:border-indigo-500/60 hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10 transition text-left cursor-pointer"
                  >
                    <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      Vai trò Bạn (Admin)
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      admin / admin123
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Security reassurance footnote */}
          <div className="mt-4 flex items-center justify-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              {serverMode ? 'Lưu Database riêng ổn định 24/7' : 'Lưu Google Sheets miễn phí'}
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500" />
              Tách biệt quyền Đối tác & Admin
            </span>
          </div>
        </div>
      </main>

      <footer className="relative z-10 text-center text-[11px] text-slate-400 dark:text-slate-500">
        AI Video Job Hub • Quản lý 120 video/tháng qua Google Drive & Google Sheets
      </footer>
    </div>
  );
};
