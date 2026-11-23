/**
 * Renderer SVG del Totem. È derivato dallo stato e non ne è mai la fonte:
 * riceve angoli (in scatti, anche frazionari durante l'animazione), collegamenti
 * e selezione, e proietta lo stesso modello 3D con il preset di camera scelto.
 */
import { memo, useMemo, type ReactNode } from 'react';
import type { BlockDefinition } from '../../domain/model/types';
import type { ViewId } from '../../domain/model/views';
import { ANIMAL_NAMES_IT, NUM_BLOCKS } from '../../domain/model/constants';
import { AnimalEmblem, INK } from '../art/AnimalEmblem';
import { FaceDecoration } from '../art/FaceDecoration';
import { SacredFireSymbol } from '../art/SacredFire';
import { CAMERA_PRESETS, type Camera } from '../geometry/cameraPresets';
import {
  BASE_HEIGHT,
  BASE_RADIUS,
  BLOCK_HEIGHT,
  BLOCK_RADIUS,
  FACE_ART_H,
  FACE_ART_W,
  blockBaseY,
  blockBaseYOf,
  totalHeightOf,
  LEGACY_DIMS,
  SLIM_DIMS,
  type TotemDims,
  pointsAttr,
  prismGeometry,
  totalHeight,
  type FaceGeometry,
  type PrismGeometry,
} from '../geometry/hexPrism';
import { cameraBasis, project, type Vec3 } from '../geometry/projections';
import type { AnimalId } from '../../domain/model/types';
import { BLOCK_SPRITES, SPRITE_CX, SPRITE_H, SPRITE_UNITS, SPRITE_W } from '../sprites/blockSprites';
import { headMesh } from '../carving/headMesh';
import { animalParts } from '../carving/animalParts';
import { drawPolys, INK as CARVE_INK } from '../carving/solids';
import { CarvedSideFrame, FrontFaceArt } from '../carving/FaceArt';
import { SceneDefs, SceneGround, SceneObjects, sceneViewBox, DEFAULT_SCENE, type SceneOptions } from '../scene/worldScene';
import { shade } from './color';

export interface RenderBlock {
  def: BlockDefinition;
  /** Rotazione in scatti (orientamento, frazionario durante l'animazione). */
  angle: number;
  stackIndex: number;
}

/** Contesto per i comandi contestuali disegnati sopra la torre (frecce, fumetti, dado…). */
export interface OverlayBlock {
  pos: number;
  animal: AnimalId;
  hull: { x: number; y: number }[];
  center: { x: number; y: number };
  minX: number;
  maxX: number;
  topY: number;
  bottomY: number;
}

export interface OverlayCtx {
  cam: Camera;
  blocks: OverlayBlock[];
  project: (p: Vec3) => { x: number; y: number; depth: number };
  towerRadius: number;
  blockHeight: number;
  blockBaseY: (pos: number) => number;
}

/** Modalità «scena»: accampamento 3D, fuoco sacro esterno, nessun righello. */
export interface SceneProps extends Partial<SceneOptions> {
  /** Totem intagliato in 3D (becchi, musi, ali, corna…). Predefinito: sì. */
  carved?: boolean;
  overlay?: (ctx: OverlayCtx) => ReactNode;
}

export interface TotemRendererProps {
  blocks: readonly RenderBlock[];
  /** locks[i]: collegamento i (0 = base ↔ blocco 1). */
  locks: readonly boolean[];
  /** Preset di vista; 'free' = navigazione libera sul piatto rotante (usa `camera`). */
  view: ViewId | 'free';
  /** Camera continua (piatto rotante). Se assente si usa il preset di `view`. */
  camera?: Camera;
  selected?: readonly number[];
  /** Posizioni selezionabili (gruppi non ancorati). */
  selectable?: readonly number[];
  /** Collegamenti appena creati da evidenziare. */
  flashLinks?: readonly number[];
  fireLit?: boolean;
  /** Se presente, il Totem è disegnato dentro un accampamento (vedi worldScene). */
  scene?: SceneProps;
  interactive?: boolean;
  onSelect?: (stackIndex: number) => void;
  /** Mostra il righello laterale con i numeri dei blocchi. */
  showRuler?: boolean;
  title?: string;
}

