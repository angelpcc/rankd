// Las máquinas y los bancos del gimnasio, montados con sus piezas de verdad:
// bastidor de tubo rectangular, torre de placas que sube con el movimiento,
// poleas, asientos tapizados, rodillos, raíles, discos y agarres de goma.
import { solve, type Pose, type V3 } from './rig';
import { beam, box, frame, grip, on, pad, roller, spotAt, wheel, wire, type Layer, type Lift, type Spot, type Thing } from './things';

type Hand = 'lh' | 'rh';
/** Las dos mitades iguales de una máquina: k = −1 a su izquierda, 1 a su derecha. */
const both = (f: (k: 1 | -1, h: Hand) => Thing[]): Thing[] => [...f(-1, 'lh'), ...f(1, 'rh')];
const DARK = { dark: true } as const;

/** Una palanca: gira en `from` y acompaña a `to`, siempre con el mismo largo. */
const lever = (from: V3, to: Exclude<Spot, V3>, long: number, w = 0.05): Thing => beam(from, { ...to, reach: [from, long] }, w, w, DARK);

// ── Las placas ──
/** Suben lo que se estira el cable: lo que se aleja `to` de la polea. */
const pulled = (base: Pose, from: V3, to: Spot, k = 1): Lift => { const p = spotAt(to, solve(base), base.item); return { from, to, k, rest: Math.hypot(p[0] - from[0], p[1] - from[1], p[2] - from[2]) }; };
/** Suben lo que se mueve `to` desde la postura de partida. */
const moved = (base: Pose, to: Spot, k = 0.7): Lift => ({ from: spotAt(to, solve(base), base.item), to, rest: 0, k });

/** Torre de placas: montantes, travesaños, pies y la pila con sus guías. `turn`: está a un lado y es ancha de delante a atrás. */
export function tower([x, z]: [number, number], top: number, lift: Lift, turn = false, layer?: Layer): Thing[] {
  const p = (k: number, y: number, d = 0): V3 => (turn ? [x + d, y, z + k] : [x + k, y, z + d]), o = { layer };
  return [
    ...[-0.2, 0.2].flatMap((k) => [beam(p(k, 0.035, -0.2), p(k, 0.035, 0.2), 0.06, 0.055, o), beam(p(k, 0.06), p(k, top), 0.055, 0.055, o)]),
    beam(p(-0.2, 0.075), p(0.2, 0.075), 0.05, 0.05, o), beam(p(-0.23, top), p(0.23, top), 0.07, 0.06, o),
    { t: 'stack', at: p(0, 0.1), top: top - 0.05, lift, turn, layer },
  ];
}

/** Torre con polea. El carro sube y baja por los montantes; el cable va de su rueda a `to`. */
export function pulley(base: Pose, [x, z]: [number, number], y: number, to: Spot, more: { top?: number; end?: Spot; k?: number } = {}): Thing[] {
  const turn = Math.abs(x) > Math.abs(z), f = turn ? -Math.sign(x) : -Math.sign(z), top = more.top ?? 2.1, end = more.end ?? to;
  const p = (k: number, h: number, d = 0): V3 => (turn ? [x + d * f, h, z + k] : [x + k, h, z + d * f]), rim = p(0, y, 0.17), ax: V3 = turn ? [0, 0, 1] : [1, 0, 0];
  return [
    ...tower([x, z], top, pulled(base, rim, to, more.k), turn),
    // El carro, agarrado a los dos montantes, y el brazo de la rueda.
    ...[-0.2, 0.2].map((k) => beam(p(k, y - 0.07, 0.012), p(k, y + 0.07, 0.012), 0.075, 0.075, DARK)), beam(p(-0.2, y, 0.045), p(0.2, y, 0.045), 0.05, 0.05, DARK), beam(p(0, y, 0.05), p(0, y, 0.16), 0.03, 0.045, DARK),
    wire(p(0, y, 0.1), p(0, top - 0.04, 0.02)), wheel(rim, ax), wire(rim, end),
  ];
}
/** La misma, con un estribo en una mano. */
export const oneHand = (base: Pose, at: [number, number], y: number, hand: Hand, axis?: V3): Thing[] => {
  const turn = Math.abs(at[0]) > Math.abs(at[1]), rim: V3 = turn ? [at[0] - Math.sign(at[0]) * 0.17, y, at[1]] : [at[0], y, at[1] - Math.sign(at[1]) * 0.17];
  return [...pulley(base, at, y, on(hand)), { t: 'stirrup', at: hand, to: rim, axis }];
};
/** La cuerda de una polea: el cable hasta el nudo y un cabo a cada mano. */
export const rope = (base: Pose, at: [number, number], y: number, knot: V3, top?: number): Thing[] => [
  ...pulley(base, at, y, on('hands', knot), { top }), { t: 'cord', a: on('hands', knot), b: 'lh' }, { t: 'cord', a: on('hands', knot), b: 'rh' },
];

/** Un poste con su pie, para atar una goma. */
export const post = (x: number, z: number, h = 1.9): Thing[] => [beam([x, 0.035, z - 0.26], [x, 0.035, z + 0.26], 0.07, 0.055), beam([x - 0.2, 0.035, z], [x + 0.2, 0.035, z], 0.07, 0.055), beam([x, 0.05, z], [x, h, z], 0.07)];

