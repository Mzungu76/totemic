/**
 * «Come si gioca»: il regolamento in 6 schede e un riepilogo (24 schermate) sopra le immagini vere del gioco; in quasi tutte si prova la mossa.
 * Si apre dall'indice (`Main`) o direttamente da una scheda; ogni schermata è disegnata su 390×844 e scalata per stare tutta
 * nello schermo. Dall'indice si apre anche il regolamento completo.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { NIcon } from '../../components/night';
import { Rulebook } from './Rulebook';
import { TutorialNav } from './TutorialGo';
import { IMG } from './tutorialImages';
import { SCREEN_IDS, SCREENS, type ScreenId } from './tutorialMap';

const W = 390;
const H = 844;

export function Tutorial({ start = 'Main', onClose, onStart }: { start?: ScreenId; onClose: () => void; onStart?: () => void }) {
  const [id, setId] = useState<ScreenId>(start);
  const [rules, setRules] = useState(false);
  const [scale, setScale] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  // le immagini delle schede si caricano subito, così passando da una schermata all'altra non si vede il vuoto
  useEffect(() => {
    for (const src of Object.values(IMG)) {
      const im = new Image();
      im.src = src;
    }
  }, []);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(el.clientWidth / W, el.clientHeight / H));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const nav = useCallback(
    (to: string) => {
      if (to === '__close') onClose();
      else if (to === '__start') (onStart ?? onClose)();
      else if (to === '__rules') setRules(true);
      else if ((SCREEN_IDS as string[]).includes(to)) setId(to as ScreenId);
    },
    [onClose, onStart],
  );

  // a ogni schermata il lettore di schermo riparte dall'inizio
  useEffect(() => {
    stage.current?.focus({ preventScroll: true });
  }, [id]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !rules) onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose, rules]);

  return (
    <div className="tut" role="dialog" aria-modal="true" aria-label="Come si gioca" data-testid="tutorial" data-screen={id}>
      <div className="tut__box" ref={box}>
        <div className="tut__stage" ref={stage} tabIndex={-1} style={{ width: W, height: H, transform: `scale(${scale})` }}>
          <TutorialNav.Provider value={nav}>{SCREENS[id]()}</TutorialNav.Provider>
          {id === 'Main' && (
            <button type="button" className="tut__close" aria-label="Chiudi" onClick={onClose} data-testid="tutorial-close">
              <NIcon name="close" size={18} stroke={2.8} />
            </button>
          )}
        </div>
      </div>
      {rules && <Rulebook onClose={() => setRules(false)} />}
    </div>
  );
}
