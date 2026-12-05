import { BookOpen, Download, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { translateBodyName } from '../i18n/translations';
import { useI18n } from '../i18n/I18nContext';
import type { AnalogSite, TargetBodyId } from '../types/space';
import { trackEvent } from '../utils/analytics';
import {
  NOTEBOOK_MAX_CHARS,
  addNote,
  loadNotes,
  notesToMarkdown,
  removeNote,
  saveNotes,
  type NotebookNote,
} from '../utils/researchNotebook';

interface ResearchNotebookProps {
  sites: AnalogSite[];
  site: AnalogSite;
  targetBodyId: TargetBodyId;
}

export function ResearchNotebook({ sites, site, targetBodyId }: ResearchNotebookProps) {
  const { language } = useI18n();
  const en = language === 'en';
  const [notes, setNotes] = useState<NotebookNote[]>(() => loadNotes());
  const [draft, setDraft] = useState('');
  const [onlyThisSite, setOnlyThisSite] = useState(true);
  const [storageFailed, setStorageFailed] = useState(false);

  useEffect(() => {
    setStorageFailed(!saveNotes(notes));
  }, [notes]);

  const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? id;

  const visible = useMemo(
    () => (onlyThisSite ? notes.filter((n) => n.siteId === site.id) : notes),
    [notes, onlyThisSite, site.id],
  );

  const handleSave = () => {
    const next = addNote(notes, { siteId: site.id, bodyId: targetBodyId, text: draft });
    if (next === notes) return;
    setNotes(next);
    setDraft('');
    trackEvent('notebook_note_added', { site: site.id });
  };

  const handleExport = () => {
    const md = notesToMarkdown(
      notes,
      siteName,
      (b) => translateBodyName(b, language),
      en ? 'Research notebook — CODEDSTRONG' : 'Cuaderno de investigación — CODEDSTRONG',
    );
    const url = URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'codedstrong-cuaderno-investigacion.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    trackEvent('notebook_exported', { notes: notes.length });
  };

  const dateFmt = (iso: string) =>
    new Date(iso).toLocaleDateString(en ? 'en-US' : 'es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  return (
    <section
      aria-labelledby="research-notebook-title"
      className="mx-auto w-full max-w-[1440px] px-4 lg:px-8"
      data-testid="research-notebook"
    >
      <div className="rounded-xl border border-slate-800 bg-[#0D1119] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="research-notebook-title"
            className="flex items-center gap-2 text-xs font-mono text-[#38BDF8]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            {en ? 'RESEARCH NOTEBOOK' : 'CUADERNO DE INVESTIGACIÓN'}
          </h2>
          <button
            type="button"
            onClick={handleExport}
            disabled={notes.length === 0}
            className="inline-flex items-center gap-1.5 rounded border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {en ? 'Export (.md)' : 'Exportar (.md)'}
          </button>
        </div>

        <div className="space-y-2">
          <label htmlFor="notebook-draft" className="text-xs text-slate-400">
            {en
              ? `Note about ${site.name} (${translateBodyName(targetBodyId, language)})`
              : `Nota sobre ${site.name} (${translateBodyName(targetBodyId, language)})`}
          </label>
          <textarea
            id="notebook-draft"
            value={draft}
            maxLength={NOTEBOOK_MAX_CHARS}
            rows={3}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') handleSave();
            }}
            placeholder={
              en
                ? 'Observations, hypotheses, questions for the field team…'
                : 'Observaciones, hipótesis, preguntas para el equipo de campo…'
            }
            className="w-full resize-y rounded border border-slate-700 bg-[#06070B] p-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[#38BDF8] focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-slate-500" aria-live="polite">
              {draft.length}/{NOTEBOOK_MAX_CHARS} · Ctrl+Enter
            </span>
            <button
              type="button"
              onClick={handleSave}
              disabled={!draft.trim()}
              className="rounded bg-[#38BDF8] px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {en ? 'Save note' : 'Guardar nota'}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={onlyThisSite}
              onChange={(e) => setOnlyThisSite(e.target.checked)}
              className="accent-[#38BDF8]"
            />
            {en ? 'Only this site' : 'Solo este sitio'}
          </label>
          <span className="font-mono text-slate-500">
            {visible.length}/{notes.length}
          </span>
        </div>

        {storageFailed && (
          <p role="alert" className="text-xs text-amber-300">
            {en
              ? 'Your browser blocked local storage: notes will be lost when you close the page. Export them first.'
              : 'Tu navegador bloqueó el almacenamiento local: las notas se perderán al cerrar la página. Expórtalas antes.'}
          </p>
        )}

        {visible.length === 0 ? (
          <p className="text-xs text-slate-500">
            {en
              ? 'No notes yet. Write your first observation above.'
              : 'Aún no hay notas. Escribe tu primera observación arriba.'}
          </p>
        ) : (
          <ul className="space-y-2">
            {visible.map((n) => (
              <li
                key={n.id}
                className="flex items-start justify-between gap-3 rounded border border-slate-800 bg-[#090D16] p-3"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-[11px] font-mono text-slate-500">
                    {dateFmt(n.createdAt)} · {siteName(n.siteId)} · {translateBodyName(n.bodyId, language)}
                  </p>
                  <p className="whitespace-pre-wrap break-words text-sm text-slate-200">{n.text}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotes((cur) => removeNote(cur, n.id))}
                  aria-label={en ? 'Delete note' : 'Eliminar nota'}
                  className="shrink-0 rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-[#E11D2E]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
