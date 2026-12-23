// Piezas para montar un ejercicio: posturas de partida, material y atajos.
import type { Hands, Work } from './body/skin';
import { solve, unit, type Camera, type Move, type Pose, type V3 } from './rig';
import type { View } from './fit';
import { PULL_BAR } from './machines';
import { spotAt, type Spot, type Thing } from './things';

export interface ExAnim {
  base: Pose;
  moves: Move[];
  camera?: Camera;
  /** Lo que hay alrededor y en las manos. */
  scene?: Thing[];
  /** Encuadre a mano. Sin él, el justo. */
  view?: View;
  /** Segundos quieto entre repetición y repetición. */
  rest?: number;
  /** Avanza: el suelo pasa por debajo, en metros por segundo. */
  ground?: number;
  /** Qué postura del primer movimiento lo explica mejor, para una imagen quieta (-1: la de partida; -0.5: a medio camino de la primera). */
  peak?: number;
  /** Manos abiertas o cerradas. Sin decirlo, lo dice el material. */
  hands?: Hands;
  /** Agarre por debajo: palmas arriba. */
  under?: boolean;
  /** Los músculos que trabajan. */
  work?: Work;
}

/** El instante en que un dibujo está en su postura más clara: para una imagen quieta. */
export function peakAt({ moves: [m], peak = 0 }: ExAnim): number {
  if (!m) return 0;
  const secs = m.keys.reduce((t, _, i) => t + (m.times?.[i] ?? m.dur) * Math.max(0, Math.min(1, peak + 1 - i)), 0);
  return (m.loop ? 0 : 0.5) + secs - 0.001;
}

const grips = new WeakMap<ExAnim, Hands>();
/** Cerradas si agarran algo; abiertas si se apoyan en el suelo o en la pared. */
export function handsOf(a: ExAnim): Hands {
  if (a.hands) return a.hands;
  let out = grips.get(a);
  if (!out) grips.set(a, out = guess(a));
  return out;
}
function guess({ base, moves, scene = [] }: ExAnim): Hands {
  const inHand = (s: Spot) => !Array.isArray(s) && (s.on === 'lh' || s.on === 'rh' || s.on === 'hands');
  if (scene.some((g) => g.t === 'bar' || g.t === 'db' || g.t === 'bell' || g.t === 'hammer' || g.t === 'stirrup' || g.t === 'cord' || ((g.t === 'grip' || g.t === 'band' || g.t === 'rope') && (inHand(g.a) || inHand(g.b))))) return 'fist';
  const js = [base, ...moves.flatMap((m) => m.keys.map((k) => ({ ...base, ...k })))].map(solve);
  // Agarrado a un hierro fijo: la barra de dominadas, unas paralelas.
  const near = (h: V3, a: V3, b: V3) => { const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = Math.max(0, Math.min(1, ((h[0] - a[0]) * d[0] + (h[1] - a[1]) * d[1] + (h[2] - a[2]) * d[2]) / Math.max(1e-6, d[0] ** 2 + d[1] ** 2 + d[2] ** 2))); return Math.hypot(h[0] - a[0] - d[0] * q, h[1] - a[1] - d[1] * q, h[2] - a[2] - d[2] * q) < 0.07; };
  if (js.some((j) => scene.some((g) => (g.t === 'frame' || g.t === 'grip' || g.t === 'rope' || g.t === 'towel') && near(j.rh, spotAt(g.a, j), spotAt(g.b, j))))) return 'fist';
  return js.some((j) => Math.min(j.lh[1], j.rh[1]) < 0.16) || scene.some((g) => g.t === 'wall') ? 'open' : 'fist';
}

export const SIDE: Camera = { yaw: -90, pitch: 6 };
export const LYING: Camera = { yaw: -62, pitch: 22 };
export const FRONT: Camera = { yaw: -12, pitch: 5 };
export const THREE: Camera = { yaw: -50, pitch: 10 };

/** De pie, con los brazos colgando. */
const STAND: Pose = {
  yaw: 0, hip: 0, drop: -0.02, lean: [0, 0], hands: 'world',
  lh: [-0.2, 0.86, 0.04], rh: [0.2, 0.86, 0.04], le: [0, -0.2, -1], re: [0, -0.2, -1],
  lf: [-0.12, 0.07, 0], rf: [0.12, 0.07, 0], lk: [0, 0, 1], rk: [0, 0, 1], feet: [6, 6],
};
export const at = (p: Partial<Pose>): Pose => ({ ...STAND, ...p });