// ── Suelo, asientos y bancos ──
/** La viga del suelo, de delante a atrás, y los travesaños donde apoya. */
const floor = (z0: number, z1: number, feet: number[] = [], w = 0.27): Thing[] => [beam([0, 0.045, z0], [0, 0.045, z1], 0.07, 0.06), ...feet.map((z) => beam([-w, 0.035, z], [w, 0.035, z], 0.07, 0.055))];
const seat = (y = 0.44, z0 = -0.16, z1 = 0.18): Thing[] => [beam([0, 0.05, 0.02], [0, y - 0.03, 0.02], 0.075), pad([0, y, z0], [0, y, z1], 0.09, false, 0.36)];
/** El respaldo y la viga que lo sujeta por detrás. */
const back = (y0 = 0.62, y1 = 1.12, z = -0.19): Thing[] => [beam([0, 0.05, z - 0.13], [0, y1 - 0.08, z - 0.13], 0.06), pad([0, y0, z], [0, y1, z - (y1 - y0) * 0.12], 0.08, false, 0.32)];
const chair = (z0 = -0.4): Thing[] => [...floor(z0, 0.3, [z0, 0.3]), ...seat(0.44, -0.1, 0.2), ...back()];
export const CHAIR = chair();
export const SEAT: Thing[] = [...floor(-0.2, 0.24, [-0.2, 0.24]), ...seat()];
/** Asideros a los lados del asiento, que salen del bastidor. */
const rails = (x: number, y: number, z: number, from: number): Thing[] => [beam([-x, from, z], [x, from, z], 0.05), ...both((k) => [beam([k * x, from, z], [k * x, y - 0.03, z], 0.04), grip([k * x, y, z - 0.075], [k * x, y, z + 0.075])])];

/** Un banco plano, de `z0` a `z1`; `y` es la altura a la que queda el cuerpo. */
export const flatBench = (z0 = -0.62, z1 = 0.42, x = 0, y = 0.42): Thing[] => [
  beam([x, y - 0.115, z0 + 0.08], [x, y - 0.115, z1 - 0.08], 0.06),
  ...[z0 + 0.14, z1 - 0.14].flatMap((z) => [beam([x, 0.05, z], [x, y - 0.14, z], 0.06), beam([x - 0.24, 0.035, z], [x + 0.24, 0.035, z], 0.07, 0.055)]),
  pad([x, y - 0.042, z0 + 0.05], [x, y - 0.042, z1 - 0.05], 0.1),
];
/** El mismo banco, atravesado. */
export const crossBench = (z: number, y = 0.42, w = 0.52): Thing[] => [
  beam([-w + 0.08, y - 0.115, z], [w - 0.08, y - 0.115, z], 0.06),
  ...[-w + 0.16, w - 0.16].flatMap((x) => [beam([x, 0.05, z], [x, y - 0.14, z], 0.06), beam([x, 0.035, z - 0.22], [x, 0.035, z + 0.22], 0.07, 0.055)]),
  pad([-w + 0.05, y - 0.042, z], [w - 0.05, y - 0.042, z], 0.1),
];
/** Los soportes de la barra, con su gancho. */
const uprights = (z: number, y: number, x = 0.47): Thing[] => [
  ...both((k) => [beam([k * x, 0.035, z - 0.22], [k * x, 0.035, z + 0.26], 0.07, 0.055), beam([k * x, 0.05, z], [k * x, y + 0.08, z], 0.06), beam([k * x, y - 0.05, z + 0.03], [k * x, y - 0.05, z + 0.12], 0.045, 0.03, DARK), beam([k * x, y - 0.05, z + 0.115], [k * x, y + 0.015, z + 0.115], 0.045, 0.02, DARK)]),
  beam([-x, 0.3, z], [x, 0.3, z], 0.05),
];
export const BENCH = flatBench();
export const PRESS_BENCH = [...uprights(-0.5, 0.98), ...BENCH];
/** Banco inclinado, con su asiento y el respaldo apoyado en el soporte. */
export const INCLINE: Thing[] = [
  ...floor(-0.58, 0.36, [-0.58, 0.36]), beam([0, 0.05, 0.1], [0, 0.34, 0.1], 0.07), beam([0, 0.33, 0.24], [0, 0.33, -0.14], 0.06), beam([0, 0.05, -0.5], [0, 0.72, -0.42], 0.06),
  pad([0, 0.4, 0.0], [0, 0.42, 0.26], 0.09, false, 0.3), pad([0, 0.47, -0.12], [0, 0.95, -0.52], 0.09, false, 0.3),
];
export const PRESS_INCLINE = [...uprights(-0.66, 1.2), ...INCLINE];
export const DECLINE: Thing[] = [
  ...uprights(-0.52, 0.86), ...floor(-0.4, 0.62, [0.62]), beam([0, 0.05, 0.24], [0, 0.47, 0.24], 0.07), beam([0, 0.05, -0.34], [0, 0.27, -0.34], 0.06), beam([0, 0.45, 0.28], [0, 0.6, 0.6], 0.05), beam([0, 0.05, 0.6], [0, 0.6, 0.6], 0.05),
  pad([0, 0.55, 0.28], [0, 0.29, -0.5], 0.09, false, 0.3), roller([-0.2, 0.66, 0.6], [0.2, 0.66, 0.6], 0.05), roller([-0.2, 0.44, 0.66], [0.2, 0.44, 0.66], 0.05),
];

/** Banco inclinado para apoyar el pecho, con los pies detrás. */
export const CHEST_BENCH: Thing[] = [...floor(-0.42, 0.46, [-0.42, 0.46]), beam([0, 0.05, 0.14], [0, 0.72, 0.1], 0.065), beam([0, 0.4, -0.2], [0, 0.88, 0.26], 0.06), pad([0, 0.42, -0.28], [0, 0.98, 0.26], 0.1, false, 0.28)];
/** Una barra baja, a la altura de la cintura. */
export const LOW_BAR: Thing[] = [...both((k) => [beam([k * 0.66, 0.035, -0.76], [k * 0.66, 0.035, 0.04], 0.07, 0.055), beam([k * 0.66, 0.05, -0.36], [k * 0.66, 1.35, -0.36], 0.065), beam([k * 0.66, 0.95, -0.42], [k * 0.66, 0.95, -0.3], 0.085, 0.085, DARK)]), beam([-0.66, 0.05, -0.74], [0.66, 0.05, -0.74], 0.06), frame([-0.66, 0.95, -0.36], [0.66, 0.95, -0.36], 0.034)];

