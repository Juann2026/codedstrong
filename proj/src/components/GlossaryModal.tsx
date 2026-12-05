import { useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { InfoDensity } from '../types/space';
import { isScientificMode, PLANETARY_GLOSSARY, type GlossaryEntry } from '../utils/plainLanguage';

interface GlossaryModalProps {
  open: boolean;
  onClose: () => void;
  infoDensity: InfoDensity;
}

export function GlossaryModal({ open, onClose, infoDensity }: GlossaryModalProps) {
  const { language, t } = useI18n();
  const en = language === 'en';
  const scientific = isScientificMode(infoDensity);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | GlossaryEntry['category']>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PLANETARY_GLOSSARY.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.termEs.toLowerCase().includes(q) ||
        entry.termEn.toLowerCase().includes(q) ||
        entry.simpleEs.toLowerCase().includes(q) ||
        entry.simpleEn.toLowerCase().includes(q) ||
        entry.scientificEs.toLowerCase().includes(q) ||
        entry.scientificEn.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  if (!open) return null;

  const categories: { id: 'all' | GlossaryEntry['category']; label: string }[] = [
    { id: 'all', label: en ? 'All' : 'Todos' },
    { id: 'geology', label: en ? 'Geology' : 'Geología' },
    { id: 'physics', label: en ? 'Physics' : 'Física' },
    { id: 'astrobiology', label: en ? 'Astrobiology' : 'Astrobiología' },
    { id: 'missions', label: en ? 'Missions' : 'Misiones' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.education.glossaryTitle}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0D1119] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="text-lg font-bold text-white">{t.education.glossaryTitle}</h2>
              <p className="text-xs text-slate-400">
                {scientific ? t.common.scientificHint : t.common.simpleHint}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Category filters */}
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-800 bg-[#070A11] px-6 py-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.education.glossarySearchPlaceholder}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  category === cat.id
                    ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
                    : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Entries */}
        <div className="grid gap-3 overflow-y-auto p-6 sm:grid-cols-2">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="rounded-xl border border-slate-800 bg-[#070A11] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">
                  {en ? entry.termEn : entry.termEs}
                </h3>
                <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  {entry.category}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-200">
                {en ? entry.simpleEn : entry.simpleEs}
              </p>
              {scientific && (
                <p className="mt-2 border-t border-slate-800 pt-2 text-[11px] leading-relaxed text-slate-400">
                  {en ? entry.scientificEn : entry.scientificEs}
                </p>
              )}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
