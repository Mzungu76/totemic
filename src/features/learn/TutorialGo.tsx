/**
 * Il collegamento tra le schermate di «Come si gioca»: un pulsante che porta a un'altra schermata (o chiude, avvia la partita,
 * apre il regolamento). Le schermate lo usano al posto dei link del mockup.
 */
import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';

/** Destinazioni speciali: chiudere, cominciare a giocare, aprire il regolamento completo. */
export type GoTarget = string;

export const TutorialNav = createContext<(to: GoTarget) => void>(() => undefined);

export function Go({ to, style, children, 'aria-label': label }: { to: GoTarget; style?: CSSProperties; children?: ReactNode; 'aria-label'?: string }) {
  const nav = useContext(TutorialNav);
  // un riquadro vuoto è il punto da toccare sull'immagine: pulsa piano per farsi notare
  const spot = !children;
  return (
    <button type="button" className={`tut-go${spot ? ' tut-go--spot' : ''}`} style={style} aria-label={label} data-go={to} onClick={() => nav(to)}>
      {children}
    </button>
  );
}
