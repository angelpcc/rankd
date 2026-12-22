// Piernas y glúteo.
import { arms, at, BARBELL, CHAIR, DUMBBELLS, feet, flip, kneelFall, KNEELING, legs, NEUTRAL, ON_BACK, onToes, rep, SEAT, SEATED, SIDE, torso, walk, type ExAnim } from './kit';
import type { Pose, V3 } from './rig';
import { along, box, cable, frame, on, pad, wall, type Thing } from './things';

// ── Sentadillas ──
const WIDE = { ...feet([0.17, 0.07, 0], [0.35, 0, 1]), feet: [18, 18] as [number, number] };
const DOWN: Partial<Pose> = { drop: 0.46, root: [0, 0, -0.18], lean: [36, 0], nod: [-16, 0] };
const BACK_BAR = arms([0.3, -0.06, -0.09], [0.3, -1, -0.4]);
const squat: ExAnim = { base: torso({ ...WIDE, ...BACK_BAR }), scene: [BARBELL], camera: SIDE, moves: [rep('squat', DOWN, 1)] };
const UPRIGHT: Partial<Pose> = { drop: 0.48, root: [0, 0, -0.12], lean: [22, 0], nod: [-10, 0] };
const frontSquat: ExAnim = { base: torso({ ...WIDE, ...arms([0.21, 0.0, 0.14], [0.2, -0.4, 1]) }), scene: [BARBELL], camera: SIDE, moves: [rep('squat', UPRIGHT, 1)] };
const goblet: ExAnim = { base: torso({ ...WIDE, ...arms([0.04, -0.14, 0.2], [0.6, -1, 0.1]) }), scene: [{ t: 'db', at: 'hands', grip: 'y' }], camera: { yaw: -56, pitch: 6 }, moves: [rep('squat', UPRIGHT, 1)] };
const smithSquat: ExAnim = {
  base: torso({ ...feet([0.17, 0.07, 0.16], [0.3, 0, 1]), feet: [14, 14], ...BACK_BAR }), camera: { yaw: -68, pitch: 6 },
  scene: [frame([-0.52, 0, -0.09], [-0.52, 2, -0.09], 0.04), frame([0.52, 0, -0.09], [0.52, 2, -0.09], 0.04), BARBELL], moves: [rep('squat', { drop: 0.46, root: [0, 0, -0.08], lean: [8, 0] }, 1)],
};
/** La hack: espalda contra un respaldo inclinado que sube y baja por sus guías. */
const hackBack = (h: number): Partial<Pose> => ({ drop: 0.95 - (0.3 + 0.866 * h), root: [0, 0, 0.12 - 0.5 * h] });
const hack: ExAnim = {
  base: torso({ ...hackBack(0.64), lean: [-30, 0], ...feet([0.15, 0.16, 0.36], [0.2, 1, 1]), lt: [-0.15, 0.4, 1], rt: [0.15, 0.4, 1], ...arms([0.24, -0.02, 0.12], [0.5, -1, 0.3]) }), camera: SIDE,
  scene: [frame([0, 0.12, 0.05], [0, 1.65, -0.83], 0.05), frame([0, 0.12, 0.05], [0, 0.03, -0.9], 0.05), frame([0, 1.45, -0.72], [0, 0.03, -0.9], 0.05), frame([0, 0.02, 0.24], [0, 0.17, 0.62], 0.07), pad(on('pelvis', [0, -0.12, -0.08]), on('neck', [0, 0.1, -0.2]), 0.08), { t: 'disc', at: on('neck', [0.2, 0.02, -0.2]), r: 0.14 }],
  moves: [rep('squat', hackBack(0.2), 1)],
};
const thruster: ExAnim = {
  base: frontSquat.base, scene: [BARBELL], camera: SIDE,
  moves: [{ id: 'thruster', dur: 0.8, times: [0.9, 0.6, 0.6], hold: 0.05, keys: [UPRIGHT, { ...arms([0.24, 0.5, 0.0], [1, 0, 0]) }, {}] }],
};
// Hindú: baja de puntillas mientras los brazos barren hacia atrás y vuelve.
const hinduSquat: ExAnim = {
  base: torso(arms([0.2, -0.06, 0.56])), camera: SIDE,
  moves: [rep('squat', { drop: 0.52, root: [0, 0, 0.02], lean: [14, 0], ...arms([0.24, -0.58, -0.14]), ...feet(onToes(0.12, 0.02, 0.13, -45)), toes: [-45, -45] }, 0.8, 0.1)],
};
const pistol: ExAnim = {
  base: torso({ legs: 'angle-r', rf: [32, 0, 6], ...arms([0.18, -0.2, 0.53]) }), camera: { yaw: -80, pitch: 6 },
  moves: [rep('pistol', { drop: 0.56, root: [0, 0, -0.14], lean: [38, 0], nod: [-20, 0], rf: [92, 0, 4], ...arms([0.18, 0.28, 0.44]) }, 1.2, 0.15)],
};
const WALL_SIT: Partial<Pose> = { drop: 0.42, root: [0, 0, 0], ...feet([0.12, 0.07, 0.46], [0, 1, 1]) };
const wallSit: ExAnim = {
  base: torso({ ...WALL_SIT, ...arms([0.13, -0.42, 0.34], [0.8, -1, 0]) }), camera: { yaw: -76, pitch: 7 }, scene: [wall('z', -0.13)], rest: 0,
  moves: [{ id: 'wall-sit', dur: 1.6, keys: [{ shrug: 0.012 }, { shrug: 0 }] }],
};
const duckWalk: ExAnim = {
  ...walk(torso({ drop: 0.52, root: [0, 0, -0.12], lean: [22, 0], nod: [-14, 0], ...arms([0.06, -0.16, 0.3], [1, -0.8, 0]), feet: [10, 10], lk: [-0.25, 0.4, 1], rk: [0.25, 0.4, 1], toes: [-14, -14] }), { step: 0.17, lift: 0.07, dur: 0.38, x: 0.13, z: 0.02, y: 0.085, more: { a: { yaw: 8 }, b: { yaw: -8 } } }),
  camera: { yaw: -70, pitch: 8 },
};

