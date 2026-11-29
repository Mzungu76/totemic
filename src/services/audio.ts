/**
 * Suoni e musica: gli effetti (Caos, Ordine, tempo) sono sintetizzati con WebAudio; la musica di sottofondo sono due temi in `public/audio/`
 * (uno per l'app, uno per la partita). I browser vietano l'audio prima del primo tocco: il contesto nasce al primo gesto.
 * Tutto è silenzioso finché non c'è un contesto: nei test e senza WebAudio le funzioni non fanno nulla.
 */
export type MusicScene = 'home' | 'game';
export type Sfx = 'chaos' | 'order' | 'tick' | 'timeout' | 'turn';

let ctx: AudioContext | null = null;
let sfxBus: GainNode | null = null;
let soundOn = true;
let musicOn = true;
let scene: MusicScene | null = null;

const SFX_VOL = 0.5;

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    sfxBus = ctx.createGain();
    sfxBus.gain.value = soundOn ? SFX_VOL : 0;
    sfxBus.connect(ctx.destination);
    return ctx;
  } catch {
    return null;
  }
}

/** Da chiamare a un gesto dell'utente: crea o riattiva il contesto audio e fa partire la musica in attesa. */
export function unlockAudio(): void {
  const c = ensure();
  if (c && c.state === 'suspended') void c.resume().catch(() => undefined);
  if (scene) startMusic();
}

export function configureAudio(opts: { sound: boolean; music: boolean }): void {
  soundOn = opts.sound;
  musicOn = opts.music;
  if (ctx && sfxBus) sfxBus.gain.setTargetAtTime(soundOn ? SFX_VOL : 0, ctx.currentTime, 0.05);
  if (musicOn && scene) startMusic();
  fade();
}

interface Tone {
  f: number;
  t: number;
  d: number;
  v?: number;
  type?: OscillatorType;
  to?: number;
  bus?: GainNode | null;
}
function tone(c: AudioContext, x: Tone): void {
  const bus = x.bus ?? sfxBus;
  if (!bus) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = x.type ?? 'sine';
  o.frequency.setValueAtTime(x.f, x.t);
  if (x.to) o.frequency.exponentialRampToValueAtTime(x.to, x.t + x.d);
  const v = x.v ?? 0.5;
  g.gain.setValueAtTime(0.0001, x.t);
  g.gain.exponentialRampToValueAtTime(v, x.t + Math.min(0.03, x.d / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, x.t + x.d);
  o.connect(g).connect(bus);
  o.start(x.t);
  o.stop(x.t + x.d + 0.05);
}
function noise(c: AudioContext, t: number, d: number, v: number, bus: GainNode | null): void {
  if (!bus) return;
  const len = Math.max(1, Math.floor(c.sampleRate * d));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource();
  s.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 520;
  const g = c.createGain();
  g.gain.value = v;
  s.connect(f).connect(g).connect(bus);
  s.start(t);
}

/** Un effetto sonoro breve. */
export function sfx(name: Sfx): void {
  if (!soundOn) return;
  const c = ensure();
  if (!c || c.state !== 'running') return;
  const t = c.currentTime + 0.02;
  switch (name) {
    case 'chaos': // rullo di tamburo cupo e un accordo stridente che scende
      for (let i = 0; i < 5; i++) {
        tone(c, { f: 110, to: 55, t: t + i * 0.11, d: 0.3, v: 0.7, type: 'triangle' });
        noise(c, t + i * 0.11, 0.2, 0.5, sfxBus);
      }
      tone(c, { f: 196, to: 92, t: t + 0.4, d: 1.1, v: 0.35, type: 'sawtooth' });
      tone(c, { f: 208, to: 98, t: t + 0.4, d: 1.1, v: 0.3, type: 'sawtooth' });
      tone(c, { f: 277, to: 131, t: t + 0.4, d: 1.1, v: 0.2, type: 'square' });
      break;
    case 'order': // tre rintocchi che salgono e un accordo limpido
      [392, 523, 659].forEach((f, i) => tone(c, { f, t: t + i * 0.16, d: 0.7, v: 0.45, type: 'triangle' }));
      [523, 659, 784, 1047].forEach((f) => tone(c, { f, t: t + 0.55, d: 1.4, v: 0.25, type: 'sine' }));
      break;
    case 'tick':
      tone(c, { f: 880, t, d: 0.09, v: 0.35, type: 'square' });
      break;
    case 'timeout':
      tone(c, { f: 330, to: 165, t, d: 0.5, v: 0.5, type: 'sawtooth' });
      break;
    case 'turn':
      tone(c, { f: 660, t, d: 0.18, v: 0.3, type: 'triangle' });
      break;
  }
}

// ───────────────────────────── Musica di sottofondo ─────────────────────────────
// Due temi (file in `public/audio/`): uno per l'app fuori partita, uno per la partita. Scorrono in ciclo; il passaggio tra i due è una dissolvenza.

const base = (): string => {
  try {
    return import.meta.env.BASE_URL ?? '/';
  } catch {
    return '/';
  }
};
const TRACKS: Record<MusicScene, string> = { home: 'audio/tema-iniziale.mp3', game: 'audio/tema-partita.mp3' };
const TARGET = 0.55;
const players: Partial<Record<MusicScene, HTMLAudioElement>> = {};
let fadeTimer: ReturnType<typeof setInterval> | null = null;

function playerFor(s: MusicScene): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  let p = players[s];
  if (!p) {
    p = new Audio(`${base()}${TRACKS[s]}`);
    p.loop = true;
    p.preload = 'auto';
    p.volume = 0;
    players[s] = p;
  }
  return p;
}

/** Porta il volume di ogni tema verso il suo obiettivo (il tema attivo sale, l'altro scende e si ferma). */
function fade(): void {
  if (fadeTimer) clearInterval(fadeTimer);
  fadeTimer = setInterval(() => {
    let moving = false;
    for (const key of Object.keys(players) as MusicScene[]) {
      const p = players[key]!;
      const goal = musicOn && scene === key ? TARGET : 0;
      const step = 0.04;
      if (Math.abs(p.volume - goal) > step) {
        p.volume = Math.min(1, Math.max(0, p.volume + (goal > p.volume ? step : -step)));
        moving = true;
      } else {
        p.volume = goal;
        if (goal === 0 && !p.paused) p.pause();
      }
    }
    if (!moving && fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }, 60);
}

/** Fa partire (o riprende) il tema della scena attuale: dopo un gesto dell'utente i browser lo permettono. */
function startMusic(): void {
  if (!scene || !musicOn) return;
  const p = playerFor(scene);
  if (!p) return;
  if (p.paused) void p.play().catch(() => undefined);
  fade();
}

/** Cambia la musica di sottofondo (`null` = nessuna). */
export function setMusicScene(next: MusicScene | null): void {
  if (next === scene) return;
  scene = next;
  if (scene) startMusic();
  fade();
}
