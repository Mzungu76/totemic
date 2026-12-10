/** Risposte e intestazioni comuni: niente indicizzazione, niente cache, niente cornici. */
const BASE: Record<string, string> = {
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

export function secure(res: Response, extra?: Record<string, string>): Response {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries({ ...BASE, ...extra })) r.headers.set(k, v);
  return r;
}

export function json(data: unknown, status = 200, headers?: Record<string, string>): Response {
  return secure(Response.json(data, { status }), { 'Cache-Control': 'no-store', ...headers });
}
export const fail = (status: number, error: string, message?: string): Response => json({ error, message: message ?? error }, status);

export function html(body: string, status = 200): Response {
  return secure(new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8' } }), { 'Cache-Control': 'no-store' });
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Pagina semplice (stile notte) per i rifiuti di accesso a /gioca/ e /admin. */
export function page(title: string, message: string, link?: { href: string; label: string }, status = 403, extraHtml = ''): Response {
  return html(
    `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)}</title>
<style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:radial-gradient(circle at 50% 20%,#17434d,#0b1e24 70%);color:#fbf1dc;font:700 17px/1.5 Nunito,system-ui,sans-serif}
main{max-width:420px;padding:28px;margin:16px;border:1.5px solid rgba(255,236,200,.16);border-radius:24px;background:rgba(10,26,32,.74);text-align:center}
h1{margin:0 0 8px;font:400 1.7rem 'Lilita One',system-ui,sans-serif;color:#ffc94a}p{margin:0 0 18px;color:rgba(251,241,220,.8)}
a,button{display:inline-block;padding:12px 22px;border:0;border-radius:16px;background:#ffc94a;color:#1d130d;text-decoration:none;font:900 17px/1.2 Nunito,system-ui,sans-serif;cursor:pointer}small{display:block;margin-top:18px;opacity:.55}form{display:grid;gap:10px;margin:0 0 18px}input{box-sizing:border-box;width:100%;padding:12px 14px;border-radius:14px;border:1.5px solid rgba(255,236,200,.3);background:rgba(255,255,255,.06);color:#fbf1dc;font:700 16px Nunito,system-ui,sans-serif}label{font-size:.9rem;color:rgba(251,241,220,.8)}</style></head>
<body><main><h1>${esc(title)}</h1><p>${esc(message)}</p>${extraHtml}${link ? `<a href="${esc(link.href)}">${esc(link.label)}</a>` : ''}<small>© 2026 D. Mansetti. Tutti i diritti riservati.</small></main></body></html>`,
    status,
  );
}
