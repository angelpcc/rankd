// Golpes de boxeo, muay thai y kickboxing para el muñeco (guardia ortodoxa).
// Notación de la biblioteca del temporizador: 1 jab · 2 cruzado · 3 gancho
// delantero · 4 gancho trasero · 5 uppercut delantero · 6 uppercut trasero ·
// 3H / 3B gancho a la cabeza / al cuerpo · Slip / Slip Inside esquivas ·
// R rodillazo · P patada · C codo.
import type { Move, Pose } from './rig';

export const GUARD: Pose = {
  yaw: 30, hip: 30, drop: 0.04, lean: [6, 0],
  lh: [-0.07, 1.5, 0.3], rh: [0.08, 1.5, 0.1],
  le: [-0.3, -1, 0], re: [0.3, -1, 0],
  lf: [-0.14, 0.07, 0.32], rf: [0.18, 0.07, -0.2],
  lk: [-0.2, 0, 1], rk: [0.2, 0, 1],
  feet: [10, 50],
};

const JAB: Move = { id: '1', mark: 'lh', dur: 0.2, hold: 0.06, keys: [{ yaw: 42, hip: 33, lean: [9, 0], lh: [-0.08, 1.52, 0.98], le: [-0.2, -1, 0] }] };
const CROSS: Move = { id: '2', mark: 'rh', dur: 0.24, hold: 0.06, keys: [{ yaw: -28, hip: 2, drop: 0.07, lean: [11, -3], rh: [-0.04, 1.52, 0.98], lh: [-0.1, 1.5, 0.22], rk: [-0.25, 0, 1] }] };
const HOOK_L = (body = false): Move => ({
  id: body ? '3b' : '3', mark: 'lh', dur: 0.2, hold: 0.08,
  keys: [
    { yaw: 42, drop: body ? 0.12 : 0.05, lh: [-0.32, body ? 1.2 : 1.48, 0.38], le: [-1, 0.1, 0] },
    { yaw: -12, hip: 12, drop: body ? 0.16 : 0.06, lean: body ? [12, -10] : [8, -3], lh: [0, body ? 1.12 : 1.46, 0.33], le: [-1, body ? -0.2 : 0.25, 0] },
  ],
});
const HOOK_R: Move = {
  id: '4', mark: 'rh', dur: 0.22, hold: 0.08,
  keys: [
    { yaw: 10, hip: 18, rh: [0.34, 1.48, 0.26], re: [1, 0.1, 0] },
    { yaw: -38, hip: -5, drop: 0.07, lean: [8, 4], rh: [-0.08, 1.46, 0.4], re: [1, 0.25, 0], lh: [-0.1, 1.5, 0.22] },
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
    { yaw: -22, hip: 8, drop: 0.02, lean: [5, -2], rh: [0, 1.52, 0.4], re: [0.1, -1, 0.2], lh: [-0.1, 1.5, 0.22] },
  ],
};
const SLIP: Move = { id: 'slip', dur: 0.24, hold: 0.22, keys: [{ yaw: 14, drop: 0.12, lean: [10, 15] }] };
const SLIP_IN: Move = { id: 'slip_inside', dur: 0.24, hold: 0.22, keys: [{ yaw: 46, drop: 0.12, lean: [10, -15] }] };
const KNEE: Move = {
  id: 'r', mark: 'rf', dur: 0.26, hold: 0.12,
  keys: [{ yaw: 8, hip: 6, drop: -0.03, lean: [-10, 0], lh: [-0.06, 1.36, 0.55], rh: [0.08, 1.36, 0.5], le: [-0.4, -1, 0], re: [0.4, -1, 0], rf: [0.04, 0.62, 0.24], rk: [0, 0.4, 1] }],
};
const KICK: Move = {
  id: 'p', mark: 'rf', dur: 0.24, hold: 0.1,
  keys: [
    { yaw: 10, hip: -15, drop: -0.01, lean: [0, 8], rf: [0.08, 0.6, 0.22], rk: [0, 0.3, 1], rh: [0.25, 1.2, 0] },
    { yaw: -28, hip: -70, drop: -0.02, lean: [-6, 26], rf: [-0.5, 1.05, 0.85], rk: [0.3, 0.7, 0.4], rh: [0.38, 0.98, -0.18], re: [1, 0, -0.3], lh: [-0.1, 1.55, 0.24] },
  ],
};
const ELBOW: Move = { id: 'c', mark: 'lh', dur: 0.2, hold: 0.1, keys: [{ yaw: -10, hip: 15, drop: 0.06, lean: [9, -3], lh: [0.12, 1.48, 0.12], le: [0, 0.25, 1] }] };

const BY_TOKEN: Record<string, Move> = {
  '1': JAB, '2': CROSS, '3': HOOK_L(), '3h': HOOK_L(), '3b': HOOK_L(true), '4': HOOK_R, '5': UPPER_L, '6': UPPER_R,
  slip: SLIP, 'slip inside': SLIP_IN, r: KNEE, p: KICK, c: ELBOW,
};

/** "1-2-3H" → los movimientos que sabe hacer el muñeco (lo que no, se salta). */
export function strikeMoves(tokens: string[]): Move[] {
  return tokens.map((tok) => BY_TOKEN[tok.trim().toLowerCase()]).filter((m): m is Move => !!m);
}

/** ¿Hay muñeco para esta combinación? */
export const canShow = (tokens: string[]) => strikeMoves(tokens).length > 0;