// ── Zancadas ──
const SPLIT = { lf: [-0.1, 0.07, 0.4] as V3, rf: onToes(0.1, 0.02, -0.34, -42), toes: [0, -42] as [number, number], rk: [0, -0.3, 1] as V3 };
const LUNGE_DOWN: Partial<Pose> = { drop: 0.42, lean: [6, 0] };
const lungeOf = (load: Partial<Pose>, scene: Thing[]): ExAnim => ({ base: torso({ ...SPLIT, drop: 0.05, root: [0, 0, 0.02], ...load }), scene, camera: { yaw: -80, pitch: 6 }, moves: [rep('lunge', LUNGE_DOWN, 0.9)] });
const lunge = lungeOf({}, NEUTRAL);
const lungeBar = lungeOf(BACK_BAR, [BARBELL]);
const REAR = { lf: [-0.1, 0.07, 0.36] as V3, rf: [0.1, 0.53, -0.52] as V3, rt: [0, -0.35, -1] as V3, rk: [0, -0.5, 1] as V3 };
const bulgarianOf = (load: Partial<Pose>, scene: Thing[]): ExAnim => ({
  base: torso({ ...REAR, drop: 0.03, root: [0, 0, 0.1], lean: [6, 0], ...load }), scene: [box([0, 0, -0.72], [0.8, 0.44, 0.36]), ...scene], camera: { yaw: -80, pitch: 6 },
  moves: [rep('lunge', { drop: 0.42, root: [0, 0, 0.02], lean: [16, 0] }, 0.9)],
});
const bulgarian = bulgarianOf({}, NEUTRAL);
const bulgarianBar = bulgarianOf(BACK_BAR, [BARBELL]);
// Avanzando: un paso largo, baja, y el pie de atrás pasa al frente.
const L_FRONT = { lf: [-0.1, 0.07, 0.36] as V3, rf: onToes(0.1, 0.02, -0.34, -42), toes: [0, -42] as [number, number] };
const R_FRONT = { rf: [0.1, 0.07, 0.36] as V3, lf: onToes(-0.1, 0.02, -0.34, -42), toes: [-42, 0] as [number, number] };
const walkingLunge: ExAnim = {
  base: torso({}), scene: NEUTRAL, camera: { yaw: -80, pitch: 6 }, ground: 0.42,
  moves: [{ id: 'lunge', dur: 0.5, loop: true, keys: [
    { ...L_FRONT, drop: 0.4, lean: [5, 0] }, { lf: [-0.1, 0.07, 0], rf: [0.1, 0.24, -0.02], toes: [0, -20], drop: -0.01 }, { ...R_FRONT, drop: 0.12 },
    { ...R_FRONT, drop: 0.4, lean: [5, 0] }, { rf: [0.1, 0.07, 0], lf: [-0.1, 0.24, -0.02], toes: [-20, 0], drop: -0.01 }, { ...L_FRONT, drop: 0.12 },
  ] }],
};
const jumpLunge: ExAnim = {
  base: torso({ ...L_FRONT, drop: 0.36, lean: [8, 0], ...arms([0.22, -0.3, 0.3], [0.4, -1, -0.5]) }), camera: { yaw: -80, pitch: 6 }, rest: 0, peak: 1,
  moves: [{ id: 'jump', dur: 0.3, times: [0.24, 0.24, 0.3, 0.24, 0.24, 0.3], keys: [
    { drop: -0.2, lf: [-0.1, 0.3, 0.1], rf: [0.1, 0.3, -0.12], toes: [-40, -40], lean: [2, 0] }, { ...R_FRONT, drop: 0.36, lean: [8, 0] }, { ...R_FRONT, drop: 0.38, lean: [9, 0] },
    { drop: -0.2, rf: [0.1, 0.3, 0.1], lf: [-0.1, 0.3, -0.12], toes: [-40, -40], lean: [2, 0] }, { ...L_FRONT, drop: 0.36, lean: [8, 0] }, { ...L_FRONT, drop: 0.38, lean: [9, 0] },
  ] }],
};
const stepUp: ExAnim = {
  base: torso({ lf: [-0.1, 0.45, 0.42], root: [0, 0, 0.06], lean: [16, 0], drop: 0 }), scene: [box([0, 0, 0.48], [0.62, 0.38, 0.42]), ...NEUTRAL], camera: { yaw: -80, pitch: 6 },
  moves: [rep('step-up', { drop: -0.4, root: [0, 0, 0.42], lean: [2, 0], rf: [0.1, 0.45, 0.42] }, 0.9, 0.2)],
};

