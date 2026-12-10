/**
 * Pagina di benvenuto del portale: la vetrina della home dell'app (il totem che gira da solo, il nome MAKOKA che si scrive lettera per
 * lettera, le Magie) con in basso «Diventa playtester». L'iscrizione vera è la pagina dopo (#/iscrizione).
 */
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { CampStage } from '../../../src/components/CampStage';
import { MagicFx, TotemTitle, useHomeShow } from '../../../src/features/home/homeShow';
import { systemPrefersReducedMotion } from '../../../src/services/settings';

/** Spazio sotto il totem per i pulsanti e il piè di pagina. */
const BOTTOM = 200;

export function Landing({ children, footer, chip, className = '', testid = 'intro', bottom = BOTTOM }: { children: ReactNode; footer: ReactNode; chip?: ReactNode; className?: string; testid?: string; bottom?: number }) {
  const reduced = systemPrefersReducedMotion();
  const show = useHomeShow(!reduced);
  const stageRef = useRef<HTMLDivElement>(null);
  const shake = useCallback((x: number, y: number) => {
    const el = stageRef.current;
    if (el) el.style.transform = x || y ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` : '';
  }, []);
  // ogni lettera che arriva fa tremare la scena, l'ultima più forte (come nella home dell'app)
  const hit = show.hit;
  useEffect(() => {
    if (!hit.n || reduced) return;
    const amp = 9 * hit.power;
    const dur = 260 + 260 * hit.power;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = (now - t0) / dur;
      if (k >= 1) return shake(0, 0);
      const a = amp * (1 - k) * (1 - k);
      shake(Math.sin(now / 17) * a * 0.6, Math.abs(Math.sin(now / 23)) * a);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      shake(0, 0);
    };
  }, [hit, reduced, shake]);
  return (
    <main className={`mscreen pt-landing ${className}`} data-testid={testid}>
      <h1 className="sr-only">Makoka · Playtest</h1>
      <div ref={stageRef} className="n-shake" style={{ position: 'absolute', inset: 0 }}>
        <CampStage
          blocks={show.blocks}
          locked={show.locked}
          effects={show.effects}
          insetTop={64}
          insetBottom={bottom}
          ambient
          center
          overlay={(api) => (
            <>
              <TotemTitle lit={show.lit} glow={show.glow} full={show.full} gone={show.gone} rect={api.blockRect} />
              <MagicFx shot={show.shot} width={api.width} height={api.height} rect={api.blockRect} shake={shake} />
            </>
          )}
        />
      </div>
      <div className="n-floor pt-landing__floor" aria-hidden />
      <p className="pt-landing__tag">Playtest · Riservato</p>
      {chip}
      <div className="pt-landing__bottom">
        {children}
        {footer}
      </div>
    </main>
  );
}
