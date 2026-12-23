// El material que rodea al muñeco: barras, mancuernas, cables, bancos, cajones,
// balones, máquinas… Cada cosa es un dato; quien las dibuja es body/gear.ts.
//
// Un `Spot` es un sitio: un punto fijo del mundo, o una parte del cuerpo con un
// pequeño desvío (así un cable sigue a la mano y un rodillo sigue al tobillo).
import { cross, unit, type Joints, type V3 } from './rig';

export type Part = keyof Joints | 'hands' | 'feet' | 'knees' | 'toes' | 'item';
/** `bone`: el desvío va con el hueso que acaba ahí: [hacia atrás por el hueso, hacia delante].
 *  `out`: de través al hueso, hacia su derecha si cuelga. `x`, `y`, `z`: esa medida, fija; las
 *  demás siguen al cuerpo. `past`: más allá, siguiendo la recta que viene de ese punto. `reach`: a esa
 *  distancia justa del punto, hacia ahí: una palanca gira, no se estira. */
export type Spot = V3 | { on: Part; off?: V3; bone?: [number, number]; out?: number; x?: number; y?: number; z?: number; past?: [from: V3, more: number]; reach?: [from: V3, long: number] };
/** Delante o detrás de todo el cuerpo. Sin decirlo, decide lo cerca que esté. */
export type Layer = 'back' | 'front';
/** Cuánto suben las placas: lo que se aleja `to` de `from`, a partir de `rest`. */
export interface Lift { from: V3; to: Spot; rest: number; k?: number; /** Lo que ya están subidas al empezar. */ plus?: number }

export type Thing =
  /** Hierros: la estructura de una máquina, una barra fija. */
  | { t: 'frame'; a: Spot; b: Spot; w: number; front?: boolean }
  /** Tapizado: banco, respaldo, asiento. `w` es el grueso; `wide`, el ancho. */
  | { t: 'pad'; a: Spot; b: Spot; w: number; wide?: number; front?: boolean; /** De canto: a un lado de la rodilla. */ side?: boolean; /** Los brazos se apoyan encima. */ arms?: boolean }
  /** Rodillo de espuma. `over`: cuánto sobresale por cada punta. */
  | { t: 'roller'; a: Spot; b: Spot; r: number; over?: number; layer?: Layer }
  /** Viga de tubo rectangular: `w` de ancho y `h` de canto. `dark`: es un brazo que se mueve. */
  | { t: 'beam'; a: Spot; b: Spot; w: number; h: number; dark?: boolean; wood?: boolean; layer?: Layer }
  /** Torre de placas con sus guías; las de arriba suben con el movimiento. `turn`: ancha de delante a atrás. */
  | { t: 'stack'; at: V3; top: number; lift: Lift; turn?: boolean; layer?: Layer }
  /** Cable que va de punto en punto, y la rueda de una polea. */
  | { t: 'wire'; pts: Spot[]; layer?: Layer }
  | { t: 'wheel'; at: Spot; axis: V3; r?: number; layer?: Layer }
  /** Agarre de goma. */
  | { t: 'grip'; a: Spot; b: Spot; layer?: Layer }
  /** Plancha para los pies, con su relieve. */
  | { t: 'deck'; a: Spot; b: Spot; wide: number; layer?: Layer }
  /** Discos de peso en su soporte: `count`, uno al lado de otro hacia fuera. */
  | { t: 'plates'; at: Spot; r: number; axis: V3; count?: number; layer?: Layer }
  /** Un neumático visto de canto: del borde que apoya al que se levanta. */
  | { t: 'tire'; a: Spot; b: Spot; w: number }
  /** Un mazo: el mango sale de las manos y la cabeza va donde diga `item`. */
  | { t: 'hammer' }
  /** El estribo para una mano, y la tobillera: lo que une el cable al cuerpo. */
  | { t: 'stirrup'; at: 'lh' | 'rh'; to: Spot; axis?: V3 }
  | { t: 'cuff'; at: 'lf' | 'rf' }
  /** Un cabo de la cuerda de una polea, del nudo a la mano. */
  | { t: 'cord'; a: Spot; b: 'lh' | 'rh' }
  /** Banda elástica: se afina al estirarse. */
  | { t: 'band'; a: Spot; b: Spot }
  /** Una toalla colgada de la barra. */
  | { t: 'towel'; a: V3; b: V3 }
  /** Cuerda gruesa que cuelga hasta el suelo. */
  | { t: 'rope'; a: Spot; b: Spot }
  /** Un rodillo visto de lado, o un disco suelto. */
  | { t: 'disc'; at: Spot; r: number; front?: boolean }
  | { t: 'ball'; at: Spot; r: number }
  /** Un cajón de madera o, con `step`, un escalón de goma. */
  | { t: 'box'; at: V3; size: V3; step?: boolean }
  /** Una pared: 'z' de frente al muñeco, 'x' a un lado. */
  | { t: 'wall'; axis: 'x' | 'z'; at: number; from?: number; to?: number; h?: number }
  /** Una esterilla en el suelo, de `z[0]` a `z[1]`. */
  | { t: 'mat'; z: [number, number]; x?: number; wide?: number }
  /** Barra entre las dos manos. Sin discos = un palo o la barra de una polea; `bent`: con las puntas caídas. */
  | { t: 'bar'; plates?: number; half?: number; bent?: boolean }
  /** Mancuerna: 'x' = palmas atrás o delante; 'n' = palmas enfrentadas;
   *  'y' = de pie; 'z' = hacia delante; 'f' = colgando en la línea del antebrazo. */
  | { t: 'db'; at: 'lh' | 'rh' | 'hands'; grip?: 'x' | 'n' | 'y' | 'z' | 'f' }
  | { t: 'bell'; at: 'lh' | 'rh' | 'hands'; off?: V3 }
  /** Barra anclada al suelo por un extremo. */
  | { t: 'mine'; from: V3; to: Spot; past?: number };

