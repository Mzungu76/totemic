import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TotemRenderer, type RenderBlock, type SceneProps } from '../../rendering/components/TotemRenderer';
import type { Camera } from '../../rendering/geometry/cameraPresets';
import type { ViewId } from '../../domain';
import { ViewSelector } from '../../components/ViewSelector';
import { getAvailableViews } from '../../domain';
import { useOrbit } from './useOrbit';
import { TURNTABLE_STEP_DEG } from '../../rendering/sprites/blockSprites';

interface Props {
  blocks: readonly RenderBlock[];
  locks: readonly boolean[];
  selected: readonly number[];
  selectable: readonly number[];
  flashLinks: readonly number[];
  fireLit: boolean;
  interactive: boolean;
  onSelect: (stackIndex: number) => void;
  showRuler: boolean;
  reducedMotion: boolean;
  /** Elementi sovrapposti al Totem (stato del turno, collegamenti…). */
  overlay?: ReactNode;
  /** 'row': riga di preset sotto il Totem; 'menu': un pulsante «Vista» che apre i preset (più spazio al Totem). */
  viewMode?: 'row' | 'menu';
  /** Accampamento 3D con fuoco sacro esterno (modalità «scena»). */
  scene?: SceneProps;
  /** Niente pulsanti fissi: i comandi compaiono solo quando servono. */
  minimal?: boolean;
  /** Camera «di casa» (inclinazione e rotazione iniziali). */
  home?: Camera;
  /** Permette a chi sta fuori di cambiare vista (menu). */
  onApi?: (api: StageApi) => void;
}

export interface StageApi {
  preset: (v: ViewId) => void;
}

/** Soglia (px) oltre la quale un tocco diventa trascinamento e non seleziona più. */
const DRAG_THRESHOLD = 6;

/**
 * Palcoscenico del Totem con navigazione 3D: trascina per far girare il piatto
 * (orizzontale) o inclinare la camera (verticale); frecce a schermo e da tastiera;
 * rotazione automatica; preset ortogonali. Un tocco senza trascinamento seleziona
 * il blocco come sempre.
 */
