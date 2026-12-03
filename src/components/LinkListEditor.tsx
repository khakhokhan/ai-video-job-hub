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
  urlPlaceholder = 'Dán link Google Drive vào đây (https://drive.google.com/...)',
}) => {
  // Always ensure at least 1 visible input row so users can paste immediately without clicking "+ Thêm link"
  const visibleRows: LinkItem[] =
    links.length > 0 ? links : [{ id: 'placeholder_row', label: '', url: '' }];

  const addRow = () => {
    const base = links.length > 0 ? links : [];
    onChange([...base, { id: uid('lnk'), label: '', url: '' }]);
  };

  const updateUrl = (rowId: string, rawValue: string) => {
    const base =
      links.length > 0 ? [...links] : [{ id: uid('lnk'), label: '', url: '' }];
    const targetIdx =
      rowId === 'placeholder_row' ? 0 : base.findIndex((item) => item.id === rowId);
    if (targetIdx === -1) return;

    // Auto-split if user pastes multiple links on separate lines
    if (rawValue.includes('\n')) {
      const lines = rawValue
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (lines.length > 1) {
        const newItems: LinkItem[] = lines.map((line, i) => ({
          id: i === 0 ? base[targetIdx].id : uid('lnk'),
          label: '',
          url: line,
        }));
        base.splice(targetIdx, 1, ...newItems);
        onChange(base);
        return;
      }
    }

    base[targetIdx] = { ...base[targetIdx], url: rawValue };
    onChange(base);
  };

  const removeRow = (rowId: string) => {
    if (rowId === 'placeholder_row') return;
    onChange(links.filter((item) => item.id !== rowId));
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`shrink-0 ${accentClass}`}>{icon}</span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-tight">
              {title}
            </p>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={addRow}
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-300 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Thêm link
        </button>
      </div>

      <div className="space-y-2">
        {visibleRows.map((item, idx) => (
          <div key={item.id} className="flex items-center gap-2">
            <input
              type="text"
              value={item.url}
              onChange={(e) => updateUrl(item.id, e.target.value)}
              placeholder={idx === 0 ? urlPlaceholder : `Dán link thứ #${idx + 1}...`}
              className="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {links.length > 0 && item.url.trim() !== '' && (
              <button
                type="button"
                onClick={() => removeRow(item.id)}
                className="p-2.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition cursor-pointer shrink-0"
                title="Xóa link này"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
