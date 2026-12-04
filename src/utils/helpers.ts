import { Job, JobPriority, JobStatus, Role } from '../types';

export const STATUS_META: Record<
  JobStatus,
  {
    label: string;
    shortLabel: string;
    dot: string;
    badgeBg: string;
    columnAccent: string;
  }
> = {
  pending: {
    label: 'Mới gửi',
    shortLabel: 'Mới gửi',
    dot: 'bg-sky-500',
    badgeBg:
      'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
    columnAccent: 'border-t-sky-500',
  },
  in_progress: {
    label: 'Đang làm',
    shortLabel: 'Đang làm',
    dot: 'bg-indigo-500',
    badgeBg:
      'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30',
    columnAccent: 'border-t-indigo-500',
  },
  delivered: {
    label: 'Đã trả bài',
    shortLabel: 'Chờ duyệt',
    dot: 'bg-amber-500',
    badgeBg:
      'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
    columnAccent: 'border-t-amber-500',
  },
  revision: {
    label: 'Cần sửa',
    shortLabel: 'Cần sửa',
    dot: 'bg-rose-500',
    badgeBg:
      'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30',
    columnAccent: 'border-t-rose-500',
  },
  completed: {
    label: 'Hoàn thành',
    shortLabel: 'Hoàn thành',
    dot: 'bg-emerald-500',
    badgeBg:
      'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
    columnAccent: 'border-t-emerald-500',
  },
};

export const STATUS_ORDER: JobStatus[] = [
  'pending',
  'in_progress',
  'delivered',
  'revision',
  'completed',
];

export const PRIORITY_META: Record<
  JobPriority,
  { label: string; badgeClass: string; order: number }
> = {
  urgent: {
    label: 'Hỏa tốc',
    badgeClass:
      'bg-rose-600 text-white dark:bg-rose-500/90 dark:text-white shadow-xs',
    order: 0,
  },
  high: {
    label: 'Gấp',
    badgeClass:
      'bg-orange-100 text-orange-700 ring-1 ring-orange-200 dark:bg-orange-500/20 dark:text-orange-300 dark:ring-orange-500/30',
    order: 1,
  },
  normal: {
    label: 'Thường',
    badgeClass:
      'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    order: 2,
  },
};

export const CLIENT_COLOR_PALETTE = [
  '#E11D48', // Rose
  '#D97706', // Amber
  '#4F46E5', // Indigo
  '#0D9488', // Teal
  '#7C3AED', // Violet
  '#0284C7', // Sky
  '#DB2777', // Pink
  '#16A34A', // Green
  '#EA580C', // Orange
  '#334155', // Slate
];

export const ASPECT_RATIOS = ['9:16', '16:9', '1:1', '4:5'];

export const DURATION_PRESETS = ['15-30s', '30-45s', '45-60s', '60-90s', '2-3 phút'];

export const AI_TOOL_PRESETS = [
  'Veo 3',
  'Kling AI',
  'HeyGen / Avatar',
  'Sora',
  'Runway Gen-4',
  'Edit AI + Cảnh trám',
  'Motion Graphics AI',
];

export function getCurrentYearKey(): string {
  return String(new Date().getFullYear());
}

export function getCurrentMonthNum(): string {
  return String(new Date().getMonth() + 1).padStart(2, '0');
}

export function getCurrentMonthKey(): string {
  return `${getCurrentYearKey()}-${getCurrentMonthNum()}`;
}

export function getJobMonthKey(job: Job): string {
  if (job.monthKey && /^\d{4}-\d{2}$/.test(job.monthKey)) {
    return job.monthKey;
  }
  if (job.createdAt) {
    const d = new Date(job.createdAt);
    if (!Number.isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      return `${y}-${m}`;
    }
  }
  return getCurrentMonthKey();
}

export function formatMonthLabel(monthKey: string): string {
  if (!monthKey || monthKey === 'all') return 'Tất cả các tháng';
  const [y, m] = monthKey.split('-');
  if (!y) return monthKey;
  if (!m || m === 'all') return `Cả năm ${y}`;
  return `Tháng ${parseInt(m, 10)}/${y}`;
}

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount || 0)) + ' đ';
}

export function formatDateTimeShort(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const datePart = d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} lúc ${timePart}`;
}

export function formatRelativeTimeVi(iso: string): string {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 60) return 'vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return '';
}

export function formatAssignedTime(iso: string): string {
  if (!iso) return '—';
  const exact = formatDateTimeShort(iso);
  const rel = formatRelativeTimeVi(iso);
  return rel ? `${exact} (${rel})` : exact;
}

export function isJobNewForRole(job: Job, role: Role): boolean {
  if (job.seenBy) {
    return !job.seenBy[role];
  }
  // Legacy jobs created before seenBy existed
  if (role === 'worker') {
    return !job.acceptedAt && job.status === 'pending';
  }
  return job.status === 'delivered';
}

export function formatDeadlineDisplay(deadline: string): string {
  if (!deadline) return 'Không hạn';
  const hasTime = deadline.includes('T');
  const d = new Date(hasTime ? deadline : `${deadline}T23:59:00`);
  if (Number.isNaN(d.getTime())) return deadline;
  const datePart = d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  if (hasTime) {
    const timePart = d.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${datePart} lúc ${timePart}`;
  }
  return datePart;
}

