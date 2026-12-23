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
  id: '4', mark: 'rh', dur: 0.1, flow: true, chain: true, times: [0.17, 0.11, 0.095], hold: 0.055, back: 0.4,
  keys: [
    { yaw: 31, hip: 18, drop: 0.085, root: [0.008, 0, 0.006], lean: [9, 4], ...rear(18, 11), rh: [0.22, 1.455, 0.18], re: [0.9, -0.75, 0], lh: [-0.09, 1.5, 0.3] },
    { yaw: 0, hip: -6, drop: 0.084, root: [-0.012, 0, 0.03], lean: [10, 0], ...rear(42, 27), shrug: 0.008, rh: [0.3, 1.49, 0.4], re: [1, 0, -0.1], lh: [-0.1, 1.505, 0.21] },
    { yaw: -46, hip: -22, drop: 0.078, root: [-0.024, 0, 0.044], lean: [10, -3], ...rear(60, 38), shrug: 0.014, nod: [6, 0], rh: [-0.05, 1.5, 0.52], re: [1, 0.08, 0.1], lh: [-0.1, 1.505, 0.18] },
  ],
};
// El uppercut se carga doblando las rodillas y sube con ellas: el puño baja solo
// hasta el pecho, con el codo pegado, y va por el centro con la palma hacia uno.
const UPPER_L: Move = {
  id: '5', mark: 'lh', dur: 0.1, flow: true, chain: true, times: [0.19, 0.1, 0.09], hold: 0.055, back: 0.36,
  keys: [
    { yaw: 14, hip: 18, drop: 0.135, root: [-0.03, 0, 0.022], lean: [10, -8], lh: [-0.13, 1.25, 0.25], le: [-0.25, -1, -0.3], rh: [0.1, 1.48, 0.11], roll: [45, 0] },
    { yaw: 32, hip: 38, drop: 0.09, root: [-0.018, 0, 0.03], lean: [7, -4], ...lead(22, 10), lh: [-0.11, 1.3, 0.4], le: [-0.2, -1, 0], rh: [0.1, 1.48, 0.11], roll: [80, 0] },
    { yaw: 54, hip: 50, drop: 0.032, root: [-0.004, 0, 0.034], lean: [3, 0], ...lead(40, 22), shrug: 0.012, nod: [4, 0], lh: [-0.02, 1.53, 0.5], le: [-0.12, -1, 0.35], rh: [0.1, 1.48, 0.11], roll: [90, 0] },
  ],
};
const UPPER_R: Move = {
  id: '6', mark: 'rh', dur: 0.1, flow: true, chain: true, times: [0.19, 0.11, 0.095], hold: 0.055, back: 0.4,
  keys: [
    { yaw: 40, hip: 30, drop: 0.13, root: [0.024, 0, -0.004], lean: [10, 7], ...rear(8, 5), rh: [0.17, 1.23, 0.14], re: [0.3, -1, -0.35], lh: [-0.09, 1.5, 0.32], roll: [0, 45] },
    { yaw: 10, hip: 0, drop: 0.09, root: [-0.002, 0, 0.026], lean: [8, 2], ...rear(40, 25), rh: [0.12, 1.29, 0.36], re: [0.2, -1, 0], lh: [-0.1, 1.505, 0.23], roll: [0, 80] },
    { yaw: -34, hip: -18, drop: 0.034, root: [-0.018, 0, 0.05], lean: [4, -3], ...rear(58, 38), shrug: 0.012, nod: [4, 0], rh: [-0.01, 1.53, 0.48], re: [0.12, -1, 0.35], lh: [-0.1, 1.505, 0.19], roll: [0, 90] },
  ],
};
// Esquivar es girar el tronco y doblar las rodillas: hacia fuera entra el hombro
// de delante y el peso cae atrás; hacia dentro, al revés. Las manos no bajan.
const SLIP: Move = {
  id: 'slip', mark: 'head', dur: 0.12, flow: true, chain: true, times: [0.1, 0.13], hold: 0.16, back: 0.34,
  keys: [
    { yaw: 38, hip: 34, drop: 0.08, root: [0.026, 0, -0.004], lean: [9, 7], rk: [0.3, 0, 1] },
    { yaw: 50, hip: 42, drop: 0.13, root: [0.058, 0, -0.012], lean: [12, 15], ...lead(16, 8), rk: [0.36, 0, 1], lh: [-0.07, 1.5, 0.33], rh: [0.1, 1.485, 0.11], nod: [4, -4] },
  ],
};
const SLIP_IN: Move = {
  id: 'slip_inside', mark: 'head', dur: 0.12, flow: true, chain: true, times: [0.1, 0.13], hold: 0.16, back: 0.34,
  keys: [
    { yaw: 18, hip: 22, drop: 0.08, root: [-0.028, 0, 0.012], lean: [9, -7], lk: [-0.28, 0, 1] },
    { yaw: 2, hip: 12, drop: 0.13, root: [-0.06, 0, 0.022], lean: [12, -15], ...rear(18, 12), lk: [-0.34, 0, 1], lh: [-0.1, 1.5, 0.3], rh: [0.1, 1.49, 0.13], nod: [4, 4] },
  ],
};
// Bloqueo alto: los guantes tapan las sienes, los codos bajan juntos y el cuerpo
// se encoge un poco al recibir.
const COVER: Partial<Pose> = { yaw: 14, hip: 20, lh: [-0.085, 1.535, 0.2], rh: [0.11, 1.54, 0.17], le: [0.05, -1, 0.2], re: [0, -1, 0.25], shrug: 0.024, nod: [15, 0] };
const BLOCK: Move = {
  id: 'block', shield: true, dur: 0.15, times: [0.17, 0.07, 0.16], hold: 0.24, back: 0.32,
  keys: [{ ...COVER, drop: 0.085, root: [0, 0, -0.012], lean: [12, 0] }, { ...COVER, drop: 0.105, root: [0.004, 0, -0.045], lean: [9, 1] }, { ...COVER, drop: 0.088, root: [0, 0, -0.018], lean: [12, 0] }],
};
// Rodillazo de atrás: las manos traen la cabeza del rival, la cadera sale hacia
// delante, el tronco se echa atrás y el pie de apoyo queda de puntillas.
const KNEE: Move = {
  id: 'r', mark: 'rk', dur: 0.12, flow: true, chain: true, times: [0.17, 0.13, 0.11, 0.2], hit: 2, back: 0.3,
  keys: [
    { yaw: 20, hip: 18, drop: 0.075, root: [0, 0, 0.012], lean: [8, 0], ...rear(14, 24), lh: [-0.07, 1.54, 0.5], rh: [0.08, 1.54, 0.44], le: [-0.5, -1, 0], re: [0.5, -1, 0] },
    { yaw: 4, hip: -8, drop: 0.02, root: [-0.03, 0, 0.07], lean: [0, -1], ...lead(-14, 12), rf: [0.09, 0.42, 0.06], rk: [0.1, 0.4, 1], lh: [-0.07, 1.47, 0.5], rh: [0.07, 1.47, 0.46], le: [-0.6, -1, 0], re: [0.6, -1, 0], toes: [-12, -50] },
    { yaw: -6, hip: -26, drop: -0.03, root: [-0.045, 0, 0.13], lean: [-15, -2], ...lead(-30, 30), rf: [0.03, 0.78, 0.36], rk: [0, 1, 1], lh: [-0.07, 1.34, 0.44], rh: [0.07, 1.34, 0.42], le: [-0.7, -1, 0], re: [0.7, -1, 0], toes: [-30, -60], nod: [12, 0] },
    { yaw: 10, hip: 4, drop: 0.02, root: [-0.02, 0, 0.05], lean: [2, 0], ...lead(-8, 8), rf: [0.12, 0.36, 0], rk: [0.1, 0.3, 1], lh: [-0.08, 1.47, 0.42], rh: [0.09, 1.46, 0.26], toes: [-8, -40] },
  ],
};
// Patada circular de atrás: el pie de apoyo se abre y gira sobre la punta, la
// rodilla sube doblada, la cadera pasa por encima y entonces se estira la pierna.
const KICK: Move = {
  id: 'p', mark: 'rf', dur: 0.12, flow: true, chain: true, times: [0.17, 0.11, 0.09, 0.1, 0.2], hit: 3, back: 0.32,
  keys: [
    { yaw: 22, hip: 12, drop: 0.05, root: [-0.025, 0, 0.03], lean: [6, -3], ...lead(-38, 10), rf: pivot(GUARD.rf, 50, 34, 26), toes: [-10, -26], feet: [48, 34], lh: [-0.1, 1.5, 0.32], rh: [0.13, 1.44, 0.12] },
    { yaw: 8, hip: -28, drop: 0.006, root: [-0.05, 0, 0.06], lean: [-3, -4], ...lead(-66, 18), rf: [0.3, 0.62, 0.04], rk: [-0.1, 0.45, 0.9], toes: [-18, -55], lh: [-0.1, 1.51, 0.28], rh: [0.22, 1.26, 0.07], re: [0.25, -1, -0.45] },
    { yaw: -10, hip: -64, drop: 0, root: [-0.068, 0, 0.085], lean: [-13, -7], ...lead(-92, 24), rf: [0.33, 0.99, 0.38], rk: [-0.6, 0.3, 0.8], toes: [-24, -60], lh: [-0.1, 1.52, 0.24], rh: [0.3, 1.12, -0.05], re: [0.4, -0.8, -0.55] },
    { yaw: -26, hip: -86, drop: -0.012, root: [-0.075, 0, 0.1], lean: [-21, -8], ...lead(-108, 28), rf: [-0.27, 1.2, 0.98], rk: [-1, 0.45, 0], toes: [-28, -62], lh: [-0.1, 1.53, 0.22], rh: [0.34, 1.02, -0.16], re: [0.8, -0.2, -0.6], nod: [8, 0] },
    { yaw: 2, hip: -34, drop: 0.012, root: [-0.045, 0, 0.055], lean: [-5, -4], ...lead(-60, 14), rf: [0.16, 0.66, 0.24], rk: [-0.2, 0.7, 0.8], toes: [-14, -50], lh: [-0.1, 1.51, 0.28], rh: [0.2, 1.26, 0.1], re: [0.25, -1, -0.35] },
  ],
};
// El codo es un gancho con el brazo cerrado del todo: gira el cuerpo y el codo
// corta en horizontal; la mano se queda cerca del pecho.
const ELBOW: Move = {
  id: 'c', mark: 'le', dur: 0.1, flow: true, chain: true, times: [0.16, 0.1, 0.09], hold: 0.07, back: 0.36,
  keys: [
    { yaw: 12, hip: 16, drop: 0.085, root: [-0.026, 0, 0.02], lean: [10, -4], lh: [-0.13, 1.46, 0.2], le: [-1, -0.35, 0], rh: [0.1, 1.48, 0.11] },
    { yaw: 42, hip: 40, drop: 0.08, root: [-0.014, 0, 0.034], lean: [10, -1], ...lead(30, 15), shrug: 0.01, lh: [-0.05, 1.47, 0.2], le: [-1, 0.1, 0.35], rh: [0.1, 1.48, 0.11] },
    { yaw: 78, hip: 56, drop: 0.074, root: [0.004, 0, 0.04], lean: [10, 2], ...lead(56, 25), shrug: 0.016, nod: [6, 0], lh: [0.1, 1.46, 0.17], le: [-0.2, 0.14, 1], rh: [0.1, 1.48, 0.11] },
  ],
};

