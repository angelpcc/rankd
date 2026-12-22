import { useEffect, useMemo, useRef, useState } from 'react';
import { backOf, faceOf, poseAt, project, rotY, solve, timeline, unit, waistOf, type Camera, type Joints, type Move, type Pose, type V3 } from './rig';
import { between, chain, EDGE, hull, type Blob } from './draw';
import { fitView, type View } from './fit';
import { gearLayers, type Layer } from './gear';
import type { Thing } from './things';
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
  view?: View | 'fit';
  label?: string;
  /** Fija el instante (segundos) y no anima: para una imagen quieta. */
  at?: number;
  /** Lo que hay alrededor y en las manos: barra, banco, polea… */
  scene?: Thing[];
  /** Avanza: el suelo pasa por debajo, en metros por segundo. */
  ground?: number;
  /** Segundos quieto antes de repetir. */
  rest?: number;
  /** Con guantes y botas, para los golpes. */
  boxing?: boolean;
  /** Guardia zurda: el dibujo al revés. */
  mirror?: boolean;
  /** Dibuja el recorrido del golpe, con su flecha. */
  path?: boolean;
}

const CAM: Camera = { yaw: -55, pitch: 9 };
const TRAIL = 9;

const tone = (k: number, far: number[], near: number[]) => `rgb(${far.map((f, i) => Math.round(f + (near[i] - f) * k)).join(',')})`;

/** Una pieza con su filo oscuro. */
function Part({ d, fill }: { d: string; fill: string }) {
  return <><path d={d} className="fig-edge" strokeWidth={EDGE} /><path d={d} fill={fill} /></>;
}