// ── Bisagra de cadera ──
const HINGE: Partial<Pose> = { drop: 0.1, root: [0, 0, -0.2], lean: [68, 0], nod: [-16, 0], ...arms([0.22, -0.24, 0.49]) };
const FLOOR_PULL: Partial<Pose> = { drop: 0.3, root: [0, 0, -0.24], lean: [56, 0], nod: [-18, 0], ...arms([0.23, -0.36, 0.45]) };
const HELD = arms([0.23, -0.61, 0.1]);
const deadlift: ExAnim = { base: torso(HELD), scene: [BARBELL], camera: SIDE, moves: [rep('hinge', FLOOR_PULL, 1)] };
const rdl: ExAnim = { base: torso(HELD), scene: [BARBELL], camera: SIDE, moves: [rep('hinge', HINGE, 1.1)] };
const rdlDumbbells: ExAnim = { ...rdl, scene: DUMBBELLS };
const SUMO = { ...feet([0.4, 0.07, 0], [1, 0, 0.55]), feet: [42, 42] as [number, number] };
const sumo: ExAnim = {
  base: torso({ ...SUMO, drop: 0.06, ...arms([0.12, -0.61, 0.1]) }), scene: [BARBELL], camera: { yaw: -28, pitch: 7 },
  moves: [rep('hinge', { drop: 0.4, root: [0, 0, -0.14], lean: [42, 0], nod: [-18, 0], ...arms([0.12, -0.46, 0.38]) }, 1)],
};
const oneLegRdl: ExAnim = {
  base: torso({ legs: 'angle-r', rf: [-4, 0, 8], lf: [-0.06, 0.07, 0], ...arms([0.22, -0.61, 0.06]) }), scene: [{ t: 'db', at: 'rh', grip: 'n' }], camera: SIDE,
  moves: [rep('hinge', { drop: 0.05, root: [0, 0, -0.1], lean: [80, 0], nod: [-12, 0], rf: [-84, 0, 6], ...arms([0.2, -0.16, 0.54]) }, 1.1, 0.2)],
};
// Puente y empuje de cadera: el cuerpo gira sobre los hombros.
const bridge: ExAnim = {
  base: { ...ON_BACK }, camera: { yaw: -84, pitch: 8 },
  moves: [rep('bridge', { drop: 0.5, root: [0, 0, -0.02], lean: [-131, 0], nod: [38, 0] }, 0.8, 0.4)],
};
const THRUST: Partial<Pose> = { drop: 0.45, root: [0, 0, 0.02], lean: [-90, 0], nod: [26, 0] };
const hipThrust: ExAnim = {
  base: torso({ drop: 0.72, root: [0, 0, 0.02], lean: [-54, 0], nod: [16, 0], ...arms([0.24, -0.5, 0.15], [1, 0.2, 0]), ...feet([0.15, 0.07, 0.46], [0, 1, 0.3]) }), camera: { yaw: -80, pitch: 8 },
  scene: [box([0, 0, -0.56], [0.95, 0.4, 0.34]), BARBELL], moves: [rep('hip-thrust', { ...THRUST, ...arms([0.24, -0.52, 0.13], [1, 0.2, 0]) }, 0.8, 0.35)],
};
const thrustMachine: ExAnim = {
  ...hipThrust, base: { ...hipThrust.base, ...arms([0.26, -0.45, 0.02], [1, 0, -0.5]) },
  scene: [box([0, 0, -0.56], [0.8, 0.4, 0.34]), pad(on('pelvis', [-0.24, 0.17, 0.03]), on('pelvis', [0.24, 0.17, 0.03]), 0.12, true), frame(on('pelvis', [0.34, 0.17, 0.03]), [0.34, 0.32, -0.74], 0.045), frame([0.34, 0.03, -0.74], [0.34, 0.32, -0.74], 0.05)],
  moves: [rep('hip-thrust', { ...THRUST, ...arms([0.26, -0.45, 0.02], [1, 0, -0.5]) }, 0.8, 0.35)],
};
const gluteCable: ExAnim = {
  base: torso({ legs: 'angle-r', drop: -0.02, root: [0, 0, -0.04], lean: [16, 0], ...arms([0.17, -0.18, 0.48], [0.6, -1, 0]), lf: [-0.1, 0.07, 0], rf: [14, 0, 10] }), camera: SIDE,
  scene: [frame([0, 0, 0.66], [0, 1.9, 0.66], 0.07), frame([-0.17, 1.24, 0.62], [0.17, 1.24, 0.62], 0.04), cable([0.1, 0.1, 0.62], on('rf'))],
  moves: [rep('kickback', { lean: [26, 0], rf: [-36, 0, 6], ...arms([0.17, -0.1, 0.45], [0.6, -1, 0]) }, 0.8, 0.35)],
};

