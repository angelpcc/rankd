import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { poseAt, project, solve, timeline, toeOf, waistOf, type Camera, type Joints, type Move, type Pose, type V3 } from './rig';
import type { Prop, Scene } from './exercises';
import './figure.css';

interface Props {
  base: Pose;
  moves: Move[];
  /** Cámara: por defecto, tres cuartos y un poco desde arriba. */
  camera?: Camera;
  /** 1 = normal; 2,5 = a cámara lenta para ver la técnica. */
  speed?: number;
  playing?: boolean;
  /** Avisa de qué movimiento está haciendo (-1 = en guardia). */
  onMove?: (i: number) => void;
  /** Encuadre [x, y, ancho, alto] en metros de pantalla. */
  view?: [number, number, number, number];
  label?: string;
  /** Fija el instante (segundos) y no anima: para una imagen quieta. */
  at?: number;
  /** Material en las manos y lo que hay alrededor (barra, banco). */
  prop?: Prop;
  scene?: Scene;
  /** Segundos quieto antes de repetir. */
  rest?: number;
}

const CAM: Camera = { yaw: -55, pitch: 9 };
const TRAIL = 9;

type Seg = { a: V3; b: V3; w: number; z: number; kind: 'limb' | 'short' };

/** Un muñeco que repite una secuencia de movimientos en bucle. */
export default function Figure({ base, moves, camera = CAM, speed = 1, playing = true, onMove, view = [-1.08, -1.98, 1.9, 2.08], label, at, prop, scene, rest = 1 }: Props) {
  const plan = useMemo(() => timeline(base, moves, speed, rest), [base, moves, speed, rest]);
  const [time, setTime] = useState(0);
  const clock = useRef({ last: 0, t: 0 });
  const lastMove = useRef(-2);

  // Al cambiar la secuencia, empieza desde el principio.
  useEffect(() => { clock.current.t = 0; }, [plan]);

  useEffect(() => {
    if (!playing || at !== undefined) return;
    let raf = 0;
    clock.current.last = performance.now();
    const tick = (now: number) => {
      // Si la pestaña estuvo oculta, no salta de golpe.
      const dt = Math.min(0.05, (now - clock.current.last) / 1000);
      clock.current.last = now;
      clock.current.t += dt;
      setTime(clock.current.t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, at]);

  const now = at ?? time;
  const { pose, move } = poseAt(plan.steps, plan.total, now);
  useEffect(() => {
    if (move !== lastMove.current) { lastMove.current = move; onMove?.(move); }
  }, [move, onMove]);

  const j: Joints = solve(pose);
  const P = (v: V3) => project(v, camera);
  const pj = Object.fromEntries(Object.entries(j).map(([k, v]) => [k, P(v)])) as Record<keyof Joints, V3>;

  // La estela del puño o el pie que golpea.
  const mark = move >= 0 ? moves[move]?.mark : undefined;
  // Se calcula hacia atrás en el tiempo: dónde estaba hace unos instantes.
  const tr = { pts: [] as V3[] };
  if (mark) {
    for (let i = TRAIL; i >= 1; i--) {
      const back = poseAt(plan.steps, plan.total, Math.max(0, now - i * 0.018 * speed));
      if (back.move === move) tr.pts.push(P(solve(back.pose)[mark]));
    }
    tr.pts.push(pj[mark]);
  }

  const zc = pj.pelvis[2];
  const shade = (z: number) => Math.max(0, Math.min(1, 0.5 + (z - zc) * 2.4));
  const grey = (z: number) => { const k = shade(z); return `rgb(${Math.round(96 + k * 140)},${Math.round(96 + k * 140)},${Math.round(104 + k * 138)})`; };
  const glove = (z: number) => { const k = shade(z); return `rgb(${Math.round(150 + k * 105)},${Math.round(14 + k * 40)},${Math.round(8 + k * 32)})`; };

  const [lw, rw] = waistOf(j).map(P);
  const segs: Seg[] = [
    { a: pj.lhip, b: pj.lk, w: 0.11, z: 0, kind: 'limb' }, { a: pj.lk, b: pj.lf, w: 0.092, z: 0, kind: 'limb' },
    { a: pj.rhip, b: pj.rk, w: 0.11, z: 0, kind: 'limb' }, { a: pj.rk, b: pj.rf, w: 0.092, z: 0, kind: 'limb' },
    { a: pj.lf, b: P(toeOf(j.lf, j.lk, -(pose.feet?.[0] ?? 0))), w: 0.07, z: 0, kind: 'short' }, { a: pj.rf, b: P(toeOf(j.rf, j.rk, pose.feet?.[1] ?? 0)), w: 0.07, z: 0, kind: 'short' },
    { a: pj.ls, b: pj.le, w: 0.085, z: 0, kind: 'limb' }, { a: pj.le, b: pj.lh, w: 0.074, z: 0, kind: 'limb' },
    { a: pj.rs, b: pj.re, w: 0.085, z: 0, kind: 'limb' }, { a: pj.re, b: pj.rh, w: 0.074, z: 0, kind: 'limb' },
  ].map((s) => ({ ...s, z: (s.a[2] + s.b[2]) / 2 }) as Seg);

  type Item = { z: number; el: ReactElement };
  const items: Item[] = segs.map((s, i) => ({
    z: s.z,
    el: <line key={`s${i}`} x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} stroke={grey(s.z)} strokeWidth={s.w} strokeLinecap="round" />,
  }));
  const torsoZ = (pj.ls[2] + pj.rs[2] + pj.lhip[2] + pj.rhip[2]) / 4;
  items.push({
    z: torsoZ,
    el: (
      <g key="torso">
        <polygon points={[pj.ls, pj.rs, rw, pj.rhip, pj.lhip, lw].map((p) => `${p[0]},${p[1]}`).join(' ')} fill={grey(torsoZ + 0.02)} stroke={grey(torsoZ + 0.02)} strokeWidth={0.1} strokeLinejoin="round" />
        <line x1={pj.neck[0]} y1={pj.neck[1]} x2={pj.pelvis[0]} y2={pj.pelvis[1]} stroke={grey(torsoZ + 0.02)} strokeWidth={0.17} strokeLinecap="round" />
        <line x1={pj.lhip[0]} y1={pj.lhip[1]} x2={pj.rhip[0]} y2={pj.rhip[1]} stroke="#7d0b07" strokeWidth={0.14} strokeLinecap="round" />
        <line x1={pj.neck[0]} y1={pj.neck[1]} x2={pj.head[0]} y2={pj.head[1]} stroke={grey(torsoZ + 0.02)} strokeWidth={0.07} strokeLinecap="round" />
      </g>
    ),
  });
  items.push({ z: pj.head[2], el: <circle key="head" cx={pj.head[0]} cy={pj.head[1] - 0.02} r={0.105} fill={grey(pj.head[2] + 0.04)} /> });
  (['lh', 'rh'] as const).forEach((h) => items.push({ z: pj[h][2] + 0.01, el: <circle key={h} cx={pj[h][0]} cy={pj[h][1]} r={0.064} fill={glove(pj[h][2])} /> }));
  // El material: una barra con sus discos, mancuernas o una pesa rusa.
  const mid: V3 = [(j.lh[0] + j.rh[0]) / 2, (j.lh[1] + j.rh[1]) / 2, (j.lh[2] + j.rh[2]) / 2];
  if (prop === 'barbell') {
    const ends = ([-0.62, 0.62] as const).map((x) => P([x, mid[1], mid[2]]));
    items.push({ z: (ends[0][2] + ends[1][2]) / 2 + 0.05, el: <line key="bar" x1={ends[0][0]} y1={ends[0][1]} x2={ends[1][0]} y2={ends[1][1]} className="fig-bar" strokeWidth={0.035} /> });
    ends.forEach((e, i) => items.push({ z: e[2] + 0.06, el: <circle key={`plate${i}`} cx={e[0]} cy={e[1]} r={0.17} className="fig-plate" strokeWidth={0.03} /> }));
  }
  if (prop === 'dumbbells') (['lh', 'rh'] as const).forEach((h) => items.push({ z: pj[h][2] + 0.03, el: <circle key={`db${h}`} cx={pj[h][0]} cy={pj[h][1]} r={0.075} className="fig-plate" strokeWidth={0.025} /> }));
  if (prop === 'kettlebell') { const k = P([mid[0], mid[1] - 0.13, mid[2]]); items.push({ z: k[2] + 0.04, el: <circle key="kb" cx={k[0]} cy={k[1]} r={0.1} className="fig-plate" strokeWidth={0.025} /> }); }
  scene?.lines?.forEach(([a, b, w], i) => { const pa = P(a), pb = P(b); items.push({ z: Math.min(pa[2], pb[2]) - 0.2, el: <line key={`sc${i}`} x1={pa[0]} y1={pa[1]} x2={pb[0]} y2={pb[1]} className="fig-scene" strokeWidth={w} /> }); });
  items.sort((a, b) => a.z - b.z);

  const feet = (pj.lf[0] + pj.rf[0]) / 2;
  return (
    <svg className="fig" viewBox={view.join(' ')} role="img" aria-label={label}>
      <ellipse cx={feet} cy={0.03} rx={0.5} ry={0.07} className="fig-floor" />
      {tr.pts.length > 1 && tr.pts.slice(1).map((p, i) => (
        <line key={`t${i}`} x1={tr.pts[i][0]} y1={tr.pts[i][1]} x2={p[0]} y2={p[1]} className="fig-trail" strokeWidth={0.02 + (i / TRAIL) * 0.06} opacity={(i + 1) / tr.pts.length * 0.6} />
      ))}
      {items.map((x) => x.el)}
    </svg>
  );
}
