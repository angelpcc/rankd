// Pecho, hombro y tríceps: todo lo que empuja.
import { arms, at, BARBELL, BENCH, CHAIR, DUMBBELLS, feet, levers, LYING, NEUTRAL, ON_BENCH, onToes, rep, rope, SEAT, SEATED, SIDE, torso, WINGS, type ExAnim } from './kit';
import type { Pose, V3 } from './rig';
import { box, cable, frame, on, pad, wall, type Thing } from './things';

// ── Press en banco ──
const bench: ExAnim = {
  base: { ...ON_BENCH, ...arms([0.27, -0.08, 0.5], [1, -0.4, 0]) }, camera: LYING, scene: [...BENCH, BARBELL],
  moves: [rep('bench', arms([0.29, -0.16, 0.17], [1, -0.55, -0.4]))],
};
const benchDumbbells: ExAnim = { ...bench, scene: [...BENCH, ...DUMBBELLS], base: { ...ON_BENCH, ...arms([0.18, -0.08, 0.5], [1, -0.4, 0]) }, moves: [rep('bench', arms([0.36, -0.14, 0.16], [1, -0.55, -0.5]))] };
const closeBench: ExAnim = { ...bench, base: { ...ON_BENCH, ...arms([0.16, -0.08, 0.52], [0.2, -1, 0]) }, moves: [rep('bench', arms([0.17, -0.24, 0.17], [0.15, -1, -0.4]))] };
/** Las guías de la multipower, a la altura de la barra. */
const rails = (z: number): Thing[] => [frame([-0.52, 0, z], [-0.52, 1.75, z], 0.04), frame([0.52, 0, z], [0.52, 1.75, z], 0.04)];
const smithBench: ExAnim = { ...bench, scene: [...rails(-0.05), ...BENCH, BARBELL] };

const INCLINE: Thing[] = [frame([0, 0.42, 0.1], [0, 0.03, 0.1], 0.06), frame([0, 0.72, -0.4], [0, 0.03, -0.5], 0.05), pad([0, 0.4, -0.02], [0, 0.42, 0.26], 0.09), pad([0, 0.47, -0.12], [0, 0.95, -0.52], 0.09)];
const ON_INCLINE = torso({ drop: 0.4, lean: [-50, 0], ...feet([0.2, 0.07, 0.46], [0, 1, 0.6]) });
const inclineBench: ExAnim = {
  base: { ...ON_INCLINE, ...arms([0.26, 0.24, 0.41], [1, -0.4, 0]) }, camera: LYING, scene: [...INCLINE, BARBELL],
  moves: [rep('bench', arms([0.29, -0.1, 0.17], [1, -0.6, -0.4]))],
};
const inclineDumbbells: ExAnim = { ...inclineBench, scene: [...INCLINE, ...DUMBBELLS], base: { ...ON_INCLINE, ...arms([0.18, 0.24, 0.42], [1, -0.4, 0]) }, moves: [rep('bench', arms([0.36, -0.08, 0.15], [1, -0.6, -0.5]))] };
const declineBench: ExAnim = {
  base: torso({ drop: 0.3, root: [0, 0, 0.2], lean: [-108, 0], ...arms([0.27, -0.22, 0.48], [1, -0.4, 0]), ...feet([0.13, 0.36, 0.74], [0, 1, 0.3]), toes: [10, 10] }), camera: LYING,
  scene: [frame([0, 0.5, 0.22], [0, 0.03, 0.22], 0.06), frame([0, 0.36, -0.36], [0, 0.03, -0.36], 0.05), pad([0, 0.55, 0.28], [0, 0.29, -0.5], 0.09), pad([-0.2, 0.62, 0.6], [0.2, 0.62, 0.6], 0.09), frame([0, 0.5, 0.28], [0, 0.6, 0.6], 0.05), BARBELL],
  moves: [rep('bench', arms([0.29, -0.26, 0.17], [1, -0.55, -0.4]))],
};

