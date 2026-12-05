import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  FolderOpen,
  Play,
  Plus,
  Send,
  Sparkles,
  Tag,
  Wrench,
} from 'lucide-react';
import { ClientProfile, Job, JobStatus, Role } from '../types';
import {
  CLIENT_COLOR_PALETTE,
  formatAssignedTime,
  formatDeadlineDisplay,
  formatMonthLabel,
  getDeadlineUrgency,
  getJobMonthKey,
  isJobNewForRole,
  PRIORITY_META,
  STATUS_META,
  STATUS_ORDER,
} from '../utils/helpers';

const STATUS_SUBTITLE: Record<JobStatus, string> = {
  pending: 'Chưa làm',
  in_progress: 'Đang xử lý',
  delivered: 'Chờ duyệt',
  revision: 'Cần chỉnh lại',
  completed: 'Đã làm xong',
};

interface JobsTableViewProps {
  jobs: Job[];
  clients: ClientProfile[];
  clientsMap: Record<string, ClientProfile>;
  role: Role;
  busyJobId: string | null;
  onSelectJob: (job: Job, defaultTab?: 'details' | 'prompt' | 'deliver') => void;
  onAcceptJob: (job: Job) => void;
  onApproveJob: (job: Job) => void;
  onToggleComplete: (job: Job) => void;
  onMoveStatus: (job: Job, status: JobStatus) => Promise<void>;
  onChangeJobClient: (job: Job, client: ClientProfile) => Promise<void>;
  onQuickAddClient: (name: string, color: string) => Promise<ClientProfile>;
  onCloneJob: (job: Job) => void;
}

function summarizeLinkLabels(job: Job): string[] {
  const parts: string[] = [];
  if (job.videoLinks.length > 0) parts.push(`Video gốc (${job.videoLinks.length})`);
  if (job.imageLinks.length > 0) parts.push(`Hình ảnh (${job.imageLinks.length})`);
  if (job.brollLinks.length > 0) parts.push(`Cảnh trám (${job.brollLinks.length})`);
  if (job.referenceLinks.length > 0) parts.push(`Link mẫu (${job.referenceLinks.length})`);
  if (job.elementLinks.length > 0) parts.push(`Yếu tố (${job.elementLinks.length})`);
  return parts;
}