const BY_TOKEN: Record<string, Move> = {
  '1': JAB, '2': CROSS, '3': HOOK_L(), '3h': HOOK_L(), '3b': HOOK_L(true), '4': HOOK_R, '5': UPPER_L, '6': UPPER_R,
  slip: SLIP, 'slip inside': SLIP_IN, block: BLOCK, r: KNEE, p: KICK, c: ELBOW,
};

// Lo que trabaja en cada golpe: las piernas empujan, el tronco gira y el brazo remata.
const WORK: Record<string, Work> = {
  '1': { 'delt-front-l': 2, 'triceps-l': 2, 'pec-l': 1, 'serratus-l': 1, 'calves-r': 1 },
  '2': { 'pec-r': 2, 'delt-front-r': 2, 'triceps-r': 2, obliques: 1, 'glutes-r': 1, 'calves-r': 1, 'quads-r': 1 },
  '3': { 'pec-l': 2, 'delt-front-l': 2, 'biceps-l': 1, obliques: 2, 'glutes-l': 1, 'calves-l': 1 },
  '3b': { 'pec-l': 2, 'delt-front-l': 2, 'biceps-l': 1, obliques: 2, quads: 1, 'glutes-l': 1, 'calves-l': 1 },
  '4': { 'pec-r': 2, 'delt-front-r': 2, 'biceps-r': 1, obliques: 2, 'glutes-r': 1, 'calves-r': 1 },
  '5': { 'delt-front-l': 2, 'biceps-l': 2, 'pec-l': 1, obliques: 1, quads: 1, 'calves-l': 1 },
  '6': { 'delt-front-r': 2, 'biceps-r': 2, 'pec-r': 1, obliques: 1, quads: 1, 'glutes-r': 1, 'calves-r': 1 },
  slip: { obliques: 2, quads: 2, abs: 1, glutes: 1 },
  block: { 'delt-front': 2, forearm: 2, biceps: 1, abs: 1, obliques: 1 },
  r: { abs: 2, 'hip-flexors-r': 2, 'quads-r': 2, 'glutes-l': 1, 'calves-l': 1, lats: 1 },
  p: { obliques: 2, 'hip-flexors-r': 2, 'quads-r': 2, abs: 1, 'glute-med-l': 1, 'glutes-l': 1, 'calves-l': 1 },
  c: { 'delt-front-l': 2, 'pec-l': 2, obliques: 2, 'glutes-l': 1, 'calves-l': 1 },
};
/** Los músculos de un golpe (o de cada momento de una combinación). */
export const strikeWork = (token: string): Work | undefined => { const t = token.trim().toLowerCase(); return WORK[t] ?? WORK[t.split(' ')[0]] ?? WORK[t[0]]; };