/** Los dos brazos iguales, pegados al tronco: mano [fuera, hacia la cabeza, delante] y hacia dónde va el codo. */
export const arms = (h: V3, elbow: V3 = [0, 0, -1]): Pick<Pose, 'lh' | 'rh' | 'le' | 're'> => ({ lh: [-h[0], h[1], h[2]], rh: h, le: [-elbow[0], elbow[1], elbow[2]], re: elbow });
/** Los dos pies iguales: [fuera, alto, delante] y hacia dónde va la rodilla. */
export const feet = (f: V3, knee: V3 = [0, 0, 1]): Pick<Pose, 'lf' | 'rf' | 'lk' | 'rk'> => ({ lf: [-f[0], f[1], f[2]], rf: f, lk: [-knee[0], knee[1], knee[2]], rk: knee });
/** Las dos piernas por ángulos: muslo, abiertas y rodilla doblada. */
export const legs = (thigh: number, out: number, bend: number): Pick<Pose, 'lf' | 'rf' | 'legs'> => ({ legs: 'angle', lf: [thigh, -out, bend], rf: [thigh, out, bend] });
/** Los dos brazos por ángulos: adelante, afuera y codo doblado; `to`: hacia dónde cierra. El codo no se mueve del sitio. */
export const elbows = (front: number, out: number, bend: number, to: V3 = [0, 0, 1]): Pick<Pose, 'lh' | 'rh' | 'le' | 're' | 'arms'> => ({ arms: 'angle', lh: [front, out, bend], rh: [front, out, bend], le: [-to[0], to[1], to[2]], re: to });
/** De pie, con las manos pegadas al tronco. */
export const torso = (p: Partial<Pose>): Pose => at({ hands: 'torso', ...arms([0.22, -0.61, 0.04]), ...p });

/** Una repetición: ir y volver, con el mismo control a la vuelta que a la ida. */
export const rep = (id: string, down: Partial<Pose>, dur = 0.9, hold = 0.15): Move => ({ id, dur, hold, back: dur, keys: [down] });
/** Quieto, respirando: para lo que se aguanta. */
export const still = (id: string, a: Partial<Pose>, b: Partial<Pose>, dur = 1.6): Move[] => [{ id, dur, keys: [a, b] }];

/**
 * Un estiramiento: entra despacio, se queda respirando en la posición final (al soltar el aire
 * cede un poco más: `deep`) y sale igual de despacio. `via`: por dónde pasa al ir y al volver, si no va en línea recta.
 */
export const stretch = (id: string, end: Partial<Pose>, deep: Partial<Pose>, into = 1.5, via?: Partial<Pose>): Pick<ExAnim, 'moves' | 'rest' | 'peak'> => {
  const far = { ...end, ...deep };
  if (via) return { rest: 0.1, peak: 1, moves: [{ id, dur: into / 2, flow: true, keys: [via, end] }, { id, dur: 1.6, keys: [far, end, far] }, { id, dur: into / 2, flow: true, keys: [via, {}] }] };
  return { rest: 0.4, peak: 1, moves: [{ id, dur: 1.6, times: [into], back: into, keys: [end, far, end, far] }] };
};

/** Dónde queda el tobillo si la punta del pie se apoya en (alto, delante) con el talón a `pitch` grados. */
export const onToes = (x: number, y: number, z: number, pitch: number): V3 => {
  const a = ((pitch - 21) * Math.PI) / 180;
  return [x, y - 0.139 * Math.sin(a), z - 0.139 * Math.cos(a)];
};

