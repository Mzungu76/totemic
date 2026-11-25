/**
 * Immagini della scena: caricate e decodificate UNA volta sola all'avvio e tenute in memoria. Il disegno su canvas usa sempre
 * queste copie già pronte, quindi un'immagine non può comparire a metà o sparire e riapparire mentre si gira.
 * Per gli oggetti che si vedono molto piccoli si usa una versione ridotta (a metà, un quarto…) fatta con una riduzione
 * progressiva: da lontano non sfarfallano.
 */
import { BLOCK_SPRITES, TENT_ATLAS } from '../sprites/blockSprites';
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
    : Promise.all([...Object.values(BLOCK_SPRITES).map((a) => a.href), TENT_ATLAS.href, ...allSceneryUrls()].map((u) => getImage(u)?.decode().catch(() => undefined))).then(() => undefined);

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
