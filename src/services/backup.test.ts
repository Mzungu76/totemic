import { describe, expect, it } from 'vitest';
import { applyBackup, buildBackup, inBackupScope, parseBackup, summarize } from './backup';

const mem = (init: Record<string, string> = {}, limit = Infinity) => {
  const m = new Map(Object.entries(init));
  return {
    get length() { return m.size; },
    key: (i: number) => Array.from(m.keys())[i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (m.size >= limit && !m.has(k)) throw new Error('quota');
      m.set(k, v);
    },
    removeItem: (k: string) => void m.delete(k),
    all: () => Object.fromEntries(m),
  };
};

describe('copia dei dati', () => {
  it('prende solo le chiavi del gioco, senza cache né stato temporaneo', () => {
    expect(inBackupScope('makoka.progress.v1')).toBe(true);
    expect(inBackupScope('totem.profile.v1')).toBe(true);
    expect(inBackupScope('totem.puzzleCache.v1')).toBe(false);
    expect(inBackupScope('totem.currentMatch.v1')).toBe(false);
    expect(inBackupScope('makoka.lab.rules.v1')).toBe(false);
    expect(inBackupScope('altro.sito')).toBe(false);
    const b = buildBackup(mem({ 'makoka.account.v1': '{"id":"a"}', 'totem.puzzleCache.v1': 'x', 'altro': 'y' }));
    expect(Object.keys(b.data)).toEqual(['makoka.account.v1']);
  });

  it('esporta e importa: il giocatore ritrova tutto, compreso l’account', () => {
    const a = mem({ 'makoka.account.v1': '{"id":"a","secret":"s"}', 'makoka.progress.v1': '{"total":800}', 'totem.profile.v1': '{"nick":"Anna"}' });
    const text = JSON.stringify(buildBackup(a, new Date('2026-12-11T10:00:00Z')));
    const r = parseBackup(text);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(summarize(r.backup)).toEqual({ nick: 'Anna', points: 800, date: '2026-12-11' });
    const fresh = mem();
    expect(applyBackup(fresh, r.backup)).toEqual({ ok: true });
    expect(fresh.all()).toEqual(a.all());
  });

  it('ripristinando si tolgono i dati del gioco che la copia non ha, ma non quelli di altri', () => {
    const s = mem({ 'makoka.progress.v1': 'vecchio', 'totem.stats.v1': 'vecchio', 'altro': 'resta' });
    const r = parseBackup(JSON.stringify({ app: 'makoka', version: 1, exportedAt: '', data: { 'makoka.progress.v1': 'nuovo' } }));
    if (!r.ok) throw new Error('attesa una copia valida');
    applyBackup(s, r.backup);
    expect(s.all()).toEqual({ 'makoka.progress.v1': 'nuovo', altro: 'resta' });
  });

  it('se lo spazio finisce rimette i dati com’erano', () => {
    const s = mem({ 'makoka.progress.v1': 'prima' }, 1);
    const r = parseBackup(JSON.stringify({ app: 'makoka', version: 1, exportedAt: '', data: { 'makoka.progress.v1': 'nuovo', 'totem.stats.v1': 'altro' } }));
    if (!r.ok) throw new Error('attesa una copia valida');
    expect(applyBackup(s, r.backup).ok).toBe(false);
    expect(s.all()).toEqual({ 'makoka.progress.v1': 'prima' });
  });

  it('rifiuta i file che non sono una copia di Makoka', () => {
    for (const t of ['non json', '[]', '{}', JSON.stringify({ app: 'altro', version: 1, data: {} }), JSON.stringify({ app: 'makoka', version: 1, data: { 'makoka.x': 3 } }), JSON.stringify({ app: 'makoka', version: 1, data: { 'altro.sito': 'x' } }), JSON.stringify({ app: 'makoka', version: 9, data: { 'makoka.x': '1' } })]) {
      expect(parseBackup(t).ok).toBe(false);
    }
  });
});
