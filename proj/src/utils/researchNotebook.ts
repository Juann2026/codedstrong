import type { TargetBodyId } from '../types/space';

/**
 * Research notebook: lightweight, local-only field notes attached to an analog site.
 * Notes live in the browser (localStorage); nothing is sent to the server.
 */
export interface NotebookNote {
  id: string;
  siteId: string;
  bodyId: TargetBodyId;
  text: string;
  createdAt: string; // ISO date
}

export const NOTEBOOK_STORAGE_KEY = 'codedstrong.researchNotebook.v1';
export const NOTEBOOK_MAX_NOTES = 200;
export const NOTEBOOK_MAX_CHARS = 1500;

const VALID_BODIES: readonly TargetBodyId[] = ['mars', 'moon'];

/** Keeps only well-formed notes (defensive against corrupted or hand-edited storage). */
export function sanitizeNotes(input: unknown): NotebookNote[] {
  if (!Array.isArray(input)) return [];
  const out: NotebookNote[] = [];
  const seen = new Set<string>();
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    if (typeof r.id !== 'string' || !r.id || seen.has(r.id)) continue;
    if (typeof r.siteId !== 'string' || !r.siteId) continue;
    if (typeof r.text !== 'string') continue;
    const text = r.text.trim().slice(0, NOTEBOOK_MAX_CHARS);
    if (!text) continue;
    const bodyId = VALID_BODIES.includes(r.bodyId as TargetBodyId) ? (r.bodyId as TargetBodyId) : 'mars';
    const createdAt =
      typeof r.createdAt === 'string' && !Number.isNaN(Date.parse(r.createdAt))
        ? r.createdAt
        : new Date(0).toISOString();
    seen.add(r.id);
    out.push({ id: r.id, siteId: r.siteId, bodyId, text, createdAt });
  }
  return out.slice(0, NOTEBOOK_MAX_NOTES);
}

export function loadNotes(): NotebookNote[] {
  try {
    const raw = window.localStorage.getItem(NOTEBOOK_STORAGE_KEY);
    return raw ? sanitizeNotes(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export function saveNotes(notes: NotebookNote[]): boolean {
  try {
    window.localStorage.setItem(NOTEBOOK_STORAGE_KEY, JSON.stringify(notes.slice(0, NOTEBOOK_MAX_NOTES)));
    return true;
  } catch {
    return false;
  }
}

function makeId(now: number): string {
  return `n${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** Returns a new list with the note added at the top, or the same list if the text is empty. */
export function addNote(
  notes: NotebookNote[],
  draft: { siteId: string; bodyId: TargetBodyId; text: string },
  now: number = Date.now(),
): NotebookNote[] {
  const text = draft.text.trim().slice(0, NOTEBOOK_MAX_CHARS);
  if (!text || !draft.siteId) return notes;
  const note: NotebookNote = {
    id: makeId(now),
    siteId: draft.siteId,
    bodyId: draft.bodyId,
    text,
    createdAt: new Date(now).toISOString(),
  };
  return [note, ...notes].slice(0, NOTEBOOK_MAX_NOTES);
}

export function removeNote(notes: NotebookNote[], id: string): NotebookNote[] {
  return notes.filter((n) => n.id !== id);
}

/** Builds a Markdown document with the notes grouped by site, newest first inside each group. */
export function notesToMarkdown(
  notes: NotebookNote[],
  siteName: (siteId: string) => string,
  bodyName: (bodyId: TargetBodyId) => string,
  title = 'Cuaderno de investigación — CODEDSTRONG',
): string {
  const lines: string[] = [`# ${title}`, ''];
  if (notes.length === 0) return lines.join('\n') + '_Sin notas._\n';
  const bySite = new Map<string, NotebookNote[]>();
  for (const n of notes) {
    const list = bySite.get(n.siteId) ?? [];
    list.push(n);
    bySite.set(n.siteId, list);
  }
  for (const [siteId, list] of bySite) {
    lines.push(`## ${siteName(siteId)}`, '');
    const sorted = [...list].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    for (const n of sorted) {
      const day = n.createdAt.slice(0, 10);
      lines.push(`- **${day}** · ${bodyName(n.bodyId)}: ${n.text.replace(/\r?\n+/g, ' ')}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}
