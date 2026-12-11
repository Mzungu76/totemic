/**
 * Accampamento in prospettiva, disegnato su UN canvas: cielo, montagne, foresta, terreno, tende, alberi, fuoco, basamento e teste
 * girano insieme attorno all'asse del totem (piatto rotante, camera ferma). Il canvas ridisegna tutto a ogni fotogramma con immagini
 * già decodificate in memoria: niente elementi HTML che si spostano, quindi niente sfarfallii e rotazione fluida come in 3D.
 * Sopra il canvas restano soltanto gli elementi interattivi (aree di tocco dei blocchi, effetti, fumetti, pulsanti).
 */
import { BALZO_DONE_SRC, EffectMedal } from '../../components/EffectIcon';
import { memo, useEffect, useRef, type ReactNode, type RefObject } from 'react';
import type { RenderBlock } from '../components/TotemRenderer';
import { blockBaseYOf, SLIM_DIMS } from '../geometry/hexPrism';
import { BLOCK_SPRITES, SPRITE_UNITS, TILE_H, TILE_W, type BlockAtlas } from '../sprites/blockSprites';
import { ViewStones, type StoneSpec } from './ViewStones';
import { drawCamp, type BlockDraw, type FxItem } from './campCanvas';
import { balzoPoses, type Hopper } from './balzo';
import { flightPose, type Bird } from './flight';
import { sceneImagesReady } from './campImages';
import { CAM_H, CAMP_STEP_DEG, FIRE_Z, makeView } from './campWorld';

export { CAMP_STEP_DEG };

export interface CampSceneProps {
  blocks: readonly RenderBlock[];
  yawDeg: number;
  /** Angolo aggiornato a ogni fotogramma senza passare da React (trascinamento): se presente, il canvas legge da qui. */
  yawRef?: RefObject<number>;
  /** Dimensioni in pixel del contenitore: la vista lo riempie senza bande. */
  width: number;
  height: number;
  /** Frecce a terra per girare il paesaggio. Senza, le frecce non compaiono. */
  /** Toccando una pietra: di quanti passi da 60° gira il paesaggio (da −2 a 3) per portare quel lato di fronte. */
  onTurn?: (steps: number) => void;
  fireLit?: boolean;
  interactive?: boolean;
  onSelect?: (stackIndex: number) => void;
  /** Blocco evidenziato (posizione, 0 = base). */
  /** Blocco (o gruppo di blocchi) scelto: brilla con una luce che pulsa. */
  selected?: number | readonly number[] | null;
  /** Preparazione del totem: i blocchi cadono uno dopo l'altro. Valore = scala dei tempi (1 = normale), 0/assente = niente. */
  intro?: number;
  /** Vittoria: raggi di luce dietro il totem, i blocchi si accendono a ondata dal basso, faville che salgono. */
  victory?: boolean;
  /** locked[i]: il collegamento sotto il blocco i è chiuso (runa di luce sul giunto; i = 0: la base legata al Fuoco). */
  locked?: readonly boolean[];
  /** provisional[i]: allineamento solo provvisorio (fase di apertura): runa tratteggiata e spenta, le teste non sono legate. */
  provisional?: readonly boolean[];
  /** sealed[i]: il giunto sotto il blocco i è sigillato (Spezza e Sigilla): accanto al giunto fluttua un cartello rotondo «vietato spezzare». */
  sealed?: readonly boolean[];
  /** Posizioni p per cui è possibile scambiare i blocchi p e p+1: compare un pulsante tra i due. */
  swapMarks?: readonly number[];
  onSwapPick?: (pos: number) => void;
  /** Livello per elementi ancorati ai blocchi (fumetti, indicatori), in pixel del contenitore. */
  overlay?: (api: SceneOverlayApi) => ReactNode;
  /** Spazio (px) in alto e in basso occupato dall'interfaccia: il totem resta tra i due. */
  /** Ingrandimento del totem (1 = il riquadro contiene tutto il totem con un po' d'aria; >1 avvicina la camera, ancorata alla base). */
  zoom?: number;
  insetTop?: number;
  insetBottom?: number;
  /** Effetti in corso sulle teste (punteggio, rotazione, scambio, tocco): si disegnano sopra tutto e si spengono da soli. */
  effects?: readonly SceneEffect[];
  /** Anello pulsante attorno ai blocchi del gruppo che si muove: oro se lo muovi tu, azzurro se lo muove l'avversario. */
  halo?: { lo: number; hi: number; tone: 'me' | 'opp' } | null;
  /** Pagina iniziale: braci che salgono dal fuoco e una scintilla che risale il totem. */
  ambient?: boolean;
  /** Il totem (dalla cima al Fuoco) sta al centro dello spazio tra insetTop e insetBottom, il più grande possibile. */
  center?: boolean;
}

