/** Piccole parti riusate dalla schermata di gioco: orientamenti che scorrono scatto dopo scatto e il contatore che sale per i bot. */
import { useEffect, useMemo, useRef, useState } from 'react';

/** Orientamenti «morbidi» per testa: durante una rotazione scorrono scatto dopo scatto. */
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
    const dur = Math.min(3000, maxSteps * stepMs);
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const next = from.map((f, h) => f + delta[h] * e);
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
export function useTweenedPositions(target: number[], stepMs: number): number[] {
  const key = target.join(',');
  const tgt = useMemo(() => target, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pos, setPos] = useState<number[]>(tgt);
  const cur = useRef<number[]>(tgt);
  const raf = useRef(0);
  useEffect(() => {
    cancelAnimationFrame(raf.current);
    const from = cur.current;
    const maxD = Math.max(...tgt.map((t, i) => Math.abs(t - (from[i] ?? t))));
    if (stepMs === 0 || maxD < 0.01) {
      cur.current = tgt;
      setPos(tgt);
      return;
    }
    const dur = Math.min(2600, 500 + maxD * stepMs * 0.7);
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      cur.current = k >= 1 ? tgt : tgt.map((t, i) => (from[i] ?? t) + (t - (from[i] ?? t)) * e);
      setPos(cur.current);
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [tgt, stepMs]);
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