/** El trineo: dos patines, travesaños y los discos ensartados en su eje. */
export const sled = (z: number): Thing[] => [
  ...both((k) => [beam([k * 0.27, 0.045, z], [k * 0.27, 0.045, z + 0.86], 0.07, 0.07, DARK), beam([k * 0.27, 0.05, z + 0.85], [k * 0.27, 0.15, z + 0.95], 0.07, 0.05, DARK)]),
  ...[0.18, 0.43, 0.68].map((d) => beam([-0.27, 0.09, z + d], [0.27, 0.09, z + d], 0.06, 0.05, DARK)), { t: 'plates', at: [0, 0.145, z + 0.43], r: 0.21, axis: [0, 1, 0], count: 3 },
];
/** Los dos palos altos para empujarlo. */
export const sledPoles = (z: number): Thing[] => both((k) => [frame([k * 0.24, 0.08, z], [k * 0.24, 1.06, z], 0.042), beam([k * 0.24, 0.42, z], [k * 0.27, 0.08, z + 0.3], 0.04, 0.04, DARK)]);

// ── Barra de dominadas y paralelas ──
export const PULL_BAR: Thing[] = [
  ...both((k) => [beam([k * 0.68, 0.035, -0.4], [k * 0.68, 0.035, 0.4], 0.07, 0.055), beam([k * 0.68, 0.05, 0], [k * 0.68, 2.3, 0], 0.07)]),
  frame([-0.65, 2.24, 0], [0.65, 2.24, 0], 0.04),
];
/** Las paralelas salen hacia delante de un bastidor que queda a la espalda. */
export const DIP_BARS: Thing[] = [
  ...both((k) => [beam([k * 0.27, 0.035, -0.62], [k * 0.27, 0.035, 0.3], 0.07, 0.055), beam([k * 0.27, 0.05, -0.42], [k * 0.27, 1.33, -0.42], 0.065), frame([k * 0.26, 1.3, -0.42], [k * 0.26, 1.3, 0.22], 0.045), beam([k * 0.27, 0.98, -0.4], [k * 0.265, 1.27, -0.16], 0.04), grip([k * 0.26, 1.3, -0.1], [k * 0.26, 1.3, 0.2])]),
  beam([-0.27, 0.5, -0.42], [0.27, 0.5, -0.42], 0.06), beam([-0.27, 1.1, -0.42], [0.27, 1.1, -0.42], 0.06),
];
/** La ayuda: una plataforma para las rodillas que empuja hacia arriba. Al subir, las placas bajan. */
const helper = (base: Pose, at: [number, number], arm: V3, long: number): Thing[] => [
  ...tower(at, 1.45, { ...moved(base, on('knees'), -0.8), plus: 0.42 }, Math.abs(at[0]) > Math.abs(at[1])),
  lever(arm, { on: 'knees', off: [0, -0.16, 0.02] }, long, 0.055), pad(on('knees', [-0.17, -0.105, 0.02]), on('knees', [0.17, -0.105, 0.02]), 0.075, false, 0.26),
];
export const assistedPull = (base: Pose): Thing[] => [
  ...both((k) => [beam([k * 0.6, 0.035, -0.3], [k * 0.6, 0.035, 0.85], 0.07, 0.055), beam([k * 0.6, 0.05, 0.6], [k * 0.6, 2.28, 0.6], 0.07), beam([k * 0.6, 2.26, 0.6], [k * 0.6, 2.26, -0.03], 0.06)]),
  beam([-0.6, 2.26, 0.6], [0.6, 2.26, 0.6], 0.06), frame([-0.6, 2.24, 0], [0.6, 2.24, 0], 0.04), ...helper(base, [0, 0.72], [0, 0.88, 0.6], 0.6),
];
export const assistedDip = (base: Pose): Thing[] => [...DIP_BARS, ...helper(base, [-0.86, 0.1], [-0.72, 0.62, 0.1], 0.76)];

// ── Poleas con asiento ──
/** Jalón al pecho: el rodillo sujeta los muslos y el cable cae de una viga. */
export const pulldown = (base: Pose, to: Spot = on('hands')): Thing[] => {
  const rim: V3 = [0, 1.8, 0.14];
  return [
    ...floor(-0.24, 0.66, [-0.24]), ...seat(), beam([0, 0.05, 0.4], [0, 0.72, 0.4], 0.055), beam([0, 0.7, 0.4], [0, 0.7, 0.3], 0.045), roller([-0.23, 0.69, 0.3], [0.23, 0.69, 0.3], 0.055),
    ...tower([0, 0.74], 1.92, pulled(base, rim, to)), beam([0, 1.91, 0.74], [0, 1.91, 0.06], 0.065, 0.075), beam([0, 1.89, 0.14], [0, 1.8, 0.14], 0.035, 0.05, DARK), wheel(rim), wire([0, 1.85, 0.18], [0, 1.85, 0.72]), wire(rim, to),
  ];
};
/** Remo en polea baja: banco largo, planchas para los pies y la torre delante. */
export const lowRow = (base: Pose, to: Spot = on('hands')): Thing[] => {
  const rim: V3 = [0, 0.62, 1.02];
  return [
    ...floor(-0.3, 1.0, [-0.3]), beam([0, 0.34, -0.24], [0, 0.34, 0.5], 0.065), beam([0, 0.05, -0.1], [0, 0.32, -0.1], 0.065), beam([0, 0.05, 0.42], [0, 0.32, 0.42], 0.065), pad([0, 0.44, -0.26], [0, 0.44, 0.44], 0.09, false, 0.34),
    beam([-0.24, 0.2, 0.9], [0.24, 0.2, 0.9], 0.05), ...both((k) => [{ t: 'deck', a: [k * 0.14, 0.08, 0.83], b: [k * 0.14, 0.38, 0.9], wide: 0.17 }]),
    ...tower([0, 1.16], 1.32, pulled(base, rim, to)), beam([0, 0.62, 1.12], [0, 0.62, 1.03], 0.035, 0.05, DARK), beam([-0.2, 0.62, 1.12], [0.2, 0.62, 1.12], 0.05, 0.05, DARK), wheel(rim), wire(rim, to),
  ];
};