/** Un muñeco que repite una secuencia de movimientos en bucle. */
export default function Figure({ base, moves, camera = CAM, speed = 1, playing = true, onMove, view = [-1.08, -1.98, 1.9, 2.08], label, at, scene, ground, rest = 1, boxing = false, mirror = false, path = false }: Props) {
  const plan = useMemo(() => timeline(base, moves, speed, rest), [base, moves, speed, rest]);
  const frame = useMemo(() => (view === 'fit' ? fitView(plan.steps, plan.total, camera, scene) : view), [view, plan, camera, scene]);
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

  // El recorrido entero de cada golpe: de la guardia (o del golpe anterior) al impacto.
  const paths = useMemo(() => (path ? moves.map((m, i) => {
    const mark = m.mark;
    if (!mark) return null;
    const own = plan.steps.filter((s) => s.move === i);
    const t0 = own[0].t0, t1 = own[m.keys.length - 1].t1;
    return Array.from({ length: 25 }, (_, k) => project(solve(poseAt(plan.steps, plan.total, t0 + ((t1 - t0) * k) / 24 - 1e-4).pose)[mark], camera));
  }) : []), [path, moves, plan, camera]);

  // En guardia respira: sin esto parece una foto entre golpe y golpe.
  const j: Joints = solve(boxing && at === undefined ? { ...pose, drop: pose.drop + 0.009 * (1 - Math.cos((now * 7) / speed)) } : pose);
  const P = (v: V3) => project(v, camera);
  const pj = Object.fromEntries(Object.entries(j).map(([k, v]) => [k, P(v)])) as Record<keyof Joints, V3>;

  // La estela del puño o el pie que golpea: dónde estaba hace unos instantes.
  const mark = move >= 0 ? moves[move]?.mark : undefined;
  const trail: V3[] = [];
  if (mark) {
    for (let i = TRAIL; i >= 1; i--) {
      const back = poseAt(plan.steps, plan.total, Math.max(0, now - i * 0.018 * speed));
      if (back.move === move) trail.push(P(solve(back.pose)[mark]));
    }
    trail.push(pj[mark]);
  }

  // Lo que está más lejos, más apagado. Cada brazo o pierna, de un solo tono.
  const zc = pj.pelvis[2];
  const near = (...ps: V3[]) => Math.max(0, Math.min(1, 0.5 + (ps.reduce((a, p) => a + p[2], 0) / ps.length - zc) * 2.6));
  const skin = (k: number) => tone(k, [122, 122, 131], [240, 239, 234]);
  const cloth = (k: number) => tone(k, [44, 44, 52], [74, 74, 86]);
  const glove = (k: number) => tone(k, [138, 8, 4], [236, 22, 12]);

  const items: Layer[] = [];
  const put = (key: string, z: number, blobs: Blob[], fill: string) => items.push({ z, el: <Part key={key} d={chain(blobs)} fill={fill} /> });
  const mean = (a: V3, b: V3) => (a[2] + b[2]) / 2;

  // Piernas: muslo, pierna con su gemelo, bota (o pie) y la pernera del pantalón.
  (['l', 'r'] as const).forEach((s) => {
    const hip = pj[`${s}hip`], knee = pj[`${s}k`], foot = pj[`${s}f`];
    const toe = pj[`${s}t`];
    const k = near(hip, knee, foot), c = skin(k), zt = mean(hip, knee), zs = mean(knee, foot);
    put(`th${s}`, zt, [[hip, 0.086], [between(hip, knee, 0.45), 0.079], [knee, 0.056]], c);
    put(`sh${s}`, zs, [[knee, 0.056], [between(knee, foot, 0.32), 0.058], [foot, 0.034]], c);
    items.push({ z: Math.max(zt, zs) + 0.001, el: <path key={`kn${s}`} d={hull([knee, 0.057], [between(knee, hip, 0.12), 0.057])} fill={c} /> });
    put(`ft${s}`, zs + 0.012, boxing ? [[between(knee, foot, 0.62), 0.05], [foot, 0.043], [toe, 0.037]] : [[foot, 0.038], [toe, 0.033]], boxing ? cloth(k) : c);
    put(`st${s}`, zt + 0.006, [[hip, 0.097], [between(hip, knee, 0.56), 0.099]], cloth(k));
  });

  // Tronco: pecho, cintura, pantalón con su goma, y el cuello.
  const waist = waistOf(j), [lw, rw] = waist.map(P);
  const torsoZ = (pj.ls[2] + pj.rs[2] + pj.lhip[2] + pj.rhip[2]) / 4;
  const kt = Math.min(1, near(pj.neck, pj.pelvis) + 0.06), chest = skin(kt);
  const pts = (...ps: V3[]) => ps.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(' ');
  const inL = between(pj.ls, pj.neck, 0.12), inR = between(pj.rs, pj.neck, 0.12);
  // Con la espalda curva, cada lado del tronco es una línea de varios puntos.
  const [low, high] = pose.arch ?? [0, 0], back = backOf(pose);
  const bump = (k: number, c: number) => Math.exp(-(((k - c) / 0.34) ** 2));
  const side = (s: V3, w: V3) => [0.2, 0.36, 0.5, 0.64, 0.8, 1].map((k): V3 => {
    const o = low * bump(k, 0.82) + high * bump(k, 0.36), p = between(s, w, k);
    return P([p[0] + back[0] * o, p[1] + back[1] * o, p[2] + back[2] * o]);
  });
  const body = low || high
    ? pts(inL, inR, ...side(j.rs, waist[1]), ...side(j.ls, waist[0]).reverse())
    : pts(inL, inR, between(pj.rs, rw, 0.5), rw, lw, between(pj.ls, lw, 0.5));
  const belt = [between(pj.lhip, lw, 0.62), between(pj.rhip, rw, 0.62)];
  const seat = pts(belt[0], belt[1], pj.rhip, pj.lhip);
  const neckD = chain([[between(pj.ls, pj.neck, 0.45), 0.05], [between(pj.neck, pj.head, 0.1), 0.05], [between(pj.rs, pj.neck, 0.45), 0.05]]) + hull([pj.neck, 0.052], [pj.head, 0.045]);
  items.push({
    z: torsoZ,
    el: (
      <g key="torso" strokeLinejoin="round" strokeLinecap="round">
        <path d={neckD} className="fig-edge" strokeWidth={0.026} />
        <polygon points={body} className="fig-edge" strokeWidth={0.136} />
        <polygon points={seat} className="fig-edge" strokeWidth={0.176} />
        <path d={neckD} fill={chest} />
        <polygon points={body} fill={chest} stroke={chest} strokeWidth={0.11} />
        <polygon points={seat} fill={cloth(kt)} stroke={cloth(kt)} strokeWidth={0.15} />
        <line x1={belt[0][0]} y1={belt[0][1] - 0.05} x2={belt[1][0]} y2={belt[1][1] - 0.05} stroke={tone(kt, [120, 120, 128], [226, 225, 220])} strokeWidth={0.036} />
      </g>
    ),
  });

  // Cabeza: el pelo detrás y la cara hacia donde mira.
  const up = between(j.neck, j.head, 1), dir = boxing ? rotY([0, 0, 1], pose.yaw * 0.3) : faceOf(pose);
  const off = (f: number, u: number): V3 => {
    const ax: V3 = [j.head[0] - j.neck[0], j.head[1] - j.neck[1], j.head[2] - j.neck[2]];
    const L = Math.max(1e-6, Math.hypot(ax[0], ax[1], ax[2]));
    return P([up[0] + dir[0] * f + (ax[0] / L) * u, up[1] + dir[1] * f + (ax[1] / L) * u, up[2] + dir[2] * f + (ax[2] / L) * u]);
  };
  // De espaldas, el pelo tapa la cara.
  const away = P(dir)[2] < -0.45;
  const hair = hull([off(-0.022, 0.03), 0.092], [off(0.012, 0.045), 0.088]);
  // De frente no se nota; al girar la cabeza, la nariz dice hacia dónde.
  const nose = pose.look ? hull([off(0.06, 0.0), 0.03], [off(0.122, -0.012), 0.015]) : '';
  const face = nose + chain([[off(0.03, 0.012), 0.079], [off(0.042, -0.045), 0.052]]);
  items.push({
    z: Math.max(pj.head[2] + 0.01, torsoZ + 0.002),
    el: (
      <g key="head">
        <path d={hair + face} className="fig-edge" strokeWidth={0.026} />
        {away && <path d={face} fill={skin(Math.min(1, near(pj.head) + 0.1))} />}
        <path d={hair} fill={tone(kt, [40, 40, 47], [62, 62, 72])} />
        {!away && <path d={face} fill={skin(Math.min(1, near(pj.head) + 0.1))} />}
      </g>
    ),
  });

  // Brazos: hombro, codo, muñeca y el guante mirando hacia donde va el puño.
  (['l', 'r'] as const).forEach((s) => {
    const sh = pj[`${s}s`], el = pj[`${s}e`], h = pj[`${s}h`];
    const k = near(sh, el, h), c = skin(k), zu = mean(sh, el), zf = mean(el, h);
    put(`ua${s}`, zu, [[sh, 0.067], [between(sh, el, 0.45), 0.055], [el, 0.044]], c);
    put(`fa${s}`, zf, [[el, 0.044], [between(el, h, 0.3), 0.048], [h, 0.033]], c);
    items.push({ z: Math.max(zu, zf) + 0.001, el: <path key={`el${s}`} d={hull([el, 0.045], [between(el, sh, 0.15), 0.046])} fill={c} /> });
    if (!boxing) {
      // La mano sigue al antebrazo, salvo que se diga hacia dónde apunta.
      const own = s === 'l' ? pose.lw : pose.rw, w = j[`${s}h`], d = own && unit(own);
      const tip = (m: number): V3 => (d ? P([w[0] + d[0] * m, w[1] + d[1] * m, w[2] + d[2] * m]) : between(el, h, 1.12));
      if (d && s === 'r' && pose.thumb) {
        const u = unit(pose.thumb), m: V3 = [w[0] + d[0] * 0.04, w[1] + d[1] * 0.04, w[2] + d[2] * 0.04];
        put('thumb', h[2] + 0.02, [[P(m), 0.022], [P([m[0] + u[0] * 0.07 + d[0] * 0.03, m[1] + u[1] * 0.07 + d[1] * 0.03, m[2] + u[2] * 0.07 + d[2] * 0.03]), 0.016]], c);
      }
      put(`h${s}`, h[2] + 0.012, d ? [[h, 0.034], [tip(0.07), 0.041], [tip(0.15), 0.026]] : [[h, 0.04], [tip(0), 0.036]], c);
      return;
    }
    const g = glove(k), tip = between(el, h, 1.24);
    // Con el antebrazo de frente a la cámara el guante se ve redondo.
    items.push({
      z: h[2] + 0.02,
      el: (
        <g key={`g${s}`}>
          <Part d={chain([[between(el, h, 0.72), 0.046], [between(el, h, 0.92), 0.05]])} fill={tone(k, [120, 120, 128], [232, 231, 226])} />
          <Part d={chain([[h, 0.062], [tip, 0.075]])} fill={g} />
          <circle cx={between(h, tip, 0.45)[0]} cy={between(h, tip, 0.45)[1] - 0.034} r={0.026} fill={tone(k, [170, 26, 20], [255, 84, 70])} opacity={0.75} />
        </g>
      ),
    });
  });

  if (scene) items.push(...gearLayers(scene, j, pose.item, camera));
  items.sort((a, b) => a.z - b.z);

  // La sombra: bajo los pies, o a lo largo de lo que esté cerca del suelo.
  const low3 = (Object.keys(j) as (keyof Joints)[]).filter((k) => j[k][1] < 0.45).map((k) => pj[k][0]);
  const sx0 = Math.min(pj.lf[0], pj.rf[0], ...low3), sx1 = Math.max(pj.lf[0], pj.rf[0], ...low3), feet = (sx0 + sx1) / 2;
  // Con un solo golpe su recorrido está siempre; en una combinación, el del golpe de ahora.
  const way = paths[moves.length === 1 ? 0 : move] ?? null;
  return (
    <svg className="fig" viewBox={frame.join(' ')} role="img" aria-label={label}>
      {/* La cámara lo ve como en un espejo: se le da la vuelta para que su mano
          derecha sea la derecha. La guardia zurda es justo ese espejo. */}
      <g transform={mirror ? undefined : `translate(${2 * frame[0] + frame[2]} 0) scale(-1 1)`}>
        <ellipse cx={feet} cy={0.03} rx={Math.max(0.5, (sx1 - sx0) / 2 + 0.16)} ry={0.07} className="fig-floor" />
        {ground && Array.from({ length: 9 }, (_, i) => {
          const z = 2.4 - ((i * 0.6 + (now / speed) * ground) % 5.4) + 0.3, p = P([-0.34, 0, z]), q = P([0.34, 0, z]);
          return <line key={`gr${i}`} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} className="fig-tick" strokeWidth={0.02} />;
        })}
        {!way && trail.length > 1 && trail.slice(1).map((p, i) => (
          <line key={`t${i}`} x1={trail[i][0]} y1={trail[i][1]} x2={p[0]} y2={p[1]} className="fig-trail" strokeWidth={0.02 + (i / TRAIL) * 0.06} opacity={((i + 1) / trail.length) * 0.6} />
        ))}
        {items.map((x) => x.el)}
        {way && <Way pts={way} trail={trail} />}
        {move >= 0 && moves[move]?.shield && (() => {
          const g = between(pj.lh, pj.rh, 0.5), x = Math.min(pj.lh[0], pj.rh[0]) - 0.15;
          return <path d={`M${x + 0.05} ${g[1] - 0.24}Q${x - 0.09} ${g[1]} ${x + 0.05} ${g[1] + 0.24}`} className="fig-shield" strokeWidth={0.035} />;
        })()}
      </g>
    </svg>
  );
}