export function TotemStage(props: Props) {
  const orbit = useOrbit(props.reducedMotion, props.home);
  const { cam, view } = orbit;
  const stageRef = useRef<HTMLElement>(null);
  const start = useRef<{ id: number; x: number; y: number; yaw: number; pitch: number; dragging: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [hint, setHint] = useState(true);
  const [viewMenu, setViewMenu] = useState(false);
  const menuMode = props.viewMode === 'menu' && !props.minimal;
  const minimal = !!props.minimal;
  const { preset: presetView } = orbit;
  const { onApi } = props;
  useEffect(() => {
    onApi?.({ preset: presetView });
  }, [onApi, presetView]);
  const awayFromFront = view !== 'front' && (view !== 'free' || Math.abs(cam.yawDeg) > 8 || Math.abs(cam.pitchDeg - (props.home?.pitchDeg ?? 14)) > 8);

  useEffect(() => {
    const t = setTimeout(() => setHint(false), 9000);
    return () => clearTimeout(t);
  }, []);

  // Tastiera: frecce = piatto rotante (←/→ 30°, ↑/↓ inclinazione).
  const { nudge } = orbit;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const step = minimal ? TURNTABLE_STEP_DEG : 30;
      if (e.key === 'ArrowLeft') nudge(step);
      else if (e.key === 'ArrowRight') nudge(-step);
      else if (e.key === 'ArrowUp') nudge(0, -10);
      else if (e.key === 'ArrowDown') nudge(0, 10);
      else return;
      e.preventDefault();
      setHint(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nudge, minimal]);

  const down = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    start.current = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: cam.yawDeg, pitch: cam.pitchDeg, dragging: false };
  };
  const move = (e: React.PointerEvent<HTMLElement>) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.dragging) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      s.dragging = true;
      setHint(false);
      stageRef.current?.setPointerCapture(e.pointerId);
      // Se si parte dalla vista Alto, la camera di riferimento è quella leggibile di enterFree.
      if (view === 'top') {
        s.yaw = 0;
        s.pitch = 55;
      }
    }
    // Trascinare verso destra porta in vista la parte sinistra del piatto: yaw cresce.
    // In scena (minimal) la camera è fissa e gira solo il piatto: l'inclinazione non cambia.
    orbit.orbitTo({ yawDeg: s.yaw + dx * 0.6, pitchDeg: minimal ? s.pitch : s.pitch + dy * 0.35 });
  };
  const up = (e: React.PointerEvent<HTMLElement>) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    if (s.dragging) {
      suppressClick.current = true;
      setTimeout(() => (suppressClick.current = false), 60);
      if (stageRef.current?.hasPointerCapture(e.pointerId)) stageRef.current.releasePointerCapture(e.pointerId);
      // Il piatto si ferma sempre su una faccia intera.
      if (minimal) {
        const y = orbit.camRef.current.yawDeg;
        const delta = Math.round(y / TURNTABLE_STEP_DEG) * TURNTABLE_STEP_DEG - y;
        if (Math.abs(delta) > 0.5) nudge(delta);
      }
    }
    start.current = null;
  };

  return (
    <>
      <section
        ref={stageRef}
        className="totem-stage"
        data-testid="totem-stage"
        data-yaw={cam.yawDeg.toFixed(1)}
        data-pitch={cam.pitchDeg.toFixed(1)}
        data-spinning={orbit.spinning ? 'true' : 'false'}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => {
          if (suppressClick.current) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
      >
        <TotemRenderer
          blocks={props.blocks}
          locks={props.locks}
          view={view}
          camera={cam}
          selected={props.selected}
          selectable={props.selectable}
          flashLinks={props.flashLinks}
          fireLit={props.fireLit}
          scene={props.scene}
          interactive={props.interactive}
          onSelect={props.onSelect}
          showRuler={props.showRuler}
          title="Totem: tocca un blocco per selezionarlo, trascina per farlo girare"
        />
        {minimal && awayFromFront && (
          <button type="button" className="reset-view" onClick={() => orbit.preset('front')} data-testid="reset-view" aria-label="Torna alla vista frontale">
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M12 3 L12 9 M12 3 L9 6 M12 3 L15 6" />
              <circle cx="12" cy="15" r="6" />
            </svg>
            <span>Fronte</span>
          </button>
        )}
        <div className="orbit-controls" hidden={minimal}>
          <button type="button" className="orbit-btn orbit-btn--left" aria-label="Ruota il piatto a sinistra" data-testid="orbit-left" onClick={() => orbit.nudge(60)}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M19 12 A7 7 0 1 0 12 19 M12 19 L15.5 15.5 M12 19 L8.5 15.5" />
            </svg>
          </button>
          <button
            type="button"
            className={`orbit-btn orbit-btn--spin ${orbit.spinning ? 'orbit-btn--on' : ''}`}
            aria-label={orbit.spinning ? 'Ferma il piatto rotante' : 'Fai girare il piatto'}
            aria-pressed={orbit.spinning}
            disabled={props.reducedMotion}
            data-testid="orbit-spin"
            onClick={orbit.toggleSpin}
          >
            <svg viewBox="0 0 24 24" aria-hidden>
              <ellipse cx="12" cy="15" rx="8" ry="3.5" />
              <path d="M7 13 V7 L12 4 L17 7 V13" />
            </svg>
          </button>
          <button type="button" className="orbit-btn orbit-btn--right" aria-label="Ruota il piatto a destra" data-testid="orbit-right" onClick={() => orbit.nudge(-60)}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M5 12 A7 7 0 1 1 12 19 M12 19 L8.5 15.5 M12 19 L15.5 15.5" />
            </svg>
          </button>
        </div>
        {props.overlay}
        {menuMode && (
          <div className="view-menu">
            <button type="button" className="view-menu__btn" aria-expanded={viewMenu} onClick={() => setViewMenu((v) => !v)} data-testid="view-menu">
              {view === 'free' ? 'Libera' : getAvailableViews().find((v) => v.id === view)?.shortLabel} ▾
            </button>
            {viewMenu && (
              <div className="view-menu__pop">
                <ViewSelector
                  value={view}
                  onChange={(v) => {
                    orbit.preset(v);
                    setViewMenu(false);
                  }}
                />
              </div>
            )}
          </div>
        )}
        {hint && !minimal && (
          <div className="orbit-hint" aria-hidden>
            Trascina per girare il Totem
          </div>
        )}
      </section>
      {!menuMode && !minimal && <ViewSelector value={view} onChange={orbit.preset} />}
    </>
  );
}