/** La misma postura en el espejo. */
export function flip(p: Partial<Pose>): Partial<Pose> {
  const x = (v?: V3): V3 | undefined => v && [-v[0], v[1], v[2]];
  // Por ángulos, los brazos son iguales a un lado y al otro.
  const hand = (v: V3 | undefined, side: 'l' | 'r') => (p.arms === 'angle' || p.arms === `angle-${side}` ? v : x(v));
  const leg = (v: V3 | undefined, side: 'l' | 'r'): V3 | undefined => (p.legs === 'angle' || p.legs === `angle-${side}` ? v && [v[0], -v[1], v[2]] : x(v));
  const swap = <T,>(v?: [T, T]): [T, T] | undefined => v && [v[1], v[0]];
  const all: Partial<Pose> = {
    ...p, yaw: p.yaw && -p.yaw, hip: p.hip && -p.hip, look: p.look && -p.look,
    lean: p.lean && [p.lean[0], -p.lean[1]], nod: p.nod && [p.nod[0], -p.nod[1]],
    lh: hand(p.rh, 'r'), rh: hand(p.lh, 'l'), le: x(p.re), re: x(p.le), lf: leg(p.rf, 'r'), rf: leg(p.lf, 'l'), lk: x(p.rk), rk: x(p.lk),
    lt: x(p.rt), rt: x(p.lt), lw: x(p.rw), rw: x(p.lw), lthumb: x(p.rthumb), rthumb: x(p.lthumb), root: x(p.root), item: x(p.item), feet: swap(p.feet), toes: swap(p.toes),
    legs: p.legs === 'angle-l' ? 'angle-r' : p.legs === 'angle-r' ? 'angle-l' : p.legs, arms: p.arms === 'angle-l' ? 'angle-r' : p.arms === 'angle-r' ? 'angle-l' : p.arms,
  };
  return Object.fromEntries(Object.entries(all).filter(([, v]) => v !== undefined)) as Partial<Pose>;
}

/** Lleva algo entre las manos (un balón): anota dónde está en esta postura. */
export function held(p: Pose, off: V3 = [0, 0, 0]): Pose {
  const { lh, rh } = solve(p);
  return { ...p, item: [(lh[0] + rh[0]) / 2 + off[0], (lh[1] + rh[1]) / 2 + off[1], (lh[2] + rh[2]) / 2 + off[2]] };
}
/** El brazo derecho recto hacia el techo, esté como esté el cuerpo. */
export function armUp(p: Pose): Pose {
  const { rs } = solve(p);
  return { ...p, rh: [rs[0], rs[1] + 0.565, rs[2]], re: [1, 0, 0] };
}

/**
 * Caminar sin parar: cuatro posturas en bucle. `step` es media zancada, `lift`
 * lo que sube el pie. El suelo pasa a la velocidad que pide la zancada.
 */
export function walk(p: Pose, { step, lift = 0.09, dur = 0.34, x = 0.1, z = 0, y = 0.07, more = {} }: { step: number; lift?: number; dur?: number; x?: number; z?: number; y?: number; more?: { a?: Partial<Pose>; b?: Partial<Pose> } }): Pick<ExAnim, 'base' | 'moves' | 'ground'> {
  const go = (l: V3, r: V3, m?: Partial<Pose>): Partial<Pose> => ({ lf: l, rf: r, ...m });
  return {
    base: { ...p, lf: [-x, y, z + step], rf: [x, y, z - step] },
    moves: [{ id: 'walk', dur, loop: true, keys: [
      go([-x, y, z + step], [x, y, z - step], more.a), go([-x, y, z], [x, y + lift, z], undefined),
      go([-x, y, z - step], [x, y, z + step], more.b), go([-x, y + lift, z], [x, y, z], undefined),
    ] }],
    ground: step / dur,
  };
}

/** El mismo ejercicio con su máquina, que se monta alrededor de la postura de partida. */
export const geared = (a: ExAnim, scene: (base: Pose) => Thing[]): ExAnim => ({ ...a, scene: scene(a.base) });
/** Las manos van por donde las lleva la máquina, en línea, y no en arco desde el hombro. */
export function guided(a: ExAnim): ExAnim {
  const pin = (p: Partial<Pose>): Partial<Pose> => { const { lh, rh } = solve({ ...a.base, ...p }); return { ...p, hands: 'world', lh, rh }; };
  return { ...a, base: { ...a.base, ...pin({}) }, moves: a.moves.map((m) => ({ ...m, keys: m.keys.map(pin) })) };
}

