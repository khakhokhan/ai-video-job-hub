import React, { useState } from 'react';
import {
  CalendarPlus,
  Check,
  Clock,
  Play,
  Send,
  Wrench,
} from 'lucide-react';
import { ClientProfile, Job, JobStatus, Role } from '../types';
import {
  formatDateTimeShort,
  formatDeadlineDisplay,
  formatMonthLabel,
  getDeadlineUrgency,
  getJobMonthKey,
  isJobNewForRole,
  PRIORITY_META,
  STATUS_META,
  STATUS_ORDER,
} from '../utils/helpers';

interface JobsKanbanViewProps {
  jobs: Job[];
  clientsMap: Record<string, ClientProfile>;
  role: Role;
  busyJobId: string | null;
  onSelectJob: (job: Job, defaultTab?: 'details' | 'prompt' | 'deliver') => void;
  onMoveStatus: (job: Job, nextStatus: JobStatus) => void;
  onAcceptJob: (job: Job) => void;
  onApproveJob: (job: Job) => void;
  onCloneJob: (job: Job) => void;
}

export const JobsKanbanView: React.FC<JobsKanbanViewProps> = ({
  jobs,
  clientsMap,
  role,
  busyJobId,
  onSelectJob,
  onMoveStatus,
  onAcceptJob,
  onApproveJob,
}) => {
  const isWorker = role === 'worker';
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<JobStatus | null>(null);

  const handleDrop = (colStatus: JobStatus) => {
    setDragOverCol(null);
    if (!isWorker || !draggingId) return;
    const job = jobs.find((j) => j.id === draggingId);
    setDraggingId(null);
    if (!job || job.status === colStatus) return;

    if (colStatus === 'delivered' && job.deliveries.length === 0) {
      onSelectJob(job, 'deliver');
      return;
    }
    onMoveStatus(job, colStatus);
  };

  return (
    <div className="flex gap-3.5 overflow-x-auto pb-4 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x">
      {STATUS_ORDER.map((colStatus) => {
        const meta = STATUS_META[colStatus];
        const colJobs = jobs.filter((j) => j.status === colStatus);
        const isOver = dragOverCol === colStatus;

        return (
          <div
            key={colStatus}
            onDragOver={(e) => {
              if (!isWorker) return;
              e.preventDefault();
              setDragOverCol(colStatus);
            }}
            onDragLeave={() => {
              if (dragOverCol === colStatus) setDragOverCol(null);
            }}
            onDrop={() => handleDrop(colStatus)}
            className={`snap-start shrink-0 w-[275px] xl:flex-1 xl:min-w-[230px] flex flex-col rounded-2xl border border-t-[3px] ${meta.columnAccent} transition ${
              isOver
                ? 'bg-indigo-50/70 dark:bg-indigo-500/10 border-indigo-400'
                : 'bg-slate-100/70 dark:bg-[#101520] border-slate-200/80 dark:border-slate-800'
            }`}
          >
            {/* Clean Column Header */}
            <div className="px-3.5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {meta.label}
                </h3>
              </div>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                {colJobs.length}
              </span>
            </div>

            {/* Cards */}
            <div className="px-2.5 pb-3 space-y-2.5 flex-1 min-h-[220px]">
              {colJobs.length === 0 ? (
                <div className="h-24 rounded-xl border border-dashed border-slate-300/70 dark:border-slate-800 flex items-center justify-center text-xs text-slate-400">
                  Trống
                </div>
              ) : (
                colJobs.map((job) => {
                  const client = clientsMap[job.clientId];
                  const clientColor = client?.color || '#4F46E5';
                  const priorityMeta = PRIORITY_META[job.priority];
                  const urgency = getDeadlineUrgency(job);
                  const isBusy = busyJobId === job.id;
                  const isNew = isJobNewForRole(job, role);

                  return (
                    <div
                      key={job.id}
                      draggable={isWorker}
                      onDragStart={() => setDraggingId(job.id)}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverCol(null);
                      }}
                      onClick={() => onSelectJob(job)}
                      className={`rounded-xl p-3.5 space-y-2.5 shadow-2xs hover:shadow-md transition cursor-pointer border ${
                        isNew
                          ? 'bg-indigo-50/45 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-500/60'
                          : 'bg-white dark:bg-[#151C2A] border-slate-200/90 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/50'
                      } ${draggingId === job.id ? 'opacity-50' : ''}`}
                    >
                      {/* Client + NEW + Priority */}
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {isNew && (
                            <span className="shrink-0 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-rose-600 text-white">
                              MỚI
                            </span>
                          )}
                          <span
                            className="inline-flex items-center gap-1.5 text-xs font-bold px-2 py-0.5 rounded-full truncate"
                            style={{ backgroundColor: `${clientColor}18`, color: clientColor }}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: clientColor }}
                            />
                            {job.clientName}
                          </span>
                        </div>
                        {job.priority !== 'normal' ? (
                          <span
                            className={`shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${priorityMeta.badgeClass}`}
                          >
                            {priorityMeta.label}
                          </span>
                        ) : (
                          <span className="shrink-0 text-[11px] font-semibold text-slate-400">
                            {job.videoCount} video
                          </span>
                        )}
                      </div>

                      {/* Title */}
                      <p className="font-bold text-sm text-slate-900 dark:text-white leading-snug line-clamp-2">
                        {job.title}
                      </p>

                      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                        <span className="inline-flex items-center gap-1">
                          <CalendarPlus className="w-3 h-3 shrink-0" />
                          Giao: {formatDateTimeShort(job.createdAt)}
                        </span>
                        <span className="shrink-0 font-bold text-slate-500 dark:text-slate-400">
                          {formatMonthLabel(getJobMonthKey(job))}
                        </span>
                      </div>

                      {job.status === 'revision' && job.revisions.length > 0 && (
                        <div className="text-xs leading-relaxed text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 rounded-lg p-2">
                          <p className="line-clamp-2">
                            <Wrench className="w-3 h-3 inline mr-1 -mt-0.5" />
                            {job.revisions[job.revisions.length - 1].note}
                          </p>
                        </div>
                      )}

                      {/* Footer: Deadline + Single main action */}
                      <div
                        className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span
                          className={`inline-flex items-center gap-1 text-xs ${
                            urgency === 'overdue'
                              ? 'text-rose-600 font-bold'
                              : urgency === 'soon'
                              ? 'text-amber-600 font-semibold'
                              : 'text-slate-400'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {formatDeadlineDisplay(job.deadline)}
                        </span>

                        {isWorker ? (
                          job.status === 'pending' ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onAcceptJob(job)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              Nhận
                            </button>
                          ) : job.status === 'in_progress' || job.status === 'revision' ? (
                            <button
                              type="button"
                              onClick={() => onSelectJob(job, 'deliver')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              Trả bài
                            </button>
                          ) : null
                        ) : (
                          job.status === 'delivered' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onApproveJob(job)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              Duyệt
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