const MARGIN = 26;
/** Altezza minima del riquadro di vista (unità SVG): evita lo zoom eccessivo con camera alta. */
const MIN_VIEW_HEIGHT = 520;
const RULER_W = 46;

/** Box comune a tutte le viste laterali: le viste hanno identiche dimensioni. */
function lateralBounds() {
  const views: ViewId[] = ['front', 'back', 'left', 'right', 'iso'];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const v of views) {
    const cam = CAMERA_PRESETS[v];
    for (let r = 0; r < 1; r += 0.25) {
      const parts = [
        prismGeometry(cam, r, 0, BASE_HEIGHT, BASE_RADIUS),
        prismGeometry(cam, r, blockBaseY(NUM_BLOCKS - 1), BLOCK_HEIGHT, BLOCK_RADIUS),
      ];
      for (const g of parts) {
        for (const p of g.hull) {
          minX = Math.min(minX, p.x);
          maxX = Math.max(maxX, p.x);
          minY = Math.min(minY, p.y);
          maxY = Math.max(maxY, p.y);
        }
      }
    }
  }
  const half = Math.max(Math.abs(minX), Math.abs(maxX));
  return { minX: -half - MARGIN - RULER_W, maxX: half + MARGIN, minY: minY - MARGIN, maxY: maxY + MARGIN + 10 };
}

const BOUNDS = lateralBounds();

/**
 * Riquadro di vista per una camera qualsiasi. Larghezza costante (il Totem non
 * «pulsa» mentre gira); l'altezza segue l'inclinazione: a camera alta il Totem
 * appare più corto e il riquadro si restringe, così resta grande.
 */
function viewBoxFor(cam: Camera, top: boolean): string {
  if (top) return `${BOUNDS.minX.toFixed(1)} ${BOUNDS.minY.toFixed(1)} ${(BOUNDS.maxX - BOUNDS.minX).toFixed(1)} ${(BOUNDS.maxY - BOUNDS.minY).toFixed(1)}`;
  const p = (Math.min(cam.pitchDeg, 85) * Math.PI) / 180;
  let minY = -(totalHeight() * Math.cos(p) + BLOCK_RADIUS * Math.sin(p)) - MARGIN;
  let maxY = Math.max(BASE_RADIUS * Math.sin(p), 30 + 30 * Math.sin(p)) + MARGIN + 10;
  // Dall'alto il Totem si accorcia: limita l'ingrandimento per non farlo debordare.
  const minH = MIN_VIEW_HEIGHT;
  if (maxY - minY < minH) {
    const extra = minH - (maxY - minY);
    minY -= extra * 0.45;
    maxY += extra * 0.55;
  }
  return `${BOUNDS.minX.toFixed(1)} ${minY.toFixed(1)} ${(BOUNDS.maxX - BOUNDS.minX).toFixed(1)} ${(maxY - minY).toFixed(1)}`;
}

function TotemRendererImpl(props: TotemRendererProps) {
  const { view, scene } = props;
  let cam = props.camera ?? CAMERA_PRESETS[view === 'free' ? 'front' : view];
  // In scena la vista «Alto» è una camera molto alta (la pianta a griglia non ha il fuoco).
  if (scene && view === 'top') cam = { yawDeg: 0, pitchDeg: 76 };
  const useTop = view === 'top' && !scene;
  const sceneOpts: SceneOptions | null = scene ? { ...DEFAULT_SCENE, ...scene } : null;
  let vb = viewBoxFor(cam, useTop);
  if (sceneOpts) {
    const b = sceneViewBox(cam, sceneOpts, totalHeightOf(SLIM_DIMS), SLIM_DIMS.radius);
    vb = `${b.x.toFixed(1)} ${b.y.toFixed(1)} ${b.w.toFixed(1)} ${b.h.toFixed(1)}`;
  }
  return (
    <svg
      className="totem-svg"
      viewBox={vb}
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label={props.title ?? `Totem, vista ${view}`}
      data-view={view}
    >
      <defs>
        {sceneOpts && <SceneDefs time={sceneOpts.time} />}
        <radialGradient id="fireGlow" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#fff6c8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#F39A2E" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="victoryAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE08A" stopOpacity="0.85" />
          <stop offset="70%" stopColor="#F39A2E" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#F39A2E" stopOpacity="0" />
        </radialGradient>
        <filter id="selGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      {useTop ? <TopView {...props} /> : <LateralView {...props} cam={cam} sceneOpts={sceneOpts} />}
    </svg>
  );
}

