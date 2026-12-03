import React, { useState } from 'react';
import { ExternalLink, Info, Loader2, X } from 'lucide-react';
import { parseMediaPreview } from '../utils/helpers';

interface MediaPreviewFrameProps {
  url: string;
  label?: string;
  aspectRatio?: string;
  onClose?: () => void;
  compact?: boolean;
}

export const MediaPreviewFrame: React.FC<MediaPreviewFrameProps> = ({
  url,
  label,
  aspectRatio = '9:16',
  onClose,
  compact = false,
}) => {
  const preview = parseMediaPreview(url);
  const [loaded, setLoaded] = useState(false);

  if (preview.kind === 'none') {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 flex items-center justify-between gap-2 text-xs text-slate-500">
        <span>Link này không hỗ trợ phát trực tiếp trong trang — bấm để mở tab mới.</span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Mở link
        </a>
      </div>
    );
  }

  const isVertical =
    (aspectRatio === '9:16' || aspectRatio === '4:5') &&
    preview.kind !== 'drive-folder' &&
    preview.kind !== 'direct-image';

  const isFolder = preview.kind === 'drive-folder';

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-950 overflow-hidden shadow-sm">
      {/* Top mini bar */}
      <div className="px-3 py-2 bg-slate-900 text-slate-200 flex items-center justify-between gap-2 text-xs border-b border-slate-800">
        <span className="font-semibold truncate">
          {label || (isFolder ? 'Thư mục Google Drive' : 'Xem trực tiếp từ Google Drive')}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={preview.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 transition"
          >
            <ExternalLink className="w-3 h-3" />
            Mở Drive
          </a>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              title="Thu gọn trình phát"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Player Canvas */}
      <div
        className={`relative flex items-center justify-center ${
          isFolder ? 'bg-white' : 'bg-black'
        }`}
      >
        {!loaded && preview.kind !== 'direct-video' && preview.kind !== 'direct-image' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs pointer-events-none z-10 bg-slate-950/70">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
            <span>Đang tải trình phát Google Drive...</span>
          </div>
        )}

        {preview.kind === 'direct-video' ? (
          <video
            src={preview.embedUrl}
            controls
            playsInline
            className={
              isVertical
                ? 'w-full max-w-[320px] max-h-[520px] mx-auto'
                : 'w-full max-h-[420px]'
            }
          />
        ) : preview.kind === 'direct-image' ? (
          <img
            src={preview.embedUrl}
            alt={label || 'Xem trước hình ảnh'}
            className="max-h-[420px] w-auto mx-auto object-contain"
          />
        ) : isFolder ? (
          <iframe
            src={preview.embedUrl}
            title={label || 'Google Drive Folder'}
            onLoad={() => setLoaded(true)}
            className="w-full h-[340px] border-0 bg-white"
            allow="autoplay; fullscreen"
          />
        ) : (
          <div
            className={
              isVertical
                ? `w-full ${compact ? 'max-w-[270px] h-[440px]' : 'max-w-[320px] h-[520px]'} mx-auto`
                : `w-full ${compact ? 'h-[260px]' : 'aspect-video'}`
            }
          >
            <iframe
              src={preview.embedUrl}
              title={label || 'Google Drive Video Preview'}
              onLoad={() => setLoaded(true)}
              className="w-full h-full border-0"
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          </div>
        )}
      </div>

      {/* Helpful 1-line Drive permission note */}
      {(preview.kind === 'drive-file' || preview.kind === 'drive-folder') && (
        <div className="px-3 py-1.5 bg-slate-900/95 border-t border-slate-800 flex items-center gap-1.5 text-[11px] text-slate-400">
          <Info className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span>
            Để xem trực tiếp không lỗi quyền, file/folder trên Drive cần bật{' '}
            <strong className="text-slate-200">Bất kỳ ai có đường liên kết → Người xem</strong>.
          </span>
        </div>
      )}
    </div>
  );
};
