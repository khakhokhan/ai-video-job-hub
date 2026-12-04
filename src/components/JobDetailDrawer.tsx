import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clapperboard,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Loader2,
  Play,
  Puzzle,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Video,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import {
  AppSettings,
  ClientProfile,
  Job,
  JobStatus,
  LinkItem,
  PromptPresetId,
  Role,
} from '../types';
import {
  detectLinkSource,
  formatAssignedTime,
  formatDateTimeShort,
  formatDeadlineDisplay,
  formatMonthLabel,
  getDeadlineUrgency,
  getJobMonthKey,
  parseMediaPreview,
  PRIORITY_META,
  STATUS_META,
  STATUS_ORDER,
  uid,
} from '../utils/helpers';
import { buildAntigravityPrompt, PROMPT_PRESETS } from '../utils/promptBuilder';
import { LinkListEditor } from './LinkListEditor';
import { MediaPreviewFrame } from './MediaPreviewFrame';

interface JobDetailDrawerProps {
  job: Job;
  client?: ClientProfile;
  role: Role;
  settings: AppSettings;
  initialTab?: 'details' | 'prompt' | 'deliver';
  onClose: () => void;
  onEdit: (job: Job) => void;
  onClone: (job: Job) => void;
  onDelete: (job: Job) => Promise<void>;
  onAccept: (job: Job) => Promise<void>;
  onChangeStatus: (job: Job, status: JobStatus) => Promise<void>;
  onSubmitDelivery: (job: Job, links: LinkItem[], note: string) => Promise<void>;
  onApprove: (job: Job) => Promise<void>;
  onRequestRevision: (job: Job, note: string) => Promise<void>;
  onGenerateAiPrompt: (basePrompt: string, presetLabel: string) => Promise<string>;
  onOpenSettings: () => void;
}

