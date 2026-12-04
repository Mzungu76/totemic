/**
 * Immagini della scena: caricate e decodificate UNA volta sola all'avvio e tenute in memoria. Il disegno su canvas usa sempre
 * queste copie già pronte, quindi un'immagine non può comparire a metà o sparire e riapparire mentre si gira.
 * Per gli oggetti che si vedono molto piccoli si usa una versione ridotta (a metà, un quarto…) fatta con una riduzione
 * progressiva: da lontano non sfarfallano.
 */
import { BLOCK_BLINK_SPRITES, BLOCK_FEAR_SPRITES, EAR_MASKS, BLOCK_POSE_SPRITES, BLOCK_RAGE_SPRITES, BLOCK_SLEEP_SPRITES, BLOCK_SPRITES, TENT_ATLAS } from '../sprites/blockSprites';
import { allSceneryUrls } from '../sprites/scenery';

const cache = new Map<string, HTMLImageElement>();

export function getImage(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined' || !url) return null;
  let im = cache.get(url);
  if (!im) {
    im = new Image();
    im.decoding = 'sync';
    im.src = url;
    cache.set(url, im);
  }
  return im;
}

export const isDrawable = (im: HTMLImageElement | null): im is HTMLImageElement => !!im && im.complete && im.naturalWidth > 0;

/** Si risolve quando tutte le immagini della scena sono decodificate. */
export const sceneImagesReady: Promise<void> =
  typeof Image === 'undefined'
    ? Promise.resolve()
    : Promise.all([...Object.values(BLOCK_SPRITES).map((a) => a.href), ...Object.values(BLOCK_SLEEP_SPRITES).map((a) => a.href), ...Object.values(BLOCK_RAGE_SPRITES).map((a) => a.href), ...Object.values(BLOCK_FEAR_SPRITES).map((a) => a.href), ...Object.values(BLOCK_BLINK_SPRITES), ...Object.values(BLOCK_POSE_SPRITES), TENT_ATLAS.href, ...Object.values(EAR_MASKS), ...allSceneryUrls()].map((u) => getImage(u)?.decode().catch(() => undefined))).then(() => undefined);

let allLoaded = false;
void sceneImagesReady.then(() => {
  allLoaded = true;
});
export const imagesLoaded = () => allLoaded;

const mips = new WeakMap<HTMLImageElement, (HTMLCanvasElement | HTMLImageElement)[]>();

/** L'immagine, o una sua versione ridotta se verrà disegnata molto più piccola (larghezza in pixel del dispositivo). */
export function mipFor(im: HTMLImageElement, targetW: number): CanvasImageSource {
  const ratio = im.naturalWidth / Math.max(1, targetW);
  if (ratio < 1.6 || typeof document === 'undefined') return im;
  let chain = mips.get(im);
  if (!chain) {
    chain = [im];
    mips.set(im, chain);
  }
  const level = Math.min(5, Math.floor(Math.log2(ratio)));
  while (chain.length <= level) {
    const prev = chain[chain.length - 1];
    const pw = prev instanceof HTMLImageElement ? prev.naturalWidth : prev.width;
    const ph = prev instanceof HTMLImageElement ? prev.naturalHeight : prev.height;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(pw / 2));
    c.height = Math.max(1, Math.round(ph / 2));
    const cx = c.getContext('2d');
    if (!cx) break;
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(prev, 0, 0, c.width, c.height);
    chain.push(c);
  }
  return chain[Math.min(level, chain.length - 1)];
}

const sleepy = new WeakMap<HTMLImageElement, Map<number, HTMLCanvasElement>>();

/**
 * Versione «addormentata» di un atlante: colori quasi spenti, un po' più scuri e freddi. Si calcola una volta sola per immagine
 * (pixel per pixel, senza dipendere dal filtro del canvas che non tutti i browser hanno).
 */
