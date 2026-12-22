// El material que rodea al muñeco: barras, mancuernas, cables, bancos, cajones,
// balones… Cada cosa es un dato; quien las dibuja es gear.tsx.
//
// Un `Spot` es un sitio: un punto fijo del mundo, o una parte del cuerpo con un
// pequeño desvío (así un cable sigue a la mano y un rodillo sigue al tobillo).
import { cross, unit, type Joints, type V3 } from './rig';

export type Part = keyof Joints | 'hands' | 'feet' | 'knees' | 'toes' | 'item';
/** `bone`: el desvío va con el hueso que acaba ahí: [hacia atrás por el hueso, hacia delante]. */
export type Spot = V3 | { on: Part; off?: V3; bone?: [number, number] };

export type Thing =
  /** Hierros: la estructura de una máquina, una barra fija. */
  | { t: 'frame'; a: Spot; b: Spot; w: number; front?: boolean }
  /** Acolchado: banco, respaldo, asiento, rodillo largo. */
  | { t: 'pad'; a: Spot; b: Spot; w: number; front?: boolean }
  /** Un neumático visto de canto: del borde que apoya al que se levanta. */
  | { t: 'tire'; a: Spot; b: Spot; w: number }
  /** Un mazo: el mango sale de las manos y la cabeza va donde diga `item`. */
  | { t: 'hammer' }
  /** Cable de una polea, con su rueda en el primer extremo. */
  | { t: 'cable'; a: Spot; b: Spot }
  /** Banda elástica: se afina al estirarse. */
  | { t: 'band'; a: Spot; b: Spot }
  /** Cuerda gruesa que cuelga hasta el suelo. */
  | { t: 'rope'; a: Spot; b: Spot }
  /** Un rodillo visto de lado, o un disco suelto. */
  | { t: 'disc'; at: Spot; r: number; front?: boolean }
  | { t: 'ball'; at: Spot; r: number }
  /** Un cajón, un escalón, una plataforma. */
  | { t: 'box'; at: V3; size: V3 }
  /** Una pared: 'z' de frente al muñeco, 'x' a un lado. */
  | { t: 'wall'; axis: 'x' | 'z'; at: number; from?: number; to?: number; h?: number }
  /** Barra entre las dos manos. Sin discos = un palo o la barra de una polea. */
  | { t: 'bar'; plates?: number; half?: number }
  /** Mancuerna: 'x' = palmas atrás o delante; 'n' = palmas enfrentadas;
   *  'y' = de pie; 'z' = hacia delante; 'f' = colgando en la línea del antebrazo. */
  | { t: 'db'; at: 'lh' | 'rh' | 'hands'; grip?: 'x' | 'n' | 'y' | 'z' | 'f' }
  | { t: 'bell'; at: 'lh' | 'rh' | 'hands'; off?: V3 }
  /** Barra anclada al suelo por un extremo. */
  | { t: 'mine'; from: V3; to: Spot; past?: number };

export const frame = (a: Spot, b: Spot, w = 0.045, front = false): Thing => ({ t: 'frame', a, b, w, front });
export const pad = (a: Spot, b: Spot, w = 0.1, front = false): Thing => ({ t: 'pad', a, b, w, front });
export const cable = (a: Spot, b: Spot): Thing => ({ t: 'cable', a, b });
export const band = (a: Spot, b: Spot): Thing => ({ t: 'band', a, b });
export const on = (part: Part, off?: V3): Spot => ({ on: part, off });
/** Pegado a un hueso y girando con él: un rodillo en el tobillo. */
export const along = (part: 'lf' | 'rf' | 'lh' | 'rh', back: number, front: number): Spot => ({ on: part, bone: [back, front] });
export const box = (at: V3, size: V3): Thing => ({ t: 'box', at, size });
export const wall = (axis: 'x' | 'z', at: number, more: { from?: number; to?: number; h?: number } = {}): Thing => ({ t: 'wall', axis, at, ...more });

/** Dónde está un sitio en este instante. */
export function spotAt(s: Spot, j: Joints, item?: V3): V3 {
  if (Array.isArray(s)) return s;
  const half = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const hands = half(j.lh, j.rh);
  const p = s.on === 'hands' ? hands : s.on === 'feet' ? half(j.lf, j.rf) : s.on === 'knees' ? half(j.lk, j.rk) : s.on === 'toes' ? half(j.lt, j.rt) : s.on === 'item' ? item ?? hands : j[s.on];
  if (s.bone) {
    const from = j[({ lf: 'lk', rf: 'rk', lh: 'le', rh: 're' } as Record<string, keyof Joints>)[s.on] ?? 'pelvis'];
    const b = unit([from[0] - p[0], from[1] - p[1], from[2] - p[2]]), f = unit(cross([1, 0, 0], b));
    return [0, 1, 2].map((i) => p[i] + b[i] * s.bone![0] + f[i] * s.bone![1]) as V3;
  }
  return s.off ? [p[0] + s.off[0], p[1] + s.off[1], p[2] + s.off[2]] : p;
}
