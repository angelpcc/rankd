// Espalda, bíceps y hombro posterior: todo lo que tira.
import { arms, at, BARBELL, CHAIR, dir, DUMBBELLS, feet, HANG_STILL, legs, levers, NEUTRAL, onToes, PULL_BAR, rep, rope, SEAT, SEATED, SIDE, torso, WINGS, type ExAnim } from './kit';
import { box, cable, frame, on, pad } from './things';

// ── Dominadas ──
const HANG = at({ drop: -0.27, lh: [-0.27, 2.24, 0], rh: [0.27, 2.24, 0], le: [-0.5, -1, 0], re: [0.5, -1, 0], ...legs(4, 1, 38) });
const PULL_CAM = { yaw: -66, pitch: 4 };
const chinUp = (x: number, z: number, camera = PULL_CAM): ExAnim => ({
  base: { ...HANG, lh: [-x, 2.24, 0], rh: [x, 2.24, 0], le: [-0.5, -1, z], re: [0.5, -1, z] }, camera, scene: PULL_BAR,
  moves: [rep('pullup', { drop: -0.72, lean: [-10, 0], root: [0, 0, 0.02] }, 0.9, 0.2)],
});
const pullup = chinUp(0.27, 0);
const chinup = chinUp(0.17, 1);
const widePullup = chinUp(0.42, 0, { yaw: -40, pitch: 4 });
const towelPullup: ExAnim = {
  ...pullup, base: { ...HANG, drop: -0.05, lh: [-0.12, 2.02, 0], rh: [0.12, 2.02, 0], le: [-0.6, -1, 0.3], re: [0.6, -1, 0.3] },
  scene: [...PULL_BAR, frame([-0.12, 2.24, 0], [-0.12, 1.86, 0], 0.07), frame([0.12, 2.24, 0], [0.12, 1.86, 0], 0.07)],
  moves: [rep('pullup', { drop: -0.47, lean: [-10, 0] }, 0.9, 0.2)],
};
const assistedPullup: ExAnim = {
  base: { ...HANG, ...legs(6, 1, 92) }, camera: PULL_CAM,
  scene: [...PULL_BAR, pad(on('knees', [-0.06, -0.1, 0]), on('knees', [0.06, -0.1, 0]), 0.12), frame(on('knees', [0, -0.14, 0.02]), [0, 0.75, 0.75], 0.05), frame([0, 0.02, 0.75], [0, 2.24, 0.75], 0.06), frame([0, 2.24, 0.75], [0, 2.24, 0], 0.04)],
  moves: [rep('pullup', { drop: -0.72, lean: [-8, 0] }, 0.9, 0.2)],
};
// Trepar: las manos se alternan y las piernas pinzan la cuerda.
const ropeClimb: ExAnim = {
  base: at({ drop: -0.2, lean: [-6, 0], lh: [-0.02, 2.12, 0.2], rh: [0.02, 1.72, 0.2], le: [-1, -0.6, 0], re: [1, -0.6, 0], ...legs(75, 1, 95) }), camera: PULL_CAM, rest: 0,
  scene: [frame([0, 0.1, 0.2], [0, 2.75, 0.2], 0.035)],
  moves: [{ id: 'climb', dur: 0.6, keys: [
    { drop: -0.32, lh: [-0.02, 2.0, 0.2], rh: [0.02, 1.7, 0.2], ...legs(30, 1, 45) },
    { drop: -0.32, lh: [-0.02, 1.86, 0.2], rh: [0.02, 2.22, 0.2], ...legs(75, 1, 95) },
    { drop: -0.44, lh: [-0.02, 1.8, 0.2], rh: [0.02, 2.1, 0.2], ...legs(30, 1, 45) },
    { drop: -0.2, lh: [-0.02, 2.12, 0.2], rh: [0.02, 1.72, 0.2], ...legs(75, 1, 95) },
  ] }],
};
// Remo australiano: el cuerpo es una tabla que gira sobre los talones.
const invertedRow: ExAnim = {
  base: at({ drop: 0.655, root: [0, 0, 0.02], lean: [-76, 0], lh: [-0.26, 0.95, -0.36], rh: [0.26, 0.95, -0.36], le: [-0.7, -1, 0.2], re: [0.7, -1, 0.2], ...feet([0.1, 0.07, 0.9], [0, 1, 0]), lt: [0, 1, 0.3], rt: [0, 1, 0.3], nod: [10, 0] }),
  camera: { yaw: -68, pitch: 8 }, scene: [frame([-0.62, 0.95, -0.36], [0.62, 0.95, -0.36], 0.045), frame([-0.62, 0, -0.36], [-0.62, 1.3, -0.36], 0.05), frame([0.62, 0, -0.36], [0.62, 1.3, -0.36], 0.05)],
  moves: [rep('row', { drop: 0.41, root: [0, 0, 0.12], lean: [-58, 0] }, 0.8, 0.25)],
};