export const TotemRenderer = memo(TotemRendererImpl);

// ── Viste laterali e assonometrica ───────────────────────────────────────────

function LateralView(props: TotemRendererProps & { cam: Camera; sceneOpts: SceneOptions | null }) {
  const { blocks: blocksIn, locks, selected = [], selectable, flashLinks = [], fireLit, interactive, onSelect, sceneOpts } = props;
  // In scena la camera è fissa e gira solo il piatto: il tower ruota di `turn` gradi, il campo no.
  const turn = sceneOpts ? props.cam.yawDeg : 0;
  const camIn = props.cam;
  const inScene = !!sceneOpts;
  const cam: Camera = useMemo(() => (inScene ? { yawDeg: 0, pitchDeg: camIn.pitchDeg } : camIn), [inScene, camIn]);
  const blocks = turn ? blocksIn.map((b) => ({ ...b, angle: b.angle - turn / 60 })) : blocksIn;
  const showRuler = props.showRuler !== false && !sceneOpts;
  const basis = useMemo(() => cameraBasis(cam), [cam]);
  const D: TotemDims = sceneOpts ? SLIM_DIMS : LEGACY_DIMS;
  const baseGeom = useMemo(() => prismGeometry(cam, -turn / 60, 0, D.baseHeight, D.baseRadius), [cam, D, turn]);
  const ordered = [...blocks].sort((a, b) => a.stackIndex - b.stackIndex);
  const geoms = ordered.map((b) => prismGeometry(cam, b.angle, blockBaseYOf(D, b.stackIndex), D.height, D.radius));
  const anchoredUpTo = anchoredTop(locks);
  const ground = project({ x: 0, y: 0, z: 0 }, basis);
  const topCenter = project({ x: 0, y: totalHeightOf(D), z: 0 }, basis);
  const selSet = new Set(selected);
  const selectableSet = selectable ? new Set(selectable) : null;

  const overlayCtx: OverlayCtx | null =
    sceneOpts && props.scene?.overlay
      ? {
          cam,
          project: (p) => project(p, basis),
          towerRadius: D.radius,
          blockHeight: D.height,
          blockBaseY: (i: number) => blockBaseYOf(D, i),
          blocks: ordered.map((b, i) => {
            const g = geoms[i];
            const xs = g.hull.map((p) => p.x);
            return { pos: b.stackIndex, animal: b.def.animal, hull: g.hull, center: g.center, minX: Math.min(...xs), maxX: Math.max(...xs), topY: g.topY, bottomY: g.bottomY };
          }),
        }
      : null;

  return (
    <g>
      {sceneOpts && <SceneGround cam={cam} opts={sceneOpts} />}
      {sceneOpts && <SceneObjects cam={cam} opts={sceneOpts} lit={!!fireLit} where="behind" />}
      {/* ombra a terra */}
      <ellipse cx={ground.x} cy={ground.y + 10} rx={D.baseRadius * 1.25} ry={20 + 30 * Math.sin((cam.pitchDeg * Math.PI) / 180)} fill={INK} opacity={0.28} />
      {fireLit && (
        <ellipse
          className="victory-aura"
          cx={topCenter.x}
          cy={(topCenter.y + ground.y) / 2}
          rx={D.baseRadius * 1.6}
          ry={(ground.y - topCenter.y) * 0.62}
          fill="url(#victoryAura)"
        />
      )}
      {/* asse centrale visibile negli spazi tra i blocchi */}
      <line x1={ground.x} y1={ground.y - D.baseHeight} x2={topCenter.x} y2={topCenter.y} stroke="#3b2414" strokeWidth={sceneOpts ? 14 : 26} />
      <BasePrism geom={baseGeom} lit={!!fireLit} plain={!!sceneOpts} />
      {ordered.map((b, i) => {
        const g = geoms[i];
        const linkBelowLocked = locks[b.stackIndex];
        return (
          <g key={b.def.id}>
            <Collar cam={cam} dims={D} stackIndex={b.stackIndex} locked={linkBelowLocked} flash={flashLinks.includes(b.stackIndex)} />
            <PrismBlock
              block={b}
              geom={g}
              carved={!!sceneOpts && props.scene?.carved !== false}
              dims={D}
              cam={cam}
              selected={selSet.has(b.stackIndex)}
              anchored={b.stackIndex <= anchoredUpTo}
              disabled={!!selectableSet && !selectableSet.has(b.stackIndex)}
              interactive={!!interactive}
              onSelect={onSelect}
            />
          </g>
        );
      })}
      {showRuler && (
        <Ruler
          geoms={geoms}
          blocks={ordered}
          selected={selSet}
          anchoredUpTo={anchoredUpTo}
          interactive={!!interactive}
          onSelect={onSelect}
        />
      )}
      {sceneOpts && <SceneObjects cam={cam} opts={sceneOpts} lit={!!fireLit} where="front" />}
      {overlayCtx && props.scene?.overlay?.(overlayCtx)}
    </g>
  );
}

