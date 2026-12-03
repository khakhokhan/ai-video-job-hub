import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  Film,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  Settings,
  Sun,
  Tags,
} from 'lucide-react';
import { AppSettings, Job, SessionUser } from '../types';
import { formatMonthLabel, formatVnd } from '../utils/helpers';
import { getBackendMode } from '../services/api';

interface TopBarProps {
  session: SessionUser;
  settings: AppSettings;
  monthJobs: Job[];
  selectedMonth: string;
  availableMonths: string[];
  onSelectMonth: (month: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenCreateJob: () => void;
  onOpenClients: () => void;
  onOpenSettings: () => void;
  onExportCsv: () => void;
  onLogout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  session,
  settings,
  monthJobs,
  selectedMonth,
  availableMonths,
  onSelectMonth,
  darkMode,
  onToggleDarkMode,
  refreshing,
  onRefresh,
  onOpenCreateJob,
  onOpenClients,
  onOpenSettings,
  onExportCsv,
  onLogout,
}) => {
  const isWorker = session.role === 'worker';
  const backendMode = getBackendMode();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const targetVideos = settings.monthlyTargetVideos || 120;
  const budgetVnd = settings.monthlyBudgetVnd || 6500000;
  const completedVideos = monthJobs
    .filter((j) => j.status === 'completed')
    .reduce((sum, j) => sum + (j.videoCount || 1), 0);
  const pct = Math.min(100, Math.round((completedVideos / targetVideos) * 100));
  const earnedEst = Math.round((completedVideos / targetVideos) * budgetVnd);

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0F141F]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Simple Brand + Role */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Film className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[15px] text-slate-900 dark:text-white truncate">
                AI Video Job Hub
              </span>
              <span
                className={`hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  isWorker
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                    : 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                }`}
              >
                {isWorker ? 'Em Kha · Nhận Job' : 'Anh Hiếu · Giao Job'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {backendMode === 'server'
                ? 'Database trực tuyến'
                : backendMode === 'sheets'
                ? 'Đang lưu Google Sheets'
                : 'Bản chạy thử Demo'}
            </p>
          </div>
        </div>

        {/* Center: ONE calm KPI progress indicator */}
        <div className="hidden md:flex items-center gap-3 bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 rounded-full pl-3 pr-4 py-1.5">
          <select
            value={selectedMonth}
            onChange={(e) => onSelectMonth(e.target.value)}
            className="text-xs font-semibold bg-transparent text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
            aria-label="Chọn tháng"
          >
            {availableMonths.map((m) => (
              <option key={m} value={m} className="dark:bg-slate-900">
                {formatMonthLabel(m)}
              </option>
            ))}
            <option value="all" className="dark:bg-slate-900">
              Tất cả tháng
            </option>
          </select>

          <span className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

          <div
            className="flex items-center gap-2.5"
            title={
              isWorker
                ? `Tạm tính theo gói tháng: ${formatVnd(earnedEst)} / ${formatVnd(budgetVnd)}`
                : undefined
            }
          >
            <span className="text-xs font-bold text-slate-800 dark:text-white tabular-nums">
              <span className="text-emerald-600 dark:text-emerald-400">{completedVideos}</span>
              <span className="text-slate-400 font-medium"> / {targetVideos} video</span>
            </span>
            <div className="w-20 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right: Clear Reload button + Primary Create + Manage Menu */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.98] transition cursor-pointer disabled:opacity-60"
            title="Tải lại dữ liệu mới nhất từ máy chủ"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-indigo-600' : ''}`} />
            <span>{refreshing ? 'Đang tải...' : 'Tải lại'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreateJob}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white text-sm font-bold shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isWorker ? 'Tạo Job' : 'Gửi Job mới'}</span>
          </button>

          {/* Compact Dropdown Menu for all secondary tools */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <span>{isWorker ? 'Quản lý' : 'Tài khoản'}</span>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-[#151C2A] border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-50 animate-modal-in">
                {/* Mobile month & KPI summary inside menu */}
                <div className="md:hidden px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Tiến độ:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {completedVideos} / {targetVideos} video ({pct}%)
                    </span>
                  </div>
                  <select
                    value={selectedMonth}
                    onChange={(e) => onSelectMonth(e.target.value)}
                    className="w-full text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  >
                    {availableMonths.map((m) => (
                      <option key={m} value={m}>
                        {formatMonthLabel(m)}
                      </option>
                    ))}
                    <option value="all">Tất cả tháng</option>
                  </select>
                </div>

                {isWorker && (
                  <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                    Tạm tính gói tháng:{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {formatVnd(earnedEst)}
                    </strong>{' '}
                    / {formatVnd(budgetVnd)}
                  </div>
                )}

                <MenuRow
                  icon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
                  label="Tải lại dữ liệu mới nhất"
                  onClick={() => {
                    onRefresh();
                    setMenuOpen(false);
                  }}
                />

                {isWorker && (
                  <>
                    <MenuRow
                      icon={<Tags className="w-4 h-4 text-indigo-500" />}
                      label="Thẻ & Hồ sơ khách hàng"
                      onClick={() => {
                        onOpenClients();
                        setMenuOpen(false);
                      }}
                    />
                    <MenuRow
                      icon={<Download className="w-4 h-4 text-emerald-500" />}
                      label="Xuất Excel / CSV đối soát"
                      onClick={() => {
                        onExportCsv();
                        setMenuOpen(false);
                      }}
                    />
                    <MenuRow
                      icon={<Settings className="w-4 h-4 text-slate-500" />}
                      label="Cài đặt (Telegram, AI, Pass)"
                      onClick={() => {
                        onOpenSettings();
                        setMenuOpen(false);
                      }}
                    />
                  </>
                )}

                <MenuRow
                  icon={
                    darkMode ? (
                      <Sun className="w-4 h-4 text-amber-500" />
                    ) : (
                      <Moon className="w-4 h-4 text-slate-500" />
                    )
                  }
                  label={darkMode ? 'Chuyển sang Nền Sáng' : 'Chuyển sang Nền Tối'}
                  onClick={() => {
                    onToggleDarkMode();
                    setMenuOpen(false);
                  }}
                />

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                <MenuRow
                  icon={<LogOut className="w-4 h-4 text-rose-500" />}
                  label="Đăng xuất"
                  danger
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

const MenuRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}> = ({ icon, label, onClick, danger }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-left transition cursor-pointer ${
      danger
        ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10'
        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);
