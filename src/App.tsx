import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import {
  apiAcceptJob,
  apiApproveJob,
  apiBootstrap,
  apiCreateJob,
  apiDeleteClient,
  apiDeleteJob,
  apiGenerateAiPrompt,
  apiMarkJobSeen,
  apiRequestRevision,
  apiSaveClient,
  apiSaveSettings,
  apiSubmitDelivery,
  apiTestTelegram,
  apiToggleComplete,
  apiUpdateJob,
  apiUpdateStatus,
  detectBackendMode,
  loadSavedSession,
  saveSession,
} from './services/api';
import {
  AppSettings,
  ClientProfile,
  Job,
  JobDraft,
  JobStatus,
  LinkItem,
  SessionUser,
  SettingsUpdatePayload,
} from './types';
import {
  exportJobsToCsv,
  formatMonthLabel,
  getCurrentMonthKey,
  getCurrentMonthNum,
  getCurrentYearKey,
  getDeadlineUrgency,
  getJobMonthKey,
  PRIORITY_META,
} from './utils/helpers';
import { LoginScreen } from './components/LoginScreen';
import { TopBar } from './components/TopBar';
import { FilterToolbar } from './components/FilterToolbar';
import { JobsTableView } from './components/JobsTableView';
import { JobsKanbanView } from './components/JobsKanbanView';
import { JobFormModal } from './components/JobFormModal';
import { JobDetailDrawer } from './components/JobDetailDrawer';
import { ClientsModal } from './components/ClientsModal';
import { SettingsModal } from './components/SettingsModal';

interface ToastState {
  id: number;
  type: 'success' | 'error';
  message: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  monthlyTargetVideos: 120,
  monthlyBudgetVnd: 6500000,
  workerDisplayName: 'Em Kha',
  partnerDisplayName: 'Anh Hiếu',
};

