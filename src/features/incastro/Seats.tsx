import { Face } from '../profile/profile';

export interface SeatInfo {
  name: string;
  src: string;
  /** Riga piccola sotto il nome (livello, «tocca a te»…). */
  sub?: string;
}

/** Le due sedie: volto, nome e di chi è il turno. */
export function Seats({ seats, active, testId }: { seats: [SeatInfo, SeatInfo]; active: 0 | 1 | null; testId?: string }) {
  return (
    <div className="mseats" data-testid={testId}>
      {seats.map((s, i) => (
        <div key={i} className={`mseat${i === 1 ? ' r' : ''}${active === i ? ' on' : ''}`} data-seat={i} data-active={active === i ? 'true' : 'false'}>
          <Face src={s.src} size={40} />
          <div>
            <b>{s.name}</b>
            <small>{s.sub ?? ''}</small>
          </div>
        </div>
      ))}
    </div>
  );
}