// ── Jalones y remos ──
const pulldownAt = (x: number, z: number, camera = { yaw: -62, pitch: 4 }): ExAnim => ({
  base: { ...SEATED, lean: [-4, 0], ...arms([x, 0.48, 0.1], [0.8, -1, z]) }, camera,
  scene: [...SEAT, pad([-0.2, 0.68, 0.3], [0.2, 0.68, 0.3], 0.1), cable([0, 2.3, 0.14], on('hands')), { t: 'bar', half: x + 0.08 }],
  moves: [rep('pulldown', { lean: [-14, 0], ...arms([x, -0.08, 0.17], [0.8, -1, z]) }, 0.8, 0.2)],
});
const pulldown = pulldownAt(0.3, -0.1);
const closePulldown = pulldownAt(0.09, 0.5);
const onePulldown: ExAnim = {
  ...pulldown, scene: [...SEAT, pad([-0.2, 0.68, 0.3], [0.2, 0.68, 0.3], 0.1), cable([0.2, 2.3, 0.14], on('rh'))],
  base: { ...SEATED, lean: [-4, 0], ...arms([0.2, 0.48, 0.1], [0.6, -1, 0]), lh: [-0.18, -0.42, 0.3], le: [-1, 0, -0.4] },
  moves: [rep('pulldown', { lean: [-10, 4], rh: [0.24, -0.08, 0.15], re: [0.6, -1, -0.2] }, 0.8, 0.2)],
};
const ROW_SEAT = { ...SEATED, ...feet([0.13, 0.2, 0.74], [0, 1, 0.2]), lt: dir(0, 1, 0.25), rt: dir(0, 1, 0.25) };
const seatedRowAt = (x: number, elbow: number): ExAnim => ({
  base: { ...ROW_SEAT, lean: [14, 0], ...arms([x, -0.1, 0.55], [0.2, -1, 0]) }, camera: SIDE,
  scene: [...SEAT, frame([0, 0.08, 0.88], [0, 0.42, 0.94], 0.06), cable([0, 0.7, 1.5], on('hands')), { t: 'bar', half: x + 0.08 }],
  moves: [rep('row', { lean: [-6, 0], ...arms([x + 0.02, -0.3, 0.18], [elbow, -0.4, -1]) }, 0.8, 0.2)],
});
const seatedRow = seatedRowAt(0.08, 0.1);
const wideRow = seatedRowAt(0.32, 0.9);
const oneRow: ExAnim = {
  ...seatedRow, scene: [...SEAT, frame([0, 0.08, 0.88], [0, 0.42, 0.94], 0.06), cable([0, 0.8, 1.5], on('rh'))],
  base: { ...ROW_SEAT, lean: [6, 0], yaw: -14, ...arms([0.16, -0.12, 0.55], [0.2, -1, 0]), lh: [-0.18, -0.5, 0.24], le: [-1, 0, -0.4] },
  moves: [rep('row', { lean: [-4, 0], yaw: 8, rh: [0.2, -0.3, 0.14], re: [0.1, -0.4, -1] }, 0.8, 0.2)],
};
const machineRow: ExAnim = {
  base: { ...SEATED, lean: [4, 0], ...arms([0.2, -0.12, 0.55], [0.2, -1, 0]) }, camera: SIDE,
  scene: [...SEAT, frame([0, 0.03, 0.32], [0, 0.8, 0.26], 0.05), pad([0, 0.72, 0.2], [0, 1.0, 0.22], 0.08), ...levers(0.24, 0.25, 0.62), frame([0, 0.03, 0.62], [0, 0.25, 0.62], 0.06)],
  moves: [rep('row', arms([0.22, -0.28, 0.12], [0.2, -0.4, -1]), 0.8, 0.2)],
};
const BENT = { drop: 0.1, root: [0, 0, -0.14] as [number, number, number], nod: [-18, 0] as [number, number] };
const row: ExAnim = {
  base: torso({ ...BENT, lean: [58, 0], ...arms([0.23, -0.34, 0.46]) }), scene: [BARBELL], camera: SIDE,
  moves: [rep('row', arms([0.24, -0.38, 0.12], [0.3, 0.3, -1]), 0.7, 0.2)],
};
const dumbbellRow: ExAnim = { ...row, scene: NEUTRAL, moves: [rep('row', arms([0.24, -0.42, 0.08], [0.1, 0.2, -1]), 0.7, 0.2)] };
/** Una mano y una rodilla en el banco; la otra mano rema. */
const oneArmRow: ExAnim = {
  base: torso({ drop: 0.1, root: [0, 0, -0.1], lean: [76, 0], nod: [-16, 0], lh: [-0.2, -0.2, 0.5], le: [-0.6, -1, 0], rh: [0.21, -0.18, 0.54], re: [0, -0.4, -1], lf: [-0.13, 0.52, -0.5], lk: [0, -1, 0.4], lt: [0, -0.1, -1], rf: [0.2, 0.07, -0.18] }),
  camera: SIDE, scene: [box([-0.22, 0, 0.1], [0.3, 0.45, 1.25]), { t: 'db', at: 'rh', grip: 'n' }],
  moves: [rep('row', { rh: [0.22, -0.42, 0.08], re: [0.1, 0.1, -1], yaw: 6 }, 0.7, 0.2)],
};
const tBarRow: ExAnim = {
  base: torso({ ...BENT, lean: [52, 0], ...arms([0.08, -0.36, 0.45]), ...feet([0.2, 0.07, 0]) }), camera: { yaw: -74, pitch: 8 },
  scene: [{ t: 'mine', from: [0, 0.04, -1.25], to: on('hands'), past: 0.3 }],
  moves: [rep('row', arms([0.1, -0.36, 0.16], [0.5, 0, -1]), 0.7, 0.2)],
};
const chestRow: ExAnim = {
  base: torso({ drop: 0.3, root: [0, 0, -0.22], lean: [48, 0], nod: [-14, 0], ...arms([0.22, -0.4, 0.42]), ...feet(onToes(0.2, 0.02, -0.84, -35)), toes: [-35, -35] }), camera: SIDE,
  scene: [frame([0, 0.62, 0.05], [0, 0.03, 0.05], 0.05), pad([0, 0.42, -0.28], [0, 0.98, 0.26], 0.1), ...NEUTRAL],
  moves: [rep('row', arms([0.26, -0.36, 0.06], [0.3, 0.1, -1]), 0.7, 0.25)],
};
const smithRow: ExAnim = { ...row, camera: { yaw: -70, pitch: 6 }, scene: [frame([-0.52, 0, 0.27], [-0.52, 2, 0.27], 0.04), frame([0.52, 0, 0.27], [0.52, 2, 0.27], 0.04), BARBELL] };
const deadliftRow: ExAnim = {
  base: torso({ ...arms([0.23, -0.6, 0.1]) }), scene: [BARBELL], camera: SIDE, peak: 1,
  moves: [{ id: 'row', dur: 0.7, hold: 0.1, keys: [{ ...BENT, lean: [58, 0], ...arms([0.23, -0.34, 0.46]) }, { ...BENT, lean: [58, 0], ...arms([0.24, -0.38, 0.12], [0.3, 0.3, -1]) }, { ...BENT, lean: [58, 0], ...arms([0.23, -0.34, 0.46]) }] }],
};