// ── Máquinas de empujar y de remar ──
/** Los brazos cuelgan de un eje alto, delante de la torre. */
const hung = (base: Pose, px: number, py: number, pz: number, z: number, k0: number, arm: (k: 1 | -1, h: Hand) => Thing[]): Thing[] => [
  ...tower([0, z], py + 0.1, moved(base, on('rh'), k0)), beam([0, py, z], [0, py, pz], 0.07), frame([-px - 0.05, py, pz], [px + 0.05, py, pz], 0.05), ...both(arm),
];
/** Agarre atravesado, con el brazo por fuera de la mano. */
const across = (k: number, h: Hand): Thing => grip(on(h, [-0.055 * k, 0, 0]), on(h, [0.09 * k, 0, 0]));
/** Agarre de pie, con el brazo por arriba. */
const upright = (h: Hand): Thing => grip(on(h, [0, -0.075, 0]), on(h, [0, 0.1, 0]));
export const pressAbove = (base: Pose): Thing[] => [
  ...floor(-0.62, 0.32, [0.32]), ...seat(0.44, -0.1, 0.2), ...back(),
  ...hung(base, 0.4, 1.62, -0.32, -0.68, 0.7, (k, h) => [lever([k * 0.42, 1.62, -0.32], { on: h, off: [0.1 * k, 0, 0] }, 0.8), across(k, h)]),
];
export const pressBelow = (y: number, z: number, long: number) => (base: Pose): Thing[] => [
  ...floor(-0.62, 0.32, [0.32]), ...seat(0.44, -0.1, 0.2), ...back(), beam([0, 0.8, -0.32], [0, 0.8, -0.68], 0.06), ...tower([0, -0.68], 1.55, moved(base, on('rh'), 0.7)),
  beam([0, 0.05, z], [0, y, z], 0.06), frame([-0.46, y, z], [0.46, y, z], 0.05),
  ...both((k, h) => [lever([k * 0.42, y, z], { on: h, off: [0.1 * k, 0, 0] }, long), wheel([k * 0.45, y, z], [1, 0, 0], 0.05), across(k, h)]),
];
/** Press de hombro: el eje queda bajo y detrás, y los brazos suben con las manos. */
export const overheadMachine = (base: Pose): Thing[] => [
  ...floor(-0.62, 0.32, [0.32]), ...seat(0.44, -0.1, 0.2), ...back(), ...tower([0, -0.68], 1.5, moved(base, on('rh'), 0.7)),
  ...[-0.2, 0.2].map((x) => beam([x, 1.2, -0.68], [x, 1.2, -0.56], 0.055)), frame([-0.44, 1.2, -0.57], [0.44, 1.2, -0.57], 0.05),
  ...both((k, h) => [lever([k * 0.4, 1.2, -0.57], { on: h, off: [0.1 * k, 0, 0] }, 0.67), across(k, h)]),
];
/** Contractor: dos brazos que giran por arriba. Del revés, con el pecho en el cojín, para el hombro de atrás. */
export const pecDeck = (base: Pose, reverse = false): Thing[] => {
  const pz = reverse ? 0.01 : -0.08, z = reverse ? 0.66 : -0.68, y = 1.6;
  return [
    ...floor(reverse ? -0.26 : -0.62, reverse ? 0.6 : 0.32, [reverse ? -0.26 : 0.32]),
    ...(reverse ? [...seat(), beam([0, 0.05, 0.38], [0, 0.9, 0.34], 0.06), pad([0, 0.7, 0.21], [0, 1.04, 0.23], 0.1, false, 0.28)] : [...seat(0.44, -0.1, 0.2), ...back()]),
    ...hung(base, 0.12, y, pz, z, 0.45, (k, h) => [beam([k * 0.12, y - 0.07, pz], { on: h, y: y - 0.07 }, 0.045, 0.045, DARK), wheel([k * 0.12, y - 0.045, pz], [0, 1, 0], 0.05), beam({ on: h, y: y - 0.06 }, on(h, [0, 0.09, 0]), 0.036, 0.036, DARK), upright(h)]),
  ];
};
/** Remo en máquina: el pecho en el cojín y los brazos colgando de la torre de delante. */
export const rowMachine = (base: Pose): Thing[] => [
  ...floor(-0.26, 0.86, [-0.26]), ...seat(), beam([0, 0.05, 0.4], [0, 0.86, 0.31], 0.06), pad([0, 0.72, 0.2], [0, 1.0, 0.22], 0.09, false, 0.26),
  ...tower([0, 0.94], 1.5, moved(base, on('rh'), 0.8)), beam([0, 0.05, 0.54], [0, 0.16, 0.54], 0.06), frame([-0.36, 0.16, 0.54], [0.36, 0.16, 0.54], 0.05),
  ...both((k, h) => [lever([k * 0.32, 0.16, 0.54], { on: h, off: [0, -0.07, 0] }, 0.68), wheel([k * 0.35, 0.16, 0.54], [1, 0, 0], 0.05), upright(h)]),
];
/** Elevaciones laterales: los codos empujan dos rodillos que giran a la altura del hombro. */
export const lateralMachine = (base: Pose): Thing[] => [
  ...floor(-0.62, 0.24, [0.24]), ...seat(), ...tower([0, -0.68], 1.5, moved(base, on('re'), 0.7)), beam([0, 1.04, -0.68], [0, 1.04, -0.26], 0.07), frame([-0.24, 1.04, -0.26], [0.24, 1.04, -0.26], 0.05), pad([0, 0.66, -0.2], [0, 0.94, -0.2], 0.08, false, 0.26),
  ...(['le', 're'] as const).flatMap((e, i) => { const k = i ? 1 : -1; return [beam([k * 0.2, 1.04, -0.26], { on: e, bone: [0.05, -0.06], out: 0.1 * k }, 0.05, 0.05, DARK), roller({ on: e, bone: [-0.03, 0], out: 0.085 * k }, { on: e, bone: [0.12, 0], out: 0.085 * k }, 0.042)]; }),
  ...both((k, h) => [beam({ on: k > 0 ? 're' : 'le', out: 0.09 * k }, on(h, [0.055 * k, 0, 0.02]), 0.035, 0.035, DARK), grip(on(h, [0, -0.07, 0]), on(h, [0, 0.08, 0]))]),
];
/** Fondos sentado: los brazos salen de detrás del asiento y se empujan hacia abajo. */
export const dipMachine = (base: Pose): Thing[] => [
  ...floor(-0.62, 0.32, [0.32]), ...seat(), ...back(0.6, 0.9, -0.2), ...tower([0, -0.72], 1.45, moved(base, on('rh'), 0.7)), beam([0, 0.44, -0.72], [0, 0.44, -0.46], 0.07), frame([-0.36, 0.44, -0.46], [0.36, 0.44, -0.46], 0.05),
  ...both((k, h) => [beam([k * 0.32, 0.44, -0.46], on(h, [0.07 * k, 0, -0.09]), 0.05, 0.05, DARK), grip(on(h, [0, 0, -0.09]), on(h, [0, 0, 0.09]))]),
];
/** Pullover: la barra gira alrededor de los hombros. */
export const pulloverMachine = (base: Pose): Thing[] => [
  ...floor(-0.62, 0.32, [0.32]), ...seat(0.44, -0.1, 0.2), ...back(), ...tower([0, -0.72], 1.5, moved(base, on('rh'), 0.35)), beam([-0.38, 1.0, -0.68], [0.38, 1.0, -0.68], 0.06),
  ...both((k) => [beam([k * 0.38, 1.0, -0.68], [k * 0.38, 1.0, -0.02], 0.055), lever([k * 0.34, 1.0, -0.02], { on: 'hands', x: k * 0.32 }, 0.53, 0.045), wheel([k * 0.36, 1.0, -0.02], [1, 0, 0], 0.085)]), { t: 'bar', half: 0.33 },
];
/** Encogimientos: dos palancas con discos, una a cada lado del cuerpo. */
export const shrugMachine = (): Thing[] => [
  beam([-0.37, 0.045, 0.78], [0.37, 0.045, 0.78], 0.07, 0.06), beam([-0.37, 0.4, 0.78], [0.37, 0.4, 0.78], 0.06),
  ...both((k, h) => { const from: V3 = [k * 0.37, 0.42, 0.74], at = (more: number): Spot => ({ on: h, off: [k * 0.1, 0, 0], past: [from, more] }); return [
    beam([k * 0.37, 0.035, 0.95], [k * 0.37, 0.035, -0.3], 0.07, 0.055), beam([k * 0.37, 0.05, 0.78], [k * 0.37, 0.46, 0.78], 0.065), beam(from, at(0.36), 0.055, 0.055, DARK), beam(on(h), on(h, [k * 0.1, 0, 0]), 0.03, 0.03, DARK), grip(on(h, [0, 0, -0.08]), on(h, [0, 0, 0.08])), { t: 'plates', at: at(0.3), r: 0.17, axis: [k, 0, 0], count: 1 },
  ]; }),
];

