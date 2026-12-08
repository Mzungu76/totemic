/** Controlli sui dati in ingresso. */
export const MAX_BODY = 20_000;

export function cleanEmail(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const e = v.trim().toLowerCase();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

/** Nome o soprannome: spazi ripuliti, niente caratteri di controllo, lunghezza 1..max. */
export function cleanName(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  // eslint-disable-next-line no-control-regex
  const n = v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return n.length >= 1 && n.length <= max ? n : null;
}

export async function readJson(request: Request, max = MAX_BODY): Promise<Record<string, unknown> | null> {
  const text = await request.text().catch(() => '');
  if (text.length > max) return null;
  try {
    const v = JSON.parse(text || '{}') as unknown;
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Protezione dalle richieste fra siti: se c'è `Origin` deve essere lo stesso indirizzo del Worker. */
export function sameOrigin(request: Request): boolean {
  const o = request.headers.get('origin');
  return !o || o === new URL(request.url).origin;
}

export const csvCell = (v: unknown): string => {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // niente formule nei fogli di calcolo
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
