/** Regolamenti e misure del laboratorio, salvati in questo browser. */
import { readJSON, writeJSON } from '../services/localStorage';
import type { LabRules } from './engine';
import type { Measure } from './stats';
import type { GenResult } from './explore';

const RULES_KEY = 'makoka.lab.rules.v1';
const MEASURES_KEY = 'makoka.lab.measures.v1';
const UNLOCK_KEY = 'makoka.lab.unlocked';
/** SHA-256 del codice di accesso (il codice non sta nel codice dell'app). */
const CODE_HASH = 'b89f18c52f9b1d7b6d3f24402b1951b7f61c33fcab18448c9e16bc0ca3ff0f2d';

const base = { kind: 'lab' as const, opening: true, shiftBreaks: true, shiftLimit: 0, builtin: true };
export const BUILTIN_RULES: LabRules[] = [
  { id: 'ufficiale', name: 'Ufficiale (con Magie)', note: "Il regolamento dell'app: una Luna con 3 Magie a testa. Solo per confronto (partite tra bot).", kind: 'official', opening: true, shift: 'none', shiftBreaks: false, shiftLimit: 0, builtin: true },
  { ...base, id: 'magie', name: 'Ufficiale nel laboratorio', note: "Le regole dell'app (una Luna, 3 Magie a testa tra Sonno e Rabbia, una alla volta) sul motore del laboratorio: stesse mosse dell'app (verificato), ma con l'analisi esatta fino a 4 teste e i bot del laboratorio, quindi si confronta alla pari con le altre versioni.", shift: 'none', magic: 3, magicStack: 'one' },
  { ...base, id: 'magie-risposta', name: 'Magie insieme', note: "Come l'ufficiale, ma la Magia (una per turno, al posto della mossa, su una testa che in questa Luna non ne ha mai ricevuta una) si può giocare anche mentre ne agiscono altre: le Magie non si annullano tra loro. Ognuna dura come nell'app, la mossa dell'avversario. Per esempio si risponde alla Rabbia con un Sonno invece di perdere per blocco.", shift: 'none', magic: 3, magicStack: 'reply' },
  { ...base, id: 'magie-insieme-ap3', name: 'Magie insieme · apertura 3', note: "Come «Magie insieme», e in apertura ogni testa lascia il Fuoco con al massimo 3 scatti (invece di 5). Trovata dal generatore: la partenza si apre (più prime mosse vincenti) senza perdere altro.", shift: 'none', magic: 3, magicStack: 'reply', openMax: 3 },
  { ...base, id: 'magie-insieme-ap3-sonno', name: 'Magie insieme · apertura 3 · solo Sonno', note: "Come «Magie insieme · apertura 3», con il solo Sonno (3 a testa). Prima del generatore con tutti gli obiettivi insieme: più severa, albero più piccolo.", shift: 'none', magic: 3, magicStack: 'reply', magicTypes: 'sleep', openMax: 3 },
  { ...base, id: 'magie-ovunque', name: 'Ufficiale + sposta ovunque', note: "Le regole dell'app (3 Magie a testa, una alla volta) e in più, al posto di una mossa, una testa non allineata sale o scende dove vuole (senza addormentarsi). Gli spostamenti sono senza limite.", shift: 'any', magic: 3, magicStack: 'one' },
  { ...base, id: 'magie-ovunque-2', name: 'Ufficiale + sposta ovunque (2 per Luna)', note: "Come «Ufficiale + sposta ovunque», con al massimo 2 spostamenti a testa per Luna.", shift: 'any', shiftLimit: 2, magic: 3, magicStack: 'one' },
  { ...base, id: 'magie-incastro', name: 'Ufficiale + incastro', note: "Le regole dell'app (3 Magie a testa, una alla volta) e in più, al posto di una mossa, una testa non allineata sale o scende ma solo dove si incastra: lì si allinea con la testa sotto, con quella sopra o, in fondo, con il Fuoco. Nessun limite e nessun contatore: ogni spostamento chiude un collegamento, quindi la Luna finisce sempre (nessuna patta col gioco perfetto).", shift: 'any', shiftAlign: true, magic: 3, magicStack: 'one' },
  { ...base, id: 'magie-uccelli', name: 'Ufficiale + uccelli in giù', note: "Le regole dell'app (3 Magie a testa, una alla volta) e in più, al posto di una mossa, l'aquila o il gufo (se non allineati) scendono dove vogliono, ma mai uno al posto dell'altro (possono scavalcarsi); le teste in mezzo salgono di un posto. Nessun limite: gli uccelli possono solo scendere, quindi gli spostamenti finiscono da soli e non ci sono patte. Le posizioni sono molte di più (conta dove stanno gli uccelli).", shift: 'down', shiftWho: 'birds', magic: 3, magicStack: 'one' },
  { ...base, id: 'magie-uccelli-nonrompe', name: 'Ufficiale + uccelli in giù · non rompe', note: "Come «Ufficiale + uccelli in giù», ma l'uccello non può infilarsi tra due teste allineate. La partenza è più aperta (4 prime mosse vincenti su 20).", shift: 'down', shiftWho: 'birds', shiftBreaks: false, magic: 3, magicStack: 'one' },
  { ...base, id: 'magie-su-ferma', name: 'Ufficiale + sposta in su · ferma un giro', note: "Le regole dell'app e in più una testa non allineata sale dove vuole; la testa appena spostata non cambia altezza per un giro (né spostandola né facendola scivolare spostando un'altra testa). Col gioco perfetto resta patta: dopo una mossa d'attesa (girare una testa in cima) la testa non è più ferma, e due teste in cima si scambiano di posto all'infinito.", shift: 'up', shiftRest: 'both', magic: 3, magicStack: 'one' },
  { ...base, id: 'uccelli-1', name: 'Uccelli in giù + 1 Magia', note: "Come «Ufficiale + uccelli in giù», ma con una sola Magia a testa per Luna (Sonno o Rabbia): una via di mezzo pensata per la Scintilla (una Luna sola).", shift: 'down', shiftWho: 'birds', magic: 1, magicStack: 'one' },
  { ...base, id: 'uccelli-2', name: 'Uccelli in giù + 2 Magie', note: "Come «Ufficiale + uccelli in giù», ma con 2 Magie a testa per Luna.", shift: 'down', shiftWho: 'birds', magic: 2, magicStack: 'one' },
  { ...base, id: 'magie-uccelli-sonno', name: 'Ufficiale + uccelli in giù · si vola nel Sonno', note: "Come «Ufficiale + uccelli in giù», ma gli uccelli volano anche mentre una testa dorme: la testa che dorme non vola e scivola con le altre se un uccello la scavalca.", shift: 'down', shiftWho: 'birds', magic: 3, magicStack: 'one', shiftAsleep: 'slide' },
  { ...base, id: 'magie-uccelli-sonno-fermo', name: 'Ufficiale + uccelli in giù · si vola nel Sonno, chi dorme sta fermo', note: "Come «… si vola nel Sonno», ma la testa che dorme non cambia altezza: un uccello non la scavalca.", shift: 'down', shiftWho: 'birds', magic: 3, magicStack: 'one', shiftAsleep: 'still' },
  { ...base, id: 'uccelli-1-sonno', name: 'Uccelli in giù + 1 Magia · si vola nel Sonno', note: "Come «Uccelli in giù + 1 Magia», ma gli uccelli volano anche mentre una testa dorme (chi dorme scivola con le altre).", shift: 'down', shiftWho: 'birds', magic: 1, magicStack: 'one', shiftAsleep: 'slide' },
  { ...base, id: 'volo-balzo-senza-magie', name: 'Ufficiale senza Magie (Volo e Balzo)', note: "Le regole ufficiali di oggi senza Sonno né Rabbia: apertura, rotazioni, Volo (aquila e gufo scendono, mai uno al posto dell'altro) e Balzo (un animale di terra non allineato si scambia con la testa subito sopra o sotto, una volta per Luna; chi ha già balzato resta fermo e viene scavalcato). Vince chi chiude il totem. Con gioco perfetto vince chi inizia (4 teste). Niente analisi esatta: il Maestro riflette a tempo.", shift: 'down', shiftWho: 'birds', balzo: true },
  { ...base, id: 'base', name: 'Base senza Magie', note: 'Apertura e rotazioni, niente altro.', shift: 'none' },
  { ...base, id: 'uccelli', name: 'Uccelli in giù (senza Magie)', note: "Il gioco base (apertura e rotazioni, niente Magie) e in più, al posto di una mossa, l'aquila o il gufo (se non allineati) scendono dove vogliono, ma mai uno al posto dell'altro; le teste in mezzo salgono di un posto. È il Volo dell'app senza le Magie: serve a vedere quanto pesano le Magie.", shift: 'down', shiftWho: 'birds' },
  { ...base, id: 'sposta-su', name: 'Sposta in su', note: 'Senza Magie. Una testa non allineata può salire dove vuole (le teste in mezzo scendono di un posto).', shift: 'up' },
  { ...base, id: 'sposta-giu', name: 'Sposta in giù', note: 'Senza Magie. Una testa non allineata può scendere dove vuole (le teste in mezzo salgono di un posto).', shift: 'down' },
  { ...base, id: 'giu-dorme', name: 'Sposta in giù e dorme', note: 'Senza Magie. Una testa non allineata può scendere dove vuole; lì si addormenta per la mossa dell’avversario, come con il Sonno (non gira, fa da muro, e se l’avversario completa il totem la Luna è tua).', shift: 'down', shiftSleep: true },
  { ...base, id: 'ovunque-dorme', name: 'Sposta ovunque e dorme', note: 'Senza Magie. Una testa non allineata sale o scende dove vuole; lì si addormenta per la mossa dell’avversario, come con il Sonno. Se l’avversario resta senza mosse salta il turno.', shift: 'any', shiftSleep: true },
  { ...base, id: 'aquila-cima', name: 'Ovunque e dorme · aquila in cima', note: 'Come «Sposta ovunque e dorme», con al massimo 2 spostamenti a testa per Luna; il totem si chiude solo con l’aquila in cima.', shift: 'any', shiftSleep: true, shiftLimit: 2, eagle: 'top' },
  { ...base, id: 'aquila-ferma', name: 'Ovunque e dorme · aquila ferma', note: 'Come «Sposta ovunque e dorme», con al massimo 2 spostamenti a testa per Luna; l’aquila è l’unica che non si può spostare.', shift: 'any', shiftSleep: true, shiftLimit: 2, eagle: 'fixed' },
  { ...base, id: 'sposta-su-2', name: 'Sposta in su (2 per Luna)', note: 'Come «Sposta in su», al massimo 2 spostamenti a testa per Luna.', shift: 'up', shiftLimit: 2 },
  { ...base, id: 'sposta-giu-2', name: 'Sposta in giù (2 per Luna)', note: 'Come «Sposta in giù», al massimo 2 spostamenti a testa per Luna.', shift: 'down', shiftLimit: 2 },
];