// ── Aperturas ──
const fly: ExAnim = {
  base: { ...ON_BENCH, ...arms([0.09, -0.08, 0.53], [1, 0, -0.3]) }, camera: { yaw: -50, pitch: 24 }, scene: [...BENCH, ...WINGS],
  moves: [rep('fly', arms([0.66, -0.09, 0.06], [0.2, -0.2, -1]))],
};
const inclineFly: ExAnim = { ...fly, scene: [...INCLINE, ...WINGS], base: { ...ON_INCLINE, ...arms([0.09, 0.22, 0.45], [1, 0, -0.3]) }, moves: [rep('fly', arms([0.64, 0.02, 0.08], [0.2, -0.3, -1]))] };
// Cruces de poleas: solo cambia la altura de la que salen y a la que se juntan.
const cross = (y: number, from: V3, to: V3, lean = 12): ExAnim => ({
  base: torso({ lean: [lean, 0], root: [0, 0, 0.04], ...arms(from, [0.4, -0.6, -1]), lf: [-0.12, 0.07, 0.24], rf: [0.12, 0.07, -0.18] }), camera: { yaw: -22, pitch: 6 },
  scene: [frame([-1.05, 0, -0.35], [-1.05, 2.15, -0.35], 0.05), frame([1.05, 0, -0.35], [1.05, 2.15, -0.35], 0.05), cable([-1.05, y, -0.35], on('lh')), cable([1.05, y, -0.35], on('rh'))],
  moves: [rep('cross', arms(to, [1, -0.4, -0.2]), 0.9, 0.3)],
});
const cableFly = cross(1.35, [0.7, -0.08, -0.02], [0.05, -0.1, 0.5]);
const crossDown = cross(2.1, [0.66, 0.18, 0.02], [0.03, -0.44, 0.34], 16);
const crossUp = cross(0.12, [0.42, -0.52, 0.02], [0.04, 0.06, 0.5], 4);
const peckDeck: ExAnim = {
  base: { ...SEATED, ...arms([0.68, -0.07, 0.06], [1, -0.6, -0.4]) }, camera: { yaw: -40, pitch: 14 }, scene: [...CHAIR, ...levers(0.1, 1.55, -0.12), frame([0, 1.2, -0.24], [0, 1.55, -0.12], 0.05)],
  moves: [rep('fly', arms([0.07, -0.07, 0.52], [1, -0.4, 0]), 0.9, 0.3)],
};
const dumbbellPullover: ExAnim = {
  base: { ...ON_BENCH, ...arms([0.05, -0.05, 0.53], [1, 0, 0]) }, camera: { yaw: -74, pitch: 12 }, scene: [...BENCH, { t: 'db', at: 'hands', grip: 'f' }],
  moves: [rep('pullover', arms([0.05, 0.43, 0.06], [1, 0, 0.4]), 1.1, 0.2)],
};

// ── Press en máquina y polea ──
const machinePress = (from: V3, to: V3, elbow: V3): ExAnim => ({
  base: { ...SEATED, ...arms(from, elbow) }, camera: { yaw: -68, pitch: 7 },
  scene: [...CHAIR, frame([0, 1.12, -0.25], [0, 1.72, -0.18], 0.05), frame([-0.3, 1.72, -0.18], [0.3, 1.72, -0.18], 0.05), ...levers(0.32, 1.72, -0.18)],
  moves: [rep('press', arms(to, [1, -0.3, 0]), 0.8, 0.2)],
});
const chestMachine = machinePress([0.31, -0.2, 0.16], [0.22, -0.16, 0.52], [1, -0.5, -0.6]);
const inclineMachine = machinePress([0.31, -0.08, 0.16], [0.2, 0.2, 0.47], [1, -0.9, -0.3]);
const declineMachine = machinePress([0.31, -0.3, 0.16], [0.22, -0.4, 0.42], [1, -0.2, -0.8]);
const shoulderMachine: ExAnim = { ...machinePress([0.32, 0.0, 0.1], [0.22, 0.49, 0.06], [1, -1, 0.1]), scene: [...CHAIR, frame([0, 0.62, -0.19], [0, 0.95, -0.75], 0.05), frame([0, 0.03, -0.75], [0, 0.95, -0.75], 0.06), ...levers(0.36, 0.95, -0.75)] };
const cablePress: ExAnim = {
  base: torso({ lean: [6, 0], yaw: -10, rh: [0.3, -0.14, 0.12], re: [1, -0.3, -0.7], lh: [-0.21, -0.5, 0.08], le: [-1, 0.2, -0.3], lf: [-0.13, 0.07, 0.24], rf: [0.13, 0.07, -0.2] }), camera: { yaw: -58, pitch: 7 },
  scene: [frame([0.3, 0, -1.15], [0.3, 2, -1.15], 0.05), cable([0.3, 1.3, -1.15], on('rh'))],
  moves: [rep('press', { yaw: 14, rh: [0.05, -0.06, 0.52], re: [1, -0.3, 0] }, 0.8, 0.2)],
};
const landminePress: ExAnim = {
  base: torso({ lean: [8, 0], rh: [0.24, -0.08, 0.16], re: [0.4, -1, 0], lh: [-0.21, -0.5, 0.08], le: [-1, 0.2, -0.3], lf: [-0.13, 0.07, 0.16], rf: [0.13, 0.07, -0.16] }), camera: { yaw: -66, pitch: 7 },
  scene: [{ t: 'mine', from: [0.1, 0.04, 1.35], to: on('rh'), past: 0.1 }],
  moves: [rep('press', { lean: [14, 0], rh: [0.13, 0.3, 0.42], re: [0.6, -1, 0] }, 0.8, 0.2)],
};