// ── Multipower ──
/** La barra corre por dos guías. `z`: por dónde pasa. */
export const smith = (z: number, top = 2.05): Thing[] => [
  ...both((k) => [
    beam([k * 0.56, 0.035, z - 0.62], [k * 0.56, 0.035, z + 0.5], 0.08, 0.06), beam([k * 0.56, 0.05, z - 0.2], [k * 0.56, top + 0.03, z - 0.2], 0.075), beam([k * 0.56, top, z - 0.2], [k * 0.56, top, z + 0.05], 0.06), frame([k * 0.56, 0.07, z], [k * 0.56, top - 0.02, z], 0.036),
    beam({ on: 'hands', x: k * 0.56, z, off: [0, -0.07, 0] }, { on: 'hands', x: k * 0.56, z, off: [0, 0.07, 0] }, 0.065, 0.065, DARK),
  ]),
  beam([-0.56, top, z - 0.2], [0.56, top, z - 0.2], 0.07), beam([-0.56, 0.045, z - 0.6], [0.56, 0.045, z - 0.6], 0.07, 0.06), { t: 'bar', plates: 0.17, half: 0.76 },
];

// ── Bíceps ──
/** Banco predicador: asiento y cojín inclinado para los brazos. */
export const PREACHER: Thing[] = [...floor(-0.3, 0.56, [-0.3, 0.56]), ...seat(0.44, -0.24, 0.1), beam([0, 0.05, 0.4], [0, 0.66, 0.29], 0.065), { t: 'pad', a: [0, 0.817, 0.118], b: [0, 0.618, 0.355], w: 0.09, wide: 0.54, arms: true }];
export const preacherMachine = (base: Pose): Thing[] => [
  ...PREACHER, ...floor(-0.62, -0.2), ...tower([0, -0.68], 1.35, moved(base, on('rh'), 0.7)),
  ...both((k) => [beam([k * 0.34, 0.05, 0.272], [k * 0.34, 0.79, 0.272], 0.055), beam([k * 0.34, 0.045, 0.272], [0, 0.045, 0.272], 0.06), lever([k * 0.34, 0.815, 0.272], { on: 'hands', x: k * 0.31 }, 0.3, 0.045), wheel([k * 0.365, 0.815, 0.272], [1, 0, 0], 0.07)]), { t: 'bar', half: 0.32 },
];

