// Golpes de boxeo, muay thai y kickboxing para el muñeco (guardia ortodoxa).
// Notación de la biblioteca del temporizador: 1 jab · 2 cruzado · 3 gancho
// delantero · 4 gancho trasero · 5 uppercut delantero · 6 uppercut trasero ·
// 3H / 3B gancho a la cabeza / al cuerpo · Slip / Slip Inside esquivas ·
// R rodillazo · P patada · C codo · Block bloqueo.
import type { Work } from './body/skin';
import { rotY, type Camera, type Move, type Pose, type V3 } from './rig';

export const GUARD: Pose = {
  yaw: 30, hip: 30, drop: 0.04, lean: [6, 0],
  lh: [-0.08, 1.49, 0.37], rh: [0.1, 1.47, 0.1],
  le: [-0.3, -1, 0], re: [0.3, -1, 0],
  lf: [-0.14, 0.07, 0.32], rf: [0.18, 0.07, -0.2],
  lk: [-0.2, 0, 1], rk: [0.2, 0, 1],
  feet: [10, 50],
};

/**
 * Girar sobre la punta: la almohadilla del pie no se mueve del suelo; sube el
 * talón y gira hacia fuera. Dice dónde queda el tobillo.
 */
function pivot(foot: V3, from: number, to: number, rise: number): V3 {
  const tip = (deg: number, up: number) => rotY([0, -0.139 * Math.sin(((21 + up) * Math.PI) / 180), 0.139 * Math.cos(((21 + up) * Math.PI) / 180)], deg);
  const a = tip(from, 0), b = tip(to, rise);
  return [foot[0] + a[0] - b[0], foot[1] + a[1] - b[1], foot[2] + a[2] - b[2]];
}
/** El pie de atrás gira `turn` grados hacia dentro con el talón a `rise`. */
const rear = (turn: number, rise: number): Partial<Pose> => ({ rf: pivot(GUARD.rf, 50, 50 - turn, rise), feet: [10, 50 - turn], toes: [0, -rise], rk: [0.2 - turn * 0.008, 0, 1] });
const lead = (turn: number, rise: number): Partial<Pose> => ({ lf: pivot(GUARD.lf, -10, turn - 10, rise), feet: [10 - turn, 50], toes: [-rise, 0], lk: [-0.2 + turn * 0.009, 0, 1] });

