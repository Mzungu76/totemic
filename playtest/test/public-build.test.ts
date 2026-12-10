/**
 * La build pubblica dell'app non deve contenere nulla del playtest: né il codice dei tester, né i percorsi del Worker di playtest, né i suoi testi.
 * Si compila con la configurazione vera (vite.config.ts) senza scrivere su disco, e si cercano le tracce in ogni file prodotto.
 * La build dei tester, al contrario, deve contenere la sua parte (così la prova non passa perché non ha cercato nulla).
 */
import { build, type Rollup } from 'vite';
import { describe, expect, it } from 'vitest';

type Output = Rollup.RollupOutput | Rollup.RollupOutput[] | Rollup.RollupWatcher;

function files(out: Output | Output[]): { name: string; text: string }[] {
  const all = (Array.isArray(out) ? out : [out]).flatMap((o) => (Array.isArray(o) ? o : [o])) as Rollup.RollupOutput[];
  const res: { name: string; text: string }[] = [];
  for (const o of all) {
    if (!('output' in o)) continue;
    for (const f of o.output) {
      if (f.type === 'chunk') res.push({ name: f.fileName, text: f.code });
      else if (/\.(html|css|json|webmanifest|js|svg)$/.test(f.fileName)) res.push({ name: f.fileName, text: String(f.source) });
    }
  }
  return res;
}

const TRACES = [/playtest/i, /\/api\/pt/, /\/gioca\//, /pt-gate/, /pt-band/, /pt-wm/, /Riservato/, /makoka-playtest/, /VITE_PLAYTEST/];

describe('build pubblica e build dei tester', () => {
  it('la build pubblica non contiene tracce del playtest', async () => {
    const out = await build({ configFile: new URL('../../vite.config.ts', import.meta.url).pathname, logLevel: 'silent', build: { write: false } });
    const fs = files(out as Output);
    expect(fs.length).toBeGreaterThan(5);
    expect(fs.some((f) => f.name.endsWith('.js') && f.text.length > 100_000)).toBe(true); // c'è davvero il codice dell'app
    const found = fs.flatMap((f) => TRACES.filter((t) => t.test(f.text)).map((t) => `${f.name}: ${t}`));
    expect(found).toEqual([]);
  }, 180_000);

  it('la build dei tester ha la fascia, la filigrana e le sue API', async () => {
    const out = await build({ configFile: new URL('../vite.app.config.ts', import.meta.url).pathname, logLevel: 'silent', build: { write: false } });
    const fs = files(out as Output);
    const all = fs.map((f) => f.text).join('\n');
    expect(all).toContain('/api/pt/me');
    expect(all).toContain('Playtest · Riservato');
    expect(all).toContain('pt-wm');
    // niente coda pubblica, classifica, amici né laboratorio raggiungibili: i percorsi sono nascosti
    const html = fs.find((f) => f.name === 'index.html')!.text;
    expect(html).toContain('noindex, nofollow');
    expect(html).toContain('/gioca/');
    expect(html).not.toContain('name="description"');
    // installabile sul telefono: manifest e service worker senza cache
    expect(html).toContain('rel="manifest"');
    const manifest = JSON.parse(fs.find((f) => f.name === 'manifest.webmanifest')!.text) as { scope: string; start_url: string };
    expect(manifest).toMatchObject({ scope: '/gioca/', start_url: '/gioca/' });
    const sw = fs.find((f) => f.name === 'sw.js')!.text.replace(/^\/\/.*$/gm, '');
    expect(sw).not.toMatch(/caches|respondWith|\.add\(|\.put\(/); // niente cache: ogni richiesta va alla rete
  }, 180_000);
});
