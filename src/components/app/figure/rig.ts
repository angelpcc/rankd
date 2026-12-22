// El muñeco: un esqueleto en 3D muy simple que se dibuja en 2D.
//
// Cada postura dice dónde van las manos, los pies, cuánto gira el tronco y la
// cadera y cuánto se agacha. Los codos y las rodillas no se dicen: se calculan
// (cinemática inversa de dos huesos), así los brazos nunca se estiran ni
// encogen al pasar de una postura a otra. Luego se mira desde una cámara en
// tres cuartos, que es como mejor se entiende un golpe.
//
// Coordenadas en metros: x = a la derecha del muñeco, y = arriba, z = hacia
// delante (hacia el rival). Guardia ortodoxa: pie y mano izquierdos delante.

export type V3 = [number, number, number];

export interface Pose {
  /** Giro de los hombros, en grados. + = el hombro izquierdo va adelante. */
  yaw: number;
  /** Giro de la cadera, en grados. */
  hip: number;
  /** Cuánto baja la cadera, en metros. */
  drop: number;
  /** Inclinación del tronco en grados: [hacia delante, hacia su derecha]. */
  lean: [number, number];
  /** Dónde va cada mano, con el cuello en su sitio de guardia. */
  lh: V3; rh: V3;
  /** Hacia dónde apunta cada codo (una pista, no un punto). */
  le: V3; re: V3;
  /** Dónde va cada pie (el tobillo). */
  lf: V3; rf: V3;
  /** Hacia dónde apunta cada rodilla. */
  lk: V3; rk: V3;
  /** Desplaza todo el cuerpo (cadera), para ejercicios en el suelo. */
  root?: V3;
  /** Hacia dónde apunta cada pie apoyado, en grados (+ = hacia fuera). */
  feet?: [number, number];
  /**
   * Cómo se leen las manos: 'guard' (por defecto) = respecto al cuello de la
   * guardia; 'neck' = respecto al cuello de ahora (una barra en la espalda);
   * 'world' = un punto fijo (la barra de dominadas, el suelo).
   */
  hands?: 'guard' | 'neck' | 'world';
}

export interface Joints {
  pelvis: V3; neck: V3; head: V3;
  ls: V3; rs: V3; le: V3; re: V3; lh: V3; rh: V3;
  lhip: V3; rhip: V3; lk: V3; rk: V3; lf: V3; rf: V3;
}

const D = Math.PI / 180;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

export const rotY = (v: V3, deg: number): V3 => {
  const c = Math.cos(deg * D), s = Math.sin(deg * D);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
};

/** Medidas del muñeco (≈ 1,75 m). */
const BODY = { hip: 0.95, spine: 0.5, neckToHead: 0.2, shoulder: 0.19, hipW: 0.11, upperArm: 0.29, forearm: 0.28, thigh: 0.46, shin: 0.45 };

/** Dos huesos de largo fijo que van de `a` hacia `t`; el del medio mira a `pole`. */
function ik(a: V3, t: V3, l1: number, l2: number, pole: V3): [V3, V3] {
  const v = sub(t, a);
  const raw = len(v);
  const dir: V3 = raw > 1e-6 ? mul(v, 1 / raw) : [0, -1, 0];
  const d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4);
  const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
  let n = sub(pole, mul(dir, dot(pole, dir)));
  const nl = len(n);
  n = nl > 1e-6 ? mul(n, 1 / nl) : [0, 0, 1];
  return [add(a, add(mul(dir, l1 * cos), mul(n, l1 * sin))), add(a, mul(dir, d))];
}

const spineDir = ([f, s]: [number, number]): V3 => {
  const v: V3 = [Math.sin(s * D), Math.cos(f * D) * Math.cos(s * D), Math.sin(f * D)];
  return mul(v, 1 / len(v));
};

/** Dónde queda el cuello en la guardia: las manos se colocan respecto a él. */
const NECK0: V3 = add([0, BODY.hip - 0.04, 0], mul(spineDir([6, 0]), BODY.spine));

export function solve(p: Pose): Joints {
  const pelvis = add([0, BODY.hip - p.drop, 0], p.root ?? [0, 0, 0]);
  const sp = spineDir(p.lean);
  const neck = add(pelvis, mul(sp, BODY.spine));
  const head = add(neck, mul(sp, BODY.neckToHead));
  // Los hombros cuelgan un poco por debajo del cuello y giran con el tronco.
  const ls = add(neck, rotY([-BODY.shoulder, -0.05, 0], p.yaw));
  const rs = add(neck, rotY([BODY.shoulder, -0.05, 0], p.yaw));
  const lhip = add(pelvis, rotY([-BODY.hipW, 0, 0], p.hip));
  const rhip = add(pelvis, rotY([BODY.hipW, 0, 0], p.hip));
  // Las manos van con la cabeza: al esquivar, la guardia se mueve con ella.
  const shift = p.hands === 'world' ? [0, 0, 0] as V3 : p.hands === 'neck' ? neck : sub(neck, NECK0);
  const [le, lh] = ik(ls, add(p.lh, shift), BODY.upperArm, BODY.forearm, p.le);
  const [re, rh] = ik(rs, add(p.rh, shift), BODY.upperArm, BODY.forearm, p.re);
  const [lk, lf] = ik(lhip, p.lf, BODY.thigh, BODY.shin, p.lk);
  const [rk, rf] = ik(rhip, p.rf, BODY.thigh, BODY.shin, p.rk);
  return { pelvis, neck, head, ls, rs, le, re, lh, rh, lhip, rhip, lk, rk, lf, rf };
}