export function loadRules(): LabRules[] {
  const mine = readJSON<LabRules[]>(RULES_KEY, []);
  return [...BUILTIN_RULES, ...(Array.isArray(mine) ? mine.filter((r) => r && typeof r.id === 'string' && !r.builtin) : [])];
}
export function saveRules(all: readonly LabRules[]): void {
  void writeJSON(RULES_KEY, all.filter((r) => !r.builtin));
}

export type MeasureMap = Record<string, Measure>;
export const measureKey = (rulesId: string, n: number): string => `${rulesId}:${n}`;
export const loadMeasures = (): MeasureMap => readJSON<MeasureMap>(MEASURES_KEY, {});
export const saveMeasures = (m: MeasureMap): void => void writeJSON(MEASURES_KEY, m);

/** Risultati del generatore, per numero di teste (si riprende da dove si era fermato). */
const GEN_KEY = 'makoka.lab.gen.v1';
export const loadGen = (): Record<string, GenResult[]> => readJSON<Record<string, GenResult[]>>(GEN_KEY, {});
export const saveGen = (g: Record<string, GenResult[]>): void => void writeJSON(GEN_KEY, g);

export const isUnlocked = (): boolean => readJSON<boolean>(UNLOCK_KEY, false) === true;
export const lock = (): void => void writeJSON(UNLOCK_KEY, false);
export async function tryUnlock(code: string): Promise<boolean> {
  const data = new TextEncoder().encode(code.trim().toLowerCase());
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), (b) => b.toString(16).padStart(2, '0')).join('');
  const ok = hash === CODE_HASH;
  if (ok) writeJSON(UNLOCK_KEY, true);
  return ok;
}