// ── Lumbar, trapecio y dorsal ──
const hyper: ExAnim = {
  base: torso({ drop: 0.03, root: [0, 0, 0.04], lean: [45, 0], lh: [0.1, -0.22, 0.15], rh: [-0.1, -0.2, 0.17], le: [-0.7, -1, 0.3], re: [0.7, -1, 0.3], ...feet([0.1, 0.28, -0.6]), lt: dir(0, -1, 1), rt: dir(0, -1, 1) }), camera: SIDE,
  scene: [frame([0, 0.68, 0.1], [0, 0.04, 0.3], 0.06), frame([0, 0.04, 0.42], [0, 0.04, -0.72], 0.06), frame([0, 0.04, -0.6], [0, 0.22, -0.66], 0.05), frame([0, 0.32, -0.76], [0, 0.12, -0.56], 0.06), pad([0, 0.66, 0.02], [0, 0.82, 0.18], 0.13), { t: 'disc', at: on('lf', [0.1, 0.09, -0.07]), r: 0.055 }],
  moves: [rep('hyper', { lean: [118, 0], arch: [0.03, 0.03] }, 1, 0.15)],
};
const shrugOf = (scene: ExAnim['scene'], x: number, z: number, camera = { yaw: -30, pitch: 5 }): ExAnim => ({
  base: torso(arms([x, -0.61, z])), camera, scene, moves: [rep('shrug', { shrug: 0.075, ...arms([x, -0.535, z]) }, 0.6, 0.6)],
});
const shrugBar = shrugOf([BARBELL], 0.24, 0.1);
const shrugDumbbells = shrugOf(NEUTRAL, 0.27, 0);
const shrugMachine = shrugOf([...levers(0.34, 0.5, -0.8, 0.045), frame([-0.34, 0.03, -0.8], [-0.34, 0.5, -0.8], 0.06), frame([0.34, 0.03, -0.8], [0.34, 0.5, -0.8], 0.06)], 0.27, 0.02, { yaw: -58, pitch: 8 });
const facePull: ExAnim = {
  base: torso({ lean: [-5, 0], ...arms([0.05, 0.02, 0.56], [1, -0.4, 0]), lf: [-0.13, 0.07, 0.16], rf: [0.13, 0.07, -0.16] }), camera: { yaw: -58, pitch: 6 },
  scene: rope([0, 1.62, 1.35], [0, 0.01, 0.12]),
  moves: [rep('face-pull', { lean: [-8, 0], ...arms([0.24, 0.17, 0.12], [1, 0.1, -0.35]) }, 0.8, 0.35)],
};
const cablePullover: ExAnim = {
  base: torso({ lean: [24, 0], root: [0, 0, -0.06], ...arms([0.17, 0.33, 0.4], [1, -0.3, 0]) }), camera: { yaw: -78, pitch: 6 },
  scene: [cable([0, 2.15, 0.95], on('hands')), { t: 'bar', half: 0.26 }],
  moves: [rep('pullover', { lean: [18, 0], ...arms([0.17, -0.55, 0.17], [1, 0, -0.3]) }, 0.9, 0.3)],
};
const machinePullover: ExAnim = {
  base: { ...SEATED, ...arms([0.17, 0.46, 0.12], [1, 0, 0.3]) }, camera: { yaw: -72, pitch: 6 },
  scene: [...CHAIR, ...levers(0.3, 0.98, -0.06), { t: 'bar', half: 0.3 }],
  moves: [rep('pullover', arms([0.17, -0.42, 0.34], [1, 0, -0.3]), 0.9, 0.3)],
};