/** El segundo en el que llega un golpe suelto: para su imagen quieta. */
export const impactAt = (m: Move) => 0.5 + m.keys.slice(0, (m.hit ?? m.keys.length - 1) + 1).reduce((t, _, i) => t + (m.times?.[i] ?? m.dur), 0) - 0.001;

/** "1-2-3H" → los movimientos que sabe hacer el muñeco (lo que no, se salta). */
export function strikeMoves(tokens: string[]): Move[] {
  return tokens.map((tok) => BY_TOKEN[tok.trim().toLowerCase()]).filter((m): m is Move => !!m);
}

const cam = (yaw: number, pitch: number): Camera => ({ yaw, pitch });
// Desde dónde se entiende cada golpe: los ganchos, de frente y desde arriba, que
// es como se ve el codo doblado y el puño cruzando; las esquivas, de frente.
const HOOKS = cam(-18, 28), FRONT = cam(-22, 10);
const SEEN: Record<string, Camera> = { '3': HOOKS, '3h': HOOKS, '3b': HOOKS, '4': HOOKS, c: cam(-46, 22), slip: FRONT, 'slip inside': FRONT, block: cam(-34, 8) };
export const strikeCamera = (token: string): Camera | undefined => SEEN[token.trim().toLowerCase()];
/** Una combinación con ganchos, algo más de frente: así se ve cómo cruza el puño. */
export const comboCamera = (tokens: string[]): Camera | undefined => (tokens.length === 1 ? strikeCamera(tokens[0]) : tokens.some((x) => /^\s*[34]/.test(x)) ? cam(-42, 14) : undefined);

/** ¿Hay muñeco para esta combinación? */
export const canShow = (tokens: string[]) => strikeMoves(tokens).length > 0;