const greyCache = new WeakMap<HTMLImageElement, CanvasImageSource>();
/** Lo sprite in grigio (pixel per pixel): le teste «spente» mentre si sceglie su quale agire (Paura). */
export function greyImage(im: HTMLImageElement): CanvasImageSource {
  if (typeof document === 'undefined') return im;
  let c = greyCache.get(im) as HTMLCanvasElement | undefined;
  if (!c) {
    c = document.createElement('canvas');
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const cx = c.getContext('2d');
    if (!cx) return im;
    cx.drawImage(im, 0, 0);
    try {
      const d = cx.getImageData(0, 0, c.width, c.height);
      const px = d.data;
      for (let i = 0; i < px.length; i += 4) {
        const g = (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) * 0.78 + 14;
        px[i] = g;
        px[i + 1] = g;
        px[i + 2] = g;
      }
      cx.putImageData(d, 0, 0);
    } catch {
      return im;
    }
    greyCache.set(im, c);
  }
  return c;
}

export function sleepyImage(im: HTMLImageElement, k = 0.8): CanvasImageSource {
  if (typeof document === 'undefined') return im;
  let byK = sleepy.get(im);
  if (!byK) sleepy.set(im, (byK = new Map()));
  let c = byK.get(k);
  if (!c) {
    c = document.createElement('canvas');
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const cx = c.getContext('2d');
    if (!cx) return im;
    cx.drawImage(im, 0, 0);
    try {
      const d = cx.getImageData(0, 0, c.width, c.height);
      const px = d.data;
      for (let i = 0; i < px.length; i += 4) {
        const g = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
        const dark = 1 - 0.22 * (k / 0.8);
        px[i] = (px[i] * (1 - k) + g * k) * dark;
        px[i + 1] = (px[i + 1] * (1 - k) + g * k) * (dark + 0.02);
        px[i + 2] = Math.min(255, (px[i + 2] * (1 - k) + g * k) * (dark + 0.08) + 8 * (k / 0.8));
      }
      cx.putImageData(d, 0, 0);
    } catch {
      return im;
    }
    byK.set(k, c);
  }
  return c;
}

const scared = new WeakMap<HTMLImageElement, Map<number, HTMLCanvasElement>>();

/**
 * Versione «impaurita» di un atlante: colori più pallidi e freddi (meno saturi, un po' più azzurri), da 0 (nessuna) a 1 (marcata).
 * Provvisoria, finché non ci sono facce di paura disegnate come per il Sonno e la Rabbia. Si calcola una volta sola per immagine; l'alfa non cambia.
 */
export function scaredImage(im: HTMLImageElement, k = 0.5): CanvasImageSource {
  if (typeof document === 'undefined' || k <= 0) return im;
  let byK = scared.get(im);
  if (!byK) scared.set(im, (byK = new Map()));
  let c = byK.get(k);
  if (!c) {
    c = document.createElement('canvas');
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const cx = c.getContext('2d');
    if (!cx) return im;
    cx.drawImage(im, 0, 0);
    try {
      const d = cx.getImageData(0, 0, c.width, c.height);
      const px = d.data;
      for (let i = 0; i < px.length; i += 4) {
        const g = 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2];
        const m = 0.45 * k; // quanto si spegne il colore verso il grigio
        px[i] = (px[i] * (1 - m) + g * m) * (1 - 0.16 * k) + 4 * k;
        px[i + 1] = (px[i + 1] * (1 - m) + g * m) * (1 + 0.04 * k) + 8 * k;
        px[i + 2] = Math.min(255, (px[i + 2] * (1 - m) + g * m) * (1 + 0.16 * k) + 20 * k);
      }
      cx.putImageData(d, 0, 0);
    } catch {
      return im;
    }
    byK.set(k, c);
  }
  return c;
}

const tinted = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>();

/**
 * Versione «tinta» di un atlante (Spezza e Sigilla: le due teste in lite hanno lo stesso colore): ogni pixel si avvicina al colore `hex`
 * di una frazione `k` (moltiplicando, così le ombre restano scure); l'alfa non cambia. Calcolata una volta sola per immagine e colore.
 */