export const JobDetailDrawer: React.FC<JobDetailDrawerProps> = ({
  job,
  client,
  role,
  settings,
  initialTab = 'details',
  onClose,
  onEdit,
  onClone,
  onDelete,
  onAccept,
  onChangeStatus,
  onSubmitDelivery,
  onApprove,
  onRequestRevision,
  onGenerateAiPrompt,
  onOpenSettings,
}) => {
  const isWorker = role === 'worker';
  const [activeTab, setActiveTab] = useState<'details' | 'prompt' | 'deliver'>(
    isWorker ? initialTab : 'details'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Track which delivery link is currently previewed inline (default: latest delivery's first link!)
  const latestDeliveryLinkId = useMemo(() => {
    if (!job.deliveries || job.deliveries.length === 0) return null;
    const latest = job.deliveries[job.deliveries.length - 1];
    const first = latest?.links?.[0];
    if (!first) return null;
    return parseMediaPreview(first.url).kind !== 'none' ? first.id : null;
  }, [job.deliveries]);

  const [activeDeliveryPreviewId, setActiveDeliveryPreviewId] = useState<string | null>(
    latestDeliveryLinkId
  );

  // Track which input Drive link (if any) is expanded for inline preview
  const [activeInputPreviewId, setActiveInputPreviewId] = useState<string | null>(null);

  useEffect(() => {
    setActiveDeliveryPreviewId(latestDeliveryLinkId);
    setActiveInputPreviewId(null);
  }, [job.id, latestDeliveryLinkId]);

  // Delivery form state (Worker)
  const [deliveryLinks, setDeliveryLinks] = useState<LinkItem[]>([
    { id: uid('dl'), label: `Bản V${(job.deliveries?.length || 0) + 1}`, url: '' },
  ]);
  const [deliveryNote, setDeliveryNote] = useState('');
  const [deliveryErr, setDeliveryErr] = useState('');

  // Revision form state (Partner)
  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [revisionNote, setRevisionNote] = useState('');
  const [revisionErr, setRevisionErr] = useState('');

  // Confirm delete state (Worker)
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Auto-pick best Antigravity Prompt preset matching the client's real style bible!
  const detectDefaultPreset = (j: Job): PromptPresetId => {
    if (j.status === 'revision' && j.revisions.length > 0) return 'revision_fix';
    const name = (j.clientName || '').toLowerCase();
    if (name.includes('kim')) return 'kimmy_editorial';
    if (name.includes('mai')) return 'mai_fitness';
    if (name.includes('thanh')) return 'thanh_storytelling';
    return 'general_ai';
  };

  // Antigravity Prompt Builder state (Worker only)
  const [presetId, setPresetId] = useState<PromptPresetId>(() => detectDefaultPreset(job));

  useEffect(() => {
    setPresetId(detectDefaultPreset(job));
  }, [job.id, job.clientName, job.status]);

  const generatedTemplatePrompt = useMemo(
    () => buildAntigravityPrompt(job, client, presetId, settings.customPromptTemplate),
    [job, client, presetId, settings.customPromptTemplate]
  );

  const [promptText, setPromptText] = useState(generatedTemplatePrompt);
  const [aiExpanding, setAiExpanding] = useState(false);
  const [aiError, setAiError] = useState('');
  const [promptCopied, setPromptCopied] = useState(false);

  useEffect(() => {
    setPromptText(generatedTemplatePrompt);
    setAiError('');
  }, [generatedTemplatePrompt]);

  useEffect(() => {
    setActiveTab(isWorker ? initialTab : 'details');
  }, [job.id, initialTab, isWorker]);

  const handleCopyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId((curr) => (curr === key ? null : curr)), 1600);
    } catch {
      // Fallback
    }
  };

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(promptText);
    setPromptCopied(true);
    setTimeout(() => setPromptCopied(false), 2000);
  };

  const handleExpandWithGemini = async () => {
    setAiError('');
    setAiExpanding(true);
    try {
      const preset = PROMPT_PRESETS.find((p) => p.id === presetId);
      const enhanced = await onGenerateAiPrompt(promptText, preset?.label || 'Video AI');
      setPromptText(enhanced);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Không gọi được Gemini AI.');
    } finally {
      setAiExpanding(false);
    }
  };

  const handleDeliverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeliveryErr('');
    const valid = deliveryLinks.filter((l) => l.url.trim());
    if (valid.length === 0) {
      setDeliveryErr('Vui lòng dán ít nhất 1 link Google Drive thành phẩm.');
      return;
    }
    setBusy(true);
    try {
      await onSubmitDelivery(job, valid, deliveryNote);
      setDeliveryLinks([
        { id: uid('dl'), label: `Bản V${(job.deliveries?.length || 0) + 2}`, url: '' },
      ]);
      setDeliveryNote('');
      setActiveTab('details');
    } catch (err) {
      setDeliveryErr(err instanceof Error ? err.message : 'Trả bài thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevisionErr('');
    if (!revisionNote.trim()) {
      setRevisionErr('Vui lòng ghi rõ những điểm cần chỉnh sửa.');
      return;
    }
    setBusy(true);
    try {
      await onRequestRevision(job, revisionNote.trim());
      setRevisionNote('');
      setShowRevisionForm(false);
    } catch (err) {
      setRevisionErr(err instanceof Error ? err.message : 'Gửi yêu cầu sửa thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const statusMeta = STATUS_META[job.status];
  const priorityMeta = PRIORITY_META[job.priority];
  const urgency = getDeadlineUrgency(job);
  const clientColor = client?.color || '#4F46E5';

  const canPartnerEdit = true;

  const renderDeliveryHistorySection = () => (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          Thành phẩm đã trả — Xem trực tiếp ({job.deliveries.length})
        </h3>
        {isWorker && (
          <button
            type="button"
            onClick={() => setActiveTab('deliver')}
            className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            + Nộp bản mới
          </button>
        )}
      </div>

      {job.deliveries.length === 0 ? (
        <div className="p-3.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 text-center">
          Chưa có link thành phẩm nào được nộp.
        </div>
      ) : (
        <div className="space-y-3">
          {[...job.deliveries].reverse().map((del) => (
            <div
              key={del.id}
              className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/30 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                  Phiên bản {del.version}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {formatDateTimeShort(del.submittedAt)}
                </span>
              </div>
              {del.note && (
                <p className="text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                  {del.note}
                </p>
              )}
              <div className="space-y-2.5">
                {del.links.map((lnk) => {
                  const canPreview = parseMediaPreview(lnk.url).kind !== 'none';
                  const isOpen = activeDeliveryPreviewId === lnk.id;
                  return (
                    <div key={lnk.id} className="space-y-2">
                      <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900/90 px-3 py-2 rounded-xl border border-emerald-200/70 dark:border-emerald-500/20">
                        <a
                          href={lnk.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:underline truncate"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{lnk.label || lnk.url}</span>
                        </a>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {canPreview && (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveDeliveryPreviewId(isOpen ? null : lnk.id)
                              }
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg transition cursor-pointer ${
                                isOpen
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                              }`}
                            >
                              {isOpen ? (
                                <>
                                  <EyeOff className="w-3 h-3" />
                                  Thu gọn
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3 h-3" />
                                  Xem ngay
                                </>
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopyText(lnk.url, lnk.id)}
                            className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
                          >
                            {copiedId === lnk.id ? 'Đã copy!' : 'Copy'}
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <MediaPreviewFrame
                          url={lnk.url}
                          label={`${del.version} — ${lnk.label || job.title}`}
                          aspectRatio={job.aspectRatio}
                          onClose={() => setActiveDeliveryPreviewId(null)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const showDeliveriesOnTop =
    job.deliveries.length > 0 && (job.status === 'delivered' || job.status === 'completed');

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-950/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-[#131823] h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col animate-slide-in-right"
      >
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                  {job.code}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full"
                  style={{ backgroundColor: `${clientColor}18`, color: clientColor }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: clientColor }} />
                  {job.clientName}
                </span>
                <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full ${statusMeta.badgeBg}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                  {statusMeta.label}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                  {formatMonthLabel(getJobMonthKey(job))}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                  {job.videoCount} video
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                {job.title}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {(isWorker || canPartnerEdit) && (
                <button
                  type="button"
                  onClick={() => onEdit(job)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-xs sm:text-sm font-bold transition cursor-pointer"
                  title="Sửa đề bài / Bổ sung link Drive"
                >
                  <Edit3 className="w-4 h-4" />
                  Sửa / Thêm link
                </button>
              )}
              <button
                type="button"
                onClick={() => onClone(job)}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                title="Nhân bản thành Job mới"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tabs (Worker gets 3 tabs including Prompt Antigravity & Deliver; Partner sees only clean details) */}
          {isWorker && (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-bold transition cursor-pointer ${
                  activeTab === 'details'
                    ? 'bg-white dark:bg-[#192030] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Đề bài & Link
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('prompt')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-sm font-bold transition cursor-pointer ${
                  activeTab === 'prompt'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Prompt AI
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('deliver')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-sm font-bold transition cursor-pointer ${
                  activeTab === 'deliver'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'
                }`}
              >
                <Send className="w-4 h-4" />
                Trả bài (V{(job.deliveries?.length || 0) + 1})
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === 'details' && (
            <>
              {/* Put finished video player right on top when waiting for review or completed */}
              {showDeliveriesOnTop && renderDeliveryHistorySection()}

              {/* Revision Alert Banner if any */}
              {job.revisions.length > 0 && (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                    <Wrench className="w-4 h-4" />
                    Yêu cầu chỉnh sửa từ Đối tác ({job.revisions.length} vòng)
                  </div>
                  <div className="space-y-2">
                    {[...job.revisions].reverse().map((rev) => (
                      <div
                        key={rev.id}
                        className="text-xs bg-white/80 dark:bg-slate-900/70 rounded-xl p-2.5 border border-rose-200/70 dark:border-rose-500/20"
                      >
                        <div className="flex items-center justify-between text-[11px] text-rose-600 dark:text-rose-400 font-semibold mb-1">
                          <span>Vòng sửa #{rev.round}</span>
                          <span>{formatDateTimeShort(rev.requestedAt)}</span>
                        </div>
                        <p className="text-slate-800 dark:text-slate-100 whitespace-pre-wrap leading-relaxed">
                          {rev.note}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Meta Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <MetaBox
                  label="Thời gian giao"
                  value={formatAssignedTime(job.createdAt)}
                />
                <MetaBox
                  label="Ưu tiên"
                  value={
                    <span className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-md ${priorityMeta.badgeClass}`}>
                      {priorityMeta.label}
                    </span>
                  }
                />
                <MetaBox
                  label="Deadline"
                  value={
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        urgency === 'overdue'
                          ? 'text-rose-600 dark:text-rose-400'
                          : urgency === 'soon'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {urgency === 'overdue' || urgency === 'soon' ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      {formatDeadlineDisplay(job.deadline)}
                    </span>
                  }
                />
                <MetaBox
                  label="Khung hình / AI"
                  value={`${job.aspectRatio || '9:16'}${job.aiTool ? ` • ${job.aiTool}` : ''}`}
                />
              </div>

              {/* Client Profile Preset Card */}
              {client && (client.styleNotes || client.voiceStyle || client.defaultDriveFolder || (isWorker && client.internalNotes)) && (
                <div
                  className="rounded-2xl p-3.5 border space-y-1.5"
                  style={{
                    borderColor: `${clientColor}35`,
                    backgroundColor: `${clientColor}08`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: clientColor }}>
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: clientColor }} />
                      Hồ sơ mẫu: {client.name}
                    </span>
                    {client.defaultDriveFolder && (
                      <a
                        href={client.defaultDriveFolder}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        Kho Drive riêng
                      </a>
                    )}
                  </div>
                  {client.styleNotes && (
                    <p className="text-xs text-slate-700 dark:text-slate-200">
                      <strong className="text-slate-500 dark:text-slate-400">Style:</strong> {client.styleNotes}
                    </p>
                  )}
                  {client.voiceStyle && (
                    <p className="text-xs text-slate-700 dark:text-slate-200">
                      <strong className="text-slate-500 dark:text-slate-400">Giọng / Tông:</strong> {client.voiceStyle}
                    </p>
                  )}
                  {isWorker && client.internalNotes && (
                    <p className="text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-500/15 px-2.5 py-1.5 rounded-lg mt-1">
                      <strong>Ghi chú nội bộ (ẩn với đối tác):</strong> {client.internalNotes}
                    </p>
                  )}
                </div>
              )}

              {/* Requirements */}
              <div className="space-y-1.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Yêu cầu cho Job
                </h3>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap leading-relaxed">
                  {job.requirements || (
                    <span className="text-slate-400 italic">Không có ghi chú thêm — làm theo Link Mẫu.</span>
                  )}
                </div>
              </div>

              {/* All 5 Drive Links Groups */}
              <div className="space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Tài nguyên Google Drive (5 nhóm)
                </h3>

                <DriveLinkGroup
                  title="1. Link Video gốc"
                  icon={<Video className="w-4 h-4 text-sky-500" />}
                  links={job.videoLinks}
                  aspectRatio={job.aspectRatio}
                  copiedId={copiedId}
                  onCopy={handleCopyText}
                  activePreviewId={activeInputPreviewId}
                  onTogglePreview={(id) =>
                    setActiveInputPreviewId((curr) => (curr === id ? null : id))
                  }
                />
                <DriveLinkGroup
                  title="2. Link Hình ảnh"
                  icon={<ImageIcon className="w-4 h-4 text-emerald-500" />}
                  links={job.imageLinks}
                  aspectRatio={job.aspectRatio}
                  copiedId={copiedId}
                  onCopy={handleCopyText}
                  activePreviewId={activeInputPreviewId}
                  onTogglePreview={(id) =>
                    setActiveInputPreviewId((curr) => (curr === id ? null : id))
                  }
                />
                <DriveLinkGroup
                  title="3. Link Cảnh trám (B-roll / Cutaway)"
                  icon={<Clapperboard className="w-4 h-4 text-violet-500" />}
                  links={job.brollLinks}
                  aspectRatio={job.aspectRatio}
                  copiedId={copiedId}
                  onCopy={handleCopyText}
                  activePreviewId={activeInputPreviewId}
                  onTogglePreview={(id) =>
                    setActiveInputPreviewId((curr) => (curr === id ? null : id))
                  }
                  highlight
                />
                <DriveLinkGroup
                  title="4. Link Mẫu cần thực hiện theo"
                  icon={<Layers className="w-4 h-4 text-amber-500" />}
                  links={job.referenceLinks}
                  aspectRatio={job.aspectRatio}
                  copiedId={copiedId}
                  onCopy={handleCopyText}
                  activePreviewId={activeInputPreviewId}
                  onTogglePreview={(id) =>
                    setActiveInputPreviewId((curr) => (curr === id ? null : id))
                  }
                />
                <DriveLinkGroup
                  title="5. Link Yếu tố (Logo / Nhạc / Voice / Assets)"
                  icon={<Puzzle className="w-4 h-4 text-rose-500" />}
                  links={job.elementLinks}
                  aspectRatio={job.aspectRatio}
                  copiedId={copiedId}
                  onCopy={handleCopyText}
                  activePreviewId={activeInputPreviewId}
                  onTogglePreview={(id) =>
                    setActiveInputPreviewId((curr) => (curr === id ? null : id))
                  }
                />
              </div>

              {/* Delivery History (when not already promoted to top) */}
              {!showDeliveriesOnTop && renderDeliveryHistorySection()}

              {/* Partner Revision Request Box */}
              {!isWorker && showRevisionForm && (
                <form
                  onSubmit={handleRevisionSubmit}
                  className="p-4 rounded-2xl bg-rose-50/80 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 space-y-3 animate-modal-in"
                >
                  <label className="block text-xs font-bold text-rose-700 dark:text-rose-300">
                    Nhập nội dung cần chỉnh sửa (sẽ gửi báo ngay cho Editor qua Telegram)
                  </label>
                  <textarea
                    rows={3}
                    value={revisionNote}
                    onChange={(e) => setRevisionNote(e.target.value)}
                    placeholder="VD: Giây 0:10 đổi sang clip cảnh trám khác mượt hơn, tăng cỡ chữ đoạn cuối..."
                    className="w-full p-3 text-xs sm:text-sm rounded-xl border border-rose-200 dark:border-rose-500/40 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                  {revisionErr && <p className="text-xs text-rose-600">{revisionErr}</p>}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRevisionForm(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-white/70 cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wrench className="w-3.5 h-3.5" />}
                      Gửi yêu cầu sửa
                    </button>
                  </div>
                </form>
              )}

              {/* Worker manual status switcher + Delete */}
              {isWorker && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Đổi trạng thái nhanh:
                    </span>
                    <select
                      value={job.status}
                      disabled={busy}
                      onChange={async (e) => {
                        setBusy(true);
                        try {
                          await onChangeStatus(job, e.target.value as JobStatus);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 cursor-pointer"
                    >
                      {STATUS_ORDER.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa Job
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-rose-600 font-semibold">Xác nhận xóa?</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await onDelete(job);
                            onClose();
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Xóa hẳn
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* TAB 2 (WORKER ONLY): ANTIGRAVITY PROMPT GENERATOR */}
          {isWorker && activeTab === 'prompt' && (
            <div className="space-y-4">
              {/* Compact Preset Selector + Main Actions */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Chọn kiểu Prompt cho Antigravity
                  </label>
                  <select
                    value={presetId}
                    onChange={(e) => setPresetId(e.target.value as PromptPresetId)}
                    className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    {PROMPT_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} ({p.badge})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                      promptCopied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                    }`}
                  >
                    {promptCopied ? (
                      <>
                        <Check className="w-4 h-4" />
                        Đã Copy! Dán vào Antigravity thôi
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copy Prompt sang Antigravity
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={aiExpanding}
                    onClick={handleExpandWithGemini}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-violet-300 dark:border-violet-500/40 bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 hover:bg-violet-100 text-xs font-bold transition cursor-pointer disabled:opacity-60"
                  >
                    {aiExpanding ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Đang viết sâu...
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-3.5 h-3.5" />
                        Viết sâu bằng AI
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPromptText(generatedTemplatePrompt);
                      setAiError('');
                    }}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title="Khôi phục bản mẫu mặc định"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {aiError && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
                  <span>{aiError}</span>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="shrink-0 font-bold underline cursor-pointer"
                  >
                    Mở Cài đặt AI
                  </button>
                </div>
              )}

              {/* Big Readable Prompt Box immediately visible */}
              <textarea
                rows={22}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-slate-800 dark:text-slate-100 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {/* TAB 3 (WORKER ONLY): SUBMIT DELIVERY */}
          {isWorker && activeTab === 'deliver' && (
            <form onSubmit={handleDeliverySubmit} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/30">
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  Trả bài phiên bản V{(job.deliveries?.length || 0) + 1} cho {job.clientName} ({job.videoCount} video)
                </p>
                <p className="text-xs text-emerald-900/75 dark:text-emerald-200/80 mt-0.5">
                  Sau khi bấm nộp, trạng thái Job tự chuyển sang <strong>Đã trả bài (Chờ duyệt)</strong> và có thể gửi báo Telegram cho đối tác vào duyệt.
                </p>
              </div>

              <LinkListEditor
                title="Link Google Drive thành phẩm"
                subtitle="Nhớ bật quyền chia sẻ 'Bất kỳ ai có đường liên kết → Người xem' để đối tác xem video trực tiếp trên web"
                icon={<CheckCircle2 className="w-4 h-4" />}
                accentClass="text-emerald-600 dark:text-emerald-400"
                links={deliveryLinks}
                onChange={setDeliveryLinks}
                labelPlaceholder="VD: Video hoàn chỉnh V1"
              />

              {/* Live inline preview while submitting delivery */}
              {deliveryLinks.some((l) => parseMediaPreview(l.url).kind !== 'none') && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Xem trước trình phát (kiểm tra trước khi gửi cho Đối tác):
                  </p>
                  {deliveryLinks
                    .filter((l) => parseMediaPreview(l.url).kind !== 'none')
                    .slice(0, 1)
                    .map((l) => (
                      <MediaPreviewFrame
                        key={l.id}
                        url={l.url}
                        label={l.label || 'Bản xem trước thành phẩm'}
                        aspectRatio={job.aspectRatio}
                        compact
                      />
                    ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Ghi chú bàn giao (tùy chọn)
                </label>
                <textarea
                  rows={3}
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  placeholder="VD: Đã làm đúng nhịp link mẫu, chèn đủ cảnh trám và chuẩn âm thanh. Mời đối tác xem duyệt!"
                  className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {deliveryErr && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{deliveryErr}</p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Xác nhận trả bài V{(job.deliveries?.length || 0) + 1}
              </button>
            </form>
          )}
        </div>

        {/* Sticky Bottom Action Bar */}
        {activeTab === 'details' && (
          <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0F141F] shrink-0 flex flex-wrap items-center justify-between gap-2.5">
            {isWorker ? (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('prompt')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-sm font-bold hover:bg-indigo-100 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Viết Prompt Antigravity
                </button>

                <div className="flex items-center gap-2 ml-auto">
                  {job.status === 'pending' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await onAccept(job);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
                      Nhận Job ngay
                    </button>
                  )}

                  {(job.status === 'in_progress' || job.status === 'revision' || job.status === 'pending') && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('deliver')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      Trả link thành phẩm
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  {job.status === 'delivered'
                    ? 'Em Kha đã nộp bài — mời Anh Hiếu xem video rồi duyệt hoặc báo sửa.'
                    : job.status === 'completed'
                    ? `Đã chốt hoàn thành (+${job.videoCount} video vào KPI tháng).`
                    : 'Đang theo dõi tiến độ thực hiện Job.'}
                </span>

                {job.status === 'delivered' && (
                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => setShowRevisionForm((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-sm font-bold hover:bg-rose-100 cursor-pointer"
                    >
                      <Wrench className="w-4 h-4" />
                      Yêu cầu sửa
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await onApprove(job);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      Duyệt hoàn thành
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const MetaBox: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">{label}</p>
    <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{value}</div>
  </div>
);

const DriveLinkGroup: React.FC<{
  title: string;
  icon: React.ReactNode;
  links: LinkItem[];
  aspectRatio?: string;
  copiedId: string | null;
  onCopy: (text: string, id: string) => void;
  activePreviewId: string | null;
  onTogglePreview: (id: string) => void;
  highlight?: boolean;
}> = ({
  title,
  icon,
  links,
  aspectRatio,
  copiedId,
  onCopy,
  activePreviewId,
  onTogglePreview,
  highlight,
}) => {
  return (
    <div
      className={`rounded-xl border p-3 space-y-2 ${
        highlight
          ? 'border-violet-200/90 dark:border-violet-500/30 bg-violet-50/40 dark:bg-violet-500/5'
          : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/40'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
          {icon}
          <span>{title}</span>
        </div>
        <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
          {links.length} link
        </span>
      </div>

      {links.length === 0 ? (
        <p className="text-xs text-slate-400 dark:text-slate-500 italic pl-6">Không đính kèm</p>
      ) : (
        <div className="space-y-2">
          {links.map((item, idx) => {
            const canPreview = parseMediaPreview(item.url).kind !== 'none';
            const isOpen = activePreviewId === item.id;
            return (
              <div key={item.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 min-w-0 flex-1 group"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                        {item.label || `${detectLinkSource(item.url)} #${idx + 1}`}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 truncate">{item.url}</p>
                    </div>
                  </a>
                  <div className="flex items-center gap-2 shrink-0">
                    {canPreview && (
                      <button
                        type="button"
                        onClick={() => onTogglePreview(item.id)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                          isOpen
                            ? 'bg-indigo-600 text-white'
                            : 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100'
                        }`}
                      >
                        {isOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {isOpen ? 'Ẩn' : 'Xem'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onCopy(item.url, item.id)}
                      className="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 cursor-pointer"
                    >
                      {copiedId === item.id ? 'Đã copy!' : 'Copy'}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <MediaPreviewFrame
                    url={item.url}
                    label={item.label || `${title} #${idx + 1}`}
                    aspectRatio={aspectRatio}
                    onClose={() => onTogglePreview(item.id)}
                    compact
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
