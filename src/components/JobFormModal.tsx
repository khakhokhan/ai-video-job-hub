import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clapperboard,
  Image as ImageIcon,
  Layers,
  Loader2,
  Minus,
  Plus,
  Puzzle,
  Save,
  Tag,
  Video,
  X,
} from 'lucide-react';
import { ClientProfile, Job, JobDraft, JobPriority } from '../types';
import {
  AI_TOOL_PRESETS,
  ASPECT_RATIOS,
  CLIENT_COLOR_PALETTE,
  DURATION_PRESETS,
  getCurrentMonthKey,
  uid,
} from '../utils/helpers';
import { LinkListEditor } from './LinkListEditor';

interface JobFormModalProps {
  mode: 'create' | 'edit' | 'clone';
  initialJob?: Job | null;
  clients: ClientProfile[];
  defaultMonthKey: string;
  onClose: () => void;
  onSubmit: (draft: JobDraft) => Promise<void>;
  onQuickAddClient: (name: string, color: string) => Promise<ClientProfile>;
}

export const JobFormModal: React.FC<JobFormModalProps> = ({
  mode,
  initialJob,
  clients,
  defaultMonthKey,
  onClose,
  onSubmit,
  onQuickAddClient,
}) => {
  const defaultClient =
    (initialJob && clients.find((c) => c.id === initialJob.clientId)) || clients[0];

  const [clientId, setClientId] = useState(defaultClient?.id || '');
  const [title, setTitle] = useState(() => {
    if (!initialJob) return '';
    return mode === 'clone' ? `${initialJob.title} (Bản sao)` : initialJob.title;
  });
  const [videoCount, setVideoCount] = useState(initialJob?.videoCount || 1);
  const [priority, setPriority] = useState<JobPriority>(initialJob?.priority || 'normal');
  const [deadline, setDeadline] = useState(mode === 'clone' ? '' : initialJob?.deadline || '');
  const [monthKey, setMonthKey] = useState(
    mode === 'edit' && initialJob?.monthKey
      ? initialJob.monthKey
      : defaultMonthKey === 'all'
      ? getCurrentMonthKey()
      : defaultMonthKey
  );
  const [aspectRatio, setAspectRatio] = useState(initialJob?.aspectRatio || '9:16');
  const [duration, setDuration] = useState(initialJob?.duration || '30-45s');
  const [aiTool, setAiTool] = useState(initialJob?.aiTool || '');
  const [requirements, setRequirements] = useState(initialJob?.requirements || '');

  const cloneLinks = (arr?: { id: string; label: string; url: string }[]) =>
    (arr || []).map((l) => ({ ...l, id: uid('lnk') }));

  const [videoLinks, setVideoLinks] = useState(() =>
    initialJob ? cloneLinks(initialJob.videoLinks) : [{ id: uid('lnk'), label: '', url: '' }]
  );
  const [imageLinks, setImageLinks] = useState(() =>
    initialJob ? cloneLinks(initialJob.imageLinks) : []
  );
  const [brollLinks, setBrollLinks] = useState(() =>
    initialJob ? cloneLinks(initialJob.brollLinks) : []
  );
  const [referenceLinks, setReferenceLinks] = useState(() =>
    initialJob ? cloneLinks(initialJob.referenceLinks) : [{ id: uid('lnk'), label: '', url: '' }]
  );
  const [elementLinks, setElementLinks] = useState(() =>
    initialJob ? cloneLinks(initialJob.elementLinks) : []
  );

  // Inline quick add client tag
  const [addingClient, setAddingClient] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientColor, setNewClientColor] = useState(
    CLIENT_COLOR_PALETTE[clients.length % CLIENT_COLOR_PALETTE.length]
  );
  const [savingClient, setSavingClient] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showMoreOptions, setShowMoreOptions] = useState(mode === 'edit');

  const setQuickDeadline = (hoursFromNow: number, fixedHour?: number) => {
    const d = new Date(Date.now() + hoursFromNow * 3600 * 1000);
    if (fixedHour !== undefined) {
      d.setHours(fixedHour, 0, 0, 0);
    }
    const pad = (n: number) => String(n).padStart(2, '0');
    const val = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}`;
    setDeadline(val);
  };

  const handleQuickCreateClient = async () => {
    if (!newClientName.trim()) return;
    setSavingClient(true);
    try {
      const created = await onQuickAddClient(newClientName.trim(), newClientColor);
      setClientId(created.id);
      setNewClientName('');
      setAddingClient(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thêm được thẻ khách hàng.');
    } finally {
      setSavingClient(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Vui lòng nhập tiêu đề / tên ngắn cho Job.');
      return;
    }

    const selectedClient = clients.find((c) => c.id === clientId);
    setSaving(true);
    try {
      await onSubmit({
        id: mode === 'edit' ? initialJob?.id : undefined,
        monthKey,
        clientId: selectedClient?.id || '',
        clientName: selectedClient?.name || 'Chưa phân loại',
        title: title.trim(),
        videoCount: Math.max(1, videoCount),
        priority,
        deadline,
        aspectRatio,
        duration: duration.trim(),
        aiTool: aiTool.trim(),
        requirements: requirements.trim(),
        videoLinks,
        imageLinks,
        brollLinks,
        referenceLinks,
        elementLinks,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lưu Job thất bại.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-white dark:bg-[#131823] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] animate-modal-in overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {mode === 'edit'
                ? `Sửa Job ${initialJob?.code || ''}`
                : mode === 'clone'
                ? `Nhân bản từ ${initialJob?.code || ''}`
                : 'Tạo Job Video AI mới'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chọn thẻ khách hàng, dán các link Google Drive (Video, Ảnh, Cảnh trám, Mẫu, Yếu tố) & yêu cầu.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="job-form" onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5 flex-1">
          {/* 1. Client Tag Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-indigo-500" />
                Thẻ khách hàng (Job làm cho ai?)
              </label>
              <button
                type="button"
                onClick={() => setAddingClient((v) => !v)}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                {addingClient ? 'Đóng' : '+ Thêm thẻ khách mới'}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {clients.map((c) => {
                const selected = c.id === clientId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setClientId(c.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                      selected
                        ? 'text-white border-transparent shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                    style={selected ? { backgroundColor: c.color } : undefined}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: selected ? '#FFFFFF' : c.color }}
                    />
                    {c.name}
                  </button>
                );
              })}
            </div>

            {addingClient && (
              <div className="p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-500/10 border border-indigo-200/80 dark:border-indigo-500/30 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="Tên mới (VD: Chị Lan, Anh Nam...)"
                  className="flex-1 min-w-[160px] px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="flex items-center gap-1">
                  {CLIENT_COLOR_PALETTE.slice(0, 6).map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewClientColor(hex)}
                      className={`w-5 h-5 rounded-full transition cursor-pointer ${
                        newClientColor === hex ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  disabled={savingClient || !newClientName.trim()}
                  onClick={handleQuickCreateClient}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                >
                  {savingClient ? 'Đang thêm...' : 'Thêm thẻ'}
                </button>
              </div>
            )}
          </div>

          {/* 2. Title + Video Count */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-9">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Tên Job <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Video AI review serum phục hồi da"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Số lượng video
              </label>
              <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/70 dark:bg-slate-900/60 overflow-hidden h-[42px]">
                <button
                  type="button"
                  onClick={() => setVideoCount((v) => Math.max(1, v - 1))}
                  className="px-3 h-full text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={videoCount}
                  onChange={(e) => setVideoCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full text-center text-sm font-bold bg-transparent text-slate-900 dark:text-white focus:outline-none tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setVideoCount((v) => v + 1)}
                  className="px-3 h-full text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* 3. Requirements / Brief */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Yêu cầu cho Job
            </label>
            <textarea
              rows={3}
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="Ghi ngắn gọn nội dung cần làm, chỗ nào chèn cảnh trám, lưu ý riêng..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* 4. ALL 5 Google Drive Link Groups */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Các link Google Drive gửi kèm
              </h3>
              <span className="text-[11px] text-slate-400">
                Dán 1 hoặc nhiều link mỗi mục
              </span>
            </div>

            <LinkListEditor
              title="1. Link Video gốc"
              icon={<Video className="w-4 h-4" />}
              accentClass="text-sky-600 dark:text-sky-400"
              links={videoLinks}
              onChange={setVideoLinks}
              labelPlaceholder="Ghi chú video"
            />

            <LinkListEditor
              title="2. Link Hình ảnh"
              icon={<ImageIcon className="w-4 h-4" />}
              accentClass="text-emerald-600 dark:text-emerald-400"
              links={imageLinks}
              onChange={setImageLinks}
              labelPlaceholder="Ghi chú ảnh"
            />

            <LinkListEditor
              title="3. Link Cảnh trám (B-roll)"
              icon={<Clapperboard className="w-4 h-4" />}
              accentClass="text-violet-600 dark:text-violet-400"
              links={brollLinks}
              onChange={setBrollLinks}
              labelPlaceholder="Ghi chú cảnh trám"
            />

            <LinkListEditor
              title="4. Link Mẫu cần thực hiện theo"
              icon={<Layers className="w-4 h-4" />}
              accentClass="text-amber-600 dark:text-amber-400"
              links={referenceLinks}
              onChange={setReferenceLinks}
              labelPlaceholder="Ghi chú link mẫu"
              urlPlaceholder="Link Drive / TikTok / Reels mẫu..."
            />

            <LinkListEditor
              title="5. Link Yếu tố (Logo, nhạc, voice...)"
              icon={<Puzzle className="w-4 h-4" />}
              accentClass="text-rose-600 dark:text-rose-400"
              links={elementLinks}
              onChange={setElementLinks}
              labelPlaceholder="Ghi chú yếu tố"
            />
          </div>

          {/* 5. Deadline + Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Mức ưu tiên
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'normal', label: 'Thường', active: 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' },
                    { id: 'high', label: 'Gấp', active: 'bg-orange-500 text-white' },
                    { id: 'urgent', label: 'Hỏa tốc', active: 'bg-rose-600 text-white' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      priority === p.id
                        ? `${p.active} border-transparent shadow-xs`
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Hạn trả bài (tùy chọn)
                </label>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setQuickDeadline(0, 22)}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Tối nay
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => setQuickDeadline(24, 18)}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Ngày mai
                  </button>
                </div>
              </div>
              <input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* 6. Collapsible Optional Tech Specs */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
            <button
              type="button"
              onClick={() => setShowMoreOptions((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
            >
              {showMoreOptions ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
              Thông số kỹ thuật nâng cao (Khung hình {aspectRatio}, Thời lượng, Công cụ AI, Tháng KPI)
            </button>

            {showMoreOptions && (
              <div className="mt-3 p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                    Tỉ lệ khung hình
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ASPECT_RATIOS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setAspectRatio(r)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                          aspectRatio === r
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                    Tháng tính KPI
                  </label>
                  <input
                    type="month"
                    value={monthKey}
                    onChange={(e) => setMonthKey(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                    Thời lượng dự kiến
                  </label>
                  <input
                    type="text"
                    list="duration-presets"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="VD: 30-45s"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                  <datalist id="duration-presets">
                    {DURATION_PRESETS.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                    Loại / Công cụ Video AI
                  </label>
                  <input
                    type="text"
                    list="aitool-presets"
                    value={aiTool}
                    onChange={(e) => setAiTool(e.target.value)}
                    placeholder="VD: Veo 3, Kling, HeyGen..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                  <datalist id="aitool-presets">
                    {AI_TOOL_PRESETS.map((t) => (
                      <option key={t} value={t} />
                    ))}
                  </datalist>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-xl text-xs font-medium bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">
              {error}
            </div>
          )}
        </form>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            form="job-form"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm shadow-indigo-500/25 disabled:opacity-50 transition cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang lưu...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                {mode === 'edit' ? 'Lưu thay đổi' : 'Gửi Job ngay'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