// ── Prensas ──
const RECLINE: Thing[] = [pad([0, 0.34, -0.12], [0, 0.72, -0.62], 0.09), pad([0, 0.33, -0.08], [0, 0.35, 0.16], 0.08), frame([0, 0.04, -0.66], [0, 0.04, 1.02], 0.06), frame([0, 0.6, -0.5], [0, 0.04, -0.6], 0.05), frame([0, 0.32, 0.02], [0, 0.04, 0.02], 0.05)];
const press45 = (d: number): V3 => [0.13, 0.46 + 0.707 * d, 0.707 * d];
const LEG_PRESS = torso({ drop: 0.49, lean: [-52, 0], nod: [22, 0], ...arms([0.27, -0.44, 0.08], [1, 0, -0.6]), ...feet(press45(0.88), [0.15, 1, -0.7]), lt: [-0.1, 1, -1], rt: [0.1, 1, -1] });
const legPress: ExAnim = {
  base: LEG_PRESS, camera: SIDE,
  scene: [...RECLINE, frame([0, 0.3, 0.5], [0, 1.12, 1.32], 0.05), frame([0, 1.04, 1.24], [0, 0.04, 1.0], 0.05), pad(on('feet', [0, -0.03, 0.16]), on('feet', [0, 0.27, -0.14]), 0.05), { t: 'disc', at: on('feet', [0, 0.18, 0.12]), r: 0.13 }],
  moves: [rep('leg-press', feet(press45(0.52), [0.15, 1, -0.7]), 1, 0.1)],
};
// Gemelos en la prensa: solo se mueve el tobillo, y con él la plataforma.
const calfPress: ExAnim = {
  base: { ...LEG_PRESS, ...feet(press45(0.87), [0.15, 1, -0.7]), lt: [0, 0.5, -0.87], rt: [0, 0.5, -0.87] }, camera: SIDE,
  scene: [...RECLINE, frame([0, 0.3, 0.5], [0, 1.12, 1.32], 0.05), frame([0, 1.04, 1.24], [0, 0.04, 1.0], 0.05), pad(on('toes', [0, 0.02, 0.05]), on('toes', [0, 0.28, -0.21]), 0.05), { t: 'disc', at: on('toes', [0, 0.2, 0.05]), r: 0.13 }],
  moves: [rep('calf-press', { lt: [0, 0.98, 0.15], rt: [0, 0.98, 0.15] }, 0.7, 0.4)],
};
const horizontalPress: ExAnim = {
  base: { ...SEATED, lean: [-14, 0], ...arms([0.26, -0.44, 0.1], [1, 0, -0.6]), ...feet([0.13, 0.66, 0.86], [0.15, 1, 0]), lt: [-0.08, 1, 0], rt: [0.08, 1, 0] }, camera: SIDE,
  scene: [...CHAIR, frame([0, 0.04, -0.4], [0, 0.04, 1.2], 0.06), frame(on('feet', [0, 0.05, 0.12]), [0, 0.04, 1.15], 0.05), pad(on('feet', [0, -0.1, 0.1]), on('feet', [0, 0.26, 0.1]), 0.05)],
  moves: [rep('leg-press', feet([0.13, 0.66, 0.5], [0.15, 1, 0]), 1, 0.1)],
};