export function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('aivideohub_dark_mode');
    return saved === 'true';
  });

  const [backendReady, setBackendReady] = useState(false);
  const [session, setSession] = useState<SessionUser | null>(() => loadSavedSession());
  const [jobs, setJobs] = useState<Job[]>([]);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busyJobId, setBusyJobId] = useState<string | null>(null);

  // Filters & view state
  const [selectedYear, setSelectedYear] = useState<string>(getCurrentYearKey());
  const [selectedMonthNum, setSelectedMonthNum] = useState<string>(getCurrentMonthNum());
  const [selectedClientId, setSelectedClientId] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<JobStatus | 'all'>('all');
  const [urgentOnly, setUrgentOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>(() => {
    const saved = localStorage.getItem('aivideohub_view_mode');
    return saved === 'kanban' ? 'kanban' : 'table';
  });

  // Modals & Drawers
  const [jobModal, setJobModal] = useState<{
    mode: 'create' | 'edit' | 'clone';
    job?: Job | null;
  } | null>(null);
  const [detailState, setDetailState] = useState<{
    jobId: string;
    tab: 'details' | 'prompt' | 'deliver';
  } | null>(null);
  const [showClientsModal, setShowClientsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Toast
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3400);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('aivideohub_dark_mode', String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('aivideohub_view_mode', viewMode);
  }, [viewMode]);

  // Close overlays with Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (jobModal) setJobModal(null);
      else if (showClientsModal) setShowClientsModal(false);
      else if (showSettingsModal) setShowSettingsModal(false);
      else if (detailState) setDetailState(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jobModal, showClientsModal, showSettingsModal, detailState]);

  const fetchData = useCallback(
    async (activeSession: SessionUser, isSilent = false) => {
      if (isSilent) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await apiBootstrap(activeSession);
        setJobs(res.jobs || []);
        setClients(res.clients || []);
        setSettings(res.settings || DEFAULT_SETTINGS);
      } catch (err) {
        const e = err as Error & { code?: string };
        if (e.code === 'UNAUTHORIZED') {
          saveSession(null);
          setSession(null);
          showToast('error', 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
        } else {
          showToast('error', e.message || 'Không tải được dữ liệu.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    detectBackendMode().finally(() => setBackendReady(true));
  }, []);

  useEffect(() => {
    if (backendReady && session) {
      fetchData(session);
    }
  }, [backendReady, session, fetchData]);

  // Gentle auto-sync every 20 seconds when tab is active & no form modal is open
  useEffect(() => {
    if (!backendReady || !session) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && !jobModal && !showSettingsModal && !showClientsModal) {
        fetchData(session, true);
      }
    }, 20000);
    return () => clearInterval(timer);
  }, [backendReady, session, jobModal, showSettingsModal, showClientsModal, fetchData]);

  // Available years & per-month counts for dropdowns
  const availableYears = useMemo(() => {
    const set = new Set<string>([getCurrentYearKey()]);
    jobs.forEach((j) => {
      const mk = getJobMonthKey(j);
      if (mk.length >= 4) set.add(mk.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [jobs]);

  const monthCountsInYear = useMemo(() => {
    const map: Record<string, { jobs: number; videos: number }> = {};
    jobs.forEach((j) => {
      const mk = getJobMonthKey(j);
      const y = mk.slice(0, 4);
      const m = mk.slice(5, 7);
      if (selectedYear !== 'all' && y !== selectedYear) return;
      if (!map[m]) map[m] = { jobs: 0, videos: 0 };
      map[m].jobs += 1;
      map[m].videos += j.videoCount || 1;
    });
    return map;
  }, [jobs, selectedYear]);

  const periodLabel = useMemo(() => {
    if (selectedYear === 'all' && selectedMonthNum === 'all') return 'Tất cả thời gian';
    if (selectedYear === 'all') return `Tháng ${parseInt(selectedMonthNum, 10)} (mọi năm)`;
    if (selectedMonthNum === 'all') return `Cả năm ${selectedYear}`;
    return formatMonthLabel(`${selectedYear}-${selectedMonthNum}`);
  }, [selectedYear, selectedMonthNum]);

  const defaultModalMonthKey =
    selectedYear !== 'all' && selectedMonthNum !== 'all'
      ? `${selectedYear}-${selectedMonthNum}`
      : getCurrentMonthKey();

  const clientsMap = useMemo(() => {
    const map: Record<string, ClientProfile> = {};
    clients.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [clients]);

  const monthJobs = useMemo(() => {
    return jobs.filter((j) => {
      const mk = getJobMonthKey(j);
      const y = mk.slice(0, 4);
      const m = mk.slice(5, 7);
      if (selectedYear !== 'all' && y !== selectedYear) return false;
      if (selectedMonthNum !== 'all' && m !== selectedMonthNum) return false;
      return true;
    });
  }, [jobs, selectedYear, selectedMonthNum]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthJobs
      .filter((j) => {
        if (selectedClientId !== 'all' && j.clientId !== selectedClientId) return false;
        if (selectedStatus !== 'all' && j.status !== selectedStatus) return false;
        if (urgentOnly) {
          const urg = getDeadlineUrgency(j);
          const isHighPrio = j.priority === 'urgent' || j.priority === 'high';
          if (!isHighPrio && urg !== 'overdue' && urg !== 'soon') return false;
        }
        if (q) {
          const hay = `${j.code} ${j.title} ${j.clientName} ${j.requirements} ${j.aiTool}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Always sort newest assigned job on top and oldest at the bottom
        if (urgentOnly) {
          const pa = PRIORITY_META[a.priority].order;
          const pb = PRIORITY_META[b.priority].order;
          if (pa !== pb) return pa - pb;
        }
        return (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0);
      });
  }, [monthJobs, selectedClientId, selectedStatus, urgentOnly, searchQuery]);

  const activeDetailJob = useMemo(
    () => (detailState ? jobs.find((j) => j.id === detailState.jobId) || null : null),
    [detailState, jobs]
  );

  const handleSelectJob = useCallback(
    (job: Job, tab: 'details' | 'prompt' | 'deliver' = 'details') => {
      setDetailState({ jobId: job.id, tab });
      if (!session) return;
      const now = new Date().toISOString();
      // Optimistically clear "MỚI" badge immediately when clicked
      setJobs((prev) =>
        prev.map((j) => {
          if (j.id !== job.id) return j;
          const baseSeen = j.seenBy
            ? { ...j.seenBy }
            : {
                worker: j.acceptedAt || '',
                partner: j.status !== 'delivered' ? j.createdAt || now : '',
              };
          baseSeen[session.role] = now;
          return { ...j, seenBy: baseSeen };
        })
      );
      apiMarkJobSeen(session, job.id).catch(() => {});
    },
    [session]
  );

  // Handlers
  const upsertJobLocal = (updated: Job) => {
    setJobs((prev) => {
      const exists = prev.some((j) => j.id === updated.id);
      if (exists) return prev.map((j) => (j.id === updated.id ? updated : j));
      return [updated, ...prev];
    });
  };

  const handleCreateOrUpdateJob = async (draft: JobDraft) => {
    if (!session) return;
    if (draft.id) {
      const updated = await apiUpdateJob(session, { ...draft, id: draft.id });
      upsertJobLocal(updated);
      showToast('success', `Đã cập nhật ${updated.code}!`);
    } else {
      const created = await apiCreateJob(session, draft);
      upsertJobLocal(created);
      showToast('success', `Đã tạo ${created.code} cho ${created.clientName}!`);
    }
  };

  const handleQuickAddClient = async (name: string, color: string) => {
    if (!session) throw new Error('Chưa đăng nhập.');
    const created = await apiSaveClient(session, { name, color });
    setClients((prev) => [...prev, created]);
    showToast('success', `Đã thêm thẻ khách "${created.name}"`);
    return created;
  };

  const handleAcceptJob = async (job: Job) => {
    if (!session) return;
    setBusyJobId(job.id);
    try {
      const updated = await apiAcceptJob(session, job.id);
      upsertJobLocal(updated);
      showToast('success', `Đã nhận ${updated.code} — Chuyển sang Đang làm!`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Lỗi khi nhận Job.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleMoveStatus = async (job: Job, status: JobStatus) => {
    if (!session) return;
    setBusyJobId(job.id);
    try {
      const updated = await apiUpdateStatus(session, job.id, status);
      upsertJobLocal(updated);
      showToast('success', `Đã chuyển ${updated.code} sang trạng thái mới.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Không đổi được trạng thái.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleSubmitDelivery = async (job: Job, links: LinkItem[], note: string) => {
    if (!session) return;
    const updated = await apiSubmitDelivery(session, job.id, links, note);
    upsertJobLocal(updated);
    showToast('success', `Đã trả bài ${updated.code} — Chờ đối tác duyệt!`);
  };

  const handleApproveJob = async (job: Job) => {
    if (!session) return;
    setBusyJobId(job.id);
    try {
      const updated = await apiApproveJob(session, job.id);
      upsertJobLocal(updated);
      showToast('success', `Đã duyệt hoàn thành ${updated.code} (+${updated.videoCount} video vào KPI)!`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Không thể duyệt Job.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleToggleComplete = async (job: Job) => {
    if (!session) return;
    setBusyJobId(job.id);
    try {
      const updated = await apiToggleComplete(session, job.id);
      upsertJobLocal(updated);
      if (updated.status === 'completed') {
        showToast('success', `Đã tick hoàn thành ${updated.code} (+${updated.videoCount} video)!`);
      } else {
        showToast('success', `Đã bỏ tick ${updated.code} — Chuyển về Đang làm.`);
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleChangeJobClient = async (job: Job, client: ClientProfile) => {
    if (!session) return;
    setBusyJobId(job.id);
    try {
      const updated = await apiUpdateJob(session, {
        id: job.id,
        clientId: client.id,
        clientName: client.name,
      });
      upsertJobLocal(updated);
      showToast('success', `Đã gắn tag "${client.name}" cho ${updated.code}`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Không gắn được tag.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleRequestRevision = async (job: Job, note: string) => {
    if (!session) return;
    const updated = await apiRequestRevision(session, job.id, note);
    upsertJobLocal(updated);
    showToast('success', `Đã gửi yêu cầu sửa cho ${updated.code}!`);
  };

  const handleDeleteJob = async (job: Job) => {
    if (!session) return;
    await apiDeleteJob(session, job.id);
    setJobs((prev) => prev.filter((j) => j.id !== job.id));
    showToast('success', `Đã xóa ${job.code}.`);
  };

  const handleSaveClient = async (payload: Partial<ClientProfile> & { name: string }) => {
    if (!session) return;
    const saved = await apiSaveClient(session, payload);
    setClients((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      if (exists) return prev.map((c) => (c.id === saved.id ? saved : c));
      return [...prev, saved];
    });
  };

  const handleDeleteClient = async (id: string) => {
    if (!session) return;
    await apiDeleteClient(session, id);
    setClients((prev) => prev.filter((c) => c.id !== id));
    if (selectedClientId === id) setSelectedClientId('all');
  };

  const handleSaveSettings = async (payload: SettingsUpdatePayload) => {
    if (!session) return;
    await apiSaveSettings(session, payload);
    await fetchData(session, true);
  };

  const handleLogout = () => {
    saveSession(null);
    setSession(null);
    setDetailState(null);
    setJobModal(null);
    setShowClientsModal(false);
    setShowSettingsModal(false);
  };

  if (!backendReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA] dark:bg-[#0B0E14] text-slate-400">
        <Loader2 className="w-7 h-7 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (!session) {
    return (
      <LoginScreen
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onLoginSuccess={(s) => setSession(s)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] dark:bg-[#0B0E14]">
      <TopBar
        session={session}
        settings={settings}
        monthJobs={monthJobs}
        periodLabel={periodLabel}
        isSingleMonth={selectedYear !== 'all' && selectedMonthNum !== 'all'}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        refreshing={refreshing}
        onRefresh={() => fetchData(session, true)}
        onOpenCreateJob={() => setJobModal({ mode: 'create' })}
        onOpenClients={() => setShowClientsModal(true)}
        onOpenSettings={() => setShowSettingsModal(true)}
        onExportCsv={() => exportJobsToCsv(monthJobs, periodLabel)}
        onLogout={handleLogout}
      />

      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 py-6 space-y-5 ${
          viewMode === 'kanban' ? 'max-w-[1400px]' : 'max-w-6xl'
        }`}
      >
        <FilterToolbar
          role={session.role}
          clients={clients}
          monthJobs={monthJobs}
          availableYears={availableYears}
          selectedYear={selectedYear}
          onSelectYear={setSelectedYear}
          selectedMonthNum={selectedMonthNum}
          onSelectMonthNum={setSelectedMonthNum}
          monthCountsInYear={monthCountsInYear}
          periodLabel={periodLabel}
          selectedClientId={selectedClientId}
          onSelectClientId={setSelectedClientId}
          selectedStatus={selectedStatus}
          onSelectStatus={setSelectedStatus}
          urgentOnly={urgentOnly}
          onToggleUrgentOnly={() => setUrgentOnly((v) => !v)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onQuickAddClient={handleQuickAddClient}
        />

        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-7 h-7 animate-spin text-indigo-500" />
            <p className="text-xs font-semibold">Đang đồng bộ danh sách Job...</p>
          </div>
        ) : viewMode === 'table' ? (
          <JobsTableView
            jobs={filteredJobs}
            clients={clients}
            clientsMap={clientsMap}
            role={session.role}
            busyJobId={busyJobId}
            onSelectJob={handleSelectJob}
            onAcceptJob={handleAcceptJob}
            onApproveJob={handleApproveJob}
            onToggleComplete={handleToggleComplete}
            onMoveStatus={handleMoveStatus}
            onChangeJobClient={handleChangeJobClient}
            onQuickAddClient={handleQuickAddClient}
            onCloneJob={(job) => setJobModal({ mode: 'clone', job })}
          />
        ) : (
          <JobsKanbanView
            jobs={filteredJobs}
            clientsMap={clientsMap}
            role={session.role}
            busyJobId={busyJobId}
            onSelectJob={handleSelectJob}
            onMoveStatus={handleMoveStatus}
            onAcceptJob={handleAcceptJob}
            onApproveJob={handleApproveJob}
            onCloneJob={(job) => setJobModal({ mode: 'clone', job })}
          />
        )}
      </main>

      {/* Create / Edit / Clone Job Modal */}
      {jobModal && (
        <JobFormModal
          mode={jobModal.mode}
          initialJob={jobModal.job}
          clients={clients}
          defaultMonthKey={defaultModalMonthKey}
          onClose={() => setJobModal(null)}
          onSubmit={handleCreateOrUpdateJob}
          onQuickAddClient={handleQuickAddClient}
        />
      )}

      {/* Slide-over Job Detail + Antigravity Prompt + Delivery Drawer */}
      {activeDetailJob && (
        <JobDetailDrawer
          job={activeDetailJob}
          client={clientsMap[activeDetailJob.clientId]}
          role={session.role}
          settings={settings}
          initialTab={detailState?.tab || 'details'}
          onClose={() => setDetailState(null)}
          onEdit={(job) => setJobModal({ mode: 'edit', job })}
          onClone={(job) => setJobModal({ mode: 'clone', job })}
          onDelete={handleDeleteJob}
          onAccept={handleAcceptJob}
          onChangeStatus={handleMoveStatus}
          onSubmitDelivery={handleSubmitDelivery}
          onApprove={handleApproveJob}
          onRequestRevision={handleRequestRevision}
          onGenerateAiPrompt={(basePrompt, presetLabel) =>
            apiGenerateAiPrompt(session, basePrompt, presetLabel, settings.geminiModel)
          }
          onOpenSettings={() => {
            setDetailState(null);
            setShowSettingsModal(true);
          }}
        />
      )}

      {/* Worker-only Client Profiles Modal */}
      {showClientsModal && session.role === 'worker' && (
        <ClientsModal
          clients={clients}
          onClose={() => setShowClientsModal(false)}
          onSaveClient={handleSaveClient}
          onDeleteClient={handleDeleteClient}
        />
      )}

      {/* Worker-only Settings Modal */}
      {showSettingsModal && session.role === 'worker' && (
        <SettingsModal
          settings={settings}
          onClose={() => setShowSettingsModal(false)}
          onSaveSettings={handleSaveSettings}
          onTestTelegram={(botToken, chatId) => apiTestTelegram(session, botToken, chatId)}
          onReloadAll={() => fetchData(session, true)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-[60] max-w-sm animate-modal-in">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold ${
              toast.type === 'success'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-800 dark:border-slate-200'
                : 'bg-rose-600 text-white border-rose-500'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