// ── Hombro posterior ──
const bentFly: ExAnim = {
  base: torso({ ...BENT, lean: [70, 0], ...arms([0.12, -0.2, 0.5], [1, 0, 0.2]) }), camera: { yaw: -34, pitch: 8 }, scene: WINGS,
  moves: [rep('rear-fly', arms([0.68, -0.05, 0.08], [0.2, 0, 1]), 0.8, 0.25)],
};
const rearDeck: ExAnim = {
  base: { ...SEATED, lean: [3, 0], ...feet([0.24, 0.07, 0.34], [0.5, 1, 1]), ...arms([0.08, -0.07, 0.54], [1, -0.5, 0]) }, camera: { yaw: -48, pitch: 12 },
  scene: [...SEAT, frame([0, 0.03, 0.34], [0, 1.0, 0.27], 0.05), pad([0, 0.7, 0.2], [0, 1.04, 0.22], 0.12), ...levers(0.12, 1.45, 0.02)],
  moves: [rep('rear-fly', arms([0.66, -0.07, -0.08], [1, -0.4, -0.3]), 0.8, 0.25)],
};
const cableRearFly: ExAnim = {
  base: torso({ lh: [0.12, 0.02, 0.5], rh: [-0.12, 0.05, 0.52], le: [-1, -0.6, 0], re: [1, -0.6, 0], lf: [-0.14, 0.07, 0.12], rf: [0.14, 0.07, -0.12] }), camera: { yaw: -24, pitch: 6 },
  scene: [cable([1.05, 1.8, 0.75], on('lh')), cable([-1.05, 1.8, 0.75], on('rh'))],
  moves: [rep('rear-fly', arms([0.7, -0.08, -0.06], [1, -0.4, -0.3]), 0.8, 0.25)],
};
const yRaise: ExAnim = {
  base: torso({ ...BENT, lean: [62, 0], ...arms([0.14, -0.28, 0.48], [1, 0, 0.2]) }), camera: { yaw: -48, pitch: 8 }, scene: NEUTRAL,
  moves: [rep('y-raise', arms([0.46, 0.38, 0.14], [1, -0.3, 0.2]), 0.9, 0.3)],
};
// El codo no se mueve del costado: solo gira el antebrazo.
const extRot = (scene: ExAnim['scene']): ExAnim => ({
  base: torso({ rh: [-0.03, -0.34, 0.14], re: [0, -1, 0], lh: [-0.21, -0.5, 0.08], le: [-1, 0.2, -0.3] }), camera: { yaw: -20, pitch: 14 }, scene, peak: 1,
  moves: [
    { id: 'ext-rotation', dur: 0.45, flow: true, hold: 0.3, keys: [{ rh: [0.19, -0.34, 0.28], re: [0, -1, 0] }, { rh: [0.42, -0.34, 0.16], re: [0, -1, 0] }] },
    { id: 'ext-rotation', dur: 0.5, flow: true, keys: [{ rh: [0.19, -0.34, 0.28], re: [0, -1, 0] }, { rh: [-0.03, -0.34, 0.14], re: [0, -1, 0] }] },
  ],
});
const bandRotation = extRot([frame([-1.15, 0, 0.2], [-1.15, 1.7, 0.2], 0.05), { t: 'band', a: [-1.15, 1.13, 0.2], b: on('rh') }]);
const cableRotationOut = extRot([cable([-1.15, 1.13, 0.2], on('rh'))]);
const uprightRow: ExAnim = {
  base: torso(arms([0.21, -0.58, 0.12], [1, 0, -0.2])), camera: { yaw: -36, pitch: 5 }, scene: [BARBELL],
  moves: [rep('upright-row', arms([0.2, -0.18, 0.15], [1, 0.45, 0]), 0.8, 0.2)],
};
const cableUprightRow: ExAnim = { ...uprightRow, scene: [cable([0, 0.06, 0.42], on('hands')), { t: 'bar', half: 0.3 }] };

