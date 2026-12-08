import { useState } from 'react';
import { createPortal } from 'react-dom';
import { EffectMedal, EFFECT_LABEL } from '../../components/EffectIcon';
import { Modal } from '../../components/Modal';
import { Face } from '../profile/profile';
import { MButton } from './ui';

/** Spiegazione breve di ogni effetto, mostrata toccando l'icona accanto al giocatore. */
type Kind = 'sleep' | 'rage' | 'fear' | 'tok';
const EFFECT_HELP: Record<Kind, string[]> = {
  tok: [
    'Ognuno ha 3 Magie per tutta la partita. Ogni Magia è, a tua scelta, un Sonno (pietra «Zz») o una Rabbia (pietra «Grr»): trascina la sua pietra sulla testa. Le Magie usate non tornano nelle Lune successive.',
    'Allo spareggio (la terza Luna, sull’1-1) ognuno riceve una Magia in più, fino a un massimo di 3.',
    'Si usano solo dopo l’apertura, al posto di ruotare, una alla volta. Ogni animale può ricevere una sola Magia per Luna.',
    'Sonno: l’animale non ruota e non si allinea durante la mossa dell’avversario, poi si risveglia. Rabbia: se è allineato si sblocca di uno scatto, e nella mossa dell’avversario non può allinearsi con nessuno.',
  ],
  sleep: [
    'Una volta a testa, al posto di ruotare, puoi addormentare un animale (anche allineato). Tocca la sua testa e poi la pietra «Zz».',
    "Dorme durante la mossa dell'avversario: non ruota e non conta, e si risveglia all'inizio del tuo turno.",
    'Ogni animale può ricevere una sola Magia per partita.',
  ],
  rage: [
    'Una volta a testa, al posto di ruotare, puoi far arrabbiare un animale. Tocca la sua testa e poi la pietra «Grr». Se è allineato (con un vicino o, la base, con il Fuoco), si sblocca subito di uno scatto; non si può usare su un animale che, ruotando di uno scatto, si allineerebbe con un’altra testa o con il Fuoco.',
    "Durante la mossa dell'avversario non può allinearsi con nessuno: nessun collegamento che lo riguarda si chiude. Poi si calma.",
    'Ogni animale può ricevere una sola Magia per partita.',
  ],
  fear: [
    "Una volta a testa, al posto di ruotare, puoi far scappare una testa. Tocca la testa, poi la pietra «Paura», poi il posto (evidenziato) dove spostarla, e conferma.",
    "La testa si sposta in verticale mantenendo la sua faccia; le altre scivolano di conseguenza (cadono se sale, si alzano se scende). Può rompere e creare allineamenti.",
    "La Magia finisce subito: resta solo lo spostamento. Ogni animale può ricevere una sola Magia per partita.",
  ],
};
const STATE_TXT: Record<Exclude<Kind, 'tok'>, [string, string]> = { sleep: ['ha ancora il sonno', 'sonno già usato'], rage: ['ha ancora la rabbia', 'rabbia già usata'], fear: ['ha ancora la paura', 'paura già usata'] };

const tokTxt = (k: number): string => (k === 0 ? 'nessuna Magia rimasta' : k === 1 ? '1 Magia rimasta' : `${k} Magie rimaste`);

export interface SeatInfo {
  name: string;
  src: string;
  /** Riga piccola sotto il nome (livello, «tocca a te»…). */
  sub?: string;
  /** Variante Sonno: 'ready' = ha ancora il suo sonno, 'used' = già usato. */
  zz?: 'ready' | 'used';
  /** Variante Rabbia: ha ancora la rabbia / l'ha già usata. */
  rg?: 'ready' | 'used';
  /** Variante Paura: ha ancora la paura / l'ha già usata. */
  fe?: 'ready' | 'used';
  /** Tre giri con i gettoni: effetti ancora in mano (Sonno o Rabbia, a scelta). */
  tk?: number;
  /** Effetti bloccati (fase di apertura): i gettoni restano grigi finché l'apertura non finisce. */
  lk?: boolean;
}

/** Spiegazione di una Magia (o dei gettoni), aperta toccando un contrassegno accanto al giocatore. */
export function useEffectHelp(seats: SeatInfo[]) {
  const [info, setInfo] = useState<{ kind: Kind; seat: number } | null>(null);
  const open = (kind: Kind, seat: number) => () => setInfo({ kind, seat });
  const infoState = info ? (info.kind === 'sleep' ? seats[info.seat].zz : info.kind === 'rage' ? seats[info.seat].rg : info.kind === 'fear' ? seats[info.seat].fe : undefined) : undefined;
  const infoTxt = info ? (info.kind === 'tok' ? tokTxt(seats[info.seat].tk ?? 0) : STATE_TXT[info.kind][infoState === 'used' ? 1 : 0]) : '';
  const modal =
    info &&
    createPortal(
      <Modal title={info.kind === 'tok' ? 'Magie' : EFFECT_LABEL[info.kind]} onClose={() => setInfo(null)}>
        <div data-testid="effect-help" data-effect={info.kind} style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {info.kind === 'tok' ? (
              <>
                <EffectMedal kind="sleep" size={36} />
                <EffectMedal kind="rage" size={36} />
              </>
            ) : (
              <EffectMedal kind={info.kind} size={44} />
            )}
            <b style={{ font: '400 1.3rem/1.1 var(--font-display)' }}>{info.kind === 'tok' ? 'Magie' : EFFECT_LABEL[info.kind]}</b>
            <small style={{ fontWeight: 800 }}>
              {seats[info.seat].name}: {infoTxt}
            </small>
          </div>
          {EFFECT_HELP[info.kind].map((t) => (
            <p key={t} style={{ margin: 0 }}>
              {t}
            </p>
          ))}
          <MButton tone="pri" onClick={() => setInfo(null)} data-testid="effect-help-close">
            Ok
          </MButton>
        </div>
      </Modal>,
      document.body,
    );
  return { open, modal };
}