export const frame = (a: Spot, b: Spot, w = 0.045, front = false): Thing => ({ t: 'frame', a, b, w, front });
export const pad = (a: Spot, b: Spot, w = 0.1, front = false, wide = 0.28): Thing => ({ t: 'pad', a, b, w, front, wide });
export const beam = (a: Spot, b: Spot, w = 0.06, h = w, more: { dark?: boolean; wood?: boolean; layer?: Layer } = {}): Thing => ({ t: 'beam', a, b, w, h, ...more });
export const roller = (a: Spot, b: Spot, r = 0.055, over = 0, layer?: Layer): Thing => ({ t: 'roller', a, b, r, over, layer });
export const wheel = (at: Spot, axis: V3 = [1, 0, 0], r = 0.055, layer?: Layer): Thing => ({ t: 'wheel', at, axis, r, layer });
export const wire = (...pts: Spot[]): Thing => ({ t: 'wire', pts });
export const grip = (a: Spot, b: Spot, layer?: Layer): Thing => ({ t: 'grip', a, b, layer });
export const band = (a: Spot, b: Spot): Thing => ({ t: 'band', a, b });
export const on = (part: Part, off?: V3): Spot => ({ on: part, off });
/** Pegado a un hueso y girando con él: un rodillo en el tobillo. */
export const along = (part: 'lf' | 'rf' | 'lh' | 'rh', back: number, front: number): Spot => ({ on: part, bone: [back, front] });
export const box = (at: V3, size: V3, step = false): Thing => ({ t: 'box', at, size, step });
export const mat = (z0: number, z1: number, wide = 0.62, x = 0): Thing => ({ t: 'mat', z: [z0, z1], wide, x });
export const wall = (axis: 'x' | 'z', at: number, more: { from?: number; to?: number; h?: number } = {}): Thing => ({ t: 'wall', axis, at, ...more });

/** No se mueve con el cuerpo: se dibuja una sola vez. */
export function fixed(g: Thing): boolean {
  switch (g.t) {
    case 'frame': case 'beam': case 'pad': case 'roller': case 'deck': case 'tire': case 'grip': return Array.isArray(g.a) && Array.isArray(g.b);
    case 'wheel': case 'plates': case 'disc': return Array.isArray(g.at);
    case 'wire': return g.pts.every(Array.isArray);
    case 'box': case 'wall': case 'towel': case 'mat': return true;
    default: return false;
  }
}
/** Hasta dónde llega cada cosa: los sitios que toca y cuánto sobresale de ellos. */
export function reachOf(g: Thing): [Spot, number][] {
  switch (g.t) {
    case 'frame': case 'beam': case 'pad': case 'roller': case 'deck': case 'band': case 'tire': case 'rope': return [[g.a, 0.05], [g.b, 0.05]];
    case 'stack': return [[g.at, 0.16], [[g.at[0], g.top, g.at[2]], 0.05]];
    case 'disc': case 'ball': case 'plates': return [[g.at, g.r]];
    case 'hammer': return [[{ on: 'item' }, 0.12]];
    case 'mine': return [[g.from, 0.05]];
    case 'bar': return g.plates ? [-1, 1].map((k): [Spot, number] => [{ on: 'hands', off: [k * (g.half ?? 0.62), 0, 0] }, g.plates! + 0.02]) : [];
    case 'mat': return [-1, 1].flatMap((k) => g.z.map((z): [Spot, number] => [[(g.x ?? 0) + (k * (g.wide ?? 0.62)) / 2, 0, z], 0.02]));
    case 'box': return [-1, 1].flatMap((i) => [-1, 1].flatMap((k) => [0, 1].map((h): [Spot, number] => [[g.at[0] + (i * g.size[0]) / 2, g.at[1] + h * g.size[1], g.at[2] + (k * g.size[2]) / 2], 0.02])));
    default: return [];
  }
}

/** El hueso que acaba en cada sitio: dónde empieza. */
const BONE: Partial<Record<Part, keyof Joints>> = { lf: 'lk', rf: 'rk', lh: 'le', rh: 're', le: 'ls', re: 'rs', lk: 'lhip', rk: 'rhip' };
/** Dónde está un sitio en este instante. */
export function spotAt(s: Spot, j: Joints, item?: V3): V3 {
  if (Array.isArray(s)) return s;
  const half = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const hands = half(j.lh, j.rh);
  const p0 = s.on === 'hands' ? hands : s.on === 'feet' ? half(j.lf, j.rf) : s.on === 'knees' ? half(j.lk, j.rk) : s.on === 'toes' ? half(j.lt, j.rt) : s.on === 'item' ? item ?? hands : j[s.on];
  const p: V3 = [s.x ?? p0[0], s.y ?? p0[1], s.z ?? p0[2]];
  const go = (a: V3, d: V3, k: number): V3 => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
  let q = s.off ? go(p, s.off, 1) : p;
  if (s.bone || s.out) {
    const b = unit(go(j[BONE[s.on] ?? 'pelvis'], p, -1));
    if (s.bone) q = go(go(q, b, s.bone[0]), unit(cross([1, 0, 0], b)), s.bone[1]);
    if (s.out) q = go(q, unit(cross(b, [0, 0, 1])), s.out);
  }
  if (s.reach) return go(s.reach[0], unit(go(q, s.reach[0], -1)), s.reach[1]);
  return s.past ? go(q, unit(go(q, s.past[0], -1)), s.past[1]) : q;
}
