import { useState } from 'react';
import { createPortal } from 'react-dom';
import { EffectMedal, EFFECT_LABEL } from '../../components/EffectIcon';
import { Modal } from '../../components/Modal';
import { Face } from '../profile/profile';
import { MButton } from './ui';

/** Spiegazione breve di ogni effetto, mostrata toccando l'icona accanto al giocatore. */
type Kind = 'sleep' | 'rage' | 'fear' | 'chase';
const EFFECT_HELP: Record<Kind, string[]> = {
  sleep: [
    'Una volta a testa, al posto di girare, puoi addormentare un animale (anche allineato). Tocca la sua testa e poi la pietra «Zz».',
    "Dorme durante la mossa dell'avversario: non gira e non conta, e si risveglia all'inizio del tuo turno.",
    'Ogni animale può ricevere un solo effetto per partita.',
  ],
  rage: [
    'Una volta a testa, al posto di girare, puoi far arrabbiare un animale. Tocca la sua testa e poi la pietra «Grr». Se è allineato (con un vicino o, la base, con il Fuoco), si stacca subito di uno scatto; non si può usare su un animale che, ruotando di uno scatto, si allineerebbe con un’altra testa o con il Fuoco.',
    "Durante la mossa dell'avversario non può allinearsi con nessuno: nessun collegamento che lo riguarda si chiude. Poi si calma.",
    'Ogni animale può ricevere un solo effetto per partita.',
  ],
  chase: [
    "Una volta a testa, al posto di girare, puoi fare due rotazioni di fila, su due teste diverse. Tocca la testa che insegue, poi la pietra «Insegui», poi la testa che scappa (evidenziata), e conferma.",
    "Ogni rotazione va fino al primo allineamento: si chiude un collegamento per ciascuna. Se la prima completa il totem, vinci subito. Solo la testa che insegue riceve l'effetto. Chi insegue può scegliere solo una testa che gli sta sopra: l'orso insegue tutti, il gufo in cima nessuno.",
    "Se nessun'altra testa può allinearsi la seconda azione è sprecata, ma la mossa si fa lo stesso. Ogni animale può ricevere un solo effetto per partita.",
  ],
  fear: [
    "Una volta a testa, al posto di girare, puoi far scappare una testa. Tocca la testa, poi la pietra «Paura», poi il posto (evidenziato) dove spostarla, e conferma.",
    "La testa si sposta in verticale mantenendo la sua faccia; le altre scivolano di conseguenza (cadono se sale, si alzano se scende). Può rompere e creare allineamenti.",
    "L'effetto finisce subito: resta solo lo spostamento. Ogni animale può ricevere un solo effetto per partita.",
  ],
};
const STATE_TXT: Record<Kind, [string, string]> = { sleep: ['ha ancora il sonno', 'sonno già usato'], rage: ['ha ancora la rabbia', 'rabbia già usata'], fear: ['ha ancora la paura', 'paura già usata'], chase: ['ha ancora l’inseguimento', 'inseguimento già usato'] };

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
  /** Inseguimento: ha ancora l'inseguimento / l'ha già usato. */
  ch?: 'ready' | 'used';
}

/** Le due sedie: volto, nome e di chi è il turno. */
export function Seats({ seats, active, testId }: { seats: [SeatInfo, SeatInfo]; active: 0 | 1 | null; testId?: string }) {
  const [info, setInfo] = useState<{ kind: Kind; seat: number } | null>(null);
  const open = (kind: Kind, seat: number) => () => setInfo({ kind, seat });
  const infoState = info ? (info.kind === 'sleep' ? seats[info.seat].zz : info.kind === 'rage' ? seats[info.seat].rg : info.kind === 'chase' ? seats[info.seat].ch : seats[info.seat].fe) : undefined;
  return (
    <>
    <div className="mseats" data-testid={testId}>
      {seats.map((s, i) => (
        <div key={i} className={`mseat${i === 1 ? ' r' : ''}${active === i ? ' on' : ''}`} data-seat={i} data-active={active === i ? 'true' : 'false'}>
          <Face src={s.src} size={40} />
          {(() => {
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
            const ch = s.ch && (
              <button type="button" className={`mseat__fx ${s.ch}`} data-testid={`ch-${s.ch}-${i}`} title={s.ch === 'ready' ? 'Ha ancora l’inseguimento' : 'Inseguimento già usato'} aria-label={`Inseguimento: come funziona (${s.ch === 'ready' ? 'ancora disponibile' : 'già usato'})`} onClick={open('chase', i)}>
                <EffectMedal kind="chase" size={24} used={s.ch === 'used'} title={s.ch === 'ready' ? 'Ha ancora l’inseguimento' : 'Inseguimento già usato'} />
              </button>
            );
            // con un solo contrassegno resta accanto al volto; con due vanno in una riga sotto il nome (altrimenti non c'è posto su un telefono stretto)
            return (
              <>
                {!s.rg && !s.fe && !s.ch && zz}
                <div>
                  <b>{s.name}</b>
                  <small>{s.sub ?? ''}</small>
                  {(s.rg || s.fe || s.ch) && (
                    <span className="mseat__chips">
                      {zz}
                      {rg}
                      {ch}
                      {fe}
                    </span>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      ))}
    </div>
    {info &&
      createPortal(
        <Modal title={EFFECT_LABEL[info.kind]} onClose={() => setInfo(null)}>
          <div data-testid="effect-help" data-effect={info.kind} style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <EffectMedal kind={info.kind} size={44} />
              <b style={{ font: '400 1.3rem/1.1 var(--font-display)' }}>{EFFECT_LABEL[info.kind]}</b>
              <small style={{ fontWeight: 800 }}>
                {seats[info.seat].name}: {STATE_TXT[info.kind][infoState === 'used' ? 1 : 0]}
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
      )}
    </>
  );
}