export type DeadlineUrgency = 'none' | 'overdue' | 'soon' | 'ok';

export function getDeadlineUrgency(job: Job): DeadlineUrgency {
  if (!job.deadline || job.status === 'completed') return 'none';
  const hasTime = job.deadline.includes('T');
  const target = new Date(hasTime ? job.deadline : `${job.deadline}T23:59:59`).getTime();
  if (Number.isNaN(target)) return 'none';
  const diffHours = (target - Date.now()) / (1000 * 60 * 60);
  if (diffHours < 0) return 'overdue';
  if (diffHours <= 24) return 'soon';
  return 'ok';
}

export function detectLinkSource(url: string): string {
  const lower = (url || '').toLowerCase();
  if (lower.includes('drive.google.com/drive/folders') || lower.includes('drive.google.com/drive/u/')) {
    return 'Thư mục Drive';
  }
  if (lower.includes('drive.google.com')) return 'Google Drive';
  if (lower.includes('docs.google.com')) return 'Google Docs/Sheets';
  if (lower.includes('tiktok.com')) return 'TikTok mẫu';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'YouTube';
  if (lower.includes('facebook.com') || lower.includes('fb.watch')) return 'Facebook';
  if (lower.includes('canva.com')) return 'Canva';
  if (lower.includes('dropbox.com')) return 'Dropbox';
  return 'Liên kết';
}

export type PreviewKind =
  | 'drive-file'
  | 'drive-folder'
  | 'youtube'
  | 'direct-video'
  | 'direct-image'
  | 'none';

export interface MediaPreviewInfo {
  kind: PreviewKind;
  embedUrl: string;
  originalUrl: string;
}

export function parseMediaPreview(rawUrl: string): MediaPreviewInfo {
  const url = (rawUrl || '').trim();
  if (!url) return { kind: 'none', embedUrl: '', originalUrl: '' };

  // 1. Google Drive Folder: /folders/<ID>
  const folderMatch = url.match(/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?)?folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) {
    return {
      kind: 'drive-folder',
      embedUrl: `https://drive.google.com/embeddedfolderview?id=${folderMatch[1]}#grid`,
      originalUrl: url,
    };
  }

  // 2. Google Drive File: /file/d/<ID> OR ?id=<ID>
  const fileMatch =
    url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) {
    return {
      kind: 'drive-file',
      embedUrl: `https://drive.google.com/file/d/${fileMatch[1]}/preview`,
      originalUrl: url,
    };
  }

  // 3. YouTube / Shorts
  const ytMatch =
    url.match(/(?:youtube\.com\/watch\?[^#]*\bv=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch?.[1]) {
    return {
      kind: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}`,
      originalUrl: url,
    };
  }

  // 4. Direct video / image URLs
  if (/\.(mp4|mov|webm|m4v)(\?.*)?$/i.test(url)) {
    return { kind: 'direct-video', embedUrl: url, originalUrl: url };
  }
  if (/\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(url)) {
    return { kind: 'direct-image', embedUrl: url, originalUrl: url };
  }

  return { kind: 'none', embedUrl: '', originalUrl: url };
}

export function countJobLinks(job: Job): number {
  return (
    (job.videoLinks?.length || 0) +
    (job.imageLinks?.length || 0) +
    (job.brollLinks?.length || 0) +
    (job.referenceLinks?.length || 0) +
    (job.elementLinks?.length || 0)
  );
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function exportJobsToCsv(jobs: Job[], monthLabel: string): void {
  const headers = [
    'Mã Job',
    'Tháng',
    'Khách hàng',
    'Tiêu đề',
    'Số lượng video',
    'Trạng thái',
    'Ưu tiên',
    'Deadline',
    'Khung hình',
    'Thời lượng',
    'Công cụ AI',
    'Yêu cầu',
    'Link Video gốc',
    'Link Hình ảnh',
    'Link Cảnh trám (B-roll)',
    'Link Mẫu',
    'Link Yếu tố',
    'Link Thành phẩm mới nhất',
    'Số vòng sửa',
    'Ngày tạo',
    'Ngày hoàn thành',
  ];

  const escapeCsv = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const joinUrls = (arr?: { url: string; label?: string }[]) =>
    (arr || []).map((l) => (l.label ? `${l.label}: ${l.url}` : l.url)).join(' | ');

  const rows = jobs.map((j) => [
    j.code,
    j.monthKey,
    j.clientName,
    j.title,
    j.videoCount,
    STATUS_META[j.status]?.label || j.status,
    PRIORITY_META[j.priority]?.label || j.priority,
    j.deadline,
    j.aspectRatio,
    j.duration,
    j.aiTool,
    j.requirements,
    joinUrls(j.videoLinks),
    joinUrls(j.imageLinks),
    joinUrls(j.brollLinks),
    joinUrls(j.referenceLinks),
    joinUrls(j.elementLinks),
    j.latestOutputLink || '',
    j.revisions?.length || 0,
    j.createdAt,
    j.completedAt,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Doi_Soat_Job_AI_${monthLabel.replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