export interface SceneEffect {
  /** Identificatore unico: un effetto nuovo riparte da capo. */
  id: string;
  /** Posizione del blocco (0 = base). */
  pos: number;
  /** 'glue': due blocchi si incollano (pos = il blocco sotto il giunto); 'fire': la base si incolla al Fuoco; 'break': il giunto sotto il blocco `pos` si spezza e riceve il sigillo. */
  kind: 'score' | 'moved' | 'swap' | 'touch' | 'align' | 'glue' | 'fire' | 'break' | 'fly' | 'balzo';
  points?: number;
  /** 'fly' (Volo): l'uccello che scende dal posto `from` al posto `pos`. */
  bird?: Bird;
  from?: number;
  /** 'balzo': l'animale di terra che salta dal posto `from` al posto `pos` e quello con cui si scambia. */
  hopper?: Hopper;
  partner?: string;
}

export interface SceneOverlayApi {
  width: number;
  height: number;
  /** Rotazione attuale del paesaggio (gradi). */
  yaw: number;
  /** Rettangolo (px) del blocco in posizione `pos`. */
  blockRect: (pos: number) => { left: number; top: number; width: number; height: number };
}

interface Live {
  width: number;
  height: number;
  w: number;
  h: number;
  halfW: number;
  top: number;
  bottom: number;
  sx: number;
  yawDeg: number;
  yawRef?: RefObject<number>;
  blocks: BlockDraw[];
  selected: number[];
  effects: readonly SceneEffect[];
  intro: number;
  victory: boolean;
  fireLit: boolean;
  ambient: boolean;
  bonds: number[];
}

