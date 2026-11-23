/**
 * Navigazione 3D del Totem su «piatto rotante»: la camera orbita attorno all'asse
 * verticale (yaw) e si inclina (pitch). È solo proiezione grafica: non tocca mai
 * lo stato di gioco. Preset, trascinamento, tasti e rotazione automatica
 * condividono la stessa camera.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ViewId } from '../../domain';
import { CAMERA_PRESETS, clampPitch, shortestYawDelta, wrapYaw, type Camera } from '../../rendering/geometry/cameraPresets';

export type OrbitView = ViewId | 'free';

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const SPIN_DEG_PER_S = 22;

export function useOrbit(reducedMotion: boolean, home?: Camera) {
  const presets = useMemo(() => ({ ...CAMERA_PRESETS, front: home ?? CAMERA_PRESETS.front }), [home]);
  const [view, setView] = useState<OrbitView>('front');
  const [cam, setCam] = useState<Camera>(presets.front);
  const [spinning, setSpinning] = useState(false);
  const camRef = useRef(cam);
  const viewRef = useRef<OrbitView>('front');
  /** Camera di arrivo: i tocchi rapidi sui pulsanti si sommano invece di ripartire da metà animazione. */
  const targetRef = useRef(cam);
  const raf = useRef(0);

  const apply = useCallback((c: Camera, inTween = false) => {
    camRef.current = c;
    if (!inTween) targetRef.current = c;
    setCam(c);
  }, []);
  const setViewBoth = useCallback((v: OrbitView) => {
    viewRef.current = v;
    setView(v);
  }, []);
  const cancel = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
  }, []);

  const tweenTo = useCallback(
    (target: Camera, ms = 380) => {
      cancel();
      const from = camRef.current;
      if (reducedMotion) return apply(target);
      targetRef.current = target;
      const dy = shortestYawDelta(from.yawDeg, target.yawDeg);
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / ms);
        const k = ease(t);
        apply({ yawDeg: wrapYaw(from.yawDeg + dy * k), pitchDeg: from.pitchDeg + (target.pitchDeg - from.pitchDeg) * k }, true);
        raf.current = t < 1 ? requestAnimationFrame(step) : 0;
      };
      raf.current = requestAnimationFrame(step);
    },
    [apply, cancel, reducedMotion],
  );

  /** Preset ortogonali: stessa geometria, solo camera diversa. */
  const preset = useCallback(
    (v: ViewId) => {
      setSpinning(false);
      const wasTop = viewRef.current === 'top';
      setViewBoth(v);
      if (v === 'top') return cancel();
      if (wasTop) {
        cancel();
        apply(presets[v]);
      } else tweenTo(presets[v]);
    },
    [apply, cancel, presets, setViewBoth, tweenTo],
  );

  /** Porta in navigazione libera; dalla vista Alto parte da un'inclinazione leggibile. */
  const enterFree = useCallback(() => {
    if (viewRef.current === 'free') return;
    if (viewRef.current === 'top') apply({ yawDeg: CAMERA_PRESETS.iso.yawDeg, pitchDeg: 55 });
    setViewBoth('free');
  }, [apply, setViewBoth]);

  /** Aggiorna la camera in modo continuo (trascinamento, tastiera). */
  const orbitTo = useCallback(
    (c: Camera) => {
      cancel();
      setSpinning(false);
      enterFree();
      apply({ yawDeg: wrapYaw(c.yawDeg), pitchDeg: clampPitch(c.pitchDeg) });
    },
    [apply, cancel, enterFree],
  );

  /** Rotazione a scatti sul piatto (es. 60° = una faccia). */
  const nudge = useCallback(
    (yawDelta: number, pitchDelta = 0) => {
      setSpinning(false);
      enterFree();
      const c = targetRef.current;
      tweenTo({ yawDeg: wrapYaw(c.yawDeg + yawDelta), pitchDeg: clampPitch(c.pitchDeg + pitchDelta) }, 380);
    },
    [enterFree, tweenTo],
  );

  const toggleSpin = useCallback(() => {
    if (reducedMotion) return;
    cancel();
    setSpinning((s) => {
      if (!s) enterFree();
      return !s;
    });
  }, [cancel, enterFree, reducedMotion]);

  useEffect(() => {
    if (!spinning) return;
    let last = performance.now();
    let id = 0;
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const c = camRef.current;
      apply({ yawDeg: wrapYaw(c.yawDeg + SPIN_DEG_PER_S * dt), pitchDeg: c.pitchDeg });
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [spinning, apply]);

  useEffect(() => cancel, [cancel]);

  return { view, cam, camRef, spinning, preset, orbitTo, nudge, toggleSpin, stopSpin: () => setSpinning(false) };
}
