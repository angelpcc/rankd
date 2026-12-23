// Viste el esqueleto: coloca cada parte del cuerpo en la postura, la mira desde
// la cámara, la ilumina y la convierte en trazos de SVG, de lo más lejano a lo
// más cercano.
import { cross, faceOf, skeleton, unit, type Camera, type Joints, type Pose, type V3 } from '../rig';
import type { Thing } from '../things';
import { LEN, shape, type MuscleId, type Shape } from './anatomy';
import { gearPieces, handleOf } from './gear';
import type { Part } from './surface';
import { edge, rough, shade, shadeZone, strokes, zoneOf, type Hole, type Placed, type Ramp, type Rows, type Zone } from './trace';

/** Un trazo: relleno o línea. `c` es el color, `w` el grosor de la línea. */
export interface Trace { d: string; c: string; w?: number; o?: number; /** Punta recta, no redonda. */ flat?: boolean; dash?: string }
export interface Piece { key: string; z: number; traces: Trace[] }

/** Músculos que trabajan: 2 = los principales, 1 = los que ayudan. Con '-l' o '-r', solo los de ese lado. */
export type Work = Partial<Record<MuscleId | `${MuscleId}-l` | `${MuscleId}-r`, 1 | 2>>;

/** Qué llevan las manos: abiertas, cerradas agarrando algo, o con guantes. */
export type Hands = 'open' | 'fist' | 'glove';
export interface SkinOptions {
  work?: Work;
  /** En un cambio de golpe: los músculos que se apagan, y cuánto se han encendido ya los nuevos (0 a 1). */
  was?: Work; glow?: number;
  /** Dibujo sencillo, para una miniatura. */
  lite?: boolean;
  /** Menos tonos y sin fibras: para un móvil que va justo. */
  soft?: boolean;
  /** En una animación: lo dibujado en el fotograma anterior. */
  memo?: Memo;
  hands?: Hands; /** El pulgar hacia fuera: agarre por debajo (curl). */ under?: boolean; hair?: boolean; /** Lo que hay alrededor y en las manos. */ scene?: Thing[];
}

// Del tono más oscuro (la sombra del borde) al más claro (donde da la luz).
const AT = [0, 0.3, 0.45, 0.6, 0.76, 0.93];
const SKIN: Ramp = { at: AT, c: ['#54555e', '#7c7e88', '#9fa1aa', '#babcc3', '#d2d3d8', '#e9e9ec'] };
const RED: Ramp = { at: AT, c: ['#5c0c08', '#8d140d', '#b81d14', '#d92d20', '#ee4c3a', '#fb7966'] };
const SOFT: Ramp = { at: AT, c: ['#712c27', '#a1463d', '#c5645a', '#da8479', '#e8a298', '#f3c3bb'] };
const CLOTH: Ramp = { at: [0, 0.36, 0.56, 0.8], c: ['#16161b', '#25252c', '#383841', '#4d4d59'] };
const BAND: Ramp = { at: [0, 0.36, 0.56, 0.8], c: ['#24242b', '#3a3a43', '#51515b', '#686873'] };
const FADE: Ramp = { at: [0, 0.36, 0.6, 0.84], c: ['#45464f', '#65666f', '#84858f', '#9b9ca5'] };
// Un músculo que trabaja debajo del pantalón: se ve a través de la tela.
const RED_IN: Ramp = { at: AT, c: ['#2a0e11', '#5c1512', '#931f18', '#bb2c21', '#d24434', '#de6251'] };
const SOFT_IN: Ramp = { at: AT, c: ['#2c1c20', '#583335', '#82504d', '#a06862', '#b67d76', '#c4918a'] };
const WHITE: Ramp = { at: [0, 0.4, 0.68], c: ['#8b8c95', '#c9cacf', '#f4f4f5'] };

/** La misma escala con menos tonos: el primero, el último y alguno en medio. */
const thin = ({ c, at }: Ramp): Ramp => { const keep = c.map((_, i) => i).filter((i) => i !== 1 && i !== 4); return c.length < 6 ? { c, at } : { c: keep.map((i) => c[i]), at: keep.map((i) => at[i]) }; };
const LITE = new Map([SKIN, RED, SOFT, RED_IN, SOFT_IN].map((r) => [r, thin(r)] as const));