/** Indice del blocco più alto collegato al Fuoco Sacro, −1 se nessuno. */
export function anchoredTop(locks: readonly boolean[]): number {
  let k = -1;
  while (k + 1 < locks.length && locks[k + 1]) k++;
  return k;
}

function BasePrism({ geom, lit, plain }: { geom: PrismGeometry; lit: boolean; plain?: boolean }) {
  const body = '#7a4526';
  return (
    <g className={lit ? 'base base--lit' : 'base'}>
      {geom.faces.map((f) => (
        <g key={f.faceIndex}>
          <polygon points={pointsAttr(f.points)} fill={shade(body, 0.35 + 0.65 * f.light)} />
          <g transform={`matrix(${f.matrix.join(' ')})`}>
            <rect x={0} y={0} width={FACE_ART_W} height={9} fill="#D9A13B" />
            <path d={`M0 9 H100`} stroke={INK} strokeWidth={2} />
            {f.faceIndex === 0 && plain ? (
              // Con il fuoco fuori dalla torre, la faccia verso il fuoco porta solo un segno di direzione.
              <path d="M50 20 L66 44 L58 44 L58 54 L42 54 L42 44 L34 44 Z" fill="#F6C445" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" transform="rotate(180 50 37)" />
            ) : f.faceIndex === 0 ? (
              <g transform={`translate(${FACE_ART_W / 2 - 27} ${FACE_ART_H / 2 - 22}) scale(0.54)`}>
                <SacredFireSymbol lit={lit} />
              </g>
            ) : (
              <path
                d="M10 50 L22 30 L34 50 L46 30 L58 50 L70 30 L82 50 L94 30"
                fill="none"
                stroke="#D9A13B"
                strokeWidth={4}
                strokeLinejoin="round"
              />
            )}
          </g>
          <polygon points={pointsAttr(f.points)} fill="none" stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />
        </g>
      ))}
      {geom.cap.visible && (
        <polygon points={pointsAttr(geom.cap.points)} fill="#9A5B34" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      )}
    </g>
  );
}