/** Descrizione breve delle regole. */
export function describeRules(r: LabRules): string {
  if (r.kind === 'official') return 'Regolamento ufficiale, con le Magie';
  const parts = [r.opening ? 'con apertura' : 'senza apertura'];
  if ((r.magic ?? 0) > 0) parts.push(`${r.magic} Magie a testa${r.magicTypes === 'sleep' ? ' (solo Sonno)' : r.magicTypes === 'rage' ? ' (solo Rabbia)' : ''}, ${r.magicStack === 'reply' ? 'anche con Magie attive' : 'una alla volta'}`);
  if ((r.openMax ?? 5) !== 5) parts.push(`apertura fino a ${r.openMax} scatti`);
  if ((r.maxSteps ?? 5) !== 5) parts.push(`rotazioni fino a ${r.maxSteps} scatti`);
  if (r.turnExact) parts.push('si gira solo fino all’allineamento');
  if (r.bothWays) parts.push('si gira nei due sensi');
  if (r.fireLast) parts.push('il Fuoco per ultimo');
  if (r.misere) parts.push('chi completa il totem perde');
  if (r.shift === 'none') parts.push('nessuno spostamento');
  else {
    parts.push(`sposta ${r.shift === 'up' ? 'in su' : r.shift === 'down' ? 'in giù' : 'ovunque'}`);
    parts.push(r.shiftBreaks ? 'può rompere allineamenti' : 'non rompe allineamenti');
    if (r.shiftSleep) parts.push('poi dorme un turno');
    if (r.shiftWho === 'birds') parts.push('si spostano solo aquila e gufo (mai uno al posto dell’altro)');
    if (r.shiftAlign) parts.push('si sposta solo per incastrarsi');
    if (r.shiftRest === 'next') parts.push('la testa appena spostata non cambia altezza nella mossa dopo');
    if (r.shiftRest === 'mine') parts.push('la testa appena spostata non cambia altezza al turno dopo di chi l’ha spostata');
    if (r.shiftRest === 'both') parts.push('la testa appena spostata non cambia altezza per un giro');
    if (r.eagle === 'top') parts.push('aquila in cima per chiudere');
    if (r.eagle === 'fixed') parts.push('aquila non si sposta');
    parts.push(r.shiftLimit > 0 ? `${r.shiftLimit} per Luna` : 'senza limite');
  }
  return parts.join(' · ');
}
