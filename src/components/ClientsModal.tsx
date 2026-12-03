import React, { useState } from 'react';
import {
  FolderOpen,
  Loader2,
  Plus,
  Save,
  Tags,
  Trash2,
  X,
} from 'lucide-react';
import { ClientProfile } from '../types';
import { CLIENT_COLOR_PALETTE } from '../utils/helpers';

interface ClientsModalProps {
  clients: ClientProfile[];
  onClose: () => void;
  onSaveClient: (payload: Partial<ClientProfile> & { name: string }) => Promise<void>;
  onDeleteClient: (id: string) => Promise<void>;
}

export const ClientsModal: React.FC<ClientsModalProps> = ({
  clients,
  onClose,
  onSaveClient,
  onDeleteClient,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(clients[0]?.id || null);
  const [name, setName] = useState(clients[0]?.name || '');
  const [color, setColor] = useState(clients[0]?.color || CLIENT_COLOR_PALETTE[0]);
  const [styleNotes, setStyleNotes] = useState(clients[0]?.styleNotes || '');
  const [voiceStyle, setVoiceStyle] = useState(clients[0]?.voiceStyle || '');
  const [defaultDriveFolder, setDefaultDriveFolder] = useState(clients[0]?.defaultDriveFolder || '');
  const [internalNotes, setInternalNotes] = useState(clients[0]?.internalNotes || '');

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const selectClient = (c: ClientProfile) => {
    setSelectedId(c.id);
    setName(c.name);
    setColor(c.color || CLIENT_COLOR_PALETTE[0]);
    setStyleNotes(c.styleNotes || '');
    setVoiceStyle(c.voiceStyle || '');
    setDefaultDriveFolder(c.defaultDriveFolder || '');
    setInternalNotes(c.internalNotes || '');
    setFeedback('');
  };

  const startCreateNew = () => {
    setSelectedId(null);
    setName('');
    setColor(CLIENT_COLOR_PALETTE[clients.length % CLIENT_COLOR_PALETTE.length]);
    setStyleNotes('');
    setVoiceStyle('');
    setDefaultDriveFolder('');
    setInternalNotes('');
    setFeedback('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setFeedback('');
    try {
      await onSaveClient({
        id: selectedId || undefined,
        name: name.trim(),
        color,
        styleNotes: styleNotes.trim(),
        voiceStyle: voiceStyle.trim(),
        defaultDriveFolder: defaultDriveFolder.trim(),
        internalNotes: internalNotes.trim(),
      });
      setFeedback('Đã lưu hồ sơ khách hàng!');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Lưu thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    if (!window.confirm(`Ẩn thẻ khách hàng "${name}"? Các job cũ vẫn được giữ nguyên lịch sử.`)) {
      return;
    }
    setDeleting(true);
    try {
      await onDeleteClient(selectedId);
      startCreateNew();
      setFeedback('Đã ẩn thẻ khách hàng.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white dark:bg-[#131823] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-modal-in"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Tags className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Thẻ & Hồ sơ Khách hàng (Chị Kim, Chị Mai, Chị Thu...)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hồ sơ phong cách từng khách sẽ tự động được nhúng vào Prompt Antigravity khi bạn mở Job.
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

        {/* Body split */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
          {/* Left sidebar: client list */}
          <div className="md:col-span-4 p-4 space-y-2.5 bg-slate-50/50 dark:bg-slate-900/40">
            <button
              type="button"
              onClick={startCreateNew}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-dashed border-indigo-300 dark:border-indigo-500/40 bg-indigo-50/60 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm thẻ khách hàng mới
            </button>

            <div className="space-y-1.5">
              {clients.map((c) => {
                const active = selectedId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectClient(c)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left border transition cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#192030] border-indigo-400 dark:border-indigo-500 shadow-xs'
                        : 'bg-transparent border-transparent hover:bg-white/70 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: c.color }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {c.name}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {c.styleNotes || 'Chưa ghi hồ sơ style'}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: edit form */}
          <form onSubmit={handleSubmit} className="md:col-span-8 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {selectedId ? `Chỉnh sửa hồ sơ: ${name}` : 'Tạo thẻ khách hàng mới'}
              </h3>
              {selectedId && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Ẩn thẻ này
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Tên khách hàng / Nhãn thẻ *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Chị Kim, Chị Mai, Chị Thu..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="sm:col-span-6">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Màu nhận diện thẻ
                </label>
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  {CLIENT_COLOR_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColor(hex)}
                      className={`w-6 h-6 rounded-full transition cursor-pointer ${
                        color === hex ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                    title="Chọn màu tùy ý"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Phong cách dựng / Gu hình ảnh quen thuộc
              </label>
              <textarea
                rows={2}
                value={styleNotes}
                onChange={(e) => setStyleNotes(e.target.value)}
                placeholder="VD: Sang trọng kiểu editorial, cắt nhịp nhanh 2s/cảnh, phụ đề vàng/trắng không đè mặt..."
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Giọng AI / Tông màu quen dùng
                </label>
                <input
                  type="text"
                  value={voiceStyle}
                  onChange={(e) => setVoiceStyle(e.target.value)}
                  placeholder="VD: Giọng nữ miền Nam 1.05x, màu sáng mịn"
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center gap-1">
                  <FolderOpen className="w-3.5 h-3.5 text-indigo-500" />
                  Link Folder Drive cố định (nếu có)
                </label>
                <input
                  type="url"
                  value={defaultDriveFolder}
                  onChange={(e) => setDefaultDriveFolder(e.target.value)}
                  placeholder="https://drive.google.com/drive/folders/..."
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-indigo-700 dark:text-indigo-300 mb-1.5">
                Ghi chú nội bộ riêng (Chỉ Admin thấy & tự đưa vào Prompt Antigravity)
              </label>
              <textarea
                rows={2}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="VD: Chị Kim cực kỳ kỹ phần ánh sáng da không vàng, thích cảnh trám cận sản phẩm..."
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/40 dark:bg-indigo-500/10 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {feedback}
              </span>
              <button
                type="submit"
                disabled={saving || !name.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Lưu hồ sơ khách
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