/** Collare tra due elementi: dorato se il collegamento è permanente. */
function Collar({ cam, dims, stackIndex, locked, flash }: { cam: Camera; dims: TotemDims; stackIndex: number; locked: boolean; flash: boolean }) {
  const y0 = blockBaseYOf(dims, stackIndex) - dims.gap;
  const g = useMemo(() => prismGeometry(cam, 0.5, y0, dims.gap, dims.radius * 0.97), [cam, y0, dims]);
  if (!locked) return null;
  return (
    <g className={flash ? 'collar collar--flash' : 'collar'} data-link={stackIndex}>
      {g.faces.map((f) => (
        <polygon key={f.faceIndex} points={pointsAttr(f.points)} fill={shade('#F6C445', 0.55 + 0.45 * f.light)} stroke={INK} strokeWidth={2} />
      ))}
    </g>
  );
}

interface PrismBlockProps {
  carved?: boolean;
  dims?: TotemDims;
  cam?: Camera;
  block: RenderBlock;
  geom: PrismGeometry;
  selected: boolean;
  anchored: boolean;
  disabled: boolean;
  interactive: boolean;
  onSelect?: (stackIndex: number) => void;
}

function PrismBlock({ block, geom, selected, anchored, disabled, interactive, onSelect, carved, cam, dims }: PrismBlockProps) {
  const { def } = block;
  const name = ANIMAL_NAMES_IT[def.animal];
  const label = `Blocco ${block.stackIndex + 1}: ${name}${anchored ? ', collegato al Fuoco Sacro' : ''}`;
  const handle = () => {
    if (interactive && onSelect) onSelect(block.stackIndex);
  };
  return (
    <g
      className={[
        'block',
        selected ? 'block--selected' : '',
        anchored ? 'block--anchored' : '',
        disabled ? 'block--disabled' : '',
        interactive ? 'block--interactive' : '',
      ].join(' ')}
      data-testid={`block-${block.stackIndex + 1}`}
      data-animal={def.animal}
      data-selected={selected ? 'true' : 'false'}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={label}
      aria-pressed={interactive ? selected : undefined}
      onClick={handle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handle();
        }
      }}
    >
      {selected && (
        <g className="block-halo" aria-hidden>
          <polygon points={pointsAttr(geom.hull)} fill="none" stroke="#FFE27A" strokeWidth={22} strokeLinejoin="round" filter="url(#selGlow)" />
          <polygon points={pointsAttr(geom.hull)} fill="none" stroke="#FFF3B0" strokeWidth={9} strokeLinejoin="round" />
        </g>
      )}
      {carved && cam ? (
        <CarvedBody geom={geom} def={def} cam={cam} angle={block.angle} y0={blockBaseYOf(dims ?? LEGACY_DIMS, block.stackIndex)} dims={dims ?? LEGACY_DIMS} />
      ) : (
        <>
          {geom.faces.map((f) => (
            <Face key={f.faceIndex} face={f} def={def} />
          ))}
          {geom.cap.visible && <Cap geom={geom} def={def} />}
        </>
      )}
      {anchored && <LockBadge geom={geom} />}
      {/* area di tocco: tutta la sagoma del blocco */}
      <polygon points={pointsAttr(geom.hull)} fill="transparent" stroke="none" />
    </g>
  );
}

/**
 * Blocco intagliato: il corpo esagonale (con volto frontale dipinto) più le sporgenze 3D
 * (becco, muso, ali, corna, orecchie, coda), ordinate in profondità rispetto al corpo.
 */
function CarvedBody({ def, cam, angle, y0, dims }: { geom: PrismGeometry; def: BlockDefinition; cam: Camera; angle: number; y0: number; dims: TotemDims }) {
  const basis = cameraBasis(cam);
  const sprites = BLOCK_SPRITES[def.animal];
  if (sprites) return <SpriteBody sprites={sprites} angle={angle} y0={y0} basis={basis} />;
  const theta = (angle * 60 * Math.PI) / 180;
  const mesh = headMesh(def.animal, def.colorPalette);
  const parts = animalParts(def.animal);
  const polys = [...drawPolys(mesh, theta, y0, basis), ...drawPolys(parts, theta, y0, basis)].sort((a, b) => a.depth - b.depth);
  void dims;
  return (
    <g className="carved">
      {polys.map((p, i) =>
        p.soft ? (
          <polygon key={i} points={p.points} fill={p.fill} stroke={shade(p.fill, 0.8)} strokeWidth={0.7} strokeLinejoin="round" />
        ) : (
          <polygon key={i} points={p.points} fill={p.fill} stroke={CARVE_INK} strokeWidth={2.2} strokeLinejoin="round" />
        ),
      )}
    </g>
  );
}

