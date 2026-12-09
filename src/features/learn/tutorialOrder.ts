/**
 * L'ordine delle schermate di «Come si gioca»: 6 schede più il riepilogo, allineate ai capitoli del regolamento ufficiale
 * (Introduzione, Scopo del gioco, Ruotare gli animali, Il Volo, Fasi di gioco, Le Magie, Riepilogo).
 */
export const ORDER = [
  'Scheda1-Intro',
  'Scheda1-Totem',
  'Scheda1-Direzioni',
  'Scheda2-Scopo',
  'Scheda2-Scopo-Makoka',
  'Scheda3-Gira',
  'Scheda3-Gira-Fatto',
  'Scheda3-Gruppi',
  'Scheda3-Base',
  'Scheda4-Regole',
  'Scheda4-Volo',
  'Scheda4-Volo-Dove',
  'Scheda4-Volo-Dopo',
  'Scheda5-Lune',
  'Scheda5-Fasi',
  'Scheda5-Fasi-Partita',
  'Scheda5-Fasi-Lune',
  'Scheda6-Magie',
  'Scheda6-Regole',
  'Scheda6-Magie-Sonno',
  'Scheda6-Magie-Dorme',
  'Scheda6-Magie-Rabbia',
  'Riepilogo',
] as const;

export type ScreenId = 'Main' | (typeof ORDER)[number];

export const SCREEN_IDS: ScreenId[] = ['Main', ...ORDER];

/** La schermata precedente e quella successiva nel percorso (null agli estremi). */
export function neighbours(id: ScreenId): { prev: ScreenId | null; next: ScreenId | null } {
  const i = (ORDER as readonly string[]).indexOf(id);
  if (i < 0) return { prev: null, next: null };
  return { prev: i === 0 ? 'Main' : ORDER[i - 1], next: i === ORDER.length - 1 ? null : ORDER[i + 1] };
}
