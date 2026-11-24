/**
 * Lo sciamano di un giocatore: sta nel campo accanto al totem, guarda sempre il totem e, come le teste e le tende, si vede da
 * angolazioni diverse (6 viste a passi di 60°) secondo da dove lo guarda la camera. In piedi a braccia lungo i fianchi; quando
 * è il suo turno apre le braccia e fa girare le teste con la magia.
 *
 * Immagini: `src/assets/shamans/shaman-<a|b>-<idle|cast>-<0|60|…|300>.webp` (vedi scripts/art/processShaman.py): la vista k è il
 * personaggio girato di k·60° verso la destra dello schermo (0 = guarda la camera). Se mancano si usa un disegno vettoriale
 * provvisorio, di tre quarti, specchiato o scurito secondo l'orientamento.
 */
const FILES = import.meta.glob('../../assets/shamans/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const ANGLES = [0, 60, 120, 180, 240, 300] as const;
const url = (look: Look, pose: 'idle' | 'cast', angle: number) => FILES[`../../assets/shamans/shaman-${look}-${pose}-${angle}.webp`] as string | undefined;
const hasSet = (look: Look, pose: 'idle' | 'cast') => ANGLES.every((a) => url(look, pose, a));

export type Look = 'a' | 'b';
// Le immagini (e il disegno) sono di tre quarti, con lo sciamano rivolto a DESTRA: quello di sinistra guarda il totem così com'è,
// quello di destra viene specchiato.
const INK = '#1d130d';

interface Palette {
  skin: string;
  hair: string;
  tunic: string;
  trim: string;
  trim2: string;
  feather: string[];
  band: string;
}
const PALETTES: Record<Look, Palette> = {
  a: { skin: '#C98A5B', hair: '#d9d4cc', tunic: '#B8652F', trim: '#E8573F', trim2: '#F6C445', feather: ['#E8573F', '#FBF1DC', '#2F8F9D', '#E8573F', '#FBF1DC'], band: '#7a3b1c' },
  b: { skin: '#E0A57A', hair: '#2a1a14', tunic: '#1F6F86', trim: '#F6C445', trim2: '#E8573F', feather: ['#FBF1DC'], band: '#2F8F9D' },
};

function Feather({ a, color, len = 40, w = 8 }: { a: number; color: string; len?: number; w?: number }) {
  return (
    <g transform={`rotate(${a} 70 54)`}>
      <path d={`M70 54 C ${70 - w} ${54 - len * 0.4} ${70 - w * 0.6} ${54 - len * 0.85} 70 ${54 - len} C ${70 + w * 0.6} ${54 - len * 0.85} ${70 + w} ${54 - len * 0.4} 70 54 Z`} fill={color} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d={`M70 52 L70 ${54 - len + 4}`} stroke={INK} strokeWidth={1.4} opacity={0.6} />
    </g>
  );
}

function Drawing({ look, casting }: { look: Look; casting: boolean }) {
  const c = PALETTES[look];
  const sleeve = (side: 1 | -1) => {
    const x = (v: number) => 70 + side * (v - 70) * -1; // specchio rispetto all'asse (x=70)
    return casting ? (
      <g>
        <path d={`M${x(46)} 100 C ${x(24)} 96 ${x(14)} 78 ${x(10)} 52`} stroke={INK} strokeWidth={20} strokeLinecap="round" fill="none" />
        <path d={`M${x(46)} 100 C ${x(24)} 96 ${x(14)} 78 ${x(10)} 52`} stroke={c.tunic} strokeWidth={14.5} strokeLinecap="round" fill="none" />
        <path d={`M${x(30)} 90 L${x(26)} 82`} stroke={c.trim} strokeWidth={4} strokeLinecap="round" />
        <circle cx={x(9)} cy={44} r={9} fill={c.skin} stroke={INK} strokeWidth={2.6} />
        <path d={`M${x(4)} 36 L${x(2)} 28 M${x(9)} 34 L${x(9)} 25 M${x(14)} 36 L${x(17)} 28`} stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
      </g>
    ) : (
      <g>
        <path d={`M${x(46)} 100 C ${x(38)} 118 ${x(36)} 134 ${x(38)} 152`} stroke={INK} strokeWidth={20} strokeLinecap="round" fill="none" />
        <path d={`M${x(46)} 100 C ${x(38)} 118 ${x(36)} 134 ${x(38)} 152`} stroke={c.tunic} strokeWidth={14.5} strokeLinecap="round" fill="none" />
        <circle cx={x(38)} cy={158} r={8} fill={c.skin} stroke={INK} strokeWidth={2.6} />
      </g>
    );
  };
  return (
    <svg viewBox="0 0 140 220" width="100%" height="100%" aria-hidden style={{ overflow: 'visible' }}>
      <ellipse cx={70} cy={208} rx={34} ry={7} fill={INK} opacity={0.28} />
      {/* gambe e mocassini */}
      <g stroke={INK} strokeWidth={2.8} strokeLinejoin="round">
        <rect x={52} y={160} width={13} height={36} rx={5} fill={c.skin} />
        <rect x={75} y={160} width={13} height={36} rx={5} fill={c.skin} />
        <path d="M46 196 h22 a9 9 0 0 1 0 11 h-26 a4 4 0 0 1 4 -11 Z" fill="#8a5a33" />
        <path d="M70 196 h22 a9 9 0 0 1 0 11 h-26 a4 4 0 0 1 4 -11 Z" fill="#8a5a33" />
      </g>
      {/* capelli lunghi / trecce dietro */}
      {look === 'a' ? (
        <g stroke={INK} strokeWidth={2.6} strokeLinejoin="round" fill={c.hair}>
          <path d="M44 64 C 38 90 40 112 46 130 L56 126 C 52 110 52 88 54 70 Z" />
          <path d="M96 64 C 102 90 100 112 94 130 L84 126 C 88 110 88 88 86 70 Z" />
        </g>
      ) : (
        <g stroke={INK} strokeWidth={2.6} strokeLinejoin="round" fill={c.hair}>
          <path d="M46 66 C 40 92 44 118 50 140 L60 138 C 56 116 54 92 56 72 Z" />
          <path d="M94 66 C 100 92 96 118 90 140 L80 138 C 84 116 86 92 84 72 Z" />
          <rect x={46} y={134} width={14} height={8} rx={3} fill={c.trim2} />
          <rect x={80} y={134} width={14} height={8} rx={3} fill={c.trim2} />
        </g>
      )}
      {/* braccia (dietro al busto in posa a riposo, davanti quando lancia) */}
      {!casting && (
        <>
          {sleeve(1)}
          {sleeve(-1)}
        </>
      )}
      {/* tunica con frangia */}
      <path d="M44 96 C 52 90 88 90 96 96 L108 164 L32 164 Z" fill={c.tunic} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d="M36 150 L104 150 L106 160 L34 160 Z" fill={c.trim} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M36 128 L104 128" stroke={c.trim2} strokeWidth={4} strokeDasharray="6 4" />
      <g fill={c.trim2} stroke={INK} strokeWidth={1.6}>
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${37 + i * 8} 164 l4 12 l4 -12 Z`} />
        ))}
      </g>
      {/* collana */}
      <path d="M56 94 C 62 112 78 112 84 94" fill="none" stroke={INK} strokeWidth={6.5} strokeLinecap="round" />
      <path d="M56 94 C 62 112 78 112 84 94" fill="none" stroke={look === 'a' ? '#FBF1DC' : '#F39A2E'} strokeWidth={3.5} strokeDasharray="1 5.5" strokeLinecap="round" />
      {casting && (
        <>
          {sleeve(1)}
          {sleeve(-1)}
        </>
      )}
      {/* testa */}
      <path d="M54 88 L86 88 L84 96 L56 96 Z" fill={c.skin} stroke={INK} strokeWidth={2.6} />
      {/* orecchio e naso: il volto è girato verso il totem (a destra) */}
      <circle cx={47} cy={72} r={6.5} fill={c.skin} stroke={INK} strokeWidth={2.6} />
      <circle cx={70} cy={68} r={25} fill={c.skin} stroke={INK} strokeWidth={3} />
      <path d="M93 66 L104 76 L93 80 Z" fill={c.skin} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      {/* fascia e piume */}
      {look === 'a' ? (
        <>
          {c.feather.map((col, i) => (
            <Feather key={i} a={-84 + i * 20} color={col} len={46 - Math.abs(i - 2) * 6} w={8} />
          ))}
          <path d="M45 56 C 56 48 84 48 95 56 L94 62 C 84 55 56 55 46 62 Z" fill={c.band} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <circle cx={70} cy={53} r={4} fill={c.trim2} stroke={INK} strokeWidth={1.8} />
        </>
      ) : (
        <>
          <Feather a={-16} color={c.feather[0]} len={58} w={9} />
          <path d="M45 58 C 56 50 84 50 95 58 L94 64 C 84 57 56 57 46 64 Z" fill={c.band} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <path d="M52 60 l4 -6 l4 6 M66 58 l4 -6 l4 6 M80 60 l4 -6 l4 6" fill="none" stroke={c.trim} strokeWidth={2.4} strokeLinejoin="round" />
        </>
      )}
      {/* volto: a riposo occhi aperti, mentre lancia occhi chiusi e concentrati */}
      {casting ? (
        <g fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round">
          <path d="M66 70 q5 4 10 0" />
          <path d="M83 70 q4 3 8 0" />
          <path d="M76 85 q6 3 12 0" />
        </g>
      ) : (
        <g>
          <ellipse cx={72} cy={70} rx={3.2} ry={4} fill={INK} />
          <ellipse cx={87} cy={70} rx={2.6} ry={4} fill={INK} />
          <path d="M76 85 q6 4 12 0" fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" />
        </g>
      )}
      <g stroke={look === 'a' ? '#E8573F' : '#F6C445'} strokeWidth={3.2} strokeLinecap="round">
        <path d="M62 77 l8 3 M80 78 l8 2" />
      </g>
    </svg>
  );
}


function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

/**
 * Tela dello sciamano nel campo: con le immagini è una cella quadrata con il personaggio che occupa i tre quarti dell'altezza e i
 * piedi al 92%; il disegno provvisorio ha un'altra forma.
 */
export function shamanBox(look: Look): { h: number; aspect: number; anchor: number } {
  return hasSet(look, 'idle') ? { h: 200, aspect: 1, anchor: 0.92 } : { h: 150, aspect: 0.64, anchor: 0.98 };
}

export interface ShamanFigureProps {
  look: Look;
  /** In piedi a braccia aperte: sta facendo girare le teste. */
  casting: boolean;
  /** Vista frazionaria 0..6 (vedi SceneActor). */
  pos: number;
  /** Cambia a ogni allineamento di una testa: riparte l'effetto di luce. */
  flash?: number;
  testId: string;
}

/** La figura dentro il campo: occupa tutta la tela che le dà la scena. */
export function ShamanFigure({ look, casting, pos, flash = 0, testId }: ShamanFigureProps) {
  const sprites = hasSet(look, 'idle');
  const hasCast = hasSet(look, 'cast');
  const showCast = casting && hasCast;
  const i0 = Math.floor(pos) % 6;
  const i1 = (i0 + 1) % 6;
  const u = smooth(((pos - Math.floor(pos)) - 0.38) / 0.24);
  const opacityOf = (k: number) => (k === i1 ? u : k === i0 ? (u >= 0.999 ? 0 : 1) : 0);
  const facingLeft = pos > 3;
  const away = Math.abs(pos - 3) < 1.2;
  return (
    <div className={`mfig${casting ? ' casting' : ''}`} data-testid={testId} data-casting={casting ? 'true' : 'false'} data-view={Math.round(pos) % 6} data-sprites={sprites ? 'true' : 'false'}>
      {casting && <i className="mfig__aura" />}
      {sprites ? (
        (['idle', 'cast'] as const).map((pose) =>
          hasSet(look, pose) ? (
            <span key={pose} className="mfig__set" style={{ opacity: (pose === 'cast') === showCast ? 1 : 0 }}>
              {ANGLES.map((a, k) => (
                <img key={a} src={url(look, pose, a)} alt="" draggable={false} style={{ opacity: opacityOf(k), zIndex: k === i1 ? 2 : k === i0 ? 1 : 0 }} />
              ))}
            </span>
          ) : null,
        )
      ) : (
        <span className="mfig__set" style={{ transform: facingLeft ? 'scaleX(-1)' : undefined, filter: away ? 'brightness(.72) saturate(.9)' : undefined }}>
          <Drawing look={look} casting={casting} />
          {casting && (
            <>
              <i className="mfig__orb l" />
              <i className="mfig__orb r" />
            </>
          )}
        </span>
      )}
      {flash > 0 && (
        <span key={flash} className="mfig__flash" data-testid={`${testId}-flash`}>
          <i className="fx-burst" />
          <i className="fx-ring" />
          {Array.from({ length: 8 }, (_, k) => (
            <i key={k} className="fx-spark" style={{ ['--a' as string]: `${k * 45}deg`, ['--d' as string]: `${34 + (k % 3) * 8}px` }} />
          ))}
        </span>
      )}
    </div>
  );
}

export interface PlayerTagProps {
  look: Look;
  name: string;
  casting: boolean;
  /** Partite vinte nella serie e quante servono (null = partita singola). */
  wins: number;
  needed: number | null;
  testId: string;
}

/** Targhetta fissa in basso: il nome del giocatore e le partite vinte. Si accende quando tocca a lui. */
export function PlayerTag({ look, name, casting, wins, needed, testId }: PlayerTagProps) {
  return (
    <div className={`mtag mtag--${look}${casting ? ' on' : ''}`} data-testid={testId}>
      <b>{name}</b>
      {needed !== null && (
        <span className="mtag__pips" aria-label={`${wins} partite vinte su ${needed}`} data-wins={wins}>
          {Array.from({ length: needed }, (_, k) => (
            <i key={k} className={k < wins ? 'on' : ''} />
          ))}
        </span>
      )}
    </div>
  );
}