// ── Material ──
export const BARBELL: Thing = { t: 'bar', plates: 0.17 };
export const DUMBBELLS: Thing[] = [{ t: 'db', at: 'lh' }, { t: 'db', at: 'rh' }];
/** Mancuernas con las palmas enfrentadas. */
export const NEUTRAL: Thing[] = [{ t: 'db', at: 'lh', grip: 'n' }, { t: 'db', at: 'rh', grip: 'n' }];
/** Mancuernas al abrir los brazos: siempre miran hacia delante. */
export const WINGS: Thing[] = [{ t: 'db', at: 'lh', grip: 'z' }, { t: 'db', at: 'rh', grip: 'z' }];
/** Colgado y quieto, soltando la espalda. */
export const HANG_STILL: ExAnim = {
  base: at({ drop: -0.215, lh: [-0.24, 2.24, 0], rh: [0.24, 2.24, 0], le: [-0.5, -1, 0], re: [0.5, -1, 0], ...legs(4, 1, 38) }), camera: { yaw: -66, pitch: 4 }, scene: PULL_BAR, rest: 0,
  moves: [{ id: 'hang', dur: 1.5, keys: [{ ...legs(9, 1, 28) }, { ...legs(4, 1, 38) }] }],
};
/** Sentado en el asiento de una máquina, con los pies en el suelo. */
export const SEATED = torso({ drop: 0.4, lean: [-6, 0], ...feet([0.14, 0.07, 0.48], [0, 1, 1]) });
/** Tumbado boca arriba en el banco. */
export const ON_BENCH = torso({ drop: 0.45, lean: [-90, 0], root: [0, 0, 0.36], ...feet([0.22, 0.07, 0.72], [0, 1, 0.2]), feet: [10, 10] });
/** Tumbado boca arriba en el suelo, con las rodillas dobladas. */
export const ON_BACK = at({ drop: 0.83, lean: [-90, 0], root: [0, 0, 0.05], lh: [-0.3, 0.06, 0.02], rh: [0.3, 0.06, 0.02], le: [-1, 0, 0], re: [1, 0, 0], ...feet([0.14, 0.07, 0.45], [0, 1, 0.3]) });
/** De rodillas en el suelo, erguido. */
export const KNEELING = torso({ drop: 0.43, ...feet([0.12, 0.08, -0.44], [0, -1, 0.5]), lt: [0, -0.3, -1], rt: [0, -0.3, -1] });
/** De rodillas: el cuerpo entero cae recto girando sobre las rodillas. */
export const kneelFall = (deg: number): Partial<Pose> => { const a = (deg * Math.PI) / 180; return { drop: 0.95 - (0.07 + 0.455 * Math.cos(a)), root: [0, 0, 0.455 * Math.sin(a)], lean: [deg, 0] }; };
/**
 * A cuatro patas, con las rodillas y las manos clavadas en el suelo: el muslo a `deg` grados (+ = hacia
 * delante) y el tronco donde lo dejan unos brazos estirados. `arm`: del hombro a la muñeca; `hand`: lo adelantadas que van.
 */
export function fours(deg = 0, arm = 0.575, hand = 0.4): Pick<Pose, 'drop' | 'root' | 'lean' | 'lh' | 'rh'> {
  const a = (deg * Math.PI) / 180, py = 0.07 + 0.455 * Math.cos(a), pz = -0.1 + 0.455 * Math.sin(a);
  // El cuello queda a medio metro de la cadera y a un brazo de la mano (más lo que cuelga el hombro).
  const dy = 0.09 - py, dz = hand - pz, d = Math.hypot(dy, dz), k = (0.25 - arm * arm + d * d) / (2 * d), h = Math.sqrt(Math.max(0, 0.25 - k * k));
  return { drop: 0.95 - py, root: [0, 0, pz], lean: [(Math.atan2(dz * k - dy * h, dy * k + dz * h) * 180) / Math.PI, 0], lh: [-0.18, 0.06, hand], rh: [0.18, 0.06, hand] };
}
/** A cuatro patas. */
export const ALL_FOURS = at({ ...fours(), le: [-0.3, 0, -1], re: [0.3, 0, -1], ...feet([0.11, 0.07, -0.54], [0, -1, 0.5]), lt: [0, -0.3, -1], rt: [0, -0.3, -1], lw: [0, -0.1, 1], rw: [0, -0.1, 1], nod: [-6, 0] });
/** Una dirección corta y clara para manos y pies. */
export const dir = (x: number, y: number, z: number): V3 => unit([x, y, z]);