function CampSceneImpl({ blocks, yawDeg, yawRef, width, height, onTurn, fireLit = false, interactive = false, onSelect, selected = null, intro = 0, victory = false, locked, provisional, sealed, swapMarks, onSwapPick, overlay, insetTop = 0, insetBottom = 0, zoom = 1, effects, halo = null, ambient = false, center = false }: CampSceneProps) {
  const v = makeView(yawDeg);
  const aspect = width > 0 && height > 0 ? width / height : 0.55;

  // Riquadro: dal cielo sopra il totem alle frecce in basso; la larghezza segue lo schermo.
  const bottom = 262;
  // altezza del totem: segue il numero di blocchi, quindi un totem più basso viene ingrandito per riempire lo schermo
  const TOTEM_TOP = blockBaseYOf(SLIM_DIMS, Math.max(1, blocks.length) - 1) + SPRITE_UNITS;
  const needTop = -(TOTEM_TOP - CAM_H) - 8;
  // centrato: il riquadro va dalla cima del totem al cerchio di pietre del Fuoco (vista frontale)
  const fire0 = makeView(0).project({ x: 0, y: 0, z: FIRE_Z });
  const fireBottom = fire0.y + 14 * fire0.s;
  const baseH = (center ? fireBottom : bottom) - needTop;
  const frac = height > 0 ? Math.min(0.7, (insetTop + insetBottom) / height) : 0;
  const hMin = baseH / (1 - frac);
  let w = Math.max(230, hMin * aspect);
  let h = w / aspect;
  if (h < hMin) {
    h = hMin;
    w = h * aspect;
  }
  w /= zoom;
  h /= zoom;
  const halfW = w / 2;
  const unitPerPx = height > 0 ? h / height : 0;
  const top = center ? needTop - insetTop * unitPerPx - (h - (insetTop + insetBottom) * unitPerPx - baseH) / 2 : bottom + insetBottom * unitPerPx - h;
  const sx = (width > 0 ? width : 360) / w;
  // coordinate scena → pixel nel contenitore
  const px = (x: number) => (x + halfW) * sx;
  const py = (y: number) => (y - top) * sx;

  // pietre luminose attorno al basamento (solo nel banco di prova): una per lato dell'esagono
  const STONE_R = Math.min(190, halfW * 0.86);
  const stones: StoneSpec[] = [0, 1, 2, 3, 4, 5].map((k) => {
    const th = (k * Math.PI) / 3;
    const p = v.project({ x: STONE_R * Math.sin(th), y: 0, z: STONE_R * Math.cos(th) });
    const az = (((k * 60 + yawDeg) % 360) + 360) % 360;
    const turns = Math.round((az > 180 ? 360 - az : -az) / 60);
    return { x: p.x, y: p.y, s: p.s, side: k, turns: az < 1 || az > 359 ? 0 : turns, behind: Math.abs(az - 180) < 95 };
  });

  const ordered = [...blocks].sort((a, b) => a.stackIndex - b.stackIndex);
  const selList: number[] = Array.isArray(selected) ? [...selected] : selected === null ? [] : [selected as number];

  // ── canvas: i dati più recenti restano in un riferimento, il ciclo di disegno li legge a ogni fotogramma ──
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layersRef = useRef<HTMLDivElement>(null);
  const live = useRef<Live | null>(null);
  const starts = useRef({ fx: new Map<string, number>(), intro: null as number | null, victory: null as number | null });
  useEffect(() => {
    const now = performance.now();
    const st = starts.current;
    const ids = new Set((effects ?? []).map((e) => e.id));
    (effects ?? []).forEach((e) => {
      if (!st.fx.has(e.id)) st.fx.set(e.id, now);
    });
    [...st.fx.keys()].forEach((k) => {
      if (!ids.has(k)) st.fx.delete(k);
    });
    if (intro > 0 && st.intro === null) st.intro = now;
    if (!(intro > 0)) st.intro = null;
    if (victory && st.victory === null) st.victory = now;
    if (!victory) st.victory = null;
    live.current = {
      width,
      height,
      w,
      h,
      halfW,
      top,
      bottom,
      sx,
      yawDeg,
      yawRef,
      blocks: ordered.map((b) => ({ animal: b.def.animal as BlockDraw['animal'], angle: b.angle, stackIndex: b.stackIndex, asleep: b.asleep, angry: b.angry, feud: b.feud, frightened: b.frightened, dim: b.dim, lapPending: b.lapPending, opening: b.opening })),
      selected: selList,
      effects: effects ?? [],
      intro,
      victory,
      fireLit,
      ambient,
      // segno di ogni giunto (sotto il blocco i): 2 = allineamento che lega, 1 = provvisorio (apertura), 0 = nessuno
      bonds: ordered.map((_, i) => (locked?.[i] ? 2 : provisional?.[i] ? 1 : 0)),
    };
  });

  useEffect(() => {
    let raf = 0;
    let last = 0;
    let lastYaw = NaN;
    let reduced = false;
    let reducedCheck = -1e9;
    let ready = false;
    // risoluzione adattiva: mentre gira si parte dalla piena densità e si scende solo se i fotogrammi restano lenti;
    // appena il totem è fermo si ridisegna sempre a piena nitidezza
    const full = Math.min(2, window.devicePixelRatio || 1);
    let scale = full;
    let lastMove = -1e9;
    let ema = 16;
    let lastFrame = 0;
    /** Apertura: quanto è spenta ogni testa (1 = spenta, 0 = colore pieno), per animale; scende con una dissolvenza quando la testa lascia il Fuoco. */
    const openFade = new Map<string, number>();
    let lastFade = 0;
    void sceneImagesReady.then(() => {
      ready = true;
      if (canvasRef.current) canvasRef.current.dataset.ready = '1';
    });
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const cv = canvasRef.current;
      const L = live.current;
      if (!cv || !L || L.width <= 0 || L.height <= 0) return;
      if (now - reducedCheck > 1000) {
        reducedCheck = now;
        reduced = !!document.querySelector('.reduce-motion') || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
      }
      const yaw = L.yawRef ? L.yawRef.current : L.yawDeg;
      const st = starts.current;
      const moving = yaw !== lastYaw;
      if (moving && lastFrame && now - lastFrame < 100) {
        ema = ema * 0.92 + (now - lastFrame) * 0.08;
        if (ema > 26 && scale > 1) {
          scale = Math.max(1, scale - 0.25);
          ema = 16;
        }
      }
      lastFrame = now;
      const busy = moving || L.intro > 0 || L.victory || L.selected.length > 0 || L.effects.length > 0 || L.ambient || !ready;
      // a riposo (solo fuoco e stelle) bastano 30 fotogrammi al secondo
      if (!busy && now - last < 32) return;
      last = now;
      lastYaw = yaw;
      if (moving) lastMove = now;
      // a riposo (fermo da un attimo) si torna sempre alla piena nitidezza
      const dpr = now - lastMove > 250 ? full : scale;
      const cw = Math.round(L.width * dpr);
      const ch = Math.round(L.height * dpr);
      if (cv.width !== cw || cv.height !== ch) {
        cv.width = cw;
        cv.height = ch;
      }
      const ctx = cv.getContext('2d', { alpha: false });
      if (!ctx) return;
      // apertura: dissolvenza verso il colore pieno (circa 0,7 s), lampo caldo mentre scende; senza animazioni salta subito
      const dtFade = lastFade ? Math.min(100, now - lastFade) : 0;
      lastFade = now;
      const blocks = L.blocks.map((b) => {
        const target = b.opening ? 1 : 0;
        const prev = openFade.get(b.animal);
        const v = prev === undefined || reduced ? target : target > prev ? Math.min(target, prev + dtFade / 450) : Math.max(target, prev - dtFade / 700);
        openFade.set(b.animal, v);
        return v === 0 ? b : { ...b, openFade: v, openFlash: target === 0 };
      });
      const glueAge = new Map<number, number>();
      const fxList: FxItem[] = [];
      L.effects.forEach((e) => {
        const t0 = st.fx.get(e.id);
        if (t0 === undefined) return;
        const age = now - t0;
        if (e.kind === 'glue') {
          glueAge.set(e.pos, age);
          glueAge.set(e.pos + 1, age);
          fxList.push({ id: e.id, kind: 'glue', pos: e.pos, age });
        } else if (e.kind === 'fire') {
          glueAge.set(0, age);
          fxList.push({ id: e.id, kind: 'fire', pos: 0, age });
        } else if (e.kind === 'fly' && e.bird && e.from !== undefined) {
          fxList.push({ id: e.id, kind: 'fly', pos: e.pos, age, bird: e.bird, from: e.from });
        } else if (e.kind === 'balzo' && e.hopper && e.from !== undefined) {
          fxList.push({ id: e.id, kind: 'balzo', pos: e.pos, age, hopper: e.hopper, from: e.from, partner: e.partner });
        }
      });
      // Volo: la testa dell'uccello segue la sua traiettoria (sopra le altre)
      const flying = reduced ? undefined : fxList.find((f) => f.kind === 'fly');
      const pose = flying?.bird ? flightPose(flying.bird, flying.from!, flying.pos, blocks.length - 1, flying.age) : null;
      const drawnFly = pose && flying ? blocks.map((b) => (b.animal === flying.bird ? { ...b, fly: pose } : b)) : blocks;
      // Balzo: salta sopra la testa con cui si scambia (che si schiaccia e scivola nel suo posto)
      const hopping = reduced ? undefined : fxList.find((f) => f.kind === 'balzo');
      const hop = hopping?.hopper ? balzoPoses(hopping.hopper as Hopper, hopping.from!, hopping.pos, hopping.age) : null;
      const drawn = hop && hopping ? drawnFly.map((b) => (b.animal === hopping.hopper ? { ...b, hop: hop.jumper } : b.animal === hopping.partner ? { ...b, hop: hop.neighbor } : b)) : drawnFly;
      const shake = drawCamp(ctx, {
        width: L.width,
        height: L.height,
        dpr,
        w: L.w,
        h: L.h,
        halfW: L.halfW,
        top: L.top,
        bottom: L.bottom,
        sx: L.sx,
        yaw,
        blocks: drawn,
        bonds: L.bonds,
        selected: new Set(L.selected),
        glueAge,
        victoryAge: st.victory === null ? null : now - st.victory,
        intro: st.intro === null ? null : { k: Math.max(0.04, L.intro), age: now - st.intro },
        fireLit: L.fireLit,
        effects: fxList,
        ambient: L.ambient,
        time: now,
        reduced,
      });
      if (layersRef.current) layersRef.current.style.transform = shake > 0.2 ? `translate(${((Math.random() - 0.5) * 2 * shake).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * shake).toFixed(1)}px)` : '';
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={layersRef} className="camp-layers" style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', isolation: 'isolate' }}>
      <canvas ref={canvasRef} className="camp-canvas" data-testid="camp-canvas" role="img" aria-label="Il totem al centro dell'accampamento" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', zIndex: 0 }} />

      {/* vignetta: un velo scuro ai bordi, fisso (lo disegna la scheda grafica, non il canvas) */}
      <div aria-hidden style={{ position: 'absolute', inset: 0, zIndex: 2999, pointerEvents: 'none', background: 'radial-gradient(ellipse 75% 75% at 50% 45%, rgba(11,20,48,0) 55%, rgba(11,20,48,.55) 100%)' }} />
      {victory && (
        <div className="camp-victory" data-testid="victory-fx" style={{ position: 'absolute', left: px(0), top: py(CAM_H - (blockBaseYOf(SLIM_DIMS, 0) + TOTEM_TOP) / 2), width: 0, height: 0, zIndex: 3000 }}>
          {Array.from({ length: 22 }, (_, k) => (
            <i key={k} className="camp-ember" style={{ ['--x' as string]: `${((k * 37) % 70) - 35}px`, ['--d' as string]: `${(k % 11) * 0.22}s`, left: (((k * 53) % 100) - 50) * sx * 1.1, top: (((k * 29) % 100) - 20) * sx * 2.4 }} />
          ))}
        </div>
      )}
      <div style={{ position: 'absolute', inset: 0, zIndex: 3001, pointerEvents: 'none' }} data-testid="camp-totem">
        {ordered.map((b) => {
          const atlas: BlockAtlas | undefined = BLOCK_SPRITES[b.def.animal];
          const y0 = blockBaseYOf(SLIM_DIMS, b.stackIndex);
          const tw = TILE_W * (SPRITE_UNITS / TILE_H);
          const W = tw * sx;
          const H = SPRITE_UNITS * sx;
          let tileIdx = 0;
          if (atlas) {
            const n = atlas.tiles.length;
            const pos = ((b.angle - yawDeg / 60) * n) / 6;
            const f = Math.floor(pos);
            const slot = (m: number) => atlas.tiles[(((-m) % n) + n) % n];
            tileIdx = pos - f > 0.5 ? slot(f + 1) : slot(f);
          }
          const isSel = selList.includes(b.stackIndex);
          const glue = effects?.find((e) => (e.kind === 'glue' && (e.pos === b.stackIndex || e.pos + 1 === b.stackIndex)) || (e.kind === 'fire' && b.stackIndex === 0));
          const glueClass = glue ? ` camp-block--glue${Number.parseInt(glue.id, 10) % 2 ? 'B' : 'A'}` : '';
          return (
            <div
              key={b.def.id}
              className={`block camp-block${interactive ? ' block--interactive' : ''}${isSel ? ' camp-block--sel' : ''}${glueClass}${victory ? ' camp-block--victory' : ''}${intro ? ' camp-block--drop' : ''}`}
              data-testid={`block-${b.stackIndex + 1}`}
              data-animal={b.def.animal}
              data-tile={tileIdx}
              role={interactive ? 'button' : 'img'}
              aria-label={`Blocco ${b.stackIndex + 1}`}
              style={{ position: 'absolute', left: px(-tw / 2), top: py(CAM_H - y0 - SPRITE_UNITS), width: W, height: H, pointerEvents: 'none' }}
            >
              {b.asleep && (
                <span className="camp-zz" data-testid={`zz-${b.stackIndex + 1}`} aria-label="dorme" style={{ right: W * 0.08, top: H * 0.1, fontSize: Math.max(12, W * 0.13) }}>
                  Zz
                </span>
              )}
              {b.effect && (
                <span className="camp-fx" data-testid={`fx-${b.stackIndex + 1}`} data-effect={b.effect} style={{ right: -W * 0.05, top: H * 0.5, width: Math.max(16, W * 0.2), height: Math.max(16, W * 0.2) }}>
                  <EffectMedal kind={b.effect} size={Math.max(16, W * 0.2)} />
                </span>
              )}
              {b.jumped && (
                <span className="camp-fx camp-fx--balzo" data-testid={`balzo-${b.stackIndex + 1}`} aria-label="ha già balzato" style={{ left: -W * 0.05, top: H * 0.5, width: Math.max(16, W * 0.2), height: Math.max(16, W * 0.2) }}>
                  <img src={BALZO_DONE_SRC} alt="ha già balzato" width={Math.max(16, W * 0.2)} height={Math.max(16, W * 0.2)} draggable={false} style={{ display: 'block', width: '100%', height: '100%', pointerEvents: 'none' }} />
                </span>
              )}
              {b.angry && (
                <span className={`camp-grr${b.feud ? ' camp-grr--feud' : ''}`} data-testid={`grr-${b.stackIndex + 1}`} data-feud={b.feud} aria-label={b.feud ? 'in lite con la testa vicina' : 'arrabbiato'} style={{ right: W * 0.04, top: H * 0.08, fontSize: Math.max(12, W * 0.14), ...(b.feud ? { background: b.feud } : {}) }}>
                  Grr!
                </span>
              )}
              {b.frightened && (
                <span className="camp-aah" data-testid={`aah-${b.stackIndex + 1}`} aria-label="impaurito" style={{ right: W * 0.04, top: H * 0.08, fontSize: Math.max(12, W * 0.14) }}>
                  Aah!
                </span>
              )}
              {interactive && (
                <div
                  data-testid={`hit-${b.stackIndex + 1}`}
                  onClick={onSelect ? () => onSelect(b.stackIndex) : undefined}
                  style={{ position: 'absolute', left: W * 0.1, width: W * 0.8, bottom: 0, height: SLIM_DIMS.height * sx, pointerEvents: 'auto', cursor: 'pointer', zIndex: 5 }}
                />
              )}
            </div>
          );
        })}
        {/* preparazione: ogni blocco, atterrando, solleva un anello di polvere */}
        {intro > 0 &&
          blocks.map((_, i) => (
            <i key={`l${i}`} className="camp-landing" style={{ ['--i' as string]: i, ['--k' as string]: intro, left: px(0), top: py(CAM_H - blockBaseYOf(SLIM_DIMS, i)), width: TILE_W * (SPRITE_UNITS / TILE_H) * sx * 0.9, height: TILE_W * (SPRITE_UNITS / TILE_H) * sx * 0.22 }} />
          ))}
        {/* sigilli (Spezza e Sigilla): accanto al giunto spezzato un cartello rotondo di divieto (crepa barrata) che fluttua piano su e giù */}
        {sealed?.map((on, i) => {
          if (!on) return null;
          const d = Math.max(28, TILE_W * (SPRITE_UNITS / TILE_H) * 0.24 * sx);
          return (
            <span
              key={`s${i}`}
              className="camp-seal"
              data-testid={`seal-${i}`}
              role="img"
              aria-label="qui non si può più spezzare"
              style={{ position: 'absolute', left: px(-TILE_W * (SPRITE_UNITS / TILE_H) * 0.25) - d * 0.8, top: py(CAM_H - blockBaseYOf(SLIM_DIMS, i)) - d / 2, width: d, height: d, zIndex: 21, pointerEvents: 'none', ['--i' as string]: i }}
            >
              <svg viewBox="0 0 32 32" width={d} height={d} aria-hidden>
                <circle cx="16" cy="16" r="14" fill="#fff7e6" stroke="#1d130d" strokeWidth="2" />
                <path d="M7 16 H12 L14.5 12 L17.5 20 L20 16 H25" fill="none" stroke="#1d130d" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="16" cy="16" r="11" fill="none" stroke="#d8342c" strokeWidth="3.6" />
                <path d="M8.2 8.2 L23.8 23.8" stroke="#d8342c" strokeWidth="3.6" strokeLinecap="round" />
              </svg>
            </span>
          );
        })}
      </div>

      {/* fumetti e comandi ancorati ai blocchi: sopra a tutti gli oggetti del mondo */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 6100, pointerEvents: 'none' }}>
        {halo &&
          Array.from({ length: halo.hi - halo.lo + 1 }, (_, k) => halo.lo + k).map((pos) => (
            <i
              key={pos}
              className={`fx-halo${halo.tone === 'opp' ? ' fx-halo--opp' : ''}`}
              data-testid="halo"
              data-tone={halo.tone}
              style={{ position: 'absolute', left: px(-TILE_W * (SPRITE_UNITS / TILE_H) * 0.2), top: py(CAM_H - blockBaseYOf(SLIM_DIMS, pos) - SLIM_DIMS.height), width: TILE_W * (SPRITE_UNITS / TILE_H) * 0.4 * sx, height: SLIM_DIMS.height * sx }}
            />
          ))}
        {effects?.map((e) => {
          const tw = TILE_W * (SPRITE_UNITS / TILE_H);
          const y0 = blockBaseYOf(SLIM_DIMS, e.pos);
          const left = px(-tw / 2);
          const top = py(CAM_H - y0 - SPRITE_UNITS);
          const W = tw * sx;
          const H = SPRITE_UNITS * sx;
          const box = { position: 'absolute' as const, left, top, width: W, height: H };
          if (e.kind === 'score') {
            return (
              <div key={e.id} className="fx fx-score" data-testid="fx-score" data-points={e.points} style={box}>
                <i className="fx-burst" />
                <i className="fx-ring" />
                {Array.from({ length: 10 }, (_, k) => (
                  <i key={k} className="fx-spark" style={{ ['--a' as string]: `${k * 36}deg`, ['--d' as string]: `${W * (0.45 + (k % 3) * 0.12)}px` }} />
                ))}
                <b className="fx-pts">+{e.points}</b>
              </div>
            );
          }
          if (e.kind === 'break') {
            // Spezza: il giunto sotto la testa `pos` si rompe: lampo di luce, crepa e schegge che volano via
            const jy = py(CAM_H - y0);
            return (
              <div key={e.id} className="fx fx-break" data-testid="fx-break" style={{ position: 'absolute', left, top: jy - W * 0.5, width: W, height: W }}>
                <i className="fx-break__flash" />
                <i className="fx-break__crack" />
                {Array.from({ length: 12 }, (_, k) => (
                  <i key={k} className="fx-break__shard" style={{ ['--a' as string]: `${k * 30 + (k % 2) * 12}deg`, ['--d' as string]: `${W * (0.5 + (k % 3) * 0.14)}px` }} />
                ))}
              </div>
            );
          }
          if (e.kind === 'balzo') return <i key={e.id} data-testid="fx-balzo" data-hopper={e.hopper} aria-hidden style={{ display: 'none' }} />;
          if (e.kind === 'fly') return <i key={e.id} data-testid="fx-fly" data-bird={e.bird} aria-hidden style={{ display: 'none' }} />;
          if (e.kind === 'glue' || e.kind === 'fire') {
            // l'effetto vero (fulmini, onde, fuoco) è disegnato sul canvas; qui resta solo il segno per i test
            return <i key={e.id} data-testid={e.kind === 'glue' ? 'fx-glue' : 'fx-fire'} aria-hidden style={{ display: 'none' }} />;
          }
          if (e.kind === 'align') {
            // una testa si è allineata: lampo di luce e scintille, senza punti
            return (
              <div key={e.id} className="fx fx-score fx-align" data-testid="fx-align" style={box}>
                <i className="fx-burst" />
                <i className="fx-ring" />
                {Array.from({ length: 10 }, (_, k) => (
                  <i key={k} className="fx-spark" style={{ ['--a' as string]: `${k * 36}deg`, ['--d' as string]: `${W * (0.45 + (k % 3) * 0.12)}px` }} />
                ))}
              </div>
            );
          }
          if (e.kind === 'moved') {
            return (
              <div key={e.id} className="fx fx-moved" data-testid="fx-moved" style={box}>
                <i className="fx-sweep" />
                <svg className="fx-spin" viewBox="0 0 24 24" width={W * 0.5} height={W * 0.5} fill="none" stroke="#FFE27A" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M19 12 A7 7 0 1 0 12 19 M12 19 L15.5 15.5 M12 19 L8.5 15.5" />
                </svg>
              </div>
            );
          }
          if (e.kind === 'swap') {
            return (
              <div key={e.id} className="fx fx-swap" data-testid="fx-swap" style={box}>
                <i className="fx-sweep" />
              </div>
            );
          }
          return (
            <div key={e.id} className="fx fx-touch" data-testid="fx-touch" style={box}>
              <i className="fx-ripple" />
            </div>
          );
        })}
        {swapMarks?.map((p) => (
          <button
            key={`s${p}`}
            type="button"
            data-testid={`swap-${p}`}
            aria-label={`Scambia i blocchi ${p + 1} e ${p + 2}`}
            onClick={() => onSwapPick?.(p)}
            style={{ position: 'absolute', left: px(0) - 20, top: py(CAM_H - blockBaseYOf(SLIM_DIMS, p + 1)) - 20, width: 40, height: 40, borderRadius: '50%', background: '#F6C445', border: '3px solid #1d130d', boxShadow: '0 4px 0 #1d130d', display: 'grid', placeItems: 'center', zIndex: 30, pointerEvents: 'auto', cursor: 'pointer' }}
          >
            <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="#1d130d" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M8 20 V5 M4 9 L8 5 L12 9 M16 4 V19 M12 15 L16 19 L20 15" />
            </svg>
          </button>
        ))}
        {overlay?.({
          width,
          height,
          yaw: yawDeg,
          blockRect: (pos) => {
            const tw = TILE_W * (SPRITE_UNITS / TILE_H);
            const y0 = blockBaseYOf(SLIM_DIMS, pos);
            return { left: px(-tw / 2), top: py(CAM_H - y0 - SPRITE_UNITS), width: tw * sx, height: SPRITE_UNITS * sx };
          },
        })}
      </div>

      {onTurn && (
        <svg className="camp-svg" viewBox={`${(-halfW).toFixed(1)} ${top.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`} preserveAspectRatio="xMidYMid meet" aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 6000, pointerEvents: 'none' }}>
          <g style={{ pointerEvents: 'auto' }}>
            <ViewStones stones={stones} onPick={onTurn} />
          </g>
        </svg>
      )}
    </div>
  );
}

export const CampScene = memo(CampSceneImpl);
