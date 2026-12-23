// Un instante del dibujo entero: el cuerpo, lo que lo rodea, la sombra en el
// suelo y, en los golpes, por dónde pasa el puño. Lo usan igual la animación y
// las imágenes quietas.
import { poseAt, project, solve, type Camera, type Joints, type Move, type Step, type V3 } from '../rig';
import { reachOf, spotAt, type Thing } from '../things';
import { skin, type Hands, type Memo, type Piece, type Trace, type Work } from './skin';
import { oval } from './solids';
import { UNIT } from './trace';

export interface Shot {
  steps: Step[]; total: number; moves: Move[]; camera: Camera; hands: Hands;
  scene?: Thing[];
  /** Avanza: el suelo pasa por debajo, en metros por segundo. */
  ground?: number;
  /** Los músculos que trabajan: siempre los mismos, o los de cada golpe. */
  work?: Work | (Work | undefined)[];
  under?: boolean;
  /** Dibuja el recorrido del golpe, con su flecha. */
  path?: boolean;
  /** Dibujo sencillo, para una miniatura. */
  lite?: boolean;
  /** Menos tonos, para un móvil que va justo. */
  soft?: boolean;
  /** Respira mientras espera en guardia. */
  alive?: boolean;
  /** En una animación, para no repetir lo que no se mueve (ver Memo). */
  memo?: Memo;
  /** Nombre del degradado de la sombra en el SVG (ver SHADE). */
  shade: string;
}

/** El degradado de la sombra: oscuro en el centro y nada en el borde. */
export const SHADE = [[0, 0.3], [0.45, 0.2], [0.75, 0.07], [1, 0]] as const;

const INK = '#1d1d23', AIR = '#8f909b';
const n = (v: number) => Math.round(v * UNIT);
const smooth = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); };

/** La sombra: bajo los pies, o a lo largo de lo que esté cerca del suelo. */
function shadow(j: Joints, scene: Thing[] | undefined, item: V3 | undefined, cam: Camera, shade: string): Trace[] {
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  const see = (v: V3, r: number) => { const q = project([v[0], 0, v[2]], cam); x0 = Math.min(x0, q[0] - r); x1 = Math.max(x1, q[0] + r); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); };
  (Object.values(j) as V3[]).forEach((v) => { if (v[1] < 0.42) see(v, 0.12); });
  scene?.forEach((g) => { if (g.t !== 'box') reachOf(g).forEach(([s]) => { const v = spotAt(s, j, item); if (v[1] < 0.1) see(v, 0.08); }); });
  const air = x1 < x0;
  if (air) see(j.pelvis, 0.2);
  const c: V3 = [(x0 + x1) / 2, (y0 + y1) / 2, 0], rx = (x1 - x0) / 2 + 0.1, ry = (y1 - y0) / 2 + 0.075;
  return [{ d: oval(c, rx, ry, 1, 0), c: `url(#${shade})`, o: air ? 0.5 : 1 }];
}

/** El camino de la parte que golpea, de la guardia al impacto. */
const routes = new WeakMap<Step[], Map<string, V3[]>>();
type Path = Pick<Shot, 'steps' | 'total' | 'moves' | 'camera'>;
function route(s: Path, i: number): V3[] | null {
  const mark = s.moves[i]?.mark;
  if (!mark) return null;
  let m = routes.get(s.steps);
  if (!m) routes.set(s.steps, m = new Map());
  const key = `${i}|${s.camera.yaw}|${s.camera.pitch}`;
  let pts = m.get(key);
  if (!pts) {
    const own = s.steps.filter((x) => x.move === i), t0 = own[0].t0, t1 = own[s.moves[i].hit ?? s.moves[i].keys.length - 1].t1;
    // El de la cabeza, por encima de ella: si no, lo tapan los guantes.
    const over = mark === 'head' ? 0.23 : 0;
    m.set(key, pts = Array.from({ length: 25 }, (_, k) => { const p = project(solve(poseAt(s.steps, s.total, t0 + ((t1 - t0) * k) / 24 - 1e-4).pose)[mark], s.camera); return [p[0], p[1] - over, p[2]]; }));
  }
  return pts;
}
/** La punta de la flecha y hacia dónde mira: se compara con 20 cm antes, no con el instante anterior, que está casi en el mismo sitio. */
function aim(pts: V3[], far = 0.26) {
  const end = pts[pts.length - 1], prev = [...pts].reverse().find((p) => Math.hypot(p[0] - end[0], p[1] - end[1]) > 0.2) ?? pts[0];
  const dx = end[0] - prev[0], dy = end[1] - prev[1], l = Math.max(1e-6, Math.hypot(dx, dy)), u = [dx / l, dy / l];
  return { u, tip: [end[0] + u[0] * far, end[1] + u[1] * far, 0] as V3 };
}
/** Lo que sobresale del guante no pasa de la cabeza ni de la rodilla. */
const REACH: Partial<Record<keyof Joints, number>> = { head: 0.12, rk: 0.2 };
/** El escudo de una defensa, delante de los guantes: de la frente al codo, por debajo de los botones del escenario. */
const shieldAt = (j: Joints, cam: Camera): [number, number] => { const a = project(j.lh, cam), b = project(j.rh, cam); return [Math.min(a[0], b[0]) - 0.17, (a[1] + b[1]) / 2 + 0.09]; };
/** Hasta dónde llega el dibujo de un golpe suelto (su recorrido con la flecha, o su escudo): tiene que caber en el encuadre. */
export function marksOf(s: Path): V3[] | undefined {
  const m = s.moves[0], pts = route(s, 0);
  if (pts) return [...pts, aim(pts, REACH[m.mark!]).tip];
  if (!m?.shield) return undefined;
  const [x, y] = shieldAt(solve({ ...s.steps[0].from, ...m.keys[0] }), s.camera);
  return [[x - 0.02, y - 0.2, 0]];
}
function way(pts: V3[], far?: number): Trace[] {
  // Punta de flecha con muesca: se ve hacia dónde mira aunque sea pequeña.
  const { u, tip } = aim(pts, far), at = (back: number, side: number) => `${n(tip[0] - u[0] * back - u[1] * side)} ${n(tip[1] - u[1] * back + u[0] * side)}`;
  const head = `M${at(0, 0)}L${at(0.14, 0.062)}L${at(0.1, 0)}L${at(0.14, -0.062)}Z`;
  return [
    { d: `M${pts.map((p) => `${n(p[0])} ${n(p[1])}`).join('L')}`, c: INK, w: 0.02, o: 0.75, dash: '1 100' },
    // Con un borde claro, para que se vea también encima del cuerpo.
    { d: head, c: '#f1f0ec', w: 0.03 }, { d: head, c: INK },
  ];
}