// ── Bíceps ──
const CURL_UP = [0, -1, -0.3] as [number, number, number];
const curlOf = (scene: ExAnim['scene'], x = 0.21, camera = { yaw: -72, pitch: 5 }): ExAnim => ({ base: torso(arms([x, -0.6, 0.09], CURL_UP)), camera, scene, moves: [rep('curl', arms([x, -0.14, 0.24], CURL_UP), 0.8, 0.15)] });
const curl = curlOf([{ t: 'bar', plates: 0.13 }]);
const curlDumbbells = curlOf(DUMBBELLS);
const hammerCurl = curlOf(NEUTRAL);
const cableCurl = curlOf([cable([0, 0.06, 0.5], on('hands')), { t: 'bar', half: 0.26 }]);
const ropeCurl = curlOf(rope([0, 0.06, 0.5], [0, -0.1, 0.03]), 0.09);
const inclineCurl: ExAnim = {
  base: { ...SEATED, lean: [-38, 0], ...arms([0.22, -0.52, -0.33], [0, -1, -0.3]) }, camera: SIDE,
  scene: [frame([0, 0.42, 0.02], [0, 0.03, 0.02], 0.06), frame([0, 0.72, -0.4], [0, 0.03, -0.5], 0.05), pad([0, 0.44, -0.04], [0, 0.44, 0.2], 0.09), pad([0, 0.5, -0.17], [0, 0.98, -0.56], 0.08), ...DUMBBELLS],
  moves: [rep('curl', arms([0.22, -0.16, 0.12], [0, -1, -0.45]), 0.8, 0.15)],
};
// Brazo apoyado en un cojín inclinado: el codo queda clavado delante.
const preacher = (scene: ExAnim['scene']): ExAnim => ({
  base: { ...SEATED, lean: [10, 0], ...arms([0.17, -0.42, 0.42], [0, -1, 0.1]) }, camera: SIDE,
  scene: [...SEAT, frame([0, 0.62, 0.38], [0, 0.03, 0.38], 0.06), pad([0, 0.92, 0.24], [0, 0.58, 0.54], 0.09), ...(scene ?? [])],
  moves: [rep('curl', arms([0.17, 0.03, 0.27], [0, -1, 0.35]), 0.8, 0.15)],
});
const preacherCurl = preacher([{ t: 'bar', plates: 0.12 }]);
const preacherMachine = preacher(levers(0.24, 0.78, 0.42));
const spiderCurl: ExAnim = {
  base: torso({ drop: 0.3, root: [0, 0, -0.22], lean: [48, 0], nod: [-14, 0], ...arms([0.2, -0.42, 0.42], [0, -1, 0.2]), ...feet(onToes(0.2, 0.02, -0.84, -35)), toes: [-35, -35] }), camera: SIDE,
  scene: [frame([0, 0.62, 0.05], [0, 0.03, 0.05], 0.05), pad([0, 0.42, -0.28], [0, 0.98, 0.26], 0.1), ...DUMBBELLS],
  moves: [rep('curl', arms([0.2, -0.02, 0.36], [0, -1, 0.7]), 0.8, 0.15)],
};
// Sentado, el codo apoyado por dentro del muslo.
const concentration: ExAnim = {
  base: torso({ drop: 0.4, lean: [40, 0], ...feet([0.3, 0.07, 0.42], [0.6, 1, 1]), rh: [0.1, -0.42, 0.42], re: [0.3, -1, 0.2], lh: [-0.3, -0.34, 0.36], le: [-1, 0, 0] }), camera: { yaw: -40, pitch: 8 },
  scene: [box([0, 0, -0.06], [0.7, 0.46, 0.36]), { t: 'db', at: 'rh' }],
  moves: [rep('curl', { rh: [0.06, 0.0, 0.36], re: [0.4, -1, 0.5] }, 0.8, 0.2)],
};

export const PULL = {
  pullup, chinup, widePullup, hang: HANG_STILL, towelPullup, assistedPullup, ropeClimb, invertedRow,
  pulldown, closePulldown, onePulldown, seatedRow, wideRow, oneRow, machineRow, row, dumbbellRow, oneArmRow, tBarRow, chestRow, smithRow, deadliftRow,
  hyper, shrugBar, shrugDumbbells, shrugMachine, facePull, cablePullover, machinePullover,
  bentFly, rearDeck, cableRearFly, yRaise, bandRotation, cableRotationOut, uprightRow, cableUprightRow,
  curl, curlDumbbells, hammerCurl, cableCurl, ropeCurl, inclineCurl, preacherCurl, preacherMachine, spiderCurl, concentration,
} satisfies Record<string, ExAnim>;
