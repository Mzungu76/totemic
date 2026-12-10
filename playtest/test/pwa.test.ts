/** Installazione sul telefono: i file che il browser deve leggere sono pubblici, il resto di /gioca/ no; e dall'app installata si rientra con il link personale. */
import { describe, expect, it } from 'vitest';
import { HOST, setup, SIGNUP, tokenOf } from './setup';

type S = ReturnType<typeof setup>;

async function approvedLink(s: S, email = SIGNUP.email) {
  const a = s.admin();
  expect((await s.browser().call('/api/pt/signup', { body: { ...SIGNUP, email } })).status).toBe(200);
  const list = (await (await a.get('/testers')).json()) as { testers: { id: number; email: string }[] };
  const id = list.testers.find((t) => t.email === email)!.id;
  const { link } = (await (await a.post(`/testers/${id}/approve`)).json()) as { link: string };
  return { id, link, a };
}

describe('installazione sul telefono', () => {
  it('manifest, service worker e icone si leggono senza sessione; il resto di /gioca/ no', async () => {
    const s = setup();
    const b = s.browser();
    for (const f of ['manifest.webmanifest', 'sw.js', 'pwa-192.png', 'pwa-512.png', 'pwa-maskable-512.png', 'apple-touch-icon.png', 'favicon.png']) {
      expect((await b.call(`/gioca/${f}`)).status, f).toBe(200);
    }
    expect((await b.call('/gioca/sw.js')).headers.get('cache-control')).toBe('no-cache');
    expect((await b.call('/gioca/manifest.webmanifest')).headers.get('cache-control')).toBe('no-cache');
    for (const f of ['', 'index.html', 'assets/app.js', 'audio/x.mp3', 'manifest.webmanifest.map', 'sw.js.map']) expect((await b.call(`/gioca/${f}`)).status, f || '/gioca/').toBe(401);
    // solo in lettura
    expect((await b.call('/gioca/sw.js', { method: 'POST', body: {} })).status).toBe(401);
  });

  it('la pagina «accesso riservato» ha il modulo per incollare il link personale', async () => {
    const res = await setup().browser().call('/gioca/');
    expect(res.status).toBe(401);
    const html = await res.text();
    expect(html).toContain('action="/gioca/entra"');
    expect(html).toContain('name="link"');
    // con «no-referrer» il browser manderebbe `Origin: null` e il modulo verrebbe respinto
    expect(res.headers.get('referrer-policy')).toBe('same-origin');
  });

  it('con il link personale (intero o solo il gettone) si entra e si va al gioco', async () => {
    const s = setup();
    const { link } = await approvedLink(s);
    for (const text of [link, `  ${link}\n`, tokenOf(link)]) {
      const b = s.browser();
      const res = await b.call('/gioca/entra', { form: { link: text } });
      expect(res.status, text).toBe(303);
      expect(res.headers.get('location')).toBe(`${HOST}/gioca/`);
      expect(res.headers.get('set-cookie')).toMatch(/HttpOnly/);
      expect((await b.call('/gioca/')).status).toBe(200);
    }
  });

  it('link sbagliato, sostituito o tester bloccato: niente accesso, e il modulo resta', async () => {
    const s = setup();
    const { id, link, a } = await approvedLink(s);
    const b = s.browser();
    for (const text of ['', 'abc', 'x'.repeat(40), `${HOST}/#/entra/${'y'.repeat(43)}`]) {
      const res = await b.call('/gioca/entra', { form: { link: text } });
      expect([400, 403], text).toContain(res.status);
      expect(await res.text()).toContain('action="/gioca/entra"');
      expect(b.cookie).toBe('');
    }
    // un link nuovo sostituisce il vecchio
    const fresh = (await (await a.post(`/testers/${id}/link`)).json()) as { link: string };
    expect((await b.call('/gioca/entra', { form: { link } })).status).toBe(403);
    expect((await b.call('/gioca/entra', { form: { link: fresh.link } })).status).toBe(303);
    // bloccato: il link non vale più
    await a.post(`/testers/${id}/block`);
    expect((await s.browser().call('/gioca/entra', { form: { link: fresh.link } })).status).toBe(403);
  });

  it('il modulo non si accetta da un altro sito', async () => {
    const s = setup();
    const { link } = await approvedLink(s);
    const b = s.browser();
    const res = await b.call('/gioca/entra', { form: { link }, headers: { origin: 'https://altro.example' } });
    expect(res.status).toBe(403);
    expect(b.cookie).toBe('');
    // e solo con POST
    expect((await b.call('/gioca/entra')).status).toBe(401);
  });
});