const D = Math.PI / 180;
/** El pantalón: hasta dónde sube en la cintura y hasta dónde baja por el muslo. */
const WAIST = 0.055, HEM = 0.13;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp = (a: V3, b: V3, k: number): V3 => add(mul(a, 1 - k), mul(b, k));
/** Lo que queda de `v` al quitarle la parte que va con `axis`. */
const flat = (v: V3, axis: V3): V3 => unit(sub(v, mul(axis, dot(v, axis))));
const step = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Gira `v` alrededor de `axis` (unitario). */
const spin = (v: V3, axis: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a), k = dot(v, axis) * (1 - c), x = cross(axis, v); return [v[0] * c + x[0] * s + axis[0] * k, v[1] * c + x[1] * s + axis[1] * k, v[2] * c + x[2] * s + axis[2] * k]; };
/** El ángulo de `a` a `b` alrededor de `axis`. */
const angle = (a: V3, b: V3, axis: V3) => Math.atan2(dot(cross(a, b), axis), dot(a, b));
/** Lleva `v` con el giro más corto que pone `from` donde está `to`. */
function swing(v: V3, from: V3, to: V3): V3 {
  const x = cross(from, to), s = Math.hypot(...x), c = dot(from, to);
  return s < 1e-6 ? v : spin(v, mul(x, 1 / s), Math.atan2(s, c));
}

/** Dónde empieza el pelo en cada ángulo: frente, entradas, patilla, oreja y nuca. */
const HAIRLINE: [number, number][] = [[0, 0.064], [22, 0.066], [40, 0.071], [54, 0.06], [66, 0.036], [73, 0.006], [79, -0.012], [84, -0.008], [90, 0.034], [104, 0.036], [114, 0.008], [130, -0.03], [150, -0.046], [180, -0.05]];
function hairline(deg: number): number {
  const a = Math.min(deg, 360 - deg), i = Math.max(1, HAIRLINE.findIndex(([d]) => d >= a)), [d0, y0] = HAIRLINE[i - 1], [d1, y1] = HAIRLINE[i];
  return y0 + (y1 - y0) * step(d0, d1, a);
}

/** Los ejes de una parte a cierta altura: dónde está, hacia fuera, a lo largo y hacia delante. */
type Frame = { o: V3; r: V3; u: V3; f: V3 };
type FrameAt = (y: number) => Frame;

/**
 * Dos huesos con una sola piel. Cerca del codo (o la rodilla) la línea del
 * centro se curva y los anillos giran poco a poco de un hueso al otro.
 * `top`, `mid`, `end`: hacia dónde mira la parte de delante en cada punta.
 */
function limb(a: V3, b: V3, c: V3, l1: number, w: number, side: 1 | -1, top: V3, mid: V3, end: V3, t0: number, t1: number): FrameAt {
  const u1 = unit(sub(b, a)), u2 = unit(sub(c, b)), l2 = Math.hypot(...sub(c, b));
  const out = (f: V3, u: V3): V3 => mul(cross(f, u), side), fwd = (r: V3, u: V3): V3 => mul(cross(u, r), side);
  const r0 = out(flat(top, u1), u1), r1 = out(flat(mid, u1), u1), turn = angle(r0, r1, u1);
  const r2 = flat(r1, u2), r3 = out(flat(end, u2), u2), twist = angle(r2, r3, u2);
  const p0 = sub(b, mul(u1, w)), p1 = add(b, mul(u2, w)), pull = sub(b, mul(sub(u2, u1), w / 2));
  return (y) => {
    if (y <= l1 - w) { const r = spin(r0, u1, turn * step(t0, t1, y / l1)); return { o: add(a, mul(u1, y)), r, u: u1, f: fwd(r, u1) }; }
    if (y >= l1 + w) { const r = spin(r2, u2, twist * step(0.1, 0.95, (y - l1) / l2)); return { o: add(b, mul(u2, y - l1)), r, u: u2, f: fwd(r, u2) }; }
    const s = (y - l1 + w) / (2 * w), q = 1 - s;
    const u = unit(lerp(u1, u2, s)), r = flat(lerp(r1, r2, s), u);
    return { o: add(add(mul(p0, q * q), mul(pull, 2 * s * q)), mul(p1, s * s)), r, u, f: fwd(r, u) };
  };
}