// ── Prensas y hack ──
/** Prensa a 45°: la plataforma, con sus discos, corre por dos raíles. `who`: la parte del pie que empuja. */
export const legPress = (who: 'feet' | 'toes'): Thing[] => {
  const [y, z] = who === 'feet' ? [0, 0] : [-0.06, 0.08], s = (dy: number, dz: number, x?: number): Spot => ({ on: who, off: [0, y + dy, z + dz], x });
  return [
    ...both((k) => [
      beam([k * 0.31, 0.045, -0.72], [k * 0.31, 0.045, 1.42], 0.07, 0.06), beam([k * 0.31, 0.05, 1.36], [k * 0.31, 1.3, 1.36], 0.065), beam([k * 0.31, 0.05, 0.3], [k * 0.31, 0.26, 0.3], 0.065), frame([k * 0.31, 0.2, 0.25], [k * 0.31, 1.34, 1.39], 0.05),
      beam(s(-0.2, 0.31, k * 0.31), s(0.14, 0.65, k * 0.31), 0.085, 0.085, DARK), beam(s(-0.05, 0.2, k * 0.2), s(-0.2, 0.33, k * 0.31), 0.05, 0.05, DARK), beam(s(0.2, 0.0, k * 0.2), s(0.02, 0.5, k * 0.31), 0.05, 0.05, DARK),
      { t: 'plates', at: s(0.1, 0.42, k * 0.4), r: 0.19, axis: [k, 0, 0], count: 2 },
      beam([k * 0.27, 0.32, 0.02], [k * 0.27, 0.53, 0.02], 0.04), grip([k * 0.27, 0.56, -0.07], [k * 0.27, 0.56, 0.1]),
    ]),
    beam([-0.31, 0.045, -0.7], [0.31, 0.045, -0.7], 0.07, 0.06), beam([-0.31, 1.3, 1.36], [0.31, 1.3, 1.36], 0.06), beam([-0.31, 0.27, 0.02], [0.31, 0.27, 0.02], 0.06), beam([0, 0.05, 0.02], [0, 0.27, 0.02], 0.065), beam([0, 0.05, -0.62], [0, 0.6, -0.54], 0.06), beam([-0.31, 0.045, 0.02], [0.31, 0.045, 0.02], 0.06),
    { t: 'deck', a: s(-0.07, 0.2), b: s(0.31, -0.18), wide: 0.52 },
    pad([0, 0.33, -0.08], [0, 0.35, 0.16], 0.09, false, 0.4), pad([0, 0.34, -0.14], [0, 0.72, -0.62], 0.1, false, 0.4),
  ];
};
/** Prensa horizontal: el asiento queda quieto y la plataforma se aleja por sus guías. */
export const flatPress = (base: Pose): Thing[] => [
  ...floor(-0.62, 1.32, [0.34, 1.32]), ...seat(0.44, -0.1, 0.2), ...back(), ...tower([0, -0.68], 1.45, moved(base, on('feet'), 0.7)), ...rails(0.26, 0.63, 0.08, 0.36),
  ...both((k) => [frame([k * 0.2, 0.24, 0.4], [k * 0.2, 0.24, 1.32], 0.045), beam([k * 0.2, 0.05, 1.32], [k * 0.2, 0.26, 1.32], 0.055), beam([k * 0.2, 0.05, 0.42], [k * 0.2, 0.26, 0.42], 0.055), beam({ on: 'feet', x: k * 0.2, y: 0.25, off: [0, 0, 0.06] }, { on: 'feet', x: k * 0.2, y: 0.25, off: [0, 0, 0.32] }, 0.07, 0.07, DARK), beam({ on: 'feet', x: k * 0.2, y: 0.26, off: [0, 0, 0.3] }, { on: 'feet', x: k * 0.2, off: [0, 0.12, 0.13] }, 0.05, 0.05, DARK)]),
  { t: 'deck', a: on('feet', [0, -0.16, 0.1]), b: on('feet', [0, 0.3, 0.1]), wide: 0.52 },
];
/** Hack: el respaldo sube y baja por dos raíles inclinados. */
export const hackSquat = (): Thing[] => {
  const slide = (p: 'pelvis' | 'neck', x?: number, more = 0): Spot => ({ on: p, off: [0, -0.12 + more * 0.866, -0.2 - more * 0.5], x });
  return [
    ...both((k) => [
      beam([k * 0.31, 0.045, -1.02], [k * 0.31, 0.045, 0.66], 0.07, 0.06), beam([k * 0.31, 0.05, -0.94], [k * 0.31, 1.66, -0.94], 0.065), frame([k * 0.31, 0.1, -0.03], [k * 0.31, 1.72, -0.965], 0.05),
      beam(slide('pelvis', k * 0.31), slide('neck', k * 0.31, 0.05), 0.085, 0.085, DARK), pad(on(k > 0 ? 'rs' : 'ls', [0, 0.085, -0.13]), on(k > 0 ? 'rs' : 'ls', [0, 0.1, 0.05]), 0.075, true, 0.13), beam(slide('neck', k * 0.31), on(k > 0 ? 'rs' : 'ls', [0, 0.12, -0.12]), 0.05, 0.05, DARK),
      { t: 'plates', at: slide('neck', k * 0.41, -0.12), r: 0.17, axis: [k, 0, 0], count: 2 },
    ]),
    beam([-0.31, 1.64, -0.94], [0.31, 1.64, -0.94], 0.06), beam([-0.31, 0.045, -1.0], [0.31, 0.045, -1.0], 0.07, 0.06), beam([-0.31, 0.045, 0.6], [0.31, 0.045, 0.6], 0.07, 0.06), beam(slide('neck', -0.31), slide('neck', 0.31), 0.06, 0.06, DARK), beam(slide('pelvis', -0.31), slide('pelvis', 0.31), 0.06, 0.06, DARK),
    { t: 'deck', a: [0, 0.01, 0.2], b: [0, 0.195, 0.68], wide: 0.62 }, pad(on('pelvis', [0, -0.12, -0.08]), on('neck', [0, 0.1, -0.2]), 0.09, false, 0.36),
  ];
};