/** Blocco illustrato: sceglie l'immagine più vicina all'angolo di rotazione rispetto alla camera. */
function SpriteBody({ sprites, angle, y0, basis }: { sprites: string[]; angle: number; y0: number; basis: ReturnType<typeof cameraBasis> }) {
  const bottom = project({ x: 0, y: y0, z: 0 }, basis);
  const top = project({ x: 0, y: y0 + SPRITE_UNITS, z: 0 }, basis);
  const k = (bottom.y - top.y) / SPRITE_H;
  // `sprites` contiene n viste equidistanti su 360°: la vista cambia ogni 6/n scatti di gioco.
  const n = sprites.length;
  const pos = (angle * n) / 6;
  const f = Math.floor(pos);
  const t = pos - f;
  const idx = (m: number) => (((-m) % n) + n) % n;
  // Tra due scatti: la vista successiva sfuma sopra la precedente (che resta opaca, senza buchi),
  // mentre il blocco si stringe appena, come se girasse.
  const w = SPRITE_W * k;
  const squash = 1 - (0.28 * 6 / n) * Math.sin(Math.PI * t) ** 2;
  const img = (n: number, opacity: number) => (
    <image href={sprites[idx(n)]} x={bottom.x - SPRITE_CX * k * squash} y={top.y} width={w * squash} height={SPRITE_H * k} opacity={opacity} preserveAspectRatio="none" />
  );
  const u = Math.min(1, Math.max(0, (t - 0.38) / 0.24));
  const blend = u * u * (3 - 2 * u);
  return (
    <g className="carved carved--sprite">
      {t < 0.004 ? img(f, 1) : t > 0.996 ? img(f + 1, 1) : (<>{img(f, 1 - blend * 0.6)}{img(f + 1, blend)}</>)}
    </g>
  );
}

function Face({ face, def, carved }: { face: FaceGeometry; def: BlockDefinition; carved?: boolean }) {
  const pal = def.colorPalette;
  return (
    <g>
      <polygon points={pointsAttr(face.points)} fill={pal.body} />
      <g transform={`matrix(${face.matrix.join(' ')})`}>
        {face.faceIndex === 0 && carved ? (
          <FrontFaceArt animal={def.animal} pal={pal} />
        ) : face.faceIndex === 0 ? (
          <g>
            <rect x={0} y={0} width={FACE_ART_W} height={FACE_ART_H} fill={shade(pal.body, 1.08)} />
            <path d={`M0 4 H100 M0 ${FACE_ART_H - 4} H100`} stroke={pal.accent} strokeWidth={3} />
            <g transform={`translate(${FACE_ART_W / 2 - 30} ${FACE_ART_H / 2 - 30}) scale(0.6)`}>
              <AnimalEmblem animal={def.animal} ring={pal.trim} medallion="#F4E3C1" />
            </g>
          </g>
        ) : (
          <>
            <FaceDecoration faceIndex={face.faceIndex} palette={pal} />
            {carved && <CarvedSideFrame />}
          </>
        )}
      </g>
      {/* ombreggiatura netta in base alla luce */}
      <polygon points={pointsAttr(face.points)} fill={INK} opacity={Math.max(0, 0.42 * (1 - face.light) - 0.04)} />
      <polygon points={pointsAttr(face.points)} fill="none" stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />
    </g>
  );
}