interface View { x: V3; y: V3; z: V3 }
/** La cámara como tres direcciones: a la derecha, hacia abajo y hacia quien mira. */
function viewOf(cam: Camera): View {
  const c = Math.cos(cam.yaw * D), s = Math.sin(cam.yaw * D), cp = Math.cos(cam.pitch * D), sp = Math.sin(cam.pitch * D);
  return { x: [c, 0, s], y: [-s * sp, -cp, c * sp], z: [-s * cp, sp, c * cp] };
}

/** Una parte ya colocada. `at`: dónde estaba cada anillo; `turn` cambia cada vez que se mueve. */
interface Set3 extends Placed { at: Float32Array; turn: number }
/**
 * Lo del fotograma anterior: en un curl solo se mueven los brazos, así que el
 * resto del cuerpo se aprovecha tal cual. Uno por figura y por cámara.
 */
export interface Memo { parts: Map<string, Set3>; drawn: Map<string, { turn: number; holes: string; glow: number; work?: Work; was?: Work; edge: Trace[]; rest: Trace[] }> }
export const memo = (): Memo => ({ parts: new Map(), drawn: new Map() });
/** Menos de un cuarto de milímetro no se ve: cuenta como quieto. */
const STILL = 2.5e-4;

const pool = new Map<string, Set3>();
let turns = 0;
/** Coloca una parte: proyecta cada punto y calcula cuánta luz le da. */
function place(key: string, part: Part, frame: FrameAt, view: View, light: V3, old?: Memo): Set3 {
  const from = old?.parts ?? pool;
  let s = from.get(key), moved = !old;
  if (!s || s.part !== part) { const k = part.n * part.m; s = { part, x: new Float32Array(k), y: new Float32Array(k), face: new Float32Array(k), light: new Float32Array(k), at: new Float32Array(part.m * 12).fill(99), turn: 0 }; from.set(key, s); }
  const { n, m, pos, nor, cave, y: ys } = part, { at } = s, rows: Frame[] = [];
  for (let i = 0, q = 0; i < m; i++) {
    const now = frame(ys[i]);
    rows.push(now);
    if (moved) continue;
    for (const v of [now.o, now.r, now.u, now.f]) for (let k = 0; k < 3; k++, q++) if (Math.abs(v[k] - at[q]) > STILL) moved = true;
  }
  if (!moved) return s;
  s.turn = ++turns;
  for (let i = 0; i < m; i++) {
    const { o, r, u, f } = rows[i];
    at.set(o, i * 12); at.set(r, i * 12 + 3); at.set(u, i * 12 + 6); at.set(f, i * 12 + 9);
    const ox = dot(o, view.x), oy = dot(o, view.y), rx = dot(r, view.x), ry = dot(r, view.y), rz = dot(r, view.z), fx = dot(f, view.x), fy = dot(f, view.y), fz = dot(f, view.z), uz = dot(u, view.z);
    const rl = dot(r, light), ul = dot(u, light), fl = dot(f, light);
    for (let j = 0, q = i * n; j < n; j++, q++) {
      const p = q * 3, a = pos[p], b = pos[p + 2], n0 = nor[p], n1 = nor[p + 1], n2 = nor[p + 2];
      s.x[q] = ox + a * rx + b * fx; s.y[q] = oy + a * ry + b * fy;
      const face = n0 * rz + n1 * uz + n2 * fz, lit = n0 * rl + n1 * ul + n2 * fl;
      s.face[q] = face;
      // Luz envolvente, más oscura hacia el borde y dentro de los surcos.
      const w = Math.max(0, Math.min(1, (lit + 0.42) / 1.42)), rim = Math.max(0, Math.min(1, face / 0.62));
      s.light[q] = Math.min(face * 6, Math.max(0.02, (0.12 + 0.9 * w) * (0.42 + 0.58 * Math.sqrt(rim)) - 0.24 * cave[q]));
    }
  }
  return s;
}