// ── Máquinas de una articulación ──
const HIGH_SEAT: Thing[] = [frame([0, 0.52, 0.05], [0, 0.03, 0.05], 0.07), pad([0, 0.55, -0.1], [0, 0.55, 0.32], 0.09), pad([0, 0.72, -0.2], [0, 1.24, -0.3], 0.08)];
const HIGH_SIT = torso({ drop: 0.28, lean: [-10, 0], ...arms([0.27, -0.46, 0.08], [1, 0, -0.6]) });
/** El rodillo, unido por su brazo al eje de la rodilla. */
const roller = (front: number): Thing[] => [frame([0.24, 0.65, 0.46], along('rf', 0.07, front), 0.04), { t: 'disc', at: along('rf', 0.07, front), r: 0.06, front: true }];
const legExtension: ExAnim = { base: { ...HIGH_SIT, ...legs(88, 3, 92) }, camera: SIDE, scene: [...HIGH_SEAT, ...roller(0.1)], moves: [rep('leg-extension', legs(88, 3, 4), 0.8, 0.35)] };
const seatedCurl: ExAnim = { base: { ...HIGH_SIT, ...legs(88, 3, 8) }, camera: SIDE, scene: [...HIGH_SEAT, ...roller(-0.1), { t: 'disc', at: [0.2, 0.81, 0.34], r: 0.06, front: true }, frame([0.2, 0.81, 0.34], [0.2, 0.55, 0.34], 0.03)], moves: [rep('leg-curl', legs(88, 3, 98), 0.8, 0.35)] };
const lyingCurl: ExAnim = {
  base: at({ drop: 0.33, root: [0, 0, -0.05], lean: [88, 0], nod: [-24, 0], lh: [-0.2, 0.36, 0.56], rh: [0.2, 0.36, 0.56], le: [-1, -0.4, 0.4], re: [1, -0.4, 0.4], ...legs(-88, 3, 6) }), camera: SIDE,
  scene: [frame([0, 0.46, 0.36], [0, 0.03, 0.36], 0.05), frame([0, 0.46, -0.34], [0, 0.03, -0.34], 0.05), pad([0, 0.47, -0.42], [0, 0.47, 0.6], 0.1), frame([0.24, 0.6, -0.51], along('rf', 0.07, -0.1), 0.04), { t: 'disc', at: along('rf', 0.07, -0.1), r: 0.06, front: true }],
  moves: [rep('leg-curl', legs(-88, 3, 112), 0.8, 0.3)],
};
const nordic: ExAnim = {
  base: { ...KNEELING, ...kneelFall(3), ...arms([0.2, -0.16, 0.26], [0.6, -1, 0]) }, camera: SIDE,
  scene: [pad([-0.3, 0.19, -0.42], [0.3, 0.19, -0.42], 0.1, true), frame([0.3, 0.19, -0.42], [0.3, 0.02, -0.42], 0.04)],
  moves: [{ id: 'nordic', dur: 1, times: [1.7, 0.35], keys: [{ ...kneelFall(56), ...arms([0.2, -0.08, 0.3], [0.6, -1, 0]) }, { ...kneelFall(76), ...arms([0.22, -0.02, 0.28], [0.8, -0.6, -0.4]) }] }, { id: 'nordic', dur: 0.5, flow: true, keys: [kneelFall(40), kneelFall(3)] }],
};