// ── Hombro ──
const RACK = arms([0.25, -0.05, 0.13], [0.5, -1, 0.35]);
const UP = arms([0.24, 0.5, 0.02], [1, 0, 0]);
const ohp: ExAnim = { base: torso(RACK), camera: { yaw: -58, pitch: 5 }, scene: [BARBELL], moves: [rep('ohp', UP, 0.8, 0.15)] };
const ohpDumbbells: ExAnim = { ...ohp, camera: { yaw: -36, pitch: 5 }, scene: DUMBBELLS, base: torso(arms([0.38, 0.04, 0.03], [1, -1, 0])), moves: [rep('ohp', arms([0.2, 0.5, 0.02], [1, 0, 0]), 0.8, 0.15)] };
const smithOhp: ExAnim = {
  base: { ...SEATED, lean: [-3, 0], ...RACK }, camera: LYING, scene: [frame([-0.52, 0, 0.12], [-0.52, 2, 0.12], 0.04), frame([0.52, 0, 0.12], [0.52, 2, 0.12], 0.04), ...CHAIR, BARBELL], moves: [rep('ohp', arms([0.25, 0.49, 0.13], [1, 0, 0]), 0.8, 0.15)],
};
// Arnold: abajo las palmas miran a la cara y giran al subir.
const arnold: ExAnim = {
  ...ohpDumbbells, base: torso(arms([0.13, -0.02, 0.22], [0.2, -1, 0.5])), peak: 1,
  moves: [
    { id: 'ohp', dur: 0.5, flow: true, hold: 0.15, keys: [arms([0.38, 0.08, 0.04], [1, -1, 0]), arms([0.2, 0.5, 0.02], [1, 0, 0])] },
    { id: 'ohp', dur: 0.5, flow: true, keys: [arms([0.38, 0.08, 0.04], [1, -1, 0]), arms([0.13, -0.02, 0.22], [0.2, -1, 0.5])] },
  ],
};
const pushPress: ExAnim = { ...ohp, peak: 1, moves: [{ id: 'ohp', dur: 0.35, times: [0.35, 0.4, 0.8], hold: 0.1, keys: [{ drop: 0.12, root: [0, 0, -0.03] }, { drop: -0.03, ...UP }, {}] }] };
const lateral: ExAnim = { base: torso(arms([0.25, -0.6, 0.06])), camera: { yaw: -14, pitch: 5 }, scene: WINGS, moves: [rep('lateral', arms([0.73, -0.06, 0.06], [0.2, -0.5, -1]), 0.8, 0.2)] };
/** Una mano tira del cable que cruza por delante; la otra se agarra o descansa. */
const oneCableLateral: ExAnim = {
  base: torso({ rh: [0.06, -0.58, 0.14], lh: [-0.21, -0.5, 0.08], le: [-1, 0.2, -0.3] }), camera: { yaw: -14, pitch: 5 }, scene: [frame([-0.85, 0, 0.1], [-0.85, 1.9, 0.1], 0.05), cable([-0.85, 0.1, 0.1], on('rh'))],
  moves: [rep('lateral', { rh: [0.73, -0.06, 0.06], re: [0.2, -0.5, -1] }, 0.8, 0.2)],
};
const cableLateral: ExAnim = {
  base: torso({ lh: [0.02, -0.56, 0.18], rh: [-0.02, -0.56, 0.2] }), camera: { yaw: -14, pitch: 5 }, scene: [cable([-1, 0.1, 0.2], on('rh')), cable([1, 0.1, 0.2], on('lh'))],
  moves: [rep('lateral', arms([0.73, -0.06, 0.06], [0.2, -0.5, -1]), 0.8, 0.2)],
};
const machineLateral: ExAnim = {
  base: { ...SEATED, lean: [-2, 0], ...arms([0.27, -0.33, 0.27], [0.2, -1, -0.2]) }, camera: { yaw: -20, pitch: 8 }, scene: [...SEAT, pad(on('le', [-0.08, -0.05, 0]), on('le', [-0.08, 0.1, 0]), 0.07, true), pad(on('re', [0.08, -0.05, 0]), on('re', [0.08, 0.1, 0]), 0.07, true)],
  moves: [rep('lateral', arms([0.5, -0.07, 0.27], [1, -0.05, -0.2]), 0.8, 0.2)],
};
const front: ExAnim = { base: torso(arms([0.2, -0.6, 0.1])), camera: { yaw: -76, pitch: 5 }, scene: DUMBBELLS, moves: [rep('front', arms([0.2, -0.04, 0.56], [0.4, -1, 0]), 0.8, 0.2)] };
const cableFront: ExAnim = { ...front, scene: [cable([0, 0.06, -0.55], on('hands')), { t: 'bar', half: 0.28 }] };