// Un golpe sale del suelo: primero empuja el pie, luego gira la cadera, luego
// los hombros y al final sale el puño. Por eso cada uno tiene varias posturas:
// en cada una el cuerpo va un poco por delante de la mano. La otra mano no se
// mueve de la cara y la barbilla se esconde detrás del hombro que sale.
const JAB: Move = {
  id: '1', mark: 'lh', dur: 0.1, flow: true, chain: true, times: [0.13, 0.085, 0.075], hold: 0.045, back: 0.3,
  keys: [
    { yaw: 27, hip: 33, drop: 0.062, root: [0, 0, 0.004], lean: [7, 0], lh: [-0.09, 1.48, 0.38] },
    { yaw: 40, hip: 38, drop: 0.062, root: [-0.004, 0, 0.026], lean: [8, 0], shrug: 0.01, lh: [-0.08, 1.5, 0.57], le: [-0.25, -1, 0] },
    { yaw: 54, hip: 38, drop: 0.058, root: [-0.008, 0, 0.046], lean: [9, 1], shrug: 0.026, nod: [7, 0], lh: [-0.045, 1.512, 0.81], le: [-0.22, -1, 0], rh: [0.095, 1.475, 0.1] },
  ],
};
const CROSS: Move = {
  id: '2', mark: 'rh', dur: 0.1, flow: true, chain: true, times: [0.12, 0.095, 0.085], hold: 0.05, back: 0.36,
  keys: [
    { yaw: 26, hip: 17, drop: 0.075, root: [-0.006, 0, 0.012], lean: [9, -1], ...rear(20, 12), lh: [-0.09, 1.5, 0.3] },
    { yaw: 0, hip: -4, drop: 0.078, root: [-0.018, 0, 0.036], lean: [10, -2], ...rear(42, 27), shrug: 0.01, rh: [0.085, 1.5, 0.38], lh: [-0.1, 1.505, 0.21], re: [0.3, -1, 0] },
    { yaw: -44, hip: -17, drop: 0.074, root: [-0.026, 0, 0.058], lean: [11, -3], ...rear(56, 36), shrug: 0.026, nod: [7, 0], rh: [0.02, 1.512, 0.78], re: [0.22, -1, 0], lh: [-0.1, 1.505, 0.19] },
  ],
};
// El gancho no lo hace el brazo: el codo sube, se queda a 90° y es el cuerpo
// el que gira con él. El pie de delante pivota a la vez que la cadera.
const HOOK_L = (body = false): Move => {
  const low = body ? -0.27 : 0, dip = body ? 0.09 : 0;
  return {
    id: body ? '3b' : '3', mark: 'lh', dur: 0.1, flow: true, chain: true, times: [0.17, 0.1, 0.09], hold: 0.055, back: 0.38,
    keys: [
      { yaw: 8, hip: 14, drop: 0.09 + dip, root: [-0.03, 0, 0.018], lean: [10, body ? -9 : -5], lh: [-0.17, 1.47 + low * 0.7, 0.24], le: [-0.8, -0.8, 0], rh: [0.1, 1.48, 0.11] },
      { yaw: 36, hip: 42, drop: 0.082 + dip, root: [-0.018, 0, 0.02], lean: [10, body ? -7 : -3], ...lead(34, 16), shrug: 0.008, lh: [-0.22, 1.5 + low, 0.46], le: [-1, 0.02, -0.1], rh: [0.1, 1.48, 0.11] },
      { yaw: 66, hip: 54, drop: 0.074 + dip, root: [0.004, 0, 0.012], lean: [9, body ? -5 : 1], ...lead(58, 24), shrug: 0.014, nod: [6, 0], lh: [0.05, 1.5 + low, 0.54], le: [-1, 0.1, 0.1], rh: [0.1, 1.48, 0.11] },
    ],
  };
};
const HOOK_R: Move = {
  id: '4', mark: 'rh', dur: 0.22, hold: 0.08,
  keys: [
    { yaw: 10, hip: 18, rh: [0.34, 1.48, 0.26], re: [1, 0.1, 0] },
    { yaw: -38, hip: -5, rf: [0.17, 0.11, -0.17], feet: [10, 15], drop: 0.07, lean: [8, 4], rh: [-0.08, 1.46, 0.4], re: [1, 0.25, 0], lh: [-0.1, 1.5, 0.22] },
  ],
};
const UPPER_L: Move = {
  id: '5', mark: 'lh', dur: 0.2, hold: 0.06,
  keys: [
    { yaw: 26, drop: 0.13, lean: [8, -7], lh: [-0.1, 1.12, 0.3], le: [0, -1, -0.4] },
    { yaw: 14, drop: 0.02, lean: [4, 0], lh: [-0.03, 1.52, 0.38], le: [-0.1, -1, 0.2] },
  ],
};
const UPPER_R: Move = {
  id: '6', mark: 'rh', dur: 0.2, hold: 0.06,
  keys: [
    { yaw: 36, drop: 0.13, lean: [8, 7], rh: [0.12, 1.12, 0.22], re: [0, -1, -0.4] },
    { yaw: -22, hip: 8, rf: [0.17, 0.11, -0.17], feet: [10, 15], drop: 0.02, lean: [5, -2], rh: [0, 1.52, 0.4], re: [0.1, -1, 0.2], lh: [-0.1, 1.5, 0.22] },
  ],
};
const SLIP: Move = { id: 'slip', mark: 'head', dur: 0.24, hold: 0.22, keys: [{ yaw: 14, drop: 0.12, lean: [10, 15] }] };
const SLIP_IN: Move = { id: 'slip_inside', mark: 'head', dur: 0.24, hold: 0.22, keys: [{ yaw: 46, drop: 0.12, lean: [10, -15] }] };
const BLOCK: Move = {
  id: 'block', shield: true, dur: 0.2, hold: 0.32,
  keys: [{ yaw: 18, hip: 24, drop: 0.08, lean: [8, -4], lh: [-0.09, 1.6, 0.2], rh: [0.13, 1.63, 0.15], le: [-0.1, -1, 0.5], re: [0.25, -1, 0.6] }],
};
const KNEE: Move = {
  id: 'r', mark: 'rk', dur: 0.26, hold: 0.12,
  keys: [{ yaw: 8, hip: 6, drop: -0.03, lean: [-10, 0], lh: [-0.06, 1.36, 0.55], rh: [0.08, 1.36, 0.5], le: [-0.4, -1, 0], re: [0.4, -1, 0], rf: [0.04, 0.62, 0.24], rk: [0, 0.4, 1] }],
};
const KICK: Move = {
  id: 'p', mark: 'rf', dur: 0.24, hold: 0.1,
  keys: [
    { yaw: 10, hip: -15, drop: -0.01, lean: [0, 8], rf: [0.08, 0.6, 0.22], rk: [0, 0.3, 1], rh: [0.25, 1.2, 0] },
    { yaw: -28, hip: -70, drop: -0.02, lean: [-6, 26], rf: [-0.5, 1.05, 0.85], rk: [0.3, 0.7, 0.4], rh: [0.38, 0.98, -0.18], re: [1, 0, -0.3], lh: [-0.1, 1.55, 0.24] },
  ],
};
const ELBOW: Move = { id: 'c', mark: 'le', dur: 0.2, hold: 0.1, keys: [{ yaw: -10, hip: 15, drop: 0.06, lean: [9, -3], lh: [0.12, 1.48, 0.12], le: [0, 0.25, 1] }] };

