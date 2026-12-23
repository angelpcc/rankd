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
   * 'world' = un punto fijo (la barra de dominadas, el suelo); 'torso' = pegadas
   * al tronco, que se inclina y gira con ellas: [a su derecha, hacia la cabeza,
   * delante], desde el cuello. De una postura a otra van en arco, no en recta.
   */
  hands?: 'guard' | 'neck' | 'world' | 'torso';
  /**
   * 'angle' = `lf` y `rf` no son un sitio sino ángulos: [muslo, giro hacia su
   * derecha, rodilla doblada]. Muslo: 0 = abajo, 90 = al frente, 180 = arriba,
   * −90 = atrás. 'angle-l' y 'angle-r', solo esa pierna.
   */
  legs?: 'angle' | 'angle-l' | 'angle-r';
  /**
   * Lo mismo con los brazos, contado desde el tronco (pide `hands: 'torso'`): `lh` y `rh` son
   * [hacia delante, hacia fuera, codo doblado] y `le` y `re`, hacia dónde cierra el codo. Así el
   * codo se queda clavado y solo gira, que es como se hace un curl o una extensión.
   */
  arms?: 'angle' | 'angle-l' | 'angle-r';
  /** 'body' = hombros y cadera giran alrededor de la espalda: tumbado o de lado. */
  axis?: 'body';
  /** Cuello, en grados: [barbilla hacia el pecho, oreja hacia el hombro derecho]. */
  nod?: [number, number];
  /** Gira la cara, en grados. + = hacia su derecha. */
  look?: number;
  /** Mete la cabeza hacia atrás, en metros (la papada). */
  chin?: number;
  /** Sube los hombros hacia las orejas, en metros. */
  shrug?: number;
  /** Curva la espalda, en metros: [zona lumbar, zona alta]. + = redondea. */
  arch?: [number, number];
  /** Tobillos, en grados: + = punta arriba; − = de puntillas. */
  toes?: [number, number];
  /** Hacia dónde apunta cada pie, dicho a mano (tumbado, colgado, de rodillas). */
  lt?: V3; rt?: V3;
  /** Hacia dónde apunta cada mano. Sin decirlo, sigue al antebrazo. */
  lw?: V3; rw?: V3;
  /** Hacia dónde queda cada pulgar: distingue palma arriba de palma abajo. */
  lthumb?: V3; rthumb?: V3;
  /** Con guantes: cuánto gira cada puño hacia fuera, en grados. 90 = la palma mira hacia ti, como en un uppercut. */
  roll?: [number, number];
  /** El balón, la cabeza del mazo o el borde del neumático, cuando no va en las manos. */
  item?: V3;
}

export interface Joints {
  pelvis: V3; neck: V3; head: V3;
  ls: V3; rs: V3; le: V3; re: V3; lh: V3; rh: V3;
  lhip: V3; rhip: V3; lk: V3; rk: V3; lf: V3; rf: V3;
  /** La punta de cada pie. */
  lt: V3; rt: V3;
}

const D = Math.PI / 180;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => mul(a, 1 / Math.max(1e-6, len(a)));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

export const rotY = (v: V3, deg: number): V3 => {
  const c = Math.cos(deg * D), s = Math.sin(deg * D);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
};

/** Medidas del muñeco (≈ 1,75 m). */
const BODY = { hip: 0.95, spine: 0.5, neckToHead: 0.19, shoulder: 0.19, hang: -0.03, hipW: 0.11, upperArm: 0.29, forearm: 0.28, thigh: 0.46, shin: 0.45 };

/** Dos huesos de largo fijo que van de `a` hacia `t`; el del medio mira a `pole`. Devuelve el del medio, la punta y hacia dónde dobla. */
function ik(a: V3, t: V3, l1: number, l2: number, pole: V3): [V3, V3, V3] {
  const v = sub(t, a);
  const raw = len(v);
  const dir: V3 = raw > 1e-6 ? mul(v, 1 / raw) : [0, -1, 0];
  const d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4);
  const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
  let n = sub(pole, mul(dir, dot(pole, dir)));
  const nl = len(n);
  n = nl > 1e-6 ? mul(n, 1 / nl) : [0, 0, 1];
  return [add(a, add(mul(dir, l1 * cos), mul(n, l1 * sin))), add(a, mul(dir, d)), n];
}

