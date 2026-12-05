import React, { useState } from 'react';
import { Calendar, Kanban, List, Plus, Search, X } from 'lucide-react';
import { ClientProfile, Job, JobStatus, Role } from '../types';
import { CLIENT_COLOR_PALETTE, getCurrentMonthNum, getCurrentYearKey } from '../utils/helpers';

interface FilterToolbarProps {
  role: Role;
  clients: ClientProfile[];
  monthJobs: Job[];
  availableYears: string[];
  selectedYear: string;
  onSelectYear: (y: string) => void;
  selectedMonthNum: string;
  onSelectMonthNum: (m: string) => void;
  monthCountsInYear: Record<string, { jobs: number; videos: number }>;
  periodLabel: string;
  selectedClientId: string;
  onSelectClientId: (id: string) => void;
  selectedStatus: JobStatus | 'all';
  onSelectStatus: (s: JobStatus | 'all') => void;
  urgentOnly: boolean;
  onToggleUrgentOnly: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  viewMode: 'table' | 'kanban';
  onViewModeChange: (v: 'table' | 'kanban') => void;
  onQuickAddClient: (name: string, color: string) => Promise<ClientProfile>;
}

const MONTHS_LIST = [
  '01',
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
  '09',
  '10',
  '11',
  '12',
];

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  role,
  clients,
  monthJobs,
  availableYears,
  selectedYear,
  onSelectYear,
  selectedMonthNum,
  onSelectMonthNum,
  monthCountsInYear,
  periodLabel,
  selectedClientId,
  onSelectClientId,
  selectedStatus,
  onSelectStatus,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  onQuickAddClient,
}) => {
  const isWorker = role === 'worker';
  const [addingTag, setAddingTag] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState(CLIENT_COLOR_PALETTE[0]);
  const [savingTag, setSavingTag] = useState(false);

  const handleAddTagSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    setSavingTag(true);
    try {
      const created = await onQuickAddClient(newTagName.trim(), newTagColor);
      onSelectClientId(created.id);
      setNewTagName('');
      setAddingTag(false);
    } finally {
      setSavingTag(false);
    }
  };
  const curYear = getCurrentYearKey();
  const curMonth = getCurrentMonthNum();
  const totalPeriodVideos = monthJobs.reduce((sum, j) => sum + (j.videoCount || 1), 0);

  const isThisMonth = selectedYear === curYear && selectedMonthNum === curMonth;
  const isWholeYear = selectedYear !== 'all' && selectedMonthNum === 'all';
  const isAllTime = selectedYear === 'all' && selectedMonthNum === 'all';

  const statusCounts = monthJobs.reduce<Record<string, number>>((acc, j) => {
    acc[j.status] = (acc[j.status] || 0) + 1;
    return acc;
  }, {});

  const tabs: { id: JobStatus | 'all'; label: string; dot?: string; count: number }[] = [
    { id: 'all', label: 'Tất cả', count: monthJobs.length },
    {
      id: 'pending',
      label: isWorker ? 'Cần nhận' : 'Mới gửi',
      dot: 'bg-sky-500',
      count: statusCounts.pending || 0,
    },
    {
      id: 'in_progress',
      label: 'Đang làm',
      dot: 'bg-indigo-500',
      count: statusCounts.in_progress || 0,
    },
    {
      id: 'revision',
      label: 'Cần sửa',
      dot: 'bg-rose-500',
      count: statusCounts.revision || 0,
    },
    {
      id: 'delivered',
      label: isWorker ? 'Chờ duyệt' : 'Chờ tôi duyệt',
      dot: 'bg-amber-500',
      count: statusCounts.delivered || 0,
    },
    {
      id: 'completed',
      label: 'Hoàn thành',
      dot: 'bg-emerald-500',
      count: statusCounts.completed || 0,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Row 0: Clear Year & Month Filter Bar */}
      <div className="bg-white dark:bg-[#131823] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 sm:px-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-700 dark:text-slate-200 mr-1">
            <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Lọc thời gian:
          </span>

          <select
            value={selectedYear}
            onChange={(e) => onSelectYear(e.target.value)}
            aria-label="Lọc theo năm"
            className="px-3 py-2 text-sm font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                Năm {y}
              </option>
            ))}
            <option value="all">Tất cả các năm</option>
          </select>

          <select
            value={selectedMonthNum}
            onChange={(e) => onSelectMonthNum(e.target.value)}
            aria-label="Lọc theo tháng"
            className="px-3 py-2 text-sm font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="all">Tất cả 12 tháng</option>
            {MONTHS_LIST.map((m) => {
              const info = monthCountsInYear[m];
              const mNum = parseInt(m, 10);
              return (
                <option key={m} value={m}>
                  Tháng {mNum}
                  {info ? ` (${info.jobs} job · ${info.videos} vid)` : ''}
                </option>
              );
            })}
          </select>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onSelectYear(curYear);
                onSelectMonthNum(curMonth);
              }}
              className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                isThisMonth
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Tháng này
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedYear === 'all') onSelectYear(curYear);
                onSelectMonthNum('all');
              }}
              className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                isWholeYear
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Cả năm {selectedYear === 'all' ? curYear : selectedYear}
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectYear('all');
                onSelectMonthNum('all');
              }}
              className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                isAllTime
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Tất cả
            </button>
          </div>
        </div>

        <div className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/30 px-3 py-1.5 rounded-xl">
          <span className="text-indigo-700 dark:text-indigo-300 font-bold">{periodLabel}</span>
          <span className="mx-1.5 text-slate-400">·</span>
          <span className="tabular-nums">
            <strong>{monthJobs.length}</strong> job ({totalPeriodVideos} video)
          </span>
        </div>
      </div>

      {/* Row 1: Clean, unmistakable Status Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 pb-px">
        {tabs.map((tab) => {
          const active = selectedStatus === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectStatus(tab.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-3 text-sm sm:text-[15px] font-bold border-b-2 transition cursor-pointer -mb-px ${
                active
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.dot && <span className={`w-2 h-2 rounded-full ${tab.dot}`} />}
              <span>{tab.label}</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full tabular-nums ${
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-bold'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Row 2: Simple Client Filter + Search + View toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Client pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onSelectClientId('all')}
            className={`shrink-0 px-3.5 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
              selectedClientId === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
            }`}
          >
            Tất cả khách
          </button>

          {clients.map((c) => {
            const active = selectedClientId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectClientId(active ? 'all' : c.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
                style={active ? { backgroundColor: c.color } : undefined}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: active ? '#FFFFFF' : c.color }}
                />
                {c.name}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setNewTagColor(CLIENT_COLOR_PALETTE[clients.length % CLIENT_COLOR_PALETTE.length]);
              setAddingTag((v) => !v);
            }}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-full text-sm font-bold border border-dashed border-indigo-300 dark:border-indigo-500/50 bg-indigo-50/60 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm tag
          </button>
        </div>

        {addingTag && (
          <form
            onSubmit={handleAddTagSubmit}
            className="w-full p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/40 flex flex-wrap items-center gap-2.5 animate-modal-in"
          >
            <input
              type="text"
              autoFocus
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="Tên tag mới (VD: Chị Lan, Anh Minh...)"
              className="flex-1 min-w-[200px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex items-center gap-1.5">
              {CLIENT_COLOR_PALETTE.slice(0, 7).map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setNewTagColor(hex)}
                  className={`w-6 h-6 rounded-full cursor-pointer transition ${
                    newTagColor === hex ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <button
              type="submit"
              disabled={savingTag || !newTagName.trim()}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
            >
              {savingTag ? 'Đang thêm...' : 'Lưu tag'}
            </button>
            <button
              type="button"
              onClick={() => setAddingTag(false)}
              className="px-3 py-2 rounded-xl text-sm font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              Đóng
            </button>
          </form>
        )}

        {/* Search + List/Kanban Switch */}
        <div className="flex items-center gap-2 ml-auto w-full sm:w-auto">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm tên job, chị khách..."
              className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-[#131823] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
              title="Xem dạng Danh sách dễ đọc"
            >
              <List className="w-4 h-4" />
              <span className="hidden sm:inline">Danh sách</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-[#131823] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
              title="Xem dạng Cột Kanban"
            >
              <Kanban className="w-4 h-4" />
              <span className="hidden sm:inline">Cột</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