/** I contrassegni delle Magie di un giocatore (varianti con Sonno/Rabbia/Paura separati); nei Tre Lune sono le gemme. */
export function SeatChips({ s, i, open, gems = false }: { s: SeatInfo; i: number; open: (kind: Kind, seat: number) => () => void; gems?: boolean }) {
  const zz = s.zz && (
    <button type="button" className={`mseat__fx ${s.zz}`} data-testid={`zz-${s.zz}-${i}`} title={s.zz === 'ready' ? 'Ha ancora il sonno' : 'Sonno già usato'} aria-label={`Sonno: come funziona (${s.zz === 'ready' ? 'ancora disponibile' : 'già usato'})`} onClick={open('sleep', i)}>
      <EffectMedal kind="sleep" size={24} used={s.zz === 'used'} title={s.zz === 'ready' ? 'Ha ancora il sonno' : 'Sonno già usato'} />
    </button>
  );
  const rg = s.rg && (
    <button type="button" className={`mseat__fx ${s.rg}`} data-testid={`rg-${s.rg}-${i}`} title={s.rg === 'ready' ? 'Ha ancora la rabbia' : 'Rabbia già usata'} aria-label={`Rabbia: come funziona (${s.rg === 'ready' ? 'ancora disponibile' : 'già usata'})`} onClick={open('rage', i)}>
      <EffectMedal kind="rage" size={24} used={s.rg === 'used'} title={s.rg === 'ready' ? 'Ha ancora la rabbia' : 'Rabbia già usata'} />
    </button>
  );
  const fe = s.fe && (
    <button type="button" className={`mseat__fx ${s.fe}`} data-testid={`fe-${s.fe}-${i}`} title={s.fe === 'ready' ? 'Ha ancora la paura' : 'Paura già usata'} aria-label={`Paura: come funziona (${s.fe === 'ready' ? 'ancora disponibile' : 'già usata'})`} onClick={open('fear', i)}>
      <EffectMedal kind="fear" size={24} used={s.fe === 'used'} title={s.fe === 'ready' ? 'Ha ancora la paura' : 'Paura già usata'} />
    </button>
  );
  const tk =
    s.tk !== undefined &&
    (gems ? (
      <button type="button" className={`n-gems${s.lk ? ' locked' : ''}`} data-testid={`tok-${i}`} data-left={s.tk} data-locked={s.lk ? 'true' : undefined} title={s.lk ? `${tokTxt(s.tk)}: si usano dopo l’apertura` : tokTxt(s.tk)} aria-label={`Magie: come funzionano (${tokTxt(s.tk)})`} onClick={open('tok', i)}>
        {Array.from({ length: Math.max(3, s.tk) }, (_, g) => (
          <i key={g} className={`n-gem${g < s.tk! ? '' : ' off'}`} aria-hidden />
        ))}
      </button>
    ) : (
      <button type="button" className={`mseat__fx mseat__tok ${s.tk > 0 ? 'ready' : 'used'}${s.lk ? ' locked' : ''}`} data-testid={`tok-${i}`} data-left={s.tk} data-locked={s.lk ? 'true' : undefined} title={s.lk ? `${tokTxt(s.tk)}: si usano dopo l’apertura` : tokTxt(s.tk)} aria-label={`Magie: come funzionano (${tokTxt(s.tk)})`} onClick={open('tok', i)}>
        <EffectMedal kind="sleep" size={20} used={s.tk === 0} />
        <EffectMedal kind="rage" size={20} used={s.tk === 0} />
        <b>×{s.tk}</b>
      </button>
    ));
  return (
    <>
      {zz}
      {rg}
      {fe}
      {tk}
    </>
  );
}

/** Le due sedie: volto, nome e di chi è il turno (usate nel replay). */
export function Seats({ seats, active, testId }: { seats: [SeatInfo, SeatInfo]; active: 0 | 1 | null; testId?: string }) {
  const help = useEffectHelp(seats);
  const open = help.open;
  return (
    <>
    <div className="mseats" data-testid={testId}>
      {seats.map((s, i) => (
        <div key={i} className={`mseat${i === 1 ? ' r' : ''}${active === i ? ' on' : ''}`} data-seat={i} data-active={active === i ? 'true' : 'false'}>
          <Face src={s.src} size={40} />
          {(() => {
            const zz = s.zz && !s.rg && !s.fe && <SeatChips s={{ ...s, rg: undefined, fe: undefined, tk: undefined }} i={i} open={open} />;
            return (
              <>
                {zz}
                <div>
                  <b>{s.name}</b>
                  <small>{s.sub ?? ''}</small>
                  {s.tk !== undefined && <span className="mseat__chips"><SeatChips s={{ name: s.name, src: s.src, tk: s.tk, lk: s.lk }} i={i} open={open} /></span>}
                  {(s.rg || s.fe) && (
                    <span className="mseat__chips">
                      <SeatChips s={{ ...s, tk: undefined }} i={i} open={open} />
                    </span>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      ))}
    </div>
    {help.modal}
    </>
  );
}