/** La estela: por dónde acaba de pasar el puño, cada vez más fina. */
function trail(s: Shot, t: number, move: number, mark: keyof Joints): Trace[] {
  const pts: V3[] = [];
  for (let i = 0; i < 9; i++) {
    const back = poseAt(s.steps, s.total, Math.max(0, t - i * 0.014));
    if (back.move !== move) break;
    pts.push(project(solve(back.pose)[mark], s.camera));
  }
  let far = 0;
  for (let i = 1; i < pts.length; i++) far += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  if (far < 0.1) return [];
  const left: string[] = [], right: string[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.max(1e-6, Math.hypot(dx, dy)), w = 0.05 * (1 - i / (pts.length - 1));
    left.push(`${n(p[0] - (dy / l) * w)} ${n(p[1] + (dx / l) * w)}`); right.unshift(`${n(p[0] + (dy / l) * w)} ${n(p[1] - (dx / l) * w)}`);
  });
  return [{ d: `M${left.join('L')}L${right.join('L')}Z`, c: AIR, o: Math.min(0.34, far) }];
}

export function compose(s: Shot, time: number): { pieces: Piece[]; move: number } {
  const t = s.total > 0 ? time % s.total : 0, { pose, move } = poseAt(s.steps, s.total, t);
  let work: Work | undefined, was: Work | undefined, glow = 1;
  if (Array.isArray(s.work)) {
    // Cada golpe enciende sus músculos al salir y se apagan al volver a la guardia.
    let i = s.steps.findIndex((x) => t < x.t1);
    while (i > 0 && s.steps[i - 1].move === move) i--;
    const before = s.steps[i - 1]?.move ?? -1;
    glow = smooth((t - s.steps[Math.max(0, i)].t0) / (move < 0 ? 0.35 : 0.1));
    work = move < 0 ? undefined : s.work[move]; was = before < 0 ? undefined : s.work[before];
  } else work = s.work;

  const p = s.alive ? { ...pose, drop: pose.drop + 0.006 * (1 - Math.cos(time * 6.6)) } : pose;
  const { pieces, joints: j } = skin(p, s.camera, { work, was, glow, hands: s.hands, under: s.under, scene: s.scene, lite: s.lite, soft: s.soft, memo: s.memo });
  const back: Piece[] = [{ key: 'shadow', z: -8, traces: shadow(j, s.scene, pose.item, s.camera, s.shade) }];
  if (s.ground) {
    const go = s.ground;
    back.push({ key: 'ticks', z: -8, traces: Array.from({ length: 9 }, (_, i) => {
      const z = 2.7 - ((i * 0.6 + time * go) % 5.4), a = project([-0.34, 0, z], s.camera), b = project([0.34, 0, z], s.camera);
      return { d: `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`, c: '#c5c2ba', w: 0.018 };
    }) });
  }
  const m = move < 0 ? undefined : s.moves[move], front: Piece[] = [];
  if (s.path) { const pts = route(s, s.moves.length === 1 ? 0 : move); if (pts) front.push({ key: 'way', z: 50, traces: way(pts, REACH[s.moves[Math.max(0, move)]?.mark ?? 'lh']) }); }
  else if (m?.mark && s.hands === 'glove') { const tr = trail(s, t, move, m.mark); if (tr.length) back.push({ key: 'trail', z: -7, traces: tr }); }
  if (m?.shield) {
    const [x, y] = shieldAt(j, s.camera);
    front.push({ key: 'shield', z: 51, traces: [{ d: `M${n(x + 0.05)} ${n(y - 0.24)}Q${n(x - 0.09)} ${n(y)} ${n(x + 0.05)} ${n(y + 0.24)}`, c: INK, w: 0.03, o: 0.8 }] });
  }
  // La pared va detrás de todo; la sombra, sobre el suelo y bajo lo demás.
  const wall = pieces.filter((x) => x.z <= -9);
  return { pieces: [...wall, ...back, ...pieces.filter((x) => x.z > -9), ...front], move };
}