export function tintedImage(im: HTMLImageElement, hex: string, k = 0.4): CanvasImageSource {
  if (typeof document === 'undefined' || k <= 0) return im;
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return im;
  const [r, g, b] = [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  let byC = tinted.get(im);
  if (!byC) tinted.set(im, (byC = new Map()));
  const id = `${hex}|${k}`;
  let c = byC.get(id);
  if (!c) {
    c = document.createElement('canvas');
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const cx = c.getContext('2d');
    if (!cx) return im;
    cx.drawImage(im, 0, 0);
    try {
      const d = cx.getImageData(0, 0, c.width, c.height);
      const px = d.data;
      for (let i = 0; i < px.length; i += 4) {
        px[i] = px[i] * (1 - k) + ((px[i] * (r + 60)) / 315) * k + r * 0.12 * k;
        px[i + 1] = px[i + 1] * (1 - k) + ((px[i + 1] * (g + 60)) / 315) * k + g * 0.12 * k;
        px[i + 2] = px[i + 2] * (1 - k) + ((px[i + 2] * (b + 60)) / 315) * k + b * 0.12 * k;
      }
      cx.putImageData(d, 0, 0);
    } catch {
      return im;
    }
    byC.set(id, c);
  }
  return c;
}

const raged = new WeakMap<HTMLImageElement, Map<number, HTMLCanvasElement>>();

/**
 * Versione «arrabbiata» di un atlante: una leggera tinta rossa (più rossi, meno verdi e blu), da 0 (nessuna) a 1 (marcata).
 * Come `sleepyImage`, si calcola una volta sola per immagine; l'alfa non cambia.
 */
export function ragedImage(im: HTMLImageElement, k = 0.5): CanvasImageSource {
  if (typeof document === 'undefined' || k <= 0) return im;
  let byK = raged.get(im);
  if (!byK) raged.set(im, (byK = new Map()));
  let c = byK.get(k);
  if (!c) {
    c = document.createElement('canvas');
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const cx = c.getContext('2d');
    if (!cx) return im;
    cx.drawImage(im, 0, 0);
    try {
      const d = cx.getImageData(0, 0, c.width, c.height);
      const px = d.data;
      for (let i = 0; i < px.length; i += 4) {
        px[i] = Math.min(255, px[i] * (1 + 0.16 * k) + 10 * k);
        px[i + 1] *= 1 - 0.16 * k;
        px[i + 2] *= 1 - 0.22 * k;
      }
      cx.putImageData(d, 0, 0);
    } catch {
      return im;
    }
    byK.set(k, c);
  }
  return c;
}

const lapPending = new WeakMap<HTMLImageElement, HTMLCanvasElement>();

/**
 * Variante «Due giri»: una testa che non ha ancora fatto uno scatto oltre il Fuoco ha i colori un po' desaturati (senza scurire né
 * raffreddare, per non confondersi con il Sonno); dal primo scatto oltre il Fuoco torna allo sprite normale. Si calcola una volta sola per immagine; l'alfa non cambia.
 */
export function lapImage(im: HTMLImageElement): CanvasImageSource {
  if (typeof document === 'undefined') return im;
  let c = lapPending.get(im);
  if (!c) {
    c = document.createElement('canvas');
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const cx = c.getContext('2d');
    if (!cx) return im;
    cx.drawImage(im, 0, 0);
    try {
      const d = cx.getImageData(0, 0, c.width, c.height);
      const px = d.data;
      const m = 0.55; // quanto si spegne il colore verso il grigio
      for (let i = 0; i < px.length; i += 4) {
        const g = 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2];
        px[i] = px[i] * (1 - m) + g * m;
        px[i + 1] = px[i + 1] * (1 - m) + g * m;
        px[i + 2] = px[i + 2] * (1 - m) + g * m;
      }
      cx.putImageData(d, 0, 0);
    } catch {
      return im;
    }
    lapPending.set(im, c);
  }
  return c;
}

const ears = new WeakMap<object, HTMLCanvasElement>();

/**
 * Solo le orecchie (corna, piume) di un atlante, o di una sua versione elaborata (spenta, arrabbiata…):
 * `atlasHref` dice di quale atlante è fatta l'immagine, la sua maschera ritaglia i pixel. Null finché non è pronta.
 */
export function earsImage(src: CanvasImageSource, atlasHref: string): HTMLCanvasElement | null {
  const done = ears.get(src);
  if (done) return done;
  const mask = getImage(EAR_MASKS[atlasHref] ?? '');
  if (!isDrawable(mask) || typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = mask.naturalWidth;
  c.height = mask.naturalHeight;
  const cx = c.getContext('2d');
  if (!cx) return null;
  cx.drawImage(src, 0, 0, c.width, c.height);
  cx.globalCompositeOperation = 'destination-in';
  cx.drawImage(mask, 0, 0);
  ears.set(src, c);
  return c;
}