const spineDir = ([f, s]: [number, number]): V3 => {
  const v: V3 = [Math.sin(s * D), Math.cos(f * D) * Math.cos(s * D), Math.sin(f * D)];
  return mul(v, 1 / len(v));
};

/** Dónde queda el cuello en la guardia: las manos se colocan respecto a él. */
const NECK0: V3 = add([0, BODY.hip - 0.04, 0], mul(spineDir([6, 0]), BODY.spine));

/** Los ejes del tronco: hacia la cabeza, hacia su derecha y hacia delante. */
interface Axes { up: V3; right: V3; fwd: V3 }
function axesOf(p: Pose): Axes {
  const cf = Math.cos(p.lean[0] * D), sf = Math.sin(p.lean[0] * D);
  if (p.axis !== 'body' && p.hands !== 'torso') return { up: spineDir(p.lean), right: [1, 0, 0], fwd: [0, -sf, cf] };
  const cs = Math.cos(p.lean[1] * D), ss = Math.sin(p.lean[1] * D);
  return { up: [ss, cs * cf, cs * sf], right: [cs, -ss * cf, -ss * sf], fwd: [0, -sf, cf] };
}
const along = ({ up, right, fwd }: Axes, v: V3): V3 => add(add(mul(right, v[0]), mul(up, v[1])), mul(fwd, v[2]));

/** Hacia dónde mira la cara. */
export function faceOf(p: Pose): V3 {
  const { up, right, fwd } = axesOf(p);
  const nf = (p.nod?.[0] ?? 0) * D, ns = (p.nod?.[1] ?? 0) * D, l = ((p.look ?? 0) + p.yaw * 0.3) * D;
  const front = sub(mul(fwd, Math.cos(nf)), mul(up, Math.sin(nf)));
  return add(mul(front, Math.cos(l)), mul(sub(mul(right, Math.cos(ns)), mul(up, Math.sin(ns))), Math.sin(l)));
}

/** Hacia dónde sale la espalda: para curvarla. */
export const backOf = (p: Pose): V3 => mul(axesOf(p).fwd, -1);

/** Hacia dónde dobla cada codo y cada rodilla: dice cómo está girado el hueso. */
export interface Bends { le: V3; re: V3; lk: V3; rk: V3 }

/** Cuánto se recoge el hombro, en metros, con el brazo en cruz. */
const TUCK = 0.026;

export const solve = (p: Pose): Joints => skeleton(p).joints;

