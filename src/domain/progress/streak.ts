/**
 * Serie di giorni consecutivi del Makoka del giorno, con il «giorno di grazia»: ogni 7 giorni di fila se ne guadagna uno (al massimo due
 * in scorta) che copre da solo un giorno saltato. Si calcola dalla cronologia, senza stato da salvare.
 */
export interface StreakState {
  /** Giorni consecutivi, contando oggi se già risolto. */
  streak: number;
  /** Giorni di grazia in scorta. */
  graces: number;
  /** Giorni passati coperti da una grazia. */
  graceDays: string[];
  /** Serie più lunga di sempre. */
  best: number;
}
export const MAX_GRACES = 2;
const DAY = 86_400_000;
const at = (k: string) => Date.parse(`${k}T00:00:00Z`);
const keyOf = (t: number) => new Date(t).toISOString().slice(0, 10);

export function streakState(days: Record<string, { solved: boolean }>, today: string): StreakState {
  const solvedKeys = Object.keys(days).filter((k) => days[k]?.solved && k <= today).sort();
  const out: StreakState = { streak: 0, graces: 0, graceDays: [], best: 0 };
  if (!solvedKeys.length) return out;
  for (let t = at(solvedKeys[0]); t <= at(today); t += DAY) {
    const k = keyOf(t);
    if (days[k]?.solved) {
      out.streak++;
      out.best = Math.max(out.best, out.streak);
      if (out.streak % 7 === 0) out.graces = Math.min(MAX_GRACES, out.graces + 1);
    } else if (k < today && out.streak > 0) {
      if (out.graces > 0) {
        out.graces--;
        out.graceDays.push(k);
      } else out.streak = 0;
    }
  }
  return out;
}
