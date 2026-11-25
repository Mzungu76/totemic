/**
 * Il totem si gira con il dito, come un piatto rotante: segue il dito, continua per inerzia e si ferma con dolcezza su una
 * faccia (multiplo di 60°), così le teste non restano mai a metà tra due viste. Funziona anche con il mouse e con le frecce
 * della tastiera. Lo stato si aggiorna al massimo una volta per fotogramma, per restare fluido.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';

/** Gradi di rotazione per pixel di trascinamento (una larghezza di schermo ≈ 180°). */
const GAIN = 0.5;
/** Movimento minimo (px) prima che un tocco diventi un trascinamento: sotto questa soglia è un tocco (selezione di un blocco). */
const THRESHOLD = 8;
/** Rigidezza della molla che porta il totem sulla faccia più vicina (più alta = più rapida). */
const OMEGA = 11;
/** Attrito dell'inerzia: la distanza percorsa dopo il rilascio è velocità/FRICTION. */
const FRICTION = 6;
const MAX_VEL = 1200;

const snap = (deg: number) => Math.round(deg / 60) * 60;

export interface Turntable {
  /** Angolo di rotazione del paesaggio, in gradi (aggiornato qualche volta al secondo mentre si muove, e a riposo). */
  yaw: number;
  /** Angolo esatto a ogni fotogramma: il canvas lo legge da qui, senza passare da React. */
  yawRef: RefObject<number>;
  /** Da applicare al contenitore della scena. */
  bind: HTMLAttributes<HTMLDivElement>;
  /** Un passo di 60° a destra (+1) o a sinistra (−1). */
  step: (dir: 1 | -1) => void;
  /** Vero subito dopo un trascinamento: serve a non trasformarlo in un tocco. */
  dragging: boolean;
}

export function useTurntable(reduced: boolean, onFirstDrag?: () => void): Turntable {
  const [yaw, setYaw] = useState(0);
  const yawRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  const s = useRef({
    yaw: 0,
    vel: 0,
    target: 0,
    settling: false,
    raf: 0,
    last: 0,
    lastCommit: 0,
    el: null as HTMLElement | null,
    id: -1,
    startX: 0,
    startYaw: 0,
    moved: false,
    samples: [] as { t: number; yaw: number }[],
    suppressClick: 0,
    notified: false,
  });

  /** Il canvas legge l'angolo da `yawRef` a ogni fotogramma; lo stato React (testi, numeri) si aggiorna solo ogni tanto. */
  const publish = useCallback((final: boolean) => {
    const st = s.current;
    yawRef.current = st.yaw;
    // l'attributo di prova segue l'angolo a ogni fotogramma, senza ridisegnare React
    st.el?.setAttribute('data-yaw', String(Math.round(st.yaw * 10) / 10));
    const now = performance.now();
    if (final || now - st.lastCommit > 120) {
      st.lastCommit = now;
      setYaw(st.yaw);
    }
  }, []);
  const schedule = useCallback(() => publish(false), [publish]);

  /** Porta il totem sulla faccia `target` con una molla, a partire dalla velocità `vel` (gradi al secondo). */
  const settleTo = useCallback(
    (target: number, vel: number) => {
      const st = s.current;
      cancelAnimationFrame(st.raf);
      st.target = target;
      if (reduced) {
        st.yaw = target;
        st.vel = 0;
        st.settling = false;
        publish(true);
        return;
      }
      st.vel = vel;
      st.settling = true;
      st.last = performance.now();
      const frame = (now: number) => {
        const dt = Math.min(0.032, Math.max(0.001, (now - st.last) / 1000));
        st.last = now;
        // molla smorzata criticamente verso la faccia più vicina
        const acc = -OMEGA * OMEGA * (st.yaw - st.target) - 2 * OMEGA * st.vel;
        st.vel += acc * dt;
        st.yaw += st.vel * dt;
        if (Math.abs(st.yaw - st.target) < 0.04 && Math.abs(st.vel) < 1) {
          st.yaw = st.target;
          st.vel = 0;
          st.settling = false;
          st.raf = 0;
          publish(true);
          return;
        }
        publish(false);
        st.raf = requestAnimationFrame(frame);
      };
      st.raf = requestAnimationFrame(frame);
    },
    [reduced, publish],
  );

  useEffect(() => () => cancelAnimationFrame(s.current.raf), []);

  const onPointerDown = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const st = s.current;
    cancelAnimationFrame(st.raf);
    st.settling = false;
    st.id = e.pointerId;
    st.el = e.currentTarget;
    st.startX = e.clientX;
    st.startYaw = st.yaw;
    st.moved = false;
    st.samples = [];
  }, []);

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const st = s.current;
      if (e.pointerId !== st.id) return;
      if (!st.moved) {
        if (Math.abs(e.clientX - st.startX) < THRESHOLD) return;
        st.moved = true;
        // da qui il totem segue il dito senza saltare: si riparte dalla posizione attuale
        st.startX = e.clientX;
        st.startYaw = st.yaw;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* il puntatore può essere già rilasciato */
        }
        setDragging(true);
        if (!st.notified) {
          st.notified = true;
          onFirstDrag?.();
        }
      }
      st.yaw = st.startYaw + (e.clientX - st.startX) * GAIN;
      st.samples.push({ t: e.timeStamp, yaw: st.yaw });
      if (st.samples.length > 8) st.samples.shift();
      schedule();
    },
    [schedule, onFirstDrag],
  );

  const release = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const st = s.current;
      if (e.pointerId !== st.id) return;
      st.id = -1;
      if (!st.moved) return;
      st.moved = false;
      setDragging(false);
      st.suppressClick = performance.now() + 120;
      // velocità del rilascio: sugli ultimi ~90 ms
      const now = e.timeStamp;
      const recent = st.samples.filter((p) => now - p.t < 90);
      let v = 0;
      if (recent.length >= 2) {
        const a = recent[0];
        const b = recent[recent.length - 1];
        if (b.t > a.t) v = ((b.yaw - a.yaw) / (b.t - a.t)) * 1000;
      }
      v = Math.max(-MAX_VEL, Math.min(MAX_VEL, v));
      settleTo(snap(st.yaw + v / FRICTION), v);
    },
    [settleTo],
  );

  const onClickCapture = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    // dopo un trascinamento il browser può generare un clic: non deve selezionare un blocco
    if (performance.now() < s.current.suppressClick) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      const st = s.current;
      settleTo(snap(st.settling ? st.target : st.yaw) + dir * 60, st.vel);
    },
    [settleTo],
  );

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      }
    },
    [step],
  );

  const bind = useMemo<HTMLAttributes<HTMLDivElement>>(
    () => ({
      onPointerDown,
      onPointerMove,
      onPointerUp: release,
      onPointerCancel: release,
      onClickCapture,
      onKeyDown,
      tabIndex: 0,
      role: 'application',
      'aria-label': 'Il totem: trascina a destra o a sinistra per girarlo, oppure usa le frecce',
    }),
    [onPointerDown, onPointerMove, release, onClickCapture, onKeyDown],
  );
  return { yaw, yawRef, bind, step, dragging };
}