export function skeleton(p: Pose): { joints: Joints; bends: Bends } {
  const pelvis = add([0, BODY.hip - p.drop, 0], p.root ?? [0, 0, 0]);
  const ax = axesOf(p), sp = ax.up;
  const neck = add(pelvis, mul(sp, BODY.spine));
  const nf = (p.nod?.[0] ?? 0) * D, ns = (p.nod?.[1] ?? 0) * D;
  const headDir = along(ax, [Math.sin(ns), Math.cos(nf) * Math.cos(ns), Math.sin(nf) * Math.cos(ns)]);
  const head = add(add(neck, mul(headDir, BODY.neckToHead)), mul(ax.fwd, -(p.chin ?? 0)));
  // Los hombros cuelgan un poco por debajo del cuello y giran con el tronco.
  const torso = p.hands === 'torso', turned = torso || p.axis === 'body';
  const turn = (v: V3, deg: number, body = turned) => (body ? along(ax, rotY(v, deg)) : rotY(v, deg));
  const hang = BODY.hang + (p.shrug ?? 0);
  const ls0 = add(neck, turn([-BODY.shoulder, hang, 0], p.yaw));
  const rs0 = add(neck, turn([BODY.shoulder, hang, 0], p.yaw));
  const lhip = add(pelvis, turn([-BODY.hipW, 0, 0], p.hip, p.axis === 'body'));
  const rhip = add(pelvis, turn([BODY.hipW, 0, 0], p.hip, p.axis === 'body'));
  // Las manos van con la cabeza: al esquivar, la guardia se mueve con ella.
  const shift = p.hands === 'world' ? [0, 0, 0] as V3 : p.hands === 'neck' || torso ? neck : sub(neck, NECK0);
  const own = (v: V3) => (torso ? turn(v, p.yaw) : v);
  // Al estirarse, el hombro acompaña a la mano; pero hacia un lado no: se saldría del tronco.
  const line = unit(sub(rs0, ls0));
  const reach = (s: V3, h: V3): V3 => {
    const d = sub(h, s), l = Math.max(1e-6, len(d)), k = Math.max(0, Math.min(1, (l / (BODY.upperArm + BODY.forearm) - 0.8) / 0.2)), side = Math.abs(dot(d, line)) / l;
    return add(s, mul(d, (0.055 * k * k * (3 - 2 * k) * Math.max(0.1, 0.55 + 0.45 * (dot(d, sp) / l)) * (1 - side)) / l));
  };
  // Con el codo abierto hacia fuera, el hombro se recoge hacia el cuello, y no se despega.
  const tuck = (s: V3, e: V3, k: 1 | -1): V3 => { const out = Math.max(0, (dot(sub(e, s), line) * k) / BODY.upperArm); return add(s, mul(line, -k * TUCK * out * out)); };
  const arm = (s0: V3, h: V3, elbow: V3, k: 1 | -1): [V3, V3, V3, V3] => {
    if (p.arms !== 'angle' && p.arms !== (k > 0 ? 'angle-r' : 'angle-l')) { const goal = add(own(h), shift), s1 = reach(s0, goal), s = tuck(s1, ik(s1, goal, BODY.upperArm, BODY.forearm, own(elbow))[0], k); return [s, ...ik(s, goal, BODY.upperArm, BODY.forearm, own(elbow))]; }
    const f = h[0] * D, o = h[1] * D, b = h[2] * D, d = own([k * Math.sin(o), -Math.cos(o) * Math.cos(f), Math.cos(o) * Math.sin(f)]);
    const to = own(elbow), u = unit(sub(to, mul(d, dot(to, d)))), s1 = reach(s0, add(s0, mul(d, 0.93 * (BODY.upperArm + BODY.forearm)))), s = tuck(s1, add(s1, mul(d, BODY.upperArm)), k), e = add(s, mul(d, BODY.upperArm));
    return [s, e, add(e, add(mul(d, BODY.forearm * Math.cos(b)), mul(u, BODY.forearm * Math.sin(b)))), mul(u, -1)];
  };
  const [ls, le, lh, nle] = arm(ls0, p.lh, p.le, -1), [rs, re, rh, nre] = arm(rs0, p.rh, p.re, 1);
  const leg = (hip: V3, f: V3, knee: V3, side: 'l' | 'r'): [V3, V3, V3] => {
    if (p.legs !== 'angle' && p.legs !== `angle-${side}`) return ik(hip, f, BODY.thigh, BODY.shin, knee);
    const dir = (deg: number) => rotY([0, -Math.cos(deg * D), Math.sin(deg * D)], f[1]);
    const k = add(hip, mul(dir(f[0]), BODY.thigh));
    return [k, add(k, mul(dir(f[0] - f[2]), BODY.shin)), dir(f[0] - f[2] / 2 + 90)];
  };
  const [lk, lf, nlk] = leg(lhip, p.lf, p.lk, 'l'), [rk, rf, nrk] = leg(rhip, p.rf, p.rk, 'r');
  const lt = toeOf(lf, lk, nlk, -(p.feet?.[0] ?? 0), p.toes?.[0], p.lt), rt = toeOf(rf, rk, nrk, p.feet?.[1] ?? 0, p.toes?.[1], p.rt);
  return { joints: { pelvis, neck, head, ls, rs, le, re, lh, rh, lhip, rhip, lk, rk, lf, rf, lt, rt }, bends: { le: nle, re: nre, lk: nlk, rk: nrk } };
}

/** La punta del pie: plana en el suelo; al levantarlo, sigue a la espinilla.
 *  Con `pitch` se dice a mano: 0 = plano, + = punta arriba, − = de puntillas. */
