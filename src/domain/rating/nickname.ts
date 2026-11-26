/**
 * Soprannomi pubblici (classifica): lunghezza, caratteri ammessi e filtro semplice contro parole offensive in italiano e inglese.
 * Non è perfetto: normalizza accenti, scritture con numeri (l33t) e ripetizioni, poi cerca le radici vietate.
 */
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', $: 's', '!': 'i' };

const BANNED = [
  'cazzo', 'cazz', 'minchia', 'merda', 'stronz', 'vaffan', 'fanculo', 'puttan', 'troia', 'zoccol', 'bocchin', 'figa', 'culo', 'coglion', 'cretin', 'ricchion', 'frocio', 'finocch', 'negro', 'terron', 'handicappat', 'mongol', 'pirla', 'sborr', 'scopar', 'inculat', 'segaiol', 'pompin', 'nazi', 'hitler', 'duce',
  'fuck', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'whore', 'slut', 'nigg', 'fagg', 'retard', 'rape', 'rapist', 'asshole', 'bastard', 'cum', 'penis', 'vagina', 'porn', 'kkk', 'isis',
];

export function normalizeNick(s: string): string {
  const base = s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split('')
    .map((c) => LEET[c] ?? c)
    .join('')
    .replace(/[^a-z]/g, '');
  return base.replace(/(.)\1+/g, '$1'); // «cazzzo» → «cazo»
}

const BANNED_NORM = BANNED.map(normalizeNick);

export type NickCheck = { ok: true; nick: string } | { ok: false; reason: 'length' | 'chars' | 'banned' };

export function checkNickname(raw: string): NickCheck {
  const nick = raw.trim().replace(/\s+/g, ' ');
  if (nick.length < 3 || nick.length > 20) return { ok: false, reason: 'length' };
  if (!/^[\p{L}\p{N} ._'-]+$/u.test(nick)) return { ok: false, reason: 'chars' };
  const n = normalizeNick(nick);
  if (BANNED_NORM.some((b) => b && n.includes(b))) return { ok: false, reason: 'banned' };
  return { ok: true, nick };
}