// ── Tríceps ──
const PIN: V3 = [0, -1, -0.45];
const pushdownOf = (scene: Thing[], x: number): ExAnim => ({
  base: torso({ lean: [10, 0], ...arms([x, -0.24, 0.3], PIN) }), camera: { yaw: -74, pitch: 5 }, scene,
  moves: [rep('pushdown', arms([x + 0.02, -0.57, 0.16], PIN), 0.7, 0.2)],
});
const pushdown = pushdownOf([cable([0, 2.1, 0.5], on('hands')), { t: 'bar', half: 0.22 }], 0.15);
const ropePushdown: ExAnim = { ...pushdownOf(rope([0, 2.1, 0.5], [0, 0.14, 0.03]), 0.05), moves: [rep('pushdown', arms([0.22, -0.57, 0.14], PIN), 0.7, 0.2)] };
const onePushdown: ExAnim = {
  ...pushdown, scene: [cable([0.17, 2.1, 0.5], on('rh'))], base: torso({ lean: [8, 0], rh: [0.17, -0.24, 0.3], re: PIN, lh: [-0.21, -0.5, 0.08], le: [-1, 0.2, -0.3] }),
  moves: [rep('pushdown', { rh: [0.19, -0.57, 0.16] }, 0.7, 0.2)],
};
const dipMachine: ExAnim = {
  base: { ...SEATED, lean: [4, 0], ...arms([0.21, 0.03, 0.27], [0, -1, 0.25]) }, camera: { yaw: -76, pitch: 6 },
  scene: [...SEAT, pad([-0.22, 0.74, 0.3], [0.22, 0.74, 0.3], 0.1), frame([0, 0.72, 0.3], [0, 0.03, 0.3], 0.05), ...levers(0.25, 0.86, 0.28)],
  moves: [rep('pushdown', arms([0.21, -0.3, 0.5], [0, -1, 0.3]), 0.8, 0.25)],
};
const skullOf = (scene: Thing[], from: V3, to: V3): ExAnim => ({
  base: { ...ON_BENCH, ...arms(from, [0.1, -0.2, 1]) }, camera: { yaw: -76, pitch: 12 }, scene: [...BENCH, ...scene],
  moves: [rep('skull', arms(to, [0.1, -0.3, 1]), 0.9, 0.15)],
});
const skullBar = skullOf([{ t: 'bar', plates: 0.12 }], [0.14, 0.08, 0.54], [0.13, 0.29, 0.24]);
const skullDumbbells = skullOf(NEUTRAL, [0.19, 0.08, 0.54], [0.2, 0.25, 0.14]);
const overheadCable: ExAnim = {
  base: torso({ lean: [24, 0], ...arms([0.06, 0.12, -0.14], [0.25, 1, 0.35]), lf: [-0.12, 0.07, 0.26], rf: [0.12, 0.07, -0.24] }), camera: { yaw: -76, pitch: 6 }, scene: rope([0, 0.08, -1.05], [0, 0, -0.1]),
  moves: [rep('overhead-ext', arms([0.12, 0.45, 0.24], [0.4, 1, 0.2]), 0.8, 0.25)],
};
const overheadOne: ExAnim = {
  base: torso({ rh: [0.14, 0.51, -0.02], re: [0.3, 1, 0.4], lh: [-0.21, -0.5, 0.08], le: [-1, 0.2, -0.3] }), camera: { yaw: -62, pitch: 5 }, scene: [{ t: 'db', at: 'rh', grip: 'n' }],
  moves: [rep('overhead-ext', { rh: [0.1, 0.09, -0.16] }, 0.9, 0.2)],
};
const kickback: ExAnim = {
  base: torso({ drop: 0.1, root: [0, 0, -0.16], lean: [74, 0], nod: [-16, 0], lh: [-0.2, -0.2, 0.5], le: [-0.6, -1, 0], rh: [0.21, -0.42, 0.25], re: [0.1, -0.35, -1], lf: [-0.13, 0.07, 0.06], rf: [0.14, 0.07, -0.28] }),
  camera: SIDE, scene: [box([-0.2, 0, 0.42], [0.3, 0.45, 0.8]), { t: 'db', at: 'rh', grip: 'n' }],
  moves: [rep('kickback', { rh: [0.21, -0.61, -0.05] }, 0.7, 0.3)],
};
const benchDips: ExAnim = {
  base: at({ drop: 0.36, root: [0, 0, -0.02], lean: [0, 0], lh: [-0.22, 0.51, -0.2], rh: [0.22, 0.51, -0.2], le: [-0.1, 0.2, -1], re: [0.1, 0.2, -1], ...feet([0.11, 0.08, 0.72], [0, 1, 0]), lt: [0, 1, 0.45], rt: [0, 1, 0.45] }),
  camera: { yaw: -78, pitch: 8 }, scene: [box([0, 0, -0.4], [0.95, 0.46, 0.42])],
  moves: [rep('dips', { drop: 0.6, root: [0, 0, 0.0], lean: [4, 0] }, 0.8, 0.15)],
};
const DIP_BARS: Thing[] = [frame([0.26, 1.3, -0.3], [0.26, 1.3, 0.3], 0.05), frame([-0.26, 1.3, -0.3], [-0.26, 1.3, 0.3], 0.05), frame([0.26, 1.3, 0.28], [0.26, 0, 0.28], 0.05), frame([-0.26, 1.3, 0.28], [-0.26, 0, 0.28], 0.05)];
const dips: ExAnim = {
  base: at({ drop: -0.4, lean: [8, 0], lh: [-0.26, 1.3, 0.02], rh: [0.26, 1.3, 0.02], ...arms([0.26, 1.3, 0.02], [0, 0.2, -1]), legs: 'angle', lf: [8, 0, 70], rf: [8, 0, 70] }), camera: { yaw: -78, pitch: 5 }, scene: DIP_BARS,
  moves: [rep('dips', { drop: -0.13, lean: [22, 0] }, 0.8)],
};
const assistedDips: ExAnim = {
  ...dips, base: { ...dips.base, lf: [4, 0, 90], rf: [4, 0, 90] },
  scene: [...DIP_BARS, pad(on('knees', [-0.06, -0.1, 0]), on('knees', [0.06, -0.1, 0]), 0.12), frame(on('knees', [0, -0.14, 0.02]), [0, 0.5, 0.75], 0.05), frame([0, 0.02, 0.75], [0, 1.6, 0.75], 0.06)],
};