const BY_TOKEN: Record<string, Move> = {
  '1': JAB, '2': CROSS, '3': HOOK_L(), '3h': HOOK_L(), '3b': HOOK_L(true), '4': HOOK_R, '5': UPPER_L, '6': UPPER_R,
  slip: SLIP, 'slip inside': SLIP_IN, block: BLOCK, r: KNEE, p: KICK, c: ELBOW,
};

// Lo que trabaja en cada golpe: las piernas empujan, el tronco gira y el brazo remata.
const WORK: Record<string, Work> = {
  '1': { 'delt-front-l': 2, 'triceps-l': 2, 'pec-l': 1, 'serratus-l': 1, 'calves-r': 1 },
  '2': { 'pec-r': 2, 'delt-front-r': 2, 'triceps-r': 2, obliques: 1, 'glutes-r': 1, 'calves-r': 1, 'quads-r': 1 },
  '3': { 'pec-l': 2, 'delt-front-l': 2, 'biceps-l': 1, obliques: 2, 'glutes-l': 1, 'calves-l': 1 },
};
/** Los músculos de un golpe (o de cada momento de una combinación). */
export const strikeWork = (token: string): Work | undefined => { const t = token.trim().toLowerCase(); return WORK[t] ?? WORK[t[0]]; };

/** El segundo en el que llega un golpe suelto: para su imagen quieta. */
export const impactAt = (m: Move) => 0.5 + m.keys.reduce((t, _, i) => t + (m.times?.[i] ?? m.dur), 0) - 0.001;

/** "1-2-3H" → los movimientos que sabe hacer el muñeco (lo que no, se salta). */
export function strikeMoves(tokens: string[]): Move[] {
  return tokens.map((tok) => BY_TOKEN[tok.trim().toLowerCase()]).filter((m): m is Move => !!m);
}

type Box = [number, number, number, number];
/** `view`, de cuerpo entero; `bust`, de cintura para arriba, para las miniaturas. */
type Shot = { camera?: Camera; view?: Box; bust?: Box };
const ABOVE: Shot = { camera: { yaw: -32, pitch: 34 }, view: [-0.98, -1.86, 1.8, 2.05], bust: [-0.86, -1.68, 1.3, 1.3] };
const FRONT: Shot = { camera: { yaw: -22, pitch: 10 }, view: [-0.95, -1.95, 1.9, 2.08], bust: [-0.66, -1.9, 1.3, 1.3] };
const SHOTS: Record<string, Shot> = {
  '3': ABOVE, '3h': ABOVE, '3b': ABOVE, '4': ABOVE, c: ABOVE, slip: FRONT, 'slip inside': { ...FRONT, bust: [-0.86, -1.9, 1.3, 1.3] },
  p: { view: [-1.34, -2, 2.1, 2.1], bust: [-1.22, -1.98, 1.84, 2.02] }, r: { bust: [-1.02, -1.98, 1.84, 2.02] },
};
/** Desde dónde se ve mejor un golpe suelto: los ganchos, desde arriba; las esquivas, de frente. */
export const strikeShot = (token: string): Shot => SHOTS[token.trim().toLowerCase()] ?? {};
export const strikeThumb = (token: string): Pick<Shot, 'camera' | 'view'> => { const s = strikeShot(token); return { camera: s.camera, view: s.bust ?? [-0.99, -1.88, 1.36, 1.3] }; };

/** Una combinación con ganchos, algo más de frente: así se ve cómo cruza el puño. */
export const comboShot = (tokens: string[]): Pick<Shot, 'camera' | 'view'> => (tokens.some((x) => /^\s*[34]/.test(x)) ? { camera: { yaw: -42, pitch: 14 } } : {});

/** ¿Hay muñeco para esta combinación? */
export const canShow = (tokens: string[]) => strikeMoves(tokens).length > 0;
