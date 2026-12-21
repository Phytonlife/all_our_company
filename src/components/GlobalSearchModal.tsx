import React, { useMemo, useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import type { Growth4DataBundle } from '../types/growth4';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  data: Growth4DataBundle;
  onNavigate: (tab: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ open, onClose, data, onNavigate }) => {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const items: Array<{ type: string; title: string; subtitle: string; tab: string }> = [];

    for (const d of data.decisions) {
      if (d.title.toLowerCase().includes(q) || d.summary.toLowerCase().includes(q)) {
        items.push({ type: 'Решение', title: d.title, subtitle: d.status, tab: 'hq' });
      }
    }
    for (const t of data.delegatedTasks) {
      if (t.title.toLowerCase().includes(q) || t.assigneeName.toLowerCase().includes(q)) {
        items.push({ type: 'Поручение', title: t.title, subtitle: `${t.assigneeName} · ${t.dueDate}`, tab: 'delegation' });
      }
    }
    for (const b of data.businesses) {
      if (b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q) || b.district.toLowerCase().includes(q)) {
        items.push({ type: 'Бизнес', title: `${b.name} (${b.code})`, subtitle: `${b.district} · ${b.niche}`, tab: 'sales-field' });
      }
    }
    for (const o of data.opportunities) {
      if (o.title.toLowerCase().includes(q) || o.organizer.toLowerCase().includes(q)) {
        items.push({ type: 'Грант', title: o.title, subtitle: o.organizer, tab: 'opportunities' });
      }
    }
    for (const f of data.productFeatures) {
      if (f.name.toLowerCase().includes(q)) {
        items.push({ type: 'Функция 6AI', title: f.name, subtitle: f.allowedToSell ? 'Можно продавать' : 'Не обещать', tab: 'onboarding' });
      }
    }
    for (const c of data.cities) {
      if (c.name.toLowerCase().includes(q)) {
        items.push({ type: 'Город', title: c.name, subtitle: c.status, tab: 'scaling' });
      }
    }
    return items.slice(0, 20);
  }, [query, data]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#F6F9F6]/70 dark:bg-[#091416]/70 backdrop-blur-sm flex items-start justify-center p-4 pt-16" onClick={onClose}>
      <div className="w-full max-w-xl rounded-3xl border border-[#DBE6E1] dark:border-[#28484D] bg-white dark:bg-slate-900 shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-[#506864] dark:text-[#9CB7B1]" />
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Поиск по бизнесам, поручениям, грантам, функциям 6AI, городам..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none"
          />
          <button type="button" onClick={onClose} className="text-[#506864] dark:text-[#9CB7B1] hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto p-2">
          {query.trim() === '' ? (
            <div className="p-6 text-center text-xs text-[#506864] dark:text-[#9CB7B1]">Начните вводить запрос (например: Атырау, WhatsApp, Astana Hub).</div>
          ) : results.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#506864] dark:text-[#9CB7B1]">Ничего не найдено по запросу «{query}».</div>
          ) : (
            results.map((r, i) => (
              <button
                key={i}
                type="button"
                onClick={() => { onNavigate(r.tab); onClose(); }}
                className="w-full flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <div>
                  <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase">{r.type}</div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">{r.title}</div>
                  <div className="text-[11px] text-slate-500">{r.subtitle}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#506864] dark:text-[#9CB7B1] shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
