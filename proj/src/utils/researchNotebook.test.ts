import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTEBOOK_MAX_CHARS,
  NOTEBOOK_MAX_NOTES,
  addNote,
  notesToMarkdown,
  removeNote,
  sanitizeNotes,
  type NotebookNote,
} from './researchNotebook';

test('addNote trims, limits length and puts the newest note first', () => {
  let notes: NotebookNote[] = [];
  notes = addNote(notes, { siteId: 'atacama', bodyId: 'mars', text: '  primera  ' }, 1000);
  notes = addNote(notes, { siteId: 'atacama', bodyId: 'mars', text: 'x'.repeat(NOTEBOOK_MAX_CHARS + 500) }, 2000);
  assert.equal(notes.length, 2);
  assert.equal(notes[1].text, 'primera');
  assert.equal(notes[0].text.length, NOTEBOOK_MAX_CHARS);
  assert.notEqual(notes[0].id, notes[1].id);
});

test('addNote ignores empty text and missing site', () => {
  const base: NotebookNote[] = [];
  assert.equal(addNote(base, { siteId: 'atacama', bodyId: 'mars', text: '   ' }), base);
  assert.equal(addNote(base, { siteId: '', bodyId: 'mars', text: 'hola' }), base);
});

test('addNote never exceeds the maximum number of notes', () => {
  let notes: NotebookNote[] = [];
  for (let i = 0; i < NOTEBOOK_MAX_NOTES + 20; i++) {
    notes = addNote(notes, { siteId: 's', bodyId: 'moon', text: `n${i}` }, i + 1);
  }
  assert.equal(notes.length, NOTEBOOK_MAX_NOTES);
});

test('removeNote deletes only the requested note', () => {
  const notes = addNote(
    addNote([], { siteId: 'a', bodyId: 'mars', text: 'uno' }, 1),
    { siteId: 'b', bodyId: 'moon', text: 'dos' },
    2,
  );
  const next = removeNote(notes, notes[0].id);
  assert.equal(next.length, 1);
  assert.equal(next[0].text, 'uno');
});

test('sanitizeNotes drops malformed entries, duplicates and fixes unknown bodies', () => {
  const clean = sanitizeNotes([
    null,
    'texto',
    { id: 'a', siteId: 's', text: 'ok', bodyId: 'venus', createdAt: 'no-es-fecha' },
    { id: 'a', siteId: 's', text: 'duplicado', bodyId: 'mars', createdAt: '2026-01-01T00:00:00Z' },
    { id: 'b', siteId: 's', text: '   ' },
    { id: 'c', siteId: '', text: 'sin sitio' },
  ]);
  assert.equal(clean.length, 1);
  assert.equal(clean[0].bodyId, 'mars');
  assert.equal(clean[0].text, 'ok');
  assert.deepEqual(sanitizeNotes('no es una lista'), []);
});

test('notesToMarkdown groups by site and flattens line breaks', () => {
  const notes: NotebookNote[] = [
    { id: '1', siteId: 'atacama', bodyId: 'mars', text: 'línea 1\nlínea 2', createdAt: '2026-12-01T10:00:00.000Z' },
    { id: '2', siteId: 'arizona', bodyId: 'moon', text: 'cráter', createdAt: '2026-12-02T10:00:00.000Z' },
  ];
  const md = notesToMarkdown(notes, (id) => id.toUpperCase(), (b) => (b === 'mars' ? 'Marte' : 'Luna'));
  assert.match(md, /^# Cuaderno de investigación/);
  assert.match(md, /## ATACAMA/);
  assert.match(md, /## ARIZONA/);
  assert.match(md, /\*\*2026-12-01\*\* · Marte: línea 1 línea 2/);
  assert.match(notesToMarkdown([], String, String), /_Sin notas\._/);
});