/** El recorrido: puntos hasta el impacto, con flecha, y encima lo ya hecho. */
function Way({ pts, trail }: { pts: V3[]; trail: V3[] }) {
  // La flecha mira hacia donde llega el golpe: se compara con 20 cm antes, no
  // con el instante anterior, que está casi en el mismo sitio.
  const end = pts[pts.length - 1];
  const prev = [...pts].reverse().find((p) => Math.hypot(p[0] - end[0], p[1] - end[1]) > 0.2) ?? pts[0];
  const dx = end[0] - prev[0], dy = end[1] - prev[1], L = Math.max(1e-6, Math.hypot(dx, dy));
  const u = [dx / L, dy / L], tip = [end[0] + u[0] * 0.17, end[1] + u[1] * 0.17], b = [end[0] + u[0] * 0.08, end[1] + u[1] * 0.08];
  const d = `M${pts.map((p) => `${p[0].toFixed(3)} ${p[1].toFixed(3)}`).join('L')}`;
  return (
    <g>
      <path d={d} className="fig-way" strokeWidth={0.02} />
      <path d={`M${tip[0]} ${tip[1]}L${b[0] - u[1] * 0.05} ${b[1] + u[0] * 0.05}L${b[0] + u[1] * 0.05} ${b[1] - u[0] * 0.05}Z`} className="fig-tip" />
      {trail.length > 1 && <path d={`M${trail.map((p) => `${p[0].toFixed(3)} ${p[1].toFixed(3)}`).join('L')}`} className="fig-done" strokeWidth={0.05} />}
    </g>
  );
}