/** Una zona de otro color: el pantalón, el pelo, la suela. */
interface Patch { ramp: Ramp; zone: Zone }
const patches = new Map<string, Patch>();
/** `f` dice cuánto dentro está cada punto (en metros), según su ángulo y su altura. */
function patch(id: string, part: Part, ramp: Ramp, f: (deg: number, y: number) => number): Patch {
  let p = patches.get(id);
  if (!p) {
    const { n, m, y } = part, mask = new Float32Array(n * m);
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) mask[i * n + j] = f((j * 360) / n, y[i]);
    patches.set(id, p = { ramp, zone: zoneOf(part, mask) });
  }
  return p;
}

/** Los dos lados del antebrazo: 'forearm' son los dos a la vez. */
const WHOLE: Partial<Record<MuscleId, MuscleId>> = { 'wrist-flexors': 'forearm', 'wrist-extensors': 'forearm' };
const jobs = new WeakMap<Work, Map<string, Zone | null>>();
const ids = new WeakMap<Part, number>();
let nextId = 1;
/** La zona de una parte que ocupan sus músculos principales (2) o los que ayudan (1). */
function working(part: Part, work: Work | undefined, level: 1 | 2, limb?: 'l' | 'r'): Zone | null {
  if (!work) return null;
  if (!ids.has(part)) ids.set(part, nextId++);
  let m = jobs.get(work);
  if (!m) jobs.set(work, m = new Map());
  const key = `${ids.get(part)}-${level}-${limb ?? ''}`, known = m.get(key);
  if (known !== undefined) return known;
  const levelOf = (id: MuscleId | undefined, side: 'l' | 'r') => id && (work[`${id}-${side}`] ?? work[id]);
  const on = part.muscles.filter((x) => { const id = x.id as MuscleId, side = x.side ?? limb ?? 'r'; return (levelOf(id, side) ?? levelOf(WHOLE[id], side)) === level; });
  const out = on.length ? zoneOf(part, Float32Array.from(on[0].mask, (_, i) => Math.max(...on.map((x) => x.mask[i])))) : null;
  m.set(key, out);
  return out;
}