/** La punta del pie: plana en el suelo; al levantarlo, sigue a la espinilla. */
export function toeOf(ankle: V3, knee: V3, outDeg: number): V3 {
  const lift = Math.max(0, Math.min(1, (ankle[1] - 0.12) / 0.25));
  const flat = rotY([0, -0.05, 0.13], outDeg);
  const shin = sub(ankle, knee);
  const pointed = mul(shin, 0.13 / Math.max(1e-6, len(shin)));
  return add(ankle, lerp3(flat, pointed, lift));
}

/** La cintura, un poco más estrecha que la cadera: el tronco no es una caja. */
export function waistOf(j: Joints): [V3, V3] {
  const up = sub(j.neck, j.pelvis);
  const k = 0.16 / Math.max(1e-6, len(up));
  return [add(lerp3(j.lhip, j.pelvis, 0.12), mul(up, k)), add(lerp3(j.rhip, j.pelvis, 0.12), mul(up, k))];
}

export interface Camera { yaw: number; pitch: number }

/** A la pantalla: [x, y hacia abajo, profundidad (más = más cerca)]. */
export function project(v: V3, cam: Camera): V3 {
  const r = cam.yaw * D, c = Math.cos(r), s = Math.sin(r);
  const x = v[0] * c + v[2] * s;
  const z = -v[0] * s + v[2] * c;
  const pr = cam.pitch * D;
  return [x, -(v[1] * Math.cos(pr) - z * Math.sin(pr)), z * Math.cos(pr) + v[1] * Math.sin(pr)];
}

// ── Mezclar posturas ──

export function mix(a: Pose, b: Pose, k: number): Pose {
  return {
    yaw: lerp(a.yaw, b.yaw, k), hip: lerp(a.hip, b.hip, k), drop: lerp(a.drop, b.drop, k),
    lean: [lerp(a.lean[0], b.lean[0], k), lerp(a.lean[1], b.lean[1], k)],
    lh: lerp3(a.lh, b.lh, k), rh: lerp3(a.rh, b.rh, k), le: lerp3(a.le, b.le, k), re: lerp3(a.re, b.re, k),
    lf: lerp3(a.lf, b.lf, k), rf: lerp3(a.rf, b.rf, k), lk: lerp3(a.lk, b.lk, k), rk: lerp3(a.rk, b.rk, k),
    root: lerp3(a.root ?? [0, 0, 0], b.root ?? [0, 0, 0], k),
    feet: [lerp(a.feet?.[0] ?? 0, b.feet?.[0] ?? 0, k), lerp(a.feet?.[1] ?? 0, b.feet?.[1] ?? 0, k)],
    hands: b.hands ?? a.hands,
  };
}

/** Un movimiento: una o varias posturas seguidas, cada una con su tiempo. */
export interface Move {
  /** Clave del texto que lo nombra (se pinta bajo el muñeco). */
  id: string;
  keys: Partial<Pose>[];
  /** Segundos por postura, a velocidad normal. */
  dur: number;
  /** Segundos quieto en la última postura. */
  hold?: number;
  /** Qué parte hace el recorrido: el puño, el pie o la rodilla que golpea, o la cabeza al esquivar. */
  mark?: 'lh' | 'rh' | 'lf' | 'rf' | 'le' | 'rk' | 'head';
  /** Defensa: dibuja un escudo delante de los guantes. */
  shield?: boolean;
}

export interface Step { from: Pose; to: Pose; t0: number; t1: number; move: number }

/** La secuencia entera en tramos, empezando y acabando en `base`. */
export function timeline(base: Pose, moves: Move[], speed = 1, rest = 1): { steps: Step[]; total: number } {
  const steps: Step[] = [];
  let t = 0;
  let cur = base;
  const push = (to: Pose, dur: number, move: number) => { steps.push({ from: cur, to, t0: t, t1: t + dur, move }); t += dur; cur = to; };
  push(base, 0.5 * speed, -1);
  moves.forEach((m, i) => {
    m.keys.forEach((k) => push({ ...base, ...k }, m.dur * speed, i));
    if (m.hold) push(cur, m.hold * speed, i);
  });
  push(base, 0.35 * speed, -1);
  push(base, rest * speed, -1);
  return { steps, total: t };
}

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export function poseAt(steps: Step[], total: number, time: number): { pose: Pose; move: number } {
  const t = total > 0 ? time % total : 0;
  const s = steps.find((x) => t < x.t1) ?? steps[steps.length - 1];
  const k = s.t1 > s.t0 ? Math.min(1, (t - s.t0) / (s.t1 - s.t0)) : 1;
  return { pose: mix(s.from, s.to, ease(k)), move: s.move };
}
