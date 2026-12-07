/** Piccole parti riusate dalla schermata di gioco: orientamenti che scorrono scatto dopo scatto e il contatore che sale per i bot. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

/** Durata di riferimento di uno scatto (velocità «normale»): le altre velocità scalano le durate in proporzione. */
const REF_STEP_MS = 528;

/**
 * Durata (ms) di una rotazione di `steps` scatti: una piccola carica, lo scatto e l'assestamento. Cresce poco con gli scatti
 * (4 scatti ≈ mezzo secondo alla velocità normale), così le rotazioni lunghe restano vivaci. 0 = istantanea.
 */
export function spinMs(steps: number, stepMs: number): number {
  if (stepMs === 0 || steps <= 0) return 0;
  return Math.min(1400, Math.round((stepMs / REF_STEP_MS) * (250 + 90 * steps)));
}

/** Quota della durata spesa nella carica all'indietro. */
const WIND = 0.12;
/**
 * Curva della rotazione (k = 0..1 → scatti percorsi su `d`): la testa carica appena all'indietro (0,12 di scatto), parte di
 * scatto, supera di poco l'arrivo e torna. Il superamento si riduce nei giri lunghi, che hanno già slancio.
 */
export function spinCurve(d: number, k: number): number {
  if (k >= 1) return d;
  if (d === 0) return 0;
  if (k < WIND) return -Math.sign(d) * 0.12 * Math.sin((Math.PI * k) / WIND);
  const q = (k - WIND) / (1 - WIND);
  const s = Math.min(2.2, 4.25 / Math.max(1, Math.abs(d)));
  return d * (1 + (s + 1) * (q - 1) ** 3 + s * (q - 1) ** 2);
}

/** Orientamenti «morbidi» per testa: durante una rotazione la testa carica, scatta, supera di poco l'arrivo e si assesta. */
export function useTweenedAngles(order: number[], o: number[], stepMs: number): number[] {
  const target = useMemo(() => {
    const t = new Array<number>(order.length).fill(0);
    order.forEach((h, pos) => (t[h] = o[pos]));
    return t;
  }, [order, o]);
  const [angles, setAngles] = useState<number[]>(target);
  const cur = useRef<number[]>(target);
  const raf = useRef(0);
  useEffect(() => {
    cancelAnimationFrame(raf.current);
    const from = cur.current;
    // un giro intero (6 scatti, in Speed: le teste arrivano con l'avanzamento 0..12) si vede girare; altrimenti il verso più breve in avanti
    const delta = target.map((t, h) => (t - from[h] >= 6 ? t - from[h] : (((t - from[h]) % 6) + 6) % 6));
    const maxSteps = Math.max(...delta);
    if (stepMs === 0 || maxSteps < 0.01) {
      cur.current = target;
      setAngles(target);
      return;
    }
    const dur = spinMs(Math.max(1, Math.round(maxSteps)), stepMs);
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      // le teste che fanno meno strada usano la stessa curva sulla loro distanza: arrivano insieme
      const next = from.map((f, h) => (delta[h] < 0.01 ? f : f + spinCurve(delta[h], k)));
      cur.current = k >= 1 ? target : next;
      setAngles(cur.current);
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, stepMs]);
  return angles;
}

/** Posizioni «morbide» per animale (variante Paura): quando una testa si sposta in verticale scivola, le altre cadono o salgono di un posto. */
/**
 * `timing` (Volo): durata e ritardo su misura; con `from` e una `key` nuova lo spostamento riparte da quelle posizioni
 * (dopo l'anteprima della scelta le teste sono già al loro posto: alla conferma si rivede tutto il movimento).
 */
export function useTweenedPositions(target: number[], stepMs: number, timing?: { dur: number; delay: number; from?: number[]; key?: string | number } | null): number[] {
  const key = target.join(',');
  const tgt = useMemo(() => target, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pos, setPos] = useState<number[]>(tgt);
  const cur = useRef<number[]>(tgt);
  const raf = useRef(0);
  // tempi su misura (Volo: le teste salgono mentre l'uccello è in aria): letti quando parte lo spostamento
  const timingRef = useRef(timing);
  useLayoutEffect(() => {
    timingRef.current = timing;
  });
  const restart = timing?.key;
  useEffect(() => {
    cancelAnimationFrame(raf.current);
    const tm = timingRef.current;
    const from = tm?.from ?? cur.current;
    const maxD = Math.max(...tgt.map((t, i) => Math.abs(t - (from[i] ?? t))));
    if (stepMs === 0 || maxD < 0.01) {
      cur.current = tgt;
      setPos(tgt);
      return;
    }
    const dur = tm ? tm.dur : Math.min(2600, 500 + maxD * stepMs * 0.7);
    const t0 = performance.now() + (tm ? tm.delay : 0);
    const tick = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / dur));
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      cur.current = k >= 1 ? tgt : tgt.map((t, i) => (from[i] ?? t) + (t - (from[i] ?? t)) * e);
      setPos(cur.current);
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [tgt, stepMs, restart]);
  return pos;
}

/** Per i bot: il numero degli scatti sale da 1 al valore scelto, come se qualcuno stesse toccando. */
export function CountBadge({ target, id }: { target: number; id: string }) {
  const [tick, setTick] = useState({ id, n: 1 });
  useEffect(() => {
    const t = setInterval(() => setTick((s) => (s.id === id ? { id, n: Math.min(target, s.n + 1) } : { id, n: 2 > target ? target : 2 })), 300);
    return () => clearInterval(t);
  }, [id, target]);
  const n = tick.id === id ? tick.n : 1;
  return (
    <span className="mcount__badge bot" data-testid="intent-badge" data-steps={n}>
      <span>
        {n}
        <small>{n === 1 ? 'SCATTO' : 'SCATTI'}</small>
      </span>
    </span>
  );
}