// ── Gemelos y tibial ──
const heel = (p: number): Partial<Pose> => { const f = onToes(0.11, 0.2, 0.12, p); return { ...feet(f), toes: [p, p], drop: 0.95 - (f[1] + 0.9) }; };
const calfRaise: ExAnim = {
  base: torso({ ...heel(16), ...arms([0.25, 0.04, 0.1], [0.5, -1, 0.3]) }), camera: { yaw: -82, pitch: 6 },
  scene: [box([0, 0, 0.2], [0.55, 0.17, 0.26]), pad(on('ls', [0, 0.11, -0.03]), on('ls', [0, 0.11, 0.08]), 0.08, true), pad(on('rs', [0, 0.11, -0.03]), on('rs', [0, 0.11, 0.08]), 0.08, true), frame(on('neck', [0, 0.07, -0.05]), [0, 1.62, -0.8], 0.05), frame([0, 0, -0.8], [0, 1.95, -0.8], 0.07)],
  moves: [rep('calf-raise', heel(-42), 0.8, 0.5)],
};
const seatedHeel = (p: number): Partial<Pose> => ({ ...feet(onToes(0.12, 0.14, 0.52, p), [0, 1, 1]), toes: [p, p] });
const seatedCalf: ExAnim = {
  base: { ...SEATED, lean: [4, 0], drop: 0.38, ...seatedHeel(16), ...arms([0.13, -0.42, 0.34], [0.6, -1, 0]) }, camera: SIDE,
  scene: [...SEAT, box([0, 0, 0.6], [0.55, 0.11, 0.24]), pad(on('lk', [0, 0.11, -0.06]), on('rk', [0, 0.11, -0.06]), 0.11, true), frame(on('knees', [0, 0.12, -0.02]), [0, 0.5, 1.05], 0.05), frame([0, 0.03, 1.05], [0, 0.5, 1.05], 0.06), { t: 'disc', at: [0, 0.55, 0.88], r: 0.13 }],
  moves: [rep('calf-raise', seatedHeel(-34), 0.8, 0.5)],
};
const tibialis: ExAnim = {
  base: torso({ drop: 0.04, root: [0, 0, -0.12], lean: [-3, 0], ...feet([0.1, 0.07, 0.17]), toes: [0, 0] }), camera: { yaw: -80, pitch: 6 }, scene: [wall('z', -0.26)], view: [-0.95, -1.28, 1.6, 1.36],
  moves: [rep('tibialis', { toes: [36, 36] }, 0.6, 0.6)],
};

// ── Abrir y cerrar las piernas ──
const hipMachine = (open: number, shut: number, outside: boolean, first: 'open' | 'shut'): ExAnim => {
  const k = outside ? 0.11 : -0.11;
  const sit = (o: number): Partial<Pose> => legs(86, o, 82);
  const [a, b] = first === 'open' ? [open, shut] : [shut, open];
  return {
    base: { ...HIGH_SIT, ...sit(a) }, camera: { yaw: -18, pitch: 20 },
    scene: [...HIGH_SEAT, pad(on('lk', [-k, 0.03, -0.1]), on('lk', [-k, 0.03, 0.03]), 0.09, true), pad(on('rk', [k, 0.03, -0.1]), on('rk', [k, 0.03, 0.03]), 0.09, true)],
    moves: [rep('hips', sit(b), 0.9, 0.35)],
  };
};
const abductor = hipMachine(38, 2, true, 'shut');
const adductor = hipMachine(38, 2, false, 'open');

