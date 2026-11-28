import { EffectMedal } from '../../components/EffectIcon';
import { Face } from '../profile/profile';

export interface SeatInfo {
  name: string;
  src: string;
  /** Riga piccola sotto il nome (livello, «tocca a te»…). */
  sub?: string;
  /** Variante Sonno: 'ready' = ha ancora il suo sonno, 'used' = già usato. */
  zz?: 'ready' | 'used';
  /** Variante Rabbia: ha ancora la rabbia / l'ha già usata. */
  rg?: 'ready' | 'used';
}

/** Le due sedie: volto, nome e di chi è il turno. */
export function Seats({ seats, active, testId }: { seats: [SeatInfo, SeatInfo]; active: 0 | 1 | null; testId?: string }) {
  return (
    <div className="mseats" data-testid={testId}>
      {seats.map((s, i) => (
        <div key={i} className={`mseat${i === 1 ? ' r' : ''}${active === i ? ' on' : ''}`} data-seat={i} data-active={active === i ? 'true' : 'false'}>
          <Face src={s.src} size={40} />
          {(() => {
            const zz = s.zz && (
              <i className={`mseat__fx ${s.zz}`} data-testid={`zz-${s.zz}-${i}`} title={s.zz === 'ready' ? 'Ha ancora il sonno' : 'Sonno già usato'}>
                <EffectMedal kind="sleep" size={24} used={s.zz === 'used'} title={s.zz === 'ready' ? 'Ha ancora il sonno' : 'Sonno già usato'} />
              </i>
            );
            const rg = s.rg && (
              <i className={`mseat__fx ${s.rg}`} data-testid={`rg-${s.rg}-${i}`} title={s.rg === 'ready' ? 'Ha ancora la rabbia' : 'Rabbia già usata'}>
                <EffectMedal kind="rage" size={24} used={s.rg === 'used'} title={s.rg === 'ready' ? 'Ha ancora la rabbia' : 'Rabbia già usata'} />
              </i>
            );
            // con un solo contrassegno resta accanto al volto; con due vanno in una riga sotto il nome (altrimenti non c'è posto su un telefono stretto)
            return (
              <>
                {!s.rg && zz}
                <div>
                  <b>{s.name}</b>
                  <small>{s.sub ?? ''}</small>
                  {s.rg && (
                    <span className="mseat__chips">
                      {zz}
                      {rg}
                    </span>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      ))}
    </div>
  );
}