export function skin(pose: Pose, camera: Camera, o: SkinOptions = {}): { pieces: Piece[]; joints: Joints } {
  const { joints: j, bends: bend } = skeleton(pose), view = viewOf(camera);
  const light = unit(add(add(mul(view.x, 0.45), mul(view.y, -0.62)), mul(view.z, 0.62)));
  const depth = (...ps: V3[]) => ps.reduce((t, p) => t + dot(p, view.z), 0) / ps.length;
  const pieces: Piece[] = [], lite = !!o.lite, few = lite || !!o.soft, tones = (r: Ramp) => (few ? LITE.get(r) ?? r : r), glow = o.glow ?? 1;
  rough(lite);

  /** Pinta una parte, o un trozo de ella (de la altura `from` a la `to`). */
  /** `bare`: de qué altura en adelante hay piel; las líneas de los músculos no se pintan sobre la ropa. */
  const draw = (key: string, z: number, s: Set3, { from = -9, to = 9, base = SKIN, extra = [], bare = -9, limb, holes }: { from?: number; to?: number; base?: Ramp; extra?: Patch[]; bare?: number; limb?: 'l' | 'r'; holes?: Hole[] } = {}) => {
    const old = o.memo?.drawn.get(key), at = holes ? holes.flat().map((v) => Math.round(v * 1000)).join() : '';
    const same = !!old && old.turn === s.turn && old.glow === glow && old.work === o.work && old.was === o.was;
    if (same && old.holes === at) { pieces.push({ key, z, traces: [...old.edge, ...old.rest] }); return; }
    const { part } = s, line: Trace[] = [], traces: Trace[] = [];
    let r0 = 0, r1 = part.m - 1;
    while (r0 < r1 && part.y[r0] < from) r0++;
    while (r1 > r0 && part.y[r1] > to) r1--;
    const rows: Rows = [r0, r1], e = edge(s, rows, holes);
    if (e) line.push({ d: e, c: '#2b2b34', w: lite ? 0.013 : 0.0075, o: 0.85 });
    // Si la parte está quieta y solo ha cambiado por dónde sigue la de al lado, basta con el perfil.
    if (same) { old.holes = at; old.edge = line; pieces.push({ key, z, traces: [...line, ...old.rest] }); return; }
    const put2 = (d: string, c: string) => { traces.push({ d, c }); };
    // `r2`: dónde acaba la ropa.
    let r2 = r0;
    while (r2 < r1 && part.y[r2] < bare) r2++;
    // Bajo la ropa no se pinta piel: ni asoma por las uniones ni pesa.
    let rb = r0;
    while (rb < r1 && part.y[rb + 1] < bare - 0.03) rb++;
    if (rb < r1) shade(s, tones(base), [rb, r1], put2);
    extra.forEach((x) => shadeZone(s, x.zone, x.ramp, rows, put2));
    for (const [work, much] of [[o.was, 1 - glow], [o.work, glow]] as const) {
      if (much < 0.03) continue;
      const put3 = much > 0.97 ? put2 : (d: string, c: string) => { traces.push({ d, c, o: Math.round(much * 20) / 20 }); };
      for (const k of [1, 2] as const) {
        const zone = working(part, work, k, limb);
        if (!zone) continue;
        // Una fila de más en cada corte: el rojo sigue en el trozo de al lado y no se estrecha en la unión.
        const one = part === shape('arm') ? 0 : 1, z0 = Math.max(0, r0 - one), z1 = Math.min(part.m - 1, r1 + one);
        if (r2 > r0) shadeZone(s, zone, tones(k === 2 ? RED_IN : SOFT_IN), [z0, Math.min(z1, r2 + 1)], put3);
        if (r2 < r1) shadeZone(s, zone, tones(k === 2 ? RED : SOFT), [r2 > r0 ? r2 : z0, z1], put3);
      }
    }
    const skinRows: Rows = [r2, r1], fib = few ? '' : strokes(s, part.fibres, 0.2, skinRows), cre = strokes(s, part.creases, 0.1, skinRows);
    if (fib) traces.push({ d: fib, c: '#24242c', w: 0.0024, o: 0.15 });
    if (cre) traces.push({ d: cre, c: '#1d1d25', w: lite ? 0.007 : 0.0042, o: 0.4 });
    o.memo?.drawn.set(key, { turn: s.turn, holes: at, glow, work: o.work, was: o.was, edge: line, rest: traces });
    pieces.push({ key, z, traces: [...line, ...traces] });
  };

  // Tronco: la cadera gira por un lado y los hombros por otro; en medio, la torsión.
  // El cuello es la misma piel, que se dobla hacia la cabeza.
  const up = unit(sub(j.neck, j.pelvis)), hips = flat(sub(j.rhip, j.lhip), up), chest = flat(sub(j.rs, j.ls), up), twist = angle(hips, chest, up);
  const hu = unit(sub(j.head, j.neck)), hf = flat(faceOf(pose), hu), hr = cross(hu, hf);
  const [low, high] = pose.arch ?? [0, 0];
  const g = (y: number, c: number) => Math.exp(-(((y - c) / 0.1) ** 2));
  const W = 0.055, neck0 = sub(j.neck, mul(up, W)), neck1 = add(j.neck, mul(hu, W)), look = angle(flat(chest, hu), hr, hu);
  /** Al redondear la espalda, cada altura se sale un poco hacia atrás y se inclina con la curva. */
  const bent = (o3: V3, r: V3, u: V3, f: V3, y: number): Frame => {
    if (!low && !high) return { o: o3, r, u, f };
    const off = low * g(y, 0.21) + high * g(y, 0.345), slope = (-2 / 0.01) * (low * g(y, 0.21) * (y - 0.21) + high * g(y, 0.345) * (y - 0.345));
    const u2 = unit(add(u, mul(f, -slope)));
    return { o: add(o3, mul(f, -off)), r, u: u2, f: cross(r, u2) };
  };
  const trunk: FrameAt = (y) => {
    if (y > LEN.spine - W) {
      const s = Math.min(1, (y - LEN.spine + W) / (2 * W)), q = 1 - s, u = unit(lerp(up, hu, s));
      const o3 = y > LEN.spine + W ? add(j.neck, mul(hu, y - LEN.spine)) : add(add(mul(neck0, q * q), mul(j.neck, 2 * s * q)), mul(neck1, s * s));
      const r = spin(flat(chest, u), u, look * step(0.5, 0.63, y));
      return bent(o3, r, u, cross(r, u), y);
    }
    const r = spin(hips, up, twist * step(0.06, 0.36, y));
    return bent(add(j.pelvis, mul(up, y)), r, up, cross(r, up), y);
  };
  const put = (key: string, id: Shape, frame: FrameAt) => place(key, shape(id), frame, view, light, o.memo);
  /** Un hueco redondo en la línea del perfil: ahí la piel sigue en otra pieza. */
  const gap = (p: V3, r: number): Hole => [dot(p, view.x), dot(p, view.y), r];
  const sock = (s: 'l' | 'r') => gap(add(j[`${s}s`], mul(up, -0.02)), 0.085);
  /** Una pieza rígida: con sus ejes fijos y contada desde `o`. */
  const stiff = (o: V3, u: V3, f: V3, side: 1 | -1 = 1): FrameAt => { const r = mul(cross(f, u), side); return (y) => ({ o: add(o, mul(u, y)), r, u, f }); };
  const zt = depth(j.pelvis, j.neck), pel = trunk(0), facing = dot(pel.f, view.z);
  // La parte baja de la pelvis va aparte: de frente queda detrás de los muslos, que salen de ella; de lado y de espaldas, con el tronco.
  const body = put('trunk', 'trunk', trunk), shorts = [patch('shorts', shape('trunk'), CLOTH, (_, y) => WAIST - y), patch('band', shape('trunk'), BAND, (_, y) => Math.min(WAIST - y, y - WAIST + 0.024))];
  draw('trunk', zt, body, { from: 0, bare: WAIST, extra: shorts, holes: [sock('l'), sock('r')] });
  draw('hips', Math.min(zt - 0.001, zt - 0.32 * facing), body, { to: 0.03, bare: WAIST, extra: shorts });
  const hair = o.hair === false ? [] : [patch('fade', shape('head'), FADE, (deg, y) => y - hairline(deg)), patch('hair', shape('head'), CLOTH, (deg, y) => y - hairline(deg) - 0.011 - 0.012 * step(60, 90, Math.min(deg, 360 - deg)))];
  // Tumbado y visto desde los pies, los brazos quedan más cerca que la cabeza: ella va detrás, pero encima del banco.
  const zh0 = Math.max(zt + 0.002, depth(j.head) + 0.01), arms = Math.min(depth(j.ls, j.le), depth(j.rs, j.re));
  const under = Math.max(...(o.scene ?? []).map((g) => (g.t === 'pad' && Array.isArray(g.a) && Array.isArray(g.b) ? depth(g.a, g.b) - 0.038 : -9)), -9);
  draw('head', dot(hu, view.z) < -0.62 ? Math.max(under, Math.min(zt, arms) - 0.002) : zh0, put('head', 'head', (y) => ({ o: add(add(j.head, mul(hu, y)), mul(hf, 0.012)), r: hr, u: hu, f: hf })), { extra: hair });

  const sh = trunk(0.42), hands = o.hands ?? 'open', zHand = { l: 0, r: 0 };
  // En el banco predicador los dos brazos van encima del cojín, también el que queda más lejos.
  const rest = o.scene?.find((g) => g.t === 'pad' && g.arms) as { a: V3; b: V3 } | undefined, over = rest ? depth(rest.a, rest.b) - 0.03 : -99;
  (['l', 'r'] as const).forEach((s) => {
    const k = s === 'r' ? 1 : -1;
    const S = j[`${s}s`], E = j[`${s}e`], H = j[`${s}h`], hip = j[`${s}hip`], K = j[`${s}k`], F = j[`${s}f`], T = j[`${s}t`];
    const local = (ax: Frame, x: number, y: number, z: number): V3 => add(add(mul(ax.r, x * k), mul(ax.u, y)), mul(ax.f, z));
    // El hombro mira hacia fuera y arriba, y sigue al brazo; el bíceps, hacia donde cierra el codo.
    const rest = unit(local(sh, 0.577, -0.577, 0.577)), shoulder = swing(flat(local(sh, -0.3, 0.3, 1), rest), rest, unit(sub(E, S))), inner = mul(bend[`${s}e`], -1);
    const fore = unit(sub(H, E)), own = s === 'l' ? pose.lw : pose.rw;
    // Apoyada en el suelo, la mano abierta se pone plana y mira hacia la cabeza.
    const ahead = unit([sh.u[0], 0, sh.u[2]]), planted = hands === 'open' && !own && H[1] < 0.16 && fore[1] < -0.4;
    const hd = own ? unit(own) : planted ? unit(add(mul(Math.hypot(sh.u[0], sh.u[2]) > 0.3 ? ahead : unit([sh.f[0], 0, sh.f[2]]), 1), [0, -0.08, 0])) : fore;
    // Hacia dónde queda el pulgar: dice cómo está girado el antebrazo.
    const med = mul(sh.r, -k), reach = step(0.72, 0.96, Math.hypot(...sub(H, S)) / (LEN.arm + LEN.fore));
    const handle = hands === 'fist' && o.scene ? handleOf(o.scene, j, s) : null, along = handle ? dot(handle, med) : 1;
    const thumbTo = hands === 'glove' ? lerp(unit(add(mul(sh.u, 0.5), mul(sh.f, -1))), med, reach) : (s === 'l' ? pose.lthumb : pose.rthumb)
      // El pulgar va con el mango: hacia dentro (o hacia fuera, por debajo); con las palmas enfrentadas, arriba y al frente.
      ?? (handle && Math.abs(along) < 0.6 ? mul(handle, dot(handle, add(sh.f, mul(sh.u, 0.6))) < 0 ? -1 : 1)
      // Hacia dentro; con el brazo en cruz, hacia delante: la palma mira al suelo.
      : lerp(mul(med, o.under ? -1 : 1), sh.f, step(0.8, 0.98, Math.abs(dot(hd, med)))));
    const turned = hands === 'glove' ? pose.roll?.[s === 'l' ? 0 : 1] ?? 0 : 0, thumb = spin(flat(thumbTo, hd), hd, turned * D * -k), palm = mul(cross(hd, thumb), k);
    // El lado de la palma se saca del pulgar, que no cambia al doblar la muñeca: así el antebrazo no da la vuelta con la mano muy doblada.
    const across = sub(thumb, mul(fore, dot(thumb, fore))), inside = Math.hypot(...across) > 0.3 ? mul(cross(fore, unit(across)), k) : flat(palm, fore);
    const arm = put(`arm${s}`, 'arm', limb(S, E, H, LEN.arm, 0.04, k, shoulder, inner, inside, 0.1, 0.72));
    const up1 = Math.max(0, over - Math.min(depth(S, E), depth(E, H))), zu = depth(S, E) + up1, zf = depth(E, H) + up1, zh = Math.max(zf, depth(H) + up1) + 0.004;
    zHand[s] = zh;
    draw(`ua${s}`, zu, arm, { to: LEN.arm + 0.03, limb: s, holes: [gap(add(S, mul(unit(sub(lerp(j.neck, j.pelvis, 0.22), S)), 0.052)), 0.062)] });
    draw(`fa${s}`, zf + 0.001, arm, { limb: s, from: LEN.arm - 0.03, to: hands === 'fist' ? LEN.arm + 0.264 : 9 });
    const side = dot(thumb, view.z) > 0 ? 0.002 : -0.002;
    if (hands === 'glove') {
      const o0 = sub(H, mul(hd, 0.01));
      draw(`gl${s}`, zh, put(`gl${s}`, 'glove', stiff(o0, hd, palm, k)), { base: CLOTH, extra: [patch('cuff', shape('glove'), WHITE, (_, y) => -0.002 - y)] });
      const u = unit(add(add(mul(hd, 0.92), mul(thumb, 0.12)), mul(palm, 0.36)));
      draw(`gt${s}`, zh + side, put(`gt${s}`, 'glove-thumb', stiff(add(add(add(o0, mul(hd, 0.022)), mul(thumb, 0.044)), mul(palm, 0.012)), u, flat(palm, u), k)), { base: CLOTH });
    } else if (hands === 'fist') {
      const o0 = sub(H, mul(hd, 0.045));
      draw(`hd${s}`, zh, put(`hd${s}`, 'fist', stiff(o0, hd, palm, k)));
      const u = unit(add(add(mul(hd, 0.42), mul(thumb, -0.8)), mul(palm, 0.2)));
      draw(`tb${s}`, zh + (dot(palm, view.z) > 0 ? 0.002 : -0.002), put(`tb${s}`, 'thumb', stiff(add(add(add(o0, mul(hd, 0.036)), mul(thumb, 0.03)), mul(palm, 0.023)), u, flat(palm, u), k)));
    } else {
      draw(`hd${s}`, zh, put(`hd${s}`, 'palm', stiff(H, hd, palm, k)));
      const u = unit(add(add(mul(hd, 0.75), mul(thumb, 0.6)), mul(palm, 0.2)));
      draw(`tb${s}`, zh + side, put(`tb${s}`, 'thumb', stiff(add(add(H, mul(hd, 0.028)), mul(thumb, 0.026)), u, flat(palm, u), k)));
    }
    // El muslo sale de la cadera y el cuádriceps mira hacia donde dobla la rodilla.
    const down = unit(local(pel, 0.12, -0.7, 0.7)), front = swing(flat(local(pel, 0, 0.7, 0.7), down), down, unit(sub(K, hip)));
    const shin = unit(sub(F, K)), toe = unit(sub(T, F)), side2 = cross(toe, shin), knee = mul(cross(flat(bend[`${s}k`], shin), shin), Math.max(0, 0.6 - Math.hypot(...side2)));
    const out = mul(flat(add(side2, knee), toe), k);
    const leg = put(`leg${s}`, 'leg', limb(hip, K, F, LEN.thigh, 0.055, k, front, bend[`${s}k`], toe, 0.05, 0.6)), zs = depth(K, F) + 0.001;
    // De frente el muslo tapa la entrepierna; de espaldas, el glúteo tapa el muslo.
    draw(`th${s}`, depth(hip, K) + 0.05 * facing, leg, { limb: s, to: LEN.thigh + 0.04, bare: HEM, extra: [patch('leg', shape('leg'), CLOTH, (_, y) => HEM - y)] });
    const boxing = hands === 'glove';
    draw(`sh${s}`, zs, leg, { limb: s, from: LEN.thigh - 0.04, extra: boxing ? [patch('boot', shape('leg'), CLOTH, (_, y) => y - LEN.thigh - 0.24)] : [] });
    // La suela va 21° por encima de la línea que une el tobillo con la punta.
    const up2 = mul(cross(toe, out), k), sole = add(mul(toe, Math.cos(21 * D)), mul(up2, Math.sin(21 * D))), top = mul(cross(sole, out), k);
    draw(`ft${s}`, zs + 0.012, put(`ft${s}`, 'shoe', stiff(F, sole, top, k)), { base: CLOTH, extra: [patch('sole', shape('shoe'), WHITE, (deg) => (Math.abs(deg - 180) < 62 ? 0.01 : -0.01))] });
  });

  if (o.scene) pieces.push(...gearPieces(o.scene, j, pose.item, camera, zHand, lite));
  pieces.sort((a, b) => a.z - b.z);
  return { pieces, joints: j };
}
