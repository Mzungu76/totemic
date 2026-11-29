/**
 * Suoni e musica, tutti sintetizzati con WebAudio (nessun file audio da scaricare): effetti per le fasi Caos e Ordine e per il tempo,
 * musica di sottofondo per la home e per la partita. Il contesto audio nasce al primo tocco (i browser lo vietano prima).
 * Tutto è silenzioso finché non c'è un contesto: nei test e senza WebAudio le funzioni non fanno nulla.
 */
export type MusicScene = 'home' | 'game';
export type Sfx = 'chaos' | 'order' | 'tick' | 'timeout' | 'turn';

let ctx: AudioContext | null = null;
let sfxBus: GainNode | null = null;
let musicBus: GainNode | null = null;
let soundOn = true;
let musicOn = true;
let scene: MusicScene | null = null;
let sceneToken = 0;
let timer: ReturnType<typeof setInterval> | null = null;
let nextBeat = 0;
let beat = 0;

const MUSIC_VOL = 0.16;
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
    musicBus = ctx.createGain();
    musicBus.gain.value = musicOn && scene ? MUSIC_VOL : 0;
    musicBus.connect(ctx.destination);
    return ctx;
  } catch {
    return null;
  }
}

/** Da chiamare a un gesto dell'utente: crea o riattiva il contesto audio e fa partire la musica in attesa. */
export function unlockAudio(): void {
  const c = ensure();
  if (!c) return;
  if (c.state === 'suspended') void c.resume().catch(() => undefined);
  if (scene) startMusic();
}

export function configureAudio(opts: { sound: boolean; music: boolean }): void {
  soundOn = opts.sound;
  musicOn = opts.music;
  if (!ctx || !sfxBus || !musicBus) return;
  sfxBus.gain.setTargetAtTime(soundOn ? SFX_VOL : 0, ctx.currentTime, 0.05);
  musicBus.gain.setTargetAtTime(musicOn && scene ? MUSIC_VOL : 0, ctx.currentTime, 0.4);
  if (musicOn && scene) startMusic();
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
// Un bordone lento e una melodia pentatonica rada (home) o un battito di tamburo e un bordone più teso (partita).
// La sequenza viene programmata un po' in anticipo, a battute.

const PENTA = [0, 2, 4, 7, 9]; // pentatonica maggiore, in semitoni
const MINOR_PENTA = [0, 3, 5, 7, 10];
const note = (root: number, semis: number) => root * Math.pow(2, semis / 12);

function schedule(c: AudioContext, s: MusicScene, t: number, b: number): void {
  if (!musicBus) return;
  if (s === 'home') {
    // 8 battiti per ciclo, ~1.4 s l'uno
    const root = 110;
    if (b % 8 === 0) {
      tone(c, { f: root, t, d: 11, v: 0.35, type: 'sine', bus: musicBus });
      tone(c, { f: root * 1.5, t, d: 11, v: 0.18, type: 'sine', bus: musicBus });
    }
    if (b % 2 === 0 || Math.random() < 0.3) {
      const k = PENTA[Math.floor(Math.random() * PENTA.length)] + (Math.random() < 0.5 ? 12 : 24);
      tone(c, { f: note(root, k), t: t + Math.random() * 0.2, d: 2.2, v: 0.22, type: 'triangle', bus: musicBus });
    }
  } else {
    // partita: battito basso come un tamburo, bordone minore, ogni tanto una nota lontana
    const root = 98;
    tone(c, { f: 80, to: 48, t, d: 0.5, v: b % 4 === 0 ? 0.7 : 0.38, type: 'sine', bus: musicBus });
    if (b % 8 === 0) {
      tone(c, { f: root, t, d: 8, v: 0.3, type: 'sawtooth', bus: musicBus });
      tone(c, { f: note(root, 3), t, d: 8, v: 0.12, type: 'sine', bus: musicBus });
    }
    if (b % 4 === 2 && Math.random() < 0.6) {
      const k = MINOR_PENTA[Math.floor(Math.random() * MINOR_PENTA.length)] + 12;
      tone(c, { f: note(root, k), t, d: 1.6, v: 0.16, type: 'triangle', bus: musicBus });
    }
  }
}

function startMusic(): void {
  const c = ctx;
  if (!c || !musicBus || !scene || timer) return;
  const mine = sceneToken;
  nextBeat = c.currentTime + 0.1;
  beat = 0;
  const tickFn = () => {
    if (!ctx || !scene || mine !== sceneToken) return;
    const beatLen = scene === 'home' ? 1.4 : 0.6;
    while (nextBeat < ctx.currentTime + 1.2) {
      schedule(ctx, scene, nextBeat, beat);
      nextBeat += beatLen;
      beat++;
    }
  };
  tickFn();
  timer = setInterval(tickFn, 300);
}

function stopTimer(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

/** Cambia la musica di sottofondo (`null` = nessuna). */
export function setMusicScene(next: MusicScene | null): void {
  if (next === scene) return;
  scene = next;
  sceneToken++;
  stopTimer();
  if (ctx && musicBus) musicBus.gain.setTargetAtTime(musicOn && scene ? MUSIC_VOL : 0, ctx.currentTime, 0.3);
  if (scene && ctx && musicOn) startMusic();
}