function Cap({ geom, def }: { geom: PrismGeometry; def: BlockDefinition }) {
  const pal = def.colorPalette;
  const r = BLOCK_RADIUS;
  const ap = r * Math.cos(Math.PI / 6);
  // Vertici nel piano del cappello: (u, v) = R·(−sin α, cos α), α = ±30°, ±90°, ±150°.
  const hex = [30, 90, 150, 210, 270, 330].map((a) => {
    const rad = (a * Math.PI) / 180;
    return { x: -Math.sin(rad) * r * 0.72, y: Math.cos(rad) * r * 0.72 };
  });
  return (
    <g>
      <polygon points={pointsAttr(geom.cap.points)} fill={shade(pal.body, 1.18)} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <g transform={`matrix(${geom.cap.matrix.join(' ')})`}>
        <polygon points={pointsAttr(hex)} fill="none" stroke={shade(pal.body, 0.8)} strokeWidth={5} />
        {/* tacca incisa verso la faccia dell'emblema: legge l'orientamento dall'alto */}
        <path d={`M0 ${ap * 0.92} L-${r * 0.2} ${ap * 0.55} L${r * 0.2} ${ap * 0.55} Z`} fill={pal.accent} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        <circle cx={0} cy={0} r={r * 0.16} fill={pal.trim} stroke={INK} strokeWidth={2.4} />
      </g>
    </g>
  );
}

function LockBadge({ geom }: { geom: PrismGeometry }) {
  const xs = geom.hull.map((p) => p.x);
  const x = Math.max(...xs) - 6;
  const y = geom.center.y + 4;
  return (
    <g transform={`translate(${x} ${y})`} className="lock-badge" aria-hidden>
      <circle r={15} fill="#F4E3C1" stroke={INK} strokeWidth={3} />
      <path d="M-5 -2 V-6 A5 5 0 0 1 5 -6 V-2" fill="none" stroke={INK} strokeWidth={3} />
      <rect x={-7.5} y={-2.5} width={15} height={11} rx={2} fill="#D9A13B" stroke={INK} strokeWidth={2.4} />
    </g>
  );
}

function Ruler(props: {
  geoms: PrismGeometry[];
  blocks: RenderBlock[];
  selected: Set<number>;
  anchoredUpTo: number;
  interactive: boolean;
  onSelect?: (i: number) => void;
}) {
  const x = BOUNDS.minX + RULER_W / 2 + 4;
  // Con camera alta i blocchi si sovrappongono: i numeri restano distanziati (≥ 38 unità).
  const rulerY: number[] = [];
  props.geoms.forEach((g, i) => {
    const y = g.center.y + 6;
    rulerY[i] = i === 0 ? y : Math.min(y, rulerY[i - 1] - 38);
  });
  return (
    <g className="ruler" aria-hidden>
      {props.blocks.map((b, i) => {
        const y = rulerY[i];
        const sel = props.selected.has(b.stackIndex);
        const anchored = b.stackIndex <= props.anchoredUpTo;
        return (
          <g
            key={b.def.id}
            transform={`translate(${x} ${y})`}
            onClick={() => props.interactive && props.onSelect?.(b.stackIndex)}
            style={{ cursor: props.interactive ? 'pointer' : 'default' }}
          >
            <circle r={17} fill={sel ? '#FFE27A' : anchored ? '#D9A13B' : '#F4E3C1'} stroke={INK} strokeWidth={3} />
            <text y={7} textAnchor="middle" fontSize={20} fontWeight={700} fill={INK} className="ruler-num">
              {b.stackIndex + 1}
            </text>
          </g>
        );
      })}
    </g>
  );
}

// ── Vista dall'alto ──────────────────────────────────────────────────────────

/**
 * Pianta per livelli: ogni blocco proiettato dall'alto (pitch 90°) con la stessa
 * geometria, disposto in una griglia 2×3 (in basso i blocchi 1-3). Il Fuoco Sacro
 * è sempre verso il basso dello schermo (fronte del totem).
 */