function toeOf(ankle: V3, knee: V3, front: V3, outDeg: number, pitch?: number, dir?: V3): V3 {
  if (dir) return add(ankle, mul(unit(dir), 0.135));
  if (pitch !== undefined) return add(ankle, rotY([0, 0.139 * Math.sin((pitch - 21) * D), 0.139 * Math.cos((pitch - 21) * D)], outDeg));
  const lift = Math.max(0, Math.min(1, (ankle[1] - 0.12) / 0.25));
  const flat = rotY([0, -0.05, 0.13], outDeg);
  const shin = unit(sub(ankle, knee)), fwd = unit(sub(front, mul(shin, dot(front, shin))));
  const pointed = mul(unit(add(shin, mul(fwd, 0.7))), 0.135);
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

/** Suma varias posturas, cada una con su peso (los pesos suman 1). */
function blend(ps: Pose[], w: number[]): Pose {
  const num = (f: (p: Pose) => number) => ps.reduce((t, p, i) => t + f(p) * w[i], 0);
  const pair = (f: (p: Pose) => [number, number]): [number, number] => [num((p) => f(p)[0]), num((p) => f(p)[1])];
  const v3 = (f: (p: Pose) => V3): V3 => [num((p) => f(p)[0]), num((p) => f(p)[1]), num((p) => f(p)[2])];
  // Lo que solo dice alguna de las posturas se queda igual en las demás.
  const some = <T,>(f: (p: Pose) => T | undefined, go: (g: (p: Pose) => T) => T): T | undefined => {
    const known = ps.map(f).find((x) => x !== undefined);
    return known === undefined ? undefined : go((p) => f(p) ?? known);
  };
  const last = ps[ps.length > 2 ? 2 : ps.length - 1];
  // Con la mano pegada al tronco, el brazo gira desde el hombro: se mezclan por
  // separado hacia dónde apunta y cuánto se estira.
  const arm = (f: (p: Pose) => V3, sx: number): V3 => {
    if (last.hands !== 'torso' || last.arms === 'angle' || last.arms === (sx > 0 ? 'angle-r' : 'angle-l')) return v3(f);
    const from: V3 = [sx * BODY.shoulder, BODY.hang, 0], d = (p: Pose) => sub(f(p), from);
    const way = ps.reduce<V3>((t, p, i) => add(t, mul(unit(d(p)), w[i])), [0, 0, 0]);
    return add(from, mul(unit(way), num((p) => len(d(p)))));
  };
  return {
    yaw: num((p) => p.yaw), hip: num((p) => p.hip), drop: num((p) => p.drop), lean: pair((p) => p.lean),
    lh: arm((p) => p.lh, -1), rh: arm((p) => p.rh, 1), le: v3((p) => p.le), re: v3((p) => p.re),
    lf: v3((p) => p.lf), rf: v3((p) => p.rf), lk: v3((p) => p.lk), rk: v3((p) => p.rk),
    root: v3((p) => p.root ?? [0, 0, 0]), feet: pair((p) => p.feet ?? [0, 0]),
    nod: pair((p) => p.nod ?? [0, 0]), look: num((p) => p.look ?? 0), chin: num((p) => p.chin ?? 0),
    shrug: num((p) => p.shrug ?? 0), arch: pair((p) => p.arch ?? [0, 0]), roll: pair((p) => p.roll ?? [0, 0]),
    toes: some((p) => p.toes, pair), lt: some((p) => p.lt, v3), rt: some((p) => p.rt, v3), lw: some((p) => p.lw, v3), rw: some((p) => p.rw, v3), item: some((p) => p.item, v3),
    lthumb: some((p) => p.lthumb, v3), rthumb: some((p) => p.rthumb, v3), hands: last.hands, axis: last.axis, legs: last.legs, arms: last.arms,
  };
}

export const mix = (a: Pose, b: Pose, k: number): Pose => blend([a, b], [1 - k, k]);

/** Un movimiento: una o varias posturas seguidas, cada una con su tiempo. */
export interface Move {
  /** Clave del texto que lo nombra (se pinta bajo el muñeco). */
  id: string;
  keys: Partial<Pose>[];
  /** Segundos por postura, a velocidad normal. */
  dur: number;
  /** Segundos de cada postura, si no todas duran lo mismo. */
  times?: number[];
  /** Pasa por las posturas sin pararse en cada una (una cargada, un lanzamiento). */
  flow?: boolean;
  /** Enlaza con el movimiento de antes sin pararse, y con el de después igual. */
  chain?: boolean;
  /** Da vueltas sin parar y sin volver a la postura de partida (caminar, círculos). */
  loop?: boolean;
  /** Al acabar corta y empieza de nuevo, sin deshacer el camino. */
  cut?: boolean;
  /** Segundos quieto en la última postura. */
  hold?: number;
  /** Segundos que tarda en volver a la postura de partida. */
  back?: number;
  /** Qué parte hace el recorrido: el puño, el pie o la rodilla que golpea, o la cabeza al esquivar. */
  mark?: 'lh' | 'rh' | 'lf' | 'rf' | 'le' | 'rk' | 'head';
  /** Qué postura es el impacto, si después recoge (una patada, un rodillazo). Sin decirlo, la última. */
  hit?: number;
  /** Defensa: dibuja un escudo delante de los guantes. */
  shield?: boolean;
}

/** Un tramo. Con `before` y `after` (postura y segundos) pasa de largo por esa punta. */
export interface Step { from: Pose; to: Pose; t0: number; t1: number; move: number; flow?: boolean; before?: [Pose, number]; after?: [Pose, number] }

/** La secuencia entera en tramos, empezando y acabando en `base`. */
export function timeline(base: Pose, moves: Move[], speed = 1, rest = 1): { steps: Step[]; total: number } {
  const steps: Step[] = [];
  let t = 0;
  let cur = base;
  const push = (to: Pose, dur: number, move: number, more: Partial<Step> = {}) => { steps.push({ from: cur, to, t0: t, t1: t + dur, move, ...more }); t += dur; cur = to; };
  const secs = (m: Move, i: number) => (m.times?.[i] ?? m.dur) * speed;

  const round = moves.length === 1 && moves[0].loop ? moves[0] : null;
  if (round) {
    const ps = round.keys.map((k) => ({ ...base, ...k })), n = ps.length, at = (i: number) => (i + n) % n;
    cur = ps[n - 1];
    ps.forEach((p, i) => push(p, secs(round, i), 0, { flow: true, before: [ps[at(i - 2)], secs(round, at(i - 1))], after: [ps[at(i + 1)], secs(round, at(i + 1))] }));
    return { steps, total: t };
  }

  push(base, 0.5 * speed, -1);
  moves.forEach((m, i) => {
    const ps = [cur, ...m.keys.map((k) => ({ ...base, ...k }))], prev = moves[i - 1], then = moves[i + 1];
    // Por la punta que enlaza con otro golpe, la velocidad también se conserva.
    const came = m.chain && prev?.chain && steps.length > 1 ? steps[steps.length - 1] : undefined, goes = m.chain && !m.hold && then?.chain ? then : undefined;
    m.keys.forEach((_, k) => push(ps[k + 1], secs(m, k), i, m.flow ? {
      flow: true,
      before: k > 0 ? [ps[k - 1], secs(m, k - 1)] : came && [came.from, came.t1 - came.t0],
      after: k + 2 < ps.length ? [ps[k + 2], secs(m, k + 1)] : goes && [{ ...base, ...goes.keys[0] }, secs(goes, 0)],
    } : {}));
    if (m.hold) push(cur, m.hold * speed, i);
  });
  const last = moves[moves.length - 1];
  if (last?.cut) return { steps, total: t };
  push(base, (last?.back ?? 0.35) * speed, -1);
  push(base, rest * speed, -1);
  return { steps, total: t };
}

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/** Dentro de un tramo que no se para: una curva que entra y sale con la velocidad de los vecinos. */
function glide(s: Step, k: number): Pose {
  const d = s.t1 - s.t0, k2 = k * k, k3 = k2 * k;
  const h00 = 2 * k3 - 3 * k2 + 1, h10 = k3 - 2 * k2 + k, h01 = -2 * k3 + 3 * k2, h11 = k3 - k2;
  const m1 = s.before ? (h10 * d) / (s.before[1] + d) : 0, m2 = s.after ? (h11 * d) / (s.after[1] + d) : 0;
  return blend([s.before?.[0] ?? s.from, s.from, s.to, s.after?.[0] ?? s.to], [-m1, h00 - m2, h01 + m1, m2]);
}

export function poseAt(steps: Step[], total: number, time: number): { pose: Pose; move: number } {
  const t = total > 0 ? time % total : 0;
  const s = steps.find((x) => t < x.t1) ?? steps[steps.length - 1];
  const k = s.t1 > s.t0 ? Math.min(1, (t - s.t0) / (s.t1 - s.t0)) : 1;
  return { pose: s.flow ? glide(s, k) : mix(s.from, s.to, ease(k)), move: s.move };
}