export const JobsTableView: React.FC<JobsTableViewProps> = ({
  jobs,
  clients,
  clientsMap,
  role,
  busyJobId,
  onSelectJob,
  onAcceptJob,
  onApproveJob,
  onToggleComplete,
  onMoveStatus,
  onChangeJobClient,
  onQuickAddClient,
  onCloneJob,
}) => {
  const isWorker = role === 'worker';
  const [openTagJobId, setOpenTagJobId] = useState<string | null>(null);
  const [openStatusJobId, setOpenStatusJobId] = useState<string | null>(null);
  const [newTagName, setNewTagName] = useState('');
  const [creatingTag, setCreatingTag] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const statusPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpenTagJobId(null);
        setNewTagName('');
      }
      if (statusPopoverRef.current && !statusPopoverRef.current.contains(e.target as Node)) {
        setOpenStatusJobId(null);
      }
    };
    if (openTagJobId || openStatusJobId) {
      document.addEventListener('mousedown', onDocClick);
    }
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [openTagJobId, openStatusJobId]);

  if (jobs.length === 0) {
    return (
      <div className="bg-white dark:bg-[#131823] border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl py-16 px-6 text-center">
        <p className="text-base font-bold text-slate-800 dark:text-slate-100">
          Không có Job nào trong mục này
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Chọn tab trạng thái khác hoặc bấm <strong>{isWorker ? '+ Tạo Job' : '+ Gửi Job mới'}</strong> ở góc trên bên phải.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {jobs.map((job) => {
        const client = clientsMap[job.clientId];
        const clientColor = client?.color || '#4F46E5';
        const statusMeta = STATUS_META[job.status];
        const priorityMeta = PRIORITY_META[job.priority];
        const urgency = getDeadlineUrgency(job);
        const isBusy = busyJobId === job.id;
        const linkParts = summarizeLinkLabels(job);
        const isNew = isJobNewForRole(job, role);
        const isDone = job.status === 'completed';
        const isTagOpen = openTagJobId === job.id;
        const isStatusOpen = openStatusJobId === job.id;

        return (
          <div
            key={job.id}
            onClick={() => onSelectJob(job)}
            className={`group rounded-2xl p-4 sm:p-5 shadow-2xs hover:shadow-md transition cursor-pointer border ${
              isNew
                ? 'bg-indigo-50/45 dark:bg-indigo-950/25 border-indigo-300 dark:border-indigo-500/60 ring-1 ring-indigo-200/70 dark:ring-indigo-500/20'
                : isDone
                ? 'bg-emerald-50/30 dark:bg-emerald-950/10 border-emerald-200/80 dark:border-emerald-900/50'
                : 'bg-white dark:bg-[#131823] border-slate-200/90 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/50'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {/* Left: Tick Check + Main Content */}
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                {/* Tick Check Checkbox */}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleComplete(job);
                  }}
                  title={isDone ? 'Bỏ tick hoàn thành (chuyển về Đang làm)' : 'Tick hoàn thành Job'}
                  aria-label={isDone ? 'Bỏ tick hoàn thành' : 'Tick hoàn thành'}
                  className={`mt-0.5 w-7 h-7 rounded-xl border-2 flex items-center justify-center shrink-0 transition cursor-pointer disabled:opacity-50 ${
                    isDone
                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-transparent hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 hover:text-emerald-500'
                  }`}
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                </button>

                <div className="space-y-2 min-w-0 flex-1">
                  {/* Line 1: NEW + Clickable Tag Picker + Status + Month + Priority + Code */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {isNew && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-rose-600 text-white shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                        MỚI
                      </span>
                    )}

                    {/* Inline Tag Picker right outside */}
                    <div
                      className="relative"
                      ref={isTagOpen ? popoverRef : undefined}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setOpenStatusJobId(null);
                          setOpenTagJobId(isTagOpen ? null : job.id);
                          setNewTagName('');
                        }}
                        title="Bấm để đổi hoặc gắn tag nhanh"
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3 py-1 rounded-full transition hover:brightness-95 active:scale-[0.98] cursor-pointer"
                        style={{ backgroundColor: `${clientColor}1A`, color: clientColor }}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: clientColor }}
                        />
                        <span>{job.clientName || 'Gắn tag'}</span>
                        <ChevronDown className="w-3.5 h-3.5 opacity-75" />
                      </button>

                      {isTagOpen && (
                        <div className="absolute left-0 mt-1.5 w-64 rounded-2xl bg-white dark:bg-[#171E2E] border border-slate-200 dark:border-slate-700 shadow-2xl p-2 z-50 space-y-1.5 animate-modal-in">
                          <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                            <Tag className="w-3 h-3" />
                            Gắn tag khách hàng
                          </div>

                          <div className="max-h-52 overflow-y-auto space-y-1">
                            {clients.map((c) => {
                              const selected = c.id === job.clientId;
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={async () => {
                                    setOpenTagJobId(null);
                                    if (!selected) {
                                      await onChangeJobClient(job, c);
                                    }
                                  }}
                                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                                    selected
                                      ? 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  <span className="flex items-center gap-2 truncate">
                                    <span
                                      className="w-2.5 h-2.5 rounded-full shrink-0"
                                      style={{ backgroundColor: c.color }}
                                    />
                                    <span className="truncate">{c.name}</span>
                                  </span>
                                  {selected && <Check className="w-4 h-4 text-indigo-600 shrink-0" />}
                                </button>
                              );
                            })}
                          </div>

                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (!newTagName.trim()) return;
                              setCreatingTag(true);
                              try {
                                const color =
                                  CLIENT_COLOR_PALETTE[clients.length % CLIENT_COLOR_PALETTE.length];
                                const created = await onQuickAddClient(newTagName.trim(), color);
                                await onChangeJobClient(job, created);
                                setNewTagName('');
                                setOpenTagJobId(null);
                              } finally {
                                setCreatingTag(false);
                              }
                            }}
                            className="pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5"
                          >
                            <input
                              type="text"
                              value={newTagName}
                              onChange={(e) => setNewTagName(e.target.value)}
                              placeholder="Tag mới..."
                              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                            <button
                              type="submit"
                              disabled={creatingTag || !newTagName.trim()}
                              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Gắn
                            </button>
                          </form>
                        </div>
                      )}
                    </div>

                    {/* Inline Status Tag Picker right outside */}
                    <div
                      className="relative"
                      ref={isStatusOpen ? statusPopoverRef : undefined}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setOpenTagJobId(null);
                          setOpenStatusJobId(isStatusOpen ? null : job.id);
                        }}
                        title="Bấm để đổi tag trạng thái (Chưa làm / Đang làm / Đã xong...)"
                        className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3 py-1 rounded-full transition hover:brightness-95 active:scale-[0.98] cursor-pointer ${statusMeta.badgeBg}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${statusMeta.dot}`} />
                        <span>{statusMeta.label}</span>
                        <ChevronDown className="w-3.5 h-3.5 opacity-75" />
                      </button>

                      {isStatusOpen && (
                        <div className="absolute left-0 mt-1.5 w-56 rounded-2xl bg-white dark:bg-[#171E2E] border border-slate-200 dark:border-slate-700 shadow-2xl p-2 z-50 space-y-1 animate-modal-in">
                          <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Đổi tag trạng thái
                          </div>
                          {STATUS_ORDER.map((st) => {
                            const meta = STATUS_META[st];
                            const selected = job.status === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={async () => {
                                  setOpenStatusJobId(null);
                                  if (!selected) {
                                    await onMoveStatus(job, st);
                                  }
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                                  selected
                                    ? 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                              >
                                <span className="flex items-center gap-2">
                                  <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                                  <span>{meta.label}</span>
                                  <span className="text-[11px] font-normal text-slate-400">
                                    ({STATUS_SUBTITLE[st]})
                                  </span>
                                </span>
                                {selected && <Check className="w-4 h-4 text-indigo-600 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                      {formatMonthLabel(getJobMonthKey(job))}
                    </span>

                    {job.priority !== 'normal' && (
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${priorityMeta.badgeClass}`}
                      >
                        {priorityMeta.label}
                      </span>
                    )}

                    <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                      {job.code} · {job.videoCount} video
                    </span>
                  </div>

                  {/* Line 2: Clear Big Job Title */}
                  <h3
                    className={`text-[15px] sm:text-base font-bold leading-snug transition ${
                      isDone
                        ? 'text-slate-500 dark:text-slate-400 line-through decoration-emerald-500/60'
                        : 'text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400'
                    }`}
                  >
                    {job.title}
                  </h3>

                  {/* Line 3: Brief Excerpt (max 1 calm line) */}
                  {job.requirements && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-1">
                      {job.requirements}
                    </p>
                  )}

                  {/* Revision Note Preview ONLY when status is Cần sửa */}
                  {job.status === 'revision' && job.revisions.length > 0 && (
                    <div className="inline-flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border border-rose-200/80 dark:border-rose-500/30 rounded-xl px-3 py-2">
                      <Wrench className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">
                        <strong>Góp ý sửa:</strong> {job.revisions[job.revisions.length - 1].note}
                      </span>
                    </div>
                  )}

                  {/* Line 4: Assigned Time + Deadline + Attached Drive Links */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-sm text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5 font-medium text-indigo-700 dark:text-indigo-300">
                      <CalendarPlus className="w-4 h-4 shrink-0" />
                      Giao: {formatAssignedTime(job.createdAt)}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        urgency === 'overdue'
                          ? 'text-rose-600 dark:text-rose-400 font-bold'
                          : urgency === 'soon'
                          ? 'text-amber-600 dark:text-amber-400 font-semibold'
                          : ''
                      }`}
                    >
                      <Clock className="w-4 h-4 shrink-0" />
                      Hạn: {formatDeadlineDisplay(job.deadline)}
                    </span>

                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <FolderOpen className="w-4 h-4 shrink-0 text-slate-400" />
                      <span className="truncate font-medium">
                        {linkParts.length > 0 ? linkParts.join(' · ') : 'Chưa đính kèm link Drive'}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Action Zone: Large, readable Vietnamese buttons */}
              <div
                className="flex items-center gap-2.5 shrink-0 sm:pl-4 sm:border-l border-slate-100 dark:border-slate-800/80 pt-3 sm:pt-0 border-t sm:border-t-0"
                onClick={(e) => e.stopPropagation()}
              >
                {isWorker ? (
                  <>
                    {job.status === 'pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onAcceptJob(job)}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Nhận Job
                      </button>
                    )}

                    {(job.status === 'in_progress' || job.status === 'revision') && (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelectJob(job, 'prompt')}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/80 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-sm font-bold transition cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4" />
                          Prompt AI
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectJob(job, 'deliver')}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-xs transition cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          Trả bài
                        </button>
                      </>
                    )}

                    {(job.status === 'delivered' || job.status === 'completed') && (
                      <button
                        type="button"
                        onClick={() => onSelectJob(job)}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-bold transition cursor-pointer"
                      >
                        Xem chi tiết
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {job.status === 'delivered' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelectJob(job, 'details')}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/80 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-sm font-bold cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          Xem video
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onApproveJob(job)}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-4 h-4" />
                          Duyệt xong
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onCloneJob(job)}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold transition cursor-pointer"
                          title="Tạo Job mới giống Job này"
                        >
                          <Copy className="w-4 h-4" />
                          Nhân bản
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectJob(job)}
                          className="inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-sm font-bold transition cursor-pointer"
                        >
                          Xem
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
