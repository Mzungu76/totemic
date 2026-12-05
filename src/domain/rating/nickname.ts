/**
 * Soprannomi pubblici (classifica): lunghezza, caratteri ammessi e filtro semplice contro parole offensive in italiano e inglese.
 * Applicato nel profilo (ProfileModal) e dal server (`publicNick` in `src/online/match.ts`). Non è perfetto: normalizza accenti, scritture con numeri (l33t) e ripetizioni, poi cerca le radici vietate.
 */
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', $: 's', '!': 'i' };

const BANNED = [
  'cazzo', 'cazz', 'minchia', 'merda', 'stronz', 'vaffan', 'fanculo', 'puttan', 'troia', 'zoccol', 'bocchin', 'figa', 'culo', 'coglion', 'cretin', 'ricchion', 'frocio', 'finocch', 'negro', 'terron', 'handicappat', 'mongol', 'pirla', 'sborr', 'scopar', 'inculat', 'segaiol', 'pompin', 'nazi', 'hitler', 'duce',
  'fuck', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'whore', 'slut', 'nigg', 'fagg', 'retard', 'rapist', 'asshole', 'bastard', 'penis', 'vagina', 'porn', 'kkk', 'isis',
];

/** Minuscole, senza accenti, con le cifre scambiate per lettere (l33t) e solo lettere; con `collapse` anche senza lettere ripetute. */
export function normalizeNick(s: string, collapse = true): string {
  const base = s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split('')
    .map((c) => LEET[c] ?? c)
    .join('')
    .replace(/[^a-z]/g, '');
  return collapse ? base.replace(/(.)\1+/g, '$1') : base; // «cazzzo» → «cazo»
}

// si cerca la radice sia nel testo così com'è sia, solo per radici di almeno 4 lettere, nel testo senza ripetizioni:
// «nigg» non deve far scattare «Night», né «kkk» ogni parola con una k
const BANNED_RAW = BANNED.map((b) => normalizeNick(b, false));
const BANNED_COLLAPSED = BANNED.map((b) => normalizeNick(b)).filter((b) => b.length >= 4);

export type NickCheck = { ok: true; nick: string } | { ok: false; reason: 'length' | 'chars' | 'banned' };

export function checkNickname(input: string): NickCheck {
  const nick = input.trim().replace(/\s+/g, ' ');
  if (nick.length < 3 || nick.length > 20) return { ok: false, reason: 'length' };
  if (!/^[\p{L}\p{N} ._'-]+$/u.test(nick)) return { ok: false, reason: 'chars' };
  const plain = normalizeNick(nick, false);
  const collapsed = normalizeNick(nick);
  if (BANNED_RAW.some((b) => b && plain.includes(b)) || BANNED_COLLAPSED.some((b) => collapsed.includes(b))) return { ok: false, reason: 'banned' };
  return { ok: true, nick };
}