// ── Saltos ──
const LOAD: Partial<Pose> = { drop: 0.32, root: [0, 0, -0.12], lean: [38, 0], ...arms([0.24, -0.5, -0.24]) };
const SWUNG = arms([0.22, 0.42, 0.28], [1, 0, 0]);
const jump: ExAnim = {
  base: torso({ toes: [0, 0] }), camera: SIDE, rest: 0.4, peak: 1,
  moves: [{ id: 'jump', dur: 0.3, times: [0.4, 0.26, 0.26, 0.4], keys: [LOAD, { drop: -0.36, lean: [2, 0], ...SWUNG, ...feet([0.12, 0.4, 0]), toes: [-55, -55] }, { drop: 0.24, root: [0, 0, -0.1], lean: [30, 0], ...arms([0.22, -0.34, 0.36]) }, {}] }],
};
const BOX_TOP = 0.42;
const boxJump: ExAnim = {
  base: torso({ toes: [0, 0], root: [0, 0, -0.5], ...feet([0.12, 0.07, -0.5]) }), camera: SIDE, scene: [box([0, 0, 0.18], [0.7, BOX_TOP, 0.5])], rest: 0.2, peak: 1,
  moves: [{ id: 'jump', dur: 0.3, times: [0.4, 0.28, 0.24, 0.4, 0.5], cut: true, keys: [
    { ...LOAD, root: [0, 0, -0.62], ...feet([0.12, 0.07, -0.5]) },
    { drop: -0.36, root: [0, 0, -0.18], lean: [24, 0], ...SWUNG, ...feet([0.12, 0.62, -0.06], [0, 0.5, 1]), toes: [-30, -30] },
    { drop: -0.08, root: [0, 0, 0.04], lean: [38, 0], ...arms([0.22, -0.3, 0.4]), ...feet([0.13, BOX_TOP + 0.07, 0.12]) },
    { drop: -0.02 - BOX_TOP, root: [0, 0, 0.12], ...feet([0.13, BOX_TOP + 0.07, 0.12]) }, { drop: -0.02 - BOX_TOP, root: [0, 0, 0.12], ...feet([0.13, BOX_TOP + 0.07, 0.12]) },
  ] }],
};
const broadJump: ExAnim = {
  base: torso({ toes: [0, 0], root: [0, 0, -0.75], ...feet([0.12, 0.07, -0.75]) }), camera: SIDE, rest: 0.1, peak: 1,
  moves: [{ id: 'jump', dur: 0.3, times: [0.4, 0.26, 0.26, 0.3, 0.5], cut: true, keys: [
    { ...LOAD, root: [0, 0, -0.87], ...feet([0.12, 0.07, -0.75]) },
    { drop: -0.18, root: [0, 0, -0.05], lean: [24, 0], ...SWUNG, ...feet([0.12, 0.36, -0.3]), toes: [-40, -40] },
    { drop: 0.16, root: [0, 0, 0.45], lean: [34, 0], ...arms([0.22, -0.2, 0.45]), ...feet([0.12, 0.14, 0.82], [0, 1, 1]), toes: [20, 20] },
    { drop: 0.34, root: [0, 0, 0.62], lean: [40, 0], ...arms([0.22, -0.3, 0.42]), ...feet([0.12, 0.07, 0.75]) }, { root: [0, 0, 0.75], ...feet([0.12, 0.07, 0.75]) },
  ] }],
};
const DEEP: Partial<Pose> = { drop: 0.5, root: [0, 0, -0.14], lean: [36, 0], nod: [-20, 0], ...arms([0.06, -0.46, 0.34], [1, -0.4, 0]) };
const frogJump: ExAnim = {
  base: torso({ ...WIDE, ...DEEP, toes: [0, 0] }), camera: { yaw: -70, pitch: 7 }, rest: 0, peak: 0,
  moves: [{ id: 'jump', dur: 0.3, times: [0.3, 0.3, 0.3], keys: [{ drop: -0.3, root: [0, 0, 0], lean: [4, 0], nod: [0, 0], ...SWUNG, ...feet([0.17, 0.34, 0], [0.35, 0, 1]), toes: [-55, -55] }, DEEP, { ...DEEP, drop: 0.52 }] }],
};
// Salto en profundidad: se deja caer y rebota lo más rápido que puede.
const TOP = 0.34;
const depthJump: ExAnim = {
  base: torso({ toes: [0, 0], drop: -0.02 - TOP, root: [0, 0, -0.52], ...feet([0.12, TOP + 0.07, -0.52]) }), camera: SIDE, scene: [box([0, 0, -0.58], [0.7, TOP, 0.42])], rest: 0.2, peak: 3,
  moves: [{ id: 'depth-jump', dur: 0.3, times: [0.45, 0.3, 0.22, 0.28, 0.3, 0.6], cut: true, keys: [
    { drop: -0.02 - TOP, root: [0, 0, -0.4], lf: [-0.12, TOP + 0.07, -0.52], rf: [0.12, TOP + 0.08, -0.1], lean: [4, 0] },
    { drop: 0.02, root: [0, 0, 0], lean: [10, 0], ...feet([0.12, 0.1, 0]), toes: [-25, -25], ...arms([0.24, -0.5, -0.24]) },
    { drop: 0.26, root: [0, 0, -0.08], lean: [32, 0], ...feet([0.12, 0.07, 0]), ...arms([0.24, -0.48, -0.26]) },
    { drop: -0.42, root: [0, 0, 0], lean: [2, 0], ...feet([0.12, 0.45, 0]), toes: [-55, -55], ...arms([0.2, 0.5, 0.06], [1, 0, 0]) },
    { drop: 0.24, root: [0, 0, -0.08], lean: [28, 0], ...feet([0.12, 0.07, 0]), ...arms([0.22, -0.34, 0.36]) }, { root: [0, 0, 0], ...feet([0.12, 0.07, 0]) },
  ] }],
};
// Salto lateral: de una pierna a la otra, frenando en cada aterrizaje.
const LAND_R: Partial<Pose> = { toes: [-50, 0], root: [0.38, 0, -0.06], drop: 0.2, lean: [30, 8], rf: [0.42, 0.07, 0], lf: [0.12, 0.2, -0.42], lk: [0, -0.2, 1], lh: [0.02, -0.5, 0.3], rh: [0.36, -0.5, -0.12], le: [-0.6, -0.5, -0.6], re: [0.6, -0.4, -0.6] };
const lateralJump: ExAnim = {
  base: torso({ ...LAND_R, toes: [-50, 0] }), camera: { yaw: -10, pitch: 8 }, rest: 0, peak: 1,
  moves: [{ id: 'lateral-jump', dur: 0.3, times: [0.22, 0.26, 0.55, 0.22, 0.26, 0.55], keys: [
    { root: [0, 0, 0], drop: -0.1, lean: [12, -4], toes: [-40, -40], rf: [0.32, 0.26, -0.04], lf: [-0.26, 0.3, 0], ...arms([0.44, -0.3, 0.1]) }, flip(LAND_R), { ...flip(LAND_R), drop: 0.24 },
    { root: [0, 0, 0], drop: -0.1, lean: [12, 4], toes: [-40, -40], lf: [-0.32, 0.26, -0.04], rf: [0.26, 0.3, 0], ...arms([0.44, -0.3, 0.1]) }, LAND_R, { ...LAND_R, drop: 0.24 },
  ] }],
};

export const LEGS = {
  squat, frontSquat, goblet, smithSquat, hack, thruster, hinduSquat, pistol, wallSit, duckWalk,
  lunge, lungeBar, bulgarian, bulgarianBar, walkingLunge, jumpLunge, stepUp,
  deadlift, rdl, rdlDumbbells, sumo, oneLegRdl, bridge, hipThrust, thrustMachine, gluteCable,
  legPress, calfPress, horizontalPress, legExtension, seatedCurl, lyingCurl, nordic, calfRaise, seatedCalf, tibialis, abductor, adductor,
  jump, boxJump, broadJump, frogJump, depthJump, lateralJump,
} satisfies Record<string, ExAnim>;