// ── Pierna, de una articulación ──
/** El asiento alto de estas máquinas, con sus asideros. */
const highSeat = (z0 = -0.62): Thing[] => [...floor(z0, 0.36, [0.36]), beam([0, 0.05, 0.06], [0, 0.5, 0.06], 0.08), pad([0, 0.55, -0.1], [0, 0.55, 0.32], 0.1, false, 0.4), beam([0, 0.5, -0.36], [0, 1.12, -0.38], 0.06), beam([0, 0.05, -0.36], [0, 0.52, -0.36], 0.065), pad([0, 0.72, -0.2], [0, 1.24, -0.3], 0.09, false, 0.34), ...rails(0.27, 0.72, 0.04, 0.44)];
/** El rodillo de los tobillos (`front`: por delante o por detrás) y su palanca, con el eje en la rodilla. */
const shinArm = (axis: V3, front: number): Thing[] => [
  beam(axis, { on: 'rf', off: [axis[0] - 0.13, 0, 0], bone: [0.07, front] }, 0.05, 0.05, DARK), wheel(axis, [1, 0, 0], 0.075), roller({ on: 'lf', bone: [0.07, front] }, { on: 'rf', bone: [0.07, front] }, 0.058, 0.05),
];
export const extensionMachine = (base: Pose): Thing[] => [...highSeat(), ...tower([0, -0.72], 1.45, moved(base, on('rf'), 0.45)), beam([0.27, 0.44, 0.06], [0.27, 0.63, 0.44], 0.05), ...shinArm([0.27, 0.65, 0.46], 0.1)];
export const curlMachine = (base: Pose): Thing[] => [...highSeat(), ...tower([0, -0.72], 1.45, moved(base, on('rf'), 0.45)), beam([0.27, 0.44, 0.06], [0.27, 0.63, 0.44], 0.05), ...shinArm([0.27, 0.65, 0.46], -0.1), beam([0.27, 0.65, 0.42], [0.27, 0.8, 0.32], 0.04, 0.04, DARK), roller([-0.2, 0.81, 0.32], [0.24, 0.81, 0.32], 0.055)];
export const lyingCurlMachine = (base: Pose): Thing[] => [
  beam([0, 0.045, -0.5], [0, 0.045, 0.62], 0.07, 0.06), beam([-0.27, 0.035, -0.5], [0.27, 0.035, -0.5], 0.07, 0.055), beam([-0.27, 0.035, 0.62], [0.27, 0.035, 0.62], 0.07, 0.055), beam([0, 0.05, 0.42], [0, 0.38, 0.42], 0.065), beam([0, 0.05, -0.32], [0, 0.38, -0.32], 0.065), beam([0, 0.38, -0.4], [0, 0.38, 0.5], 0.065),
  pad([0, 0.47, -0.38], [0, 0.47, -0.02], 0.1, false, 0.4), pad([0, 0.47, 0.12], [0, 0.47, 0.56], 0.1, false, 0.4),
  beam([0, 0.38, -0.36], [0.27, 0.45, -0.44], 0.05), beam([0.27, 0.44, -0.44], [0.27, 0.6, -0.51], 0.05), ...shinArm([0.27, 0.6, -0.51], -0.1),
  beam([-0.2, 0.32, 0.5], [0.2, 0.32, 0.5], 0.045), ...both((k) => [grip([k * 0.2, 0.36, 0.48], [k * 0.2, 0.36, 0.64])]), ...tower([-0.6, 0.34], 1.2, moved(base, on('rf'), 0.45), true),
];
/** Gemelos de pie: los hombros empujan dos cojines y las puntas apoyan en el escalón. */
export const calfMachine = (base: Pose): Thing[] => [
  box([0, 0, 0.2], [0.6, 0.17, 0.28], true), beam([0, 0.045, 0.3], [0, 0.045, 0.72], 0.07, 0.06), ...tower([0, 0.78], 1.72, moved(base, on('neck'), 1)), frame([-0.24, 1.5, 0.7], [0.24, 1.5, 0.7], 0.05),
  ...both((k) => { const s = k > 0 ? 'rs' : 'ls'; return [lever([k * 0.19, 1.5, 0.7], { on: s, off: [0, 0.125, 0.12] }, 0.66), pad(on(s, [0, 0.105, -0.07]), on(s, [0, 0.105, 0.1]), 0.08, true, 0.13)]; }),
];
/** Gemelos sentado: el cojín va sobre los muslos y la palanca lleva los discos. */
export const seatedCalfMachine = (): Thing[] => {
  const from: V3 = [0, 0.72, 1.04], arm: Spot = on('knees', [0, 0.18, -0.05]);
  return [
    ...floor(-0.2, 1.06, [-0.2, 1.06]), ...seat(), beam([-0.24, 0.035, 0.6], [0.24, 0.035, 0.6], 0.07, 0.055), { t: 'deck', a: [0, 0.095, 0.48], b: [0, 0.095, 0.7], wide: 0.52 }, ...[-0.07, 0.07].map((x) => beam([x, 0.05, 1.05], [x, 0.76, 1.05], 0.045)), beam(from, arm, 0.055, 0.055, DARK),
    ...both((k) => [{ t: 'plates', at: { on: 'knees', off: [k * 0.1, 0.18, -0.05], past: [from, -0.28] }, r: 0.15, axis: [k, 0, 0], count: 1 }]),
    pad(on('lk', [-0.05, 0.115, -0.06]), on('rk', [0.05, 0.115, -0.06]), 0.1, true, 0.17),
  ];
};
/** Abductores y aductores: un cojín por fuera (o por dentro) de cada rodilla. `z`: dónde va la torre. */
export const hipMachine = (base: Pose, outside: boolean, z: number): Thing[] => [
  ...highSeat(z < 0 ? -0.62 : -0.4), ...(z > 0 ? floor(0.3, z - 0.06) : []), ...tower([0, z], 1.45, moved(base, on('rk'), 0.8)),
  ...(['lk', 'rk'] as const).flatMap((p, i): Thing[] => { const k = i ? 1 : -1, x = (outside ? 0.115 : -0.1) * k; return [beam(outside ? [k * 0.26, 0.42, 0.04] : [k * 0.03, 0.42, 0.09], on(p, [x * 1.25, -0.2, 0]), 0.05, 0.05, DARK), beam(on(p, [x * 1.25, -0.22, 0]), on(p, [x * 1.25, 0.02, 0]), 0.045, 0.045, DARK), { t: 'pad', a: on(p, [x, 0.02, -0.13]), b: on(p, [x, 0.02, 0.05]), w: 0.08, wide: 0.17, side: true, front: outside === (z > 0) ? undefined : true }]; }),
];
/** Hip thrust: la espalda en el cojín y el rodillo sobre la cadera. */
export const thrustMachine = (): Thing[] => {
  const from: V3 = [0, 0.4, -0.82], bar = (x: number, more = 0): Spot => ({ on: 'pelvis', off: [x, 0.18, 0.03], past: [[x, from[1], from[2]], more] });
  return [
    ...both((k) => [beam([k * 0.4, 0.045, -0.95], [k * 0.4, 0.045, 0.78], 0.07, 0.06), beam([k * 0.4, 0.05, -0.82], [k * 0.4, 0.44, -0.82], 0.065), beam([k * 0.4, 0.4, -0.82], bar(k * 0.4, 0.42), 0.055, 0.055, DARK), { t: 'plates', at: bar(k * 0.48, 0.36), r: 0.17, axis: [k, 0, 0], count: 1 }]),
    beam([-0.4, 0.045, -0.9], [0.4, 0.045, -0.9], 0.07, 0.06), beam([-0.4, 0.24, -0.6], [0.4, 0.24, -0.6], 0.06), beam([-0.4, 0.05, -0.6], [-0.4, 0.26, -0.6], 0.06), beam([0.4, 0.05, -0.6], [0.4, 0.26, -0.6], 0.06), pad([-0.3, 0.345, -0.56], [0.3, 0.345, -0.56], 0.12, false, 0.26),
    { t: 'deck', a: [0, 0.02, 0.24], b: [0, 0.02, 0.76], wide: 0.7 }, roller(bar(-0.26), bar(0.26), 0.068, 0),
  ];
};

