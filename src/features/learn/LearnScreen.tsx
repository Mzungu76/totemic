/**
 * «Impara con Luna Grigia» (M07): sei scene animate da guardare, un minuto in tutto. Poi la partita guidata
 * (Luna Grigia dice dove toccare) o il regolamento completo.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { EFFECT_SRC } from '../../components/EffectIcon';
import { NIcon } from '../../components/night';
import { SacredFireSprite } from '../../rendering/scene/SacredFire';
import { systemPrefersReducedMotion } from '../../services/settings';
import { HelpModal } from '../incastro/IncastroScreen';
import { Tile } from '../incastro/HowTo';
import { requestTutorial } from '../incastro/tutorial';
import { BOT_CHARS, Face } from '../profile/profile';

/** Un contatore che avanza ogni `ms` (fermo con il movimento ridotto). */
function useTick(ms: number, still: boolean): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (still) return;
    const id = window.setInterval(() => setT((n) => n + 1), ms);
    return () => window.clearInterval(id);
  }, [ms, still]);
  return t;
}

const W = 92;
/** Vista dall'atlante per uno scatto (60°) o mezzo scatto (30°): come lo fa il totem vero. */
const SLOT = [0, 1, 2, 2, 5, 5, 6, 7, 7, 10, 10, 11];
const half = (k: number) => SLOT[((k % 12) + 12) % 12];
const step = (k: number) => half(k * 2);

function Scene({ n, text, children }: { n: number; text: ReactNode; children: ReactNode }) {
  return (
    <figure className="n-learn__scene" data-testid={`learn-scene-${n}`}>
      <div className="n-learn__tile n-glass">
        {children}
        <span className="n-learn__num n-d" aria-hidden>
          {n}
        </span>
      </div>
      <figcaption>{text}</figcaption>
    </figure>
  );
}

export function LearnScreen() {
  const { go, back, settings, updateSettings } = useApp();
  const still = settings.reducedMotion ?? systemPrefersReducedMotion();
  const t = useTick(420, still);
  const [rules, setRules] = useState(false);
  // 1: la testa gira un passo alla volta
  const spin = half(still ? 3 : t);
  // 2: due teste allineate girano insieme, a scatti
  const pair = step(still ? 1 : Math.floor(t / 3));
  // 3: la base arriva al Fuoco e si ferma
  const b = still ? 99 : t % 10;
  const base = b < 3 ? step(3 + b) : 0;
  // 4: apertura: la testa in alto gira da 1 a 5 scatti (poi torna al Fuoco)
  const o = still ? 3 : t % 8;
  const openSteps = o < 1 ? 0 : Math.min(5, o);
  // 5: Magie: si alternano Sonno e Rabbia
  const magic = still ? 0 : Math.floor(t / 5) % 2;
  // 6: Makoka
  const m = still ? 9 : t % 10;
  const guided = () => {
    requestTutorial();
    updateSettings({ tutorialSeen: false });
    go('incastro');
  };
  return (
    <main className="mscreen" data-testid="learn">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(4,12,16,.78)' }} />
      <div className="n-page n-learn">
        <div className="n-page__in">
          <header className="n-phead">
            <button type="button" className="n-round" aria-label="Indietro" onClick={back} data-testid="learn-back">
              <span style={{ display: 'flex', transform: 'scaleX(-1)' }}>
                <NIcon name="chev" size={20} stroke={2.8} />
              </span>
            </button>
            <Face src={BOT_CHARS[3].src} size={44} />
            <div>
              <h1 className="n-d">Impara con Luna Grigia</h1>
              <p className="n-muted">Sei scene, un minuto. Guarda e basta.</p>
            </div>
          </header>

          <div className="n-learn__grid">
            <Scene n={1} text="Trascina una testa per girarla">
              <div className="n-learn__stack">
                <Tile animal="wolf" tile={spin} width={W + 16} />
              </div>
              <span className="n-learn__swipe" aria-hidden />
            </Scene>
            <Scene n={2} text="Stessa direzione: sono allineate e girano insieme">
              <div className="n-learn__stack n-learn__stack--glow">
                <Tile animal="owl" tile={pair} width={W} />
                <Tile animal="puma" tile={pair} width={W} />
              </div>
            </Scene>
            <Scene n={3} text="La base allineata al Fuoco non si muove più">
              <div className="n-learn__stack">
                <Tile animal="bear" tile={base} width={W} />
                <svg viewBox="-70 -86 140 100" className="n-learn__fire" aria-hidden>
                  <SacredFireSprite lit />
                </svg>
              </div>
              {base === 0 && (
                <span className="n-learn__pop n-learn__lock" aria-hidden>
                  🔒
                </span>
              )}
            </Scene>
            <Scene n={4} text="Apertura: una testa per volta, da 1 a 5 scatti">
              <div className="n-learn__stack">
                <Tile animal="eagle" tile={step(openSteps)} width={W} />
                <Tile animal="owl" tile={0} width={W} />
              </div>
              {openSteps > 0 && (
                <span key={openSteps} className="n-learn__pop n-learn__count n-d" aria-hidden>
                  {openSteps}
                </span>
              )}
            </Scene>
            <Scene n={5} text="Magie: Sonno ferma, Rabbia stacca">
              <div className="n-learn__stack">
                <Tile animal="owl" tile={0} width={W} look={magic === 0 ? 'sleep' : undefined} />
                <Tile animal="wolf" tile={magic === 1 ? step(1) : 0} width={W} look={magic === 1 ? 'rage' : undefined} />
              </div>
              <span className="n-learn__medals" aria-hidden>
                <img src={EFFECT_SRC.sleep} alt="" className={magic === 0 ? 'on' : ''} />
                <img src={EFFECT_SRC.rage} alt="" className={magic === 1 ? 'on' : ''} />
              </span>
            </Scene>
            <Scene n={6} text="Tutto allineato: la Luna è tua">
              <div className={`n-learn__stack ${m >= 5 ? 'n-learn__stack--win' : ''}`}>
                <Tile animal="eagle" tile={m < 3 ? step(5) : 0} width={W - 8} />
                <Tile animal="owl" tile={0} width={W - 8} />
                <Tile animal="bear" tile={0} width={W - 8} />
              </div>
              {m >= 5 && (
                <span className="n-learn__pop n-learn__mk n-d" aria-hidden>
                  MAKOKA!
                </span>
              )}
            </Scene>
          </div>

          <div className="n-learn__quote n-glass">
            <Face src={BOT_CHARS[3].src} size={40} />
            <p>«Ora prova tu. Ti dico io dove toccare, una mossa alla volta.»</p>
          </div>
          <button type="button" className="n-cta" onClick={guided} data-testid="learn-guided">
            <NIcon name="play" size={22} />
            PARTITA GUIDATA
          </button>
          <button type="button" className="n-link" onClick={() => setRules(true)} data-testid="learn-rules">
            Regolamento completo
            <NIcon name="chev" size={14} stroke={2.6} />
          </button>
        </div>
      </div>
      {rules && <HelpModal n={6} onClose={() => setRules(false)} onTutorial={guided} />}
    </main>
  );
}