// ── Flexiones ──
/** De la cabeza a los tobillos, una tabla que sube y baja sobre las puntas. */
const plankAt = (tilt: number, y: number, z: number): Partial<Pose> => {
  const a = (tilt * Math.PI) / 180;
  return { drop: 0.95 - (y + 0.9 * Math.sin(a)), root: [0, 0, z + 0.9 * Math.cos(a)], lean: [90 - tilt, 0] };
};
const TOE = onToes(0.1, 0.02, -0.78, -60);
const HANDS_DOWN = at({ ...plankAt(18, TOE[1], TOE[2]), ...arms([0.24, 0.05, 0.4], [0.5, 0.2, -1]), ...feet(TOE, [0, -1, 0.2]), toes: [-60, -60], nod: [-14, 0], lw: [0, -0.1, 1], rw: [0, -0.1, 1] });
const LOW = plankAt(3.5, TOE[1], TOE[2]);
const pushup: ExAnim = { base: HANDS_DOWN, camera: { yaw: -80, pitch: 9 }, moves: [rep('pushup', LOW, 0.8, 0.1)] };
const diamondPushup: ExAnim = { ...pushup, camera: { yaw: -58, pitch: 14 }, base: { ...HANDS_DOWN, ...arms([0.05, 0.05, 0.36], [0.6, 0.2, -1]), lw: [0.35, -0.1, 1], rw: [-0.35, -0.1, 1] } };
const HIGH_TOE = onToes(0.1, 0.32, -0.8, -60);
const declinePushup: ExAnim = {
  base: { ...HANDS_DOWN, ...plankAt(8, HIGH_TOE[1], HIGH_TOE[2]), ...arms([0.24, 0.05, 0.5], [0.5, 0.2, -1]), ...feet(HIGH_TOE, [0, -1, 0.2]) }, camera: pushup.camera, scene: [box([0, 0, -0.98], [0.7, 0.3, 0.44])],
  moves: [rep('pushup', { ...plankAt(-10, HIGH_TOE[1], HIGH_TOE[2]), nod: [-20, 0] }, 0.8, 0.1)],
};
const AIR = { ...plankAt(27, TOE[1], TOE[2]), ...arms([0.22, 0.24, 0.42], [0.5, 0.2, -1]) };
const plyo = (top: Partial<Pose>): ExAnim => ({ ...pushup, moves: [{ id: 'pushup', dur: 0.5, times: [0.6, 0.22, 0.22, 0.25], keys: [LOW, plankAt(20, TOE[1], TOE[2]), top, plankAt(18, TOE[1], TOE[2])] }], peak: 2 });
const plyoPushup = plyo(AIR);
const clapPushup = plyo({ ...AIR, ...arms([0.02, 0.3, 0.46], [1, 0, 0]) });
// Hindú: de la V baja rozando el suelo y sale con el pecho arriba.
const PIKE: Partial<Pose> = { drop: 0.13, root: [0, 0, -0.28], lean: [132, 0], nod: [0, 0] };
const hinduPushup: ExAnim = {
  base: { ...HANDS_DOWN, ...PIKE }, camera: pushup.camera, peak: 1,
  moves: [
    { id: 'pushup', dur: 0.55, flow: true, hold: 0.25, keys: [{ drop: 0.65, root: [0, 0, 0.05], lean: [95, 0], nod: [-20, 0] }, { drop: 0.76, root: [0, 0, 0.12], lean: [38, 0], arch: [-0.05, -0.02], nod: [-30, 0] }] },
    { id: 'pushup', dur: 0.7, keys: [PIKE] },
  ],
};
const pikePushup: ExAnim = {
  base: { ...HANDS_DOWN, drop: 0.1, root: [0, 0, 0], lean: [140, 0], nod: [0, 0], ...arms([0.24, 0.05, 0.6], [1, 0.3, -0.3]), ...feet(onToes(0.1, 0.02, -0.52, -50), [0, 0, 1]), toes: [-50, -50] }, camera: pushup.camera,
  moves: [rep('pike', { drop: 0.2, root: [0, 0, 0.1], lean: [150, 0] }, 0.9, 0.1)],
};
// Pino contra la pared, de cara a ella: los talones la rozan.
const handstand: ExAnim = {
  base: at({ drop: -0.16, root: [0, 0, 0], lean: [176, 0], ...arms([0.27, 0.05, 0.03], [1, 0, 0.3]), lw: [-0.2, -0.1, 1], rw: [0.2, -0.1, 1], ...feet([0.08, 2.0, 0.14], [0, 0, 1]), lt: [0, 1, -0.2], rt: [0, 1, -0.2] }), camera: { yaw: 122, pitch: 5 }, scene: [wall('z', 0.24, { h: 2.25 })],
  moves: [rep('handstand', { drop: 0.12, ...feet([0.08, 1.72, 0.14], [0, 0, 1]) }, 1, 0.1)],
};

export const PUSH = {
  bench, benchDumbbells, closeBench, smithBench, inclineBench, inclineDumbbells, declineBench,
  fly, inclineFly, cableFly, crossDown, crossUp, peckDeck, dumbbellPullover,
  chestMachine, inclineMachine, declineMachine, shoulderMachine, cablePress, landminePress,
  ohp, ohpDumbbells, smithOhp, arnold, pushPress, lateral, oneCableLateral, cableLateral, machineLateral, front, cableFront,
  pushdown, ropePushdown, onePushdown, dipMachine, skullBar, skullDumbbells, overheadCable, overheadOne, kickback, benchDips, dips, assistedDips,
  pushup, diamondPushup, declinePushup, plyoPushup, clapPushup, hinduPushup, pikePushup, handstand,
} satisfies Record<string, ExAnim>;