function TopView({ blocks, locks, selected = [], interactive, onSelect, flashLinks = [] }: TotemRendererProps) {
  const cam = CAMERA_PRESETS.top;
  const cellW = (BOUNDS.maxX - BOUNDS.minX) / 2;
  const cellH = (BOUNDS.maxY - BOUNDS.minY) / 3;
  const scale = Math.min(cellW, cellH) / (BLOCK_RADIUS * 2.7);
  const anchoredUpTo = anchoredTop(locks);
  const ordered = [...blocks].sort((a, b) => a.stackIndex - b.stackIndex);
  return (
    <g>
      {ordered.map((b) => {
        const col = b.stackIndex % 2;
        const row = 2 - Math.floor(b.stackIndex / 2);
        const cx = BOUNDS.minX + cellW * (col + 0.5);
        const cy = BOUNDS.minY + cellH * (row + 0.5) - 8;
        const geom = prismGeometry(cam, b.angle, 0, BLOCK_HEIGHT, BLOCK_RADIUS);
        const sel = selected.includes(b.stackIndex);
        const anchored = b.stackIndex <= anchoredUpTo;
        const pal = b.def.colorPalette;
        // Direzione della faccia emblema sul piano: punto medio del lato 0 nel cappello.
        const m = geom.cap.matrix;
        const ap = BLOCK_RADIUS * Math.cos(Math.PI / 6);
        const ex = m[2] * ap * 1.38 + m[4];
        const ey = m[3] * ap * 1.38 + m[5];
        return (
          <g
            key={b.def.id}
            transform={`translate(${cx} ${cy}) scale(${scale})`}
            className={['block', sel ? 'block--selected' : '', interactive ? 'block--interactive' : ''].join(' ')}
            data-testid={`block-${b.stackIndex + 1}`}
            data-selected={sel ? 'true' : 'false'}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={`Blocco ${b.stackIndex + 1}: ${ANIMAL_NAMES_IT[b.def.animal]}`}
            onClick={() => interactive && onSelect?.(b.stackIndex)}
            onKeyDown={(e) => {
              if (interactive && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onSelect?.(b.stackIndex);
              }
            }}
          >
            <rect x={-BLOCK_RADIUS * 1.32} y={-BLOCK_RADIUS * 1.32} width={BLOCK_RADIUS * 2.64} height={BLOCK_RADIUS * 2.64} rx={28} fill="#00000022" stroke={sel ? '#FFE27A' : 'transparent'} strokeWidth={10} />
            {/* freccia del Fuoco Sacro: il fronte è in basso */}
            <g transform={`translate(0 ${BLOCK_RADIUS * 1.12}) scale(0.32) translate(-50 -50)`}>
              <SacredFireSymbol lit={false} />
            </g>
            {locks[b.stackIndex] && (
              <circle r={BLOCK_RADIUS * 1.02} fill="none" stroke="#F6C445" strokeWidth={7} className={flashLinks.includes(b.stackIndex) ? 'collar--flash' : ''} />
            )}
            <Cap geom={geom} def={b.def} />
            <polygon points={pointsAttr(geom.cap.points)} fill="none" stroke={INK} strokeWidth={4} />
            <line x1={0} y1={0} x2={ex} y2={ey} stroke={INK} strokeWidth={5} strokeDasharray="2 8" strokeLinecap="round" />
            <g transform={`translate(${ex} ${ey}) scale(0.5) translate(-50 -50)`}>
              <AnimalEmblem animal={b.def.animal} ring={pal.trim} />
            </g>
            <g transform={`translate(${-BLOCK_RADIUS * 1.05} ${-BLOCK_RADIUS * 1.05})`}>
              <circle r={20} fill={sel ? '#FFE27A' : anchored ? '#D9A13B' : '#F4E3C1'} stroke={INK} strokeWidth={3.5} />
              <text y={8} textAnchor="middle" fontSize={24} fontWeight={700} fill={INK}>
                {b.stackIndex + 1}
              </text>
            </g>
            {anchored && (
              <g transform={`translate(${BLOCK_RADIUS * 1.05} ${-BLOCK_RADIUS * 1.05}) scale(1.2)`}>
                <circle r={15} fill="#F4E3C1" stroke={INK} strokeWidth={3} />
                <path d="M-5 -2 V-6 A5 5 0 0 1 5 -6 V-2" fill="none" stroke={INK} strokeWidth={3} />
                <rect x={-7.5} y={-2.5} width={15} height={11} rx={2} fill="#D9A13B" stroke={INK} strokeWidth={2.4} />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}
