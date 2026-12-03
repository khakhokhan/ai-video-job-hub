import React from 'react';
import { Kanban, List, Search, X } from 'lucide-react';
import { ClientProfile, Job, JobStatus, Role } from '../types';

interface FilterToolbarProps {
  role: Role;
  clients: ClientProfile[];
  monthJobs: Job[];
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
}

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  role,
  clients,
  monthJobs,
  selectedClientId,
  onSelectClientId,
  selectedStatus,
  onSelectStatus,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
}) => {
  const isWorker = role === 'worker';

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
      {/* Row 1: Clean, unmistakable Status Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 pb-px">
        {tabs.map((tab) => {
          const active = selectedStatus === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectStatus(tab.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold border-b-2 transition cursor-pointer -mb-px ${
                active
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {tab.dot && <span className={`w-2 h-2 rounded-full ${tab.dot}`} />}
              <span>{tab.label}</span>
              <span
                className={`text-xs px-1.5 py-0.2 rounded-full tabular-nums ${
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
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onSelectClientId('all')}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              selectedClientId === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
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
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
                style={active ? { backgroundColor: c.color } : undefined}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: active ? '#FFFFFF' : c.color }}
                />
                {c.name}
              </button>
            );
          })}
        </div>

        {/* Search + List/Kanban Switch */}
        <div className="flex items-center gap-2 ml-auto w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm tên job, chị khách..."
              className="w-full pl-9 pr-8 py-1.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex p-0.5 rounded-xl bg-slate-200/70 dark:bg-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-[#131823] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
              title="Xem dạng Danh sách dễ đọc"
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Danh sách</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('kanban')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-[#131823] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
              title="Xem dạng Cột Kanban"
            >
              <Kanban className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cột</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
