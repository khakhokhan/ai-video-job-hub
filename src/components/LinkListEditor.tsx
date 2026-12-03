import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { LinkItem } from '../types';
import { uid } from '../utils/helpers';

interface LinkListEditorProps {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  accentClass?: string;
  links: LinkItem[];
  onChange: (next: LinkItem[]) => void;
  urlPlaceholder?: string;
  labelPlaceholder?: string;
}

export const LinkListEditor: React.FC<LinkListEditorProps> = ({
  title,
  subtitle,
  icon,
  accentClass = 'text-indigo-600 dark:text-indigo-400',
  links,
  onChange,
  urlPlaceholder = 'https://drive.google.com/...',
  labelPlaceholder = 'Ghi chú ngắn (tùy chọn)',
}) => {
  const addRow = () => {
    onChange([...links, { id: uid('lnk'), label: '', url: '' }]);
  };

  const updateRow = (id: string, field: 'label' | 'url', value: string) => {
    // Convenience: if user pastes multiple lines of URLs into a URL box, auto-split into multiple rows!
    if (field === 'url' && value.includes('\n')) {
      const lines = value
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (lines.length > 1) {
        const idx = links.findIndex((l) => l.id === id);
        if (idx !== -1) {
          const newItems: LinkItem[] = lines.map((line, i) => ({
            id: i === 0 ? id : uid('lnk'),
            label: i === 0 ? links[idx].label : '',
            url: line,
          }));
          const copy = [...links];
          copy.splice(idx, 1, ...newItems);
          onChange(copy);
          return;
        }
      }
    }

    onChange(links.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const removeRow = (id: string) => {
    onChange(links.filter((item) => item.id !== id));
  };

  return (
    <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`shrink-0 ${accentClass}`}>{icon}</span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
              {title}
            </p>
            {subtitle && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={addRow}
          className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Thêm link
        </button>
      </div>

      {links.length === 0 ? (
        <button
          type="button"
          onClick={addRow}
          className="w-full py-2 px-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-400 dark:text-slate-500 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition text-left cursor-pointer"
        >
          + Nhấn để dán link Google Drive (hỗ trợ dán nhiều link cùng lúc)...
        </button>
      ) : (
        <div className="space-y-2">
          {links.map((item, idx) => (
            <div key={item.id} className="flex flex-col sm:flex-row gap-1.5 items-stretch sm:items-center">
              <input
                type="text"
                value={item.label}
                onChange={(e) => updateRow(item.id, 'label', e.target.value)}
                placeholder={`${labelPlaceholder} #${idx + 1}`}
                className="sm:w-[34%] px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="flex-1 flex items-center gap-1.5">
                <input
                  type="url"
                  value={item.url}
                  onChange={(e) => updateRow(item.id, 'url', e.target.value)}
                  placeholder={urlPlaceholder}
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => removeRow(item.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition cursor-pointer shrink-0"
                  title="Xóa dòng link này"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
