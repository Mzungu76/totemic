/**
 * Tasto «indietro» dello smartphone (e del browser) per fogli, menu e partita.
 *
 * Ogni «strato» aperto (foglio, menu, rivedi, partita in corso) mette nella cronologia una voce di guardia: il tasto indietro la consuma
 * e lo strato in cima decide cosa fare (di solito chiudersi; la partita invece apre il menu «Partita» e resta, `true`).
 * Se lo strato si chiude da solo (un pulsante), la voce di guardia viene tolta con un `history.back()` silenzioso.
 * Lo stato della voce sta in `history.state`: `i` = posizione della schermata, `L` = quanti strati sono aperti sopra di lei.
 */
export type LayerHandler = () => boolean | void;
interface Layer {
  handler: LayerHandler;
  dead: boolean;
}

const layers: Layer[] = [];
let silent = 0; // popstate attesi che vengono dai nostri history.back() e non dall'utente
let after: (() => void) | null = null; // cosa fare quando un history.go(-n) è arrivato
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let listening = false;
let onRoutePop: (() => void) | null = null;

const enabled = () => import.meta.env.VITE_MEMORY_ROUTER !== '1' && typeof window !== 'undefined';
export const layerCount = (): number => layers.length;

function pushGuard(): void {
  // la voce di guardia ha lo stesso `i` della schermata (se la voce attuale non lo porta, nemmeno lei)
  history.pushState({ ...(history.state ?? {}), L: layers.length }, '');
}

function onPop(): void {
  if (silent > 0) {
    silent--;
    return;
  }
  if (after) {
    const f = after;
    after = null;
    layers.length = 0;
    onRoutePop?.();
    f();
    return;
  }
  const want = typeof history.state?.L === 'number' ? history.state.L : 0;
  if (want < layers.length) {
    // l'utente ha premuto indietro: consuma lo strato in cima (e quelli già chiusi sotto)
    while (layers.length > want) {
      const top = layers.pop()!;
      if (top.dead) continue;
      const keep = top.handler();
      if (keep === true) {
        layers.push(top);
        pushGuard();
        return;
      }
    }
    return;
  }
  if (want === layers.length) onRoutePop?.();
}

function ensureListener(): void {
  if (listening) return;
  listening = true;
  window.addEventListener('popstate', onPop);
}

/** Toglie, con un history.back() silenzioso, le voci di guardia degli strati chiusi che stanno in cima. */
function flush(): void {
  flushTimer = null;
  while (layers.length && layers[layers.length - 1].dead) {
    layers.pop();
    silent++;
    history.back();
  }
}

/** Apre uno strato: restituisce la funzione che lo chiude (da chiamare quando lo strato sparisce). */
export function pushLayer(handler: LayerHandler): () => void {
  if (!enabled()) return () => undefined;
  ensureListener();
  const layer: Layer = { handler, dead: false };
  layers.push(layer);
  pushGuard();
  return () => {
    if (layer.dead) return;
    layer.dead = true;
    // in differita: con StrictMode (o più strati che spariscono insieme) si toglie una volta sola e nell'ordine giusto
    if (!flushTimer) flushTimer = setTimeout(flush, 0);
  };
}

/**
 * Esegue `fn` dopo aver tolto dalla cronologia gli strati aperti e `extra` voci di schermata: serve per cambiare schermata
 * mentre c'è un foglio aperto, o per tornare alla Home da lontano.
 */
export function unwind(extra: number, fn: () => void): void {
  if (!enabled()) return fn();
  ensureListener();
  const total = layers.length + extra;
  if (total <= 0) return fn();
  after = fn;
  history.go(-total);
}

/** Il router si fa avvisare quando la cronologia si sposta senza strati (indietro/avanti fra schermate). */
export function setRoutePopListener(cb: (() => void) | null): void {
  onRoutePop = cb;
  if (cb) ensureListener();
}