/** Curl nórdico: el rodillo que sujeta los tobillos, atornillado a su base. */
export const NORDIC: Thing[] = [beam([-0.34, 0.035, -0.42], [0.34, 0.035, -0.42], 0.08, 0.055), ...both((k) => [beam([k * 0.34, 0.035, -0.62], [k * 0.34, 0.035, -0.2], 0.07, 0.055), beam([k * 0.34, 0.05, -0.42], [k * 0.34, 0.23, -0.42], 0.05)]), roller([-0.29, 0.195, -0.42], [0.29, 0.195, -0.42], 0.055, 0, 'front')];

// ── Tronco ──
/** Banco de lumbares a 45°. */
export const HYPER: Thing[] = [
  beam([0, 0.045, 0.42], [0, 0.045, -0.78], 0.07, 0.06), beam([-0.27, 0.035, 0.42], [0.27, 0.035, 0.42], 0.07, 0.055), beam([-0.27, 0.035, -0.78], [0.27, 0.035, -0.78], 0.07, 0.055), beam([0, 0.05, 0.34], [0, 0.62, 0.1], 0.065), beam([0, 0.6, 0.12], [0, 0.18, -0.66], 0.06), beam([0, 0.05, -0.66], [0, 0.2, -0.66], 0.06),
  { t: 'deck', a: [0, 0.3, -0.78], b: [0, 0.1, -0.56], wide: 0.42 }, ...both((k) => [pad([k * 0.09, 0.66, 0.0], [k * 0.09, 0.82, 0.17], 0.12, false, 0.15)]),
  roller({ on: 'lf', off: [0, 0.09, -0.075] }, { on: 'rf', off: [0, 0.09, -0.075] }, 0.05, 0.06), roller({ on: 'lf', off: [0, 0.05, 0.1] }, { on: 'rf', off: [0, 0.05, 0.1] }, 0.045, 0.06),
];
/** Abdominales en máquina: los brazos giran a la altura de la cintura y los tobillos van bajo un rodillo. */
export const crunchMachine = (base: Pose): Thing[] => [
  ...floor(-0.62, 0.62, [0.62]), ...seat(0.44, -0.1, 0.2), ...back(0.6, 0.92), ...tower([0, -0.7], 1.5, moved(base, on('rh'), 0.5)), beam([0, 0.05, 0.62], [0, 0.24, 0.6], 0.05), roller([-0.2, 0.22, 0.56], [0.2, 0.22, 0.56], 0.052), beam([-0.32, 0.62, -0.32], [0.32, 0.62, -0.32], 0.06),
  ...both((k, h) => [beam([k * 0.32, 0.62, -0.32], [k * 0.32, 0.71, 0.05], 0.05), beam([k * 0.32, 0.71, 0.05], on(h, [0.13 * k, 0.0, -0.03]), 0.05, 0.05, DARK), wheel([k * 0.34, 0.71, 0.05], [1, 0, 0], 0.07), grip(on(h, [-0.05 * k, 0, 0]), on(h, [0.13 * k, 0, 0]))]),
];
