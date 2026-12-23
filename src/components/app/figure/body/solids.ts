// Formas sólidas para el material del gimnasio: tubos, vigas, cojines, discos,
// placas… Cada una, a partir de sus medidas en metros, sale como trazos con
// volumen: el filo oscuro, la cara en sombra, la cara a la luz y el brillo.
import { cross, project, unit, type Camera, type V3 } from '../rig';
import type { Trace } from './skin';
import { UNIT } from './trace';

export type Tone = readonly [dark: string, mid: string, lit: string];
export const EDGE = '#2b2b33';
export const STEEL: Tone = ['#6d6e79', '#a4a5ae', '#dcdde1'], IRON: Tone = ['#1f1f25', '#34343c', '#55555f'], RUBBER: Tone = ['#16161a', '#2b2b32', '#484852'];
/** La estructura pintada de una máquina y, más oscuros, los brazos que se mueven. */
export const FRAME: Tone = ['#8b8d97', '#b6b8c0', '#dddee3'], ARM: Tone = ['#33343c', '#4c4d57', '#6d6f7a'];
/** Tapizado negro de gimnasio. */
export const PAD: Tone = ['#17171c', '#292930', '#3d3d47'];
export const WOOD: Tone = ['#9a7a52', '#b9966a', '#d3b487'];

export const n = (v: number) => Math.round(v * UNIT);
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const half = (a: V3, b: V3, k = 0.5): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const size = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const line = (...p: V3[]) => `M${p.map((q) => `${n(q[0])} ${n(q[1])}`).join('L')}`;

/** Un tubo o una barra redonda: filo, cuerpo y una línea de luz por arriba. */
export function rod(a: V3, b: V3, w: number, [dark, mid, lit]: Tone, flat = true): Trace[] {
  const up = w * 0.2, d = line(a, b), hi = line([a[0], a[1] - up, 0], [b[0], b[1] - up, 0]);
  return [{ d, c: EDGE, w: w + 0.01, flat }, { d, c: dark, w, flat }, { d: line([a[0], a[1] - w * 0.08, 0], [b[0], b[1] - w * 0.08, 0]), c: mid, w: w * 0.72, flat }, { d: hi, c: lit, w: w * 0.24, flat }];
}
/** Una elipse: medio largo, medio ancho y hacia dónde va el largo. */
export function oval(c: V3, r: number, s: number, x: number, y: number): string {
  // El giro se mide entre los dos extremos ya redondeados: con medio grado de error, una elipse muy fina se sale por las puntas.
  const px = n(c[0] + x * r), py = n(c[1] + y * r), qx = n(c[0] - x * r), qy = n(c[1] - y * r), deg = Math.round((Math.atan2(py - qy, px - qx) * 18000) / Math.PI) / 100, arc = `A${n(r)} ${Math.max(2, n(s))} ${deg} 1 1 `;
  return `M${px} ${py}${arc}${qx} ${qy}${arc}${px} ${py}Z`;
}
/** Una bola con su luz. */
export const ball = (c: V3, r: number, [dark, mid, lit]: Tone): Trace[] => [
  { d: oval(c, r + 0.005, r + 0.005, 1, 0), c: EDGE }, { d: oval(c, r, r, 1, 0), c: dark },
  { d: oval([c[0] + r * 0.12, c[1] - r * 0.13, 0], r * 0.8, r * 0.8, 1, 0), c: mid }, { d: oval([c[0] + r * 0.3, c[1] - r * 0.36, 0], r * 0.34, r * 0.34, 1, 0), c: lit },
];

/** El contorno que envuelve a unos puntos. */
function hull(p: V3[]): V3[] {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const side = (q: V3[]) => {
    const o: V3[] = [];
    for (const v of q) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (v[1] - o[o.length - 2][1]) <= (o[o.length - 1][1] - o[o.length - 2][1]) * (v[0] - o[o.length - 2][0])) o.pop(); o.push(v); }
    o.pop();
    return o;
  };
  return [...side(s), ...side(s.reverse())];
}

/** Las formas, vistas desde una cámara. */
export function solids(cam: Camera, lite = false) {
  const P = (v: V3) => project(v, cam), zero = P([0, 0, 0]);
  /** Cuánto mira hacia la cámara una dirección, y hacia qué lado de la pantalla. */
  const faces = (v: V3) => P(v)[2] - zero[2], across = (v: V3) => P(v)[0] - zero[0];

  /** Un cilindro: la cara que se ve y el canto. Corto es un disco; largo, un rodillo. */
  const disc = (c: V3, axis: V3, r: number, thick: number, [dark, mid, lit]: Tone, hub = true): Trace[] => {
    const near = faces(axis) >= 0 ? 1 : -1, front = add(c, axis, (near * thick) / 2), back = add(c, axis, (-near * thick) / 2);
    const f = P(front), b = P(back), a = P(axis), dx = a[0] - zero[0], dy = a[1] - zero[1], side = Math.min(1, Math.hypot(dx, dy)), s = r * Math.sqrt(1 - side * side);
    // El largo de la elipse va de través al eje.
    const x = side > 1e-3 ? -dy / side : 1, y = side > 1e-3 ? dx / side : 0;
    // El canto da la vuelta en el mismo sentido que las elipses: al revés, donde se pisan saldría un hueco.
    const turn = (b[0] - f[0]) * y - (b[1] - f[1]) * x > 0 ? -1 : 1;
    const wall = (r: number) => { const k = r * turn; return `M${n(f[0] + x * k)} ${n(f[1] + y * k)}L${n(b[0] + x * k)} ${n(b[1] + y * k)}L${n(b[0] - x * k)} ${n(b[1] - y * k)}L${n(f[0] - x * k)} ${n(f[1] - y * k)}Z`; };
    const e = 0.005, t: Trace[] = [{ d: wall(r + e) + oval(b, r + e, s + e, x, y) + oval(f, r + e, s + e, x, y), c: EDGE }, { d: wall(r) + oval(b, r, s, x, y), c: dark }];
    if (thick > r * 1.2) {
      // Un rodillo: la luz le corre a lo largo, por el lado de arriba.
      const up = y > 0 || (y === 0 && x > 0) ? -1 : 1, at = (k: number): V3[] => [[f[0] + x * r * k * up, f[1] + y * r * k * up, 0], [b[0] + x * r * k * up, b[1] + y * r * k * up, 0]];
      t.push({ d: line(...at(0.22)), c: mid, w: r * 1.05, flat: true }, { d: line(...at(0.42)), c: lit, w: r * 0.34, flat: true });
    }
    t.push({ d: oval(f, r, s, x, y), c: mid });
    if (hub) t.push({ d: oval(f, r * 0.74, s * 0.74, x, y), c: lit, w: 0.007 }, { d: oval(f, r * 0.2, s * 0.2, x, y), c: STEEL[1] });
    return t;
  };

  /** Una caja con tres caras a la vista: `u`, `v` y `w` son sus medios lados. */
  const block = (c: V3, u: V3, v: V3, w: V3, tone: Tone, round = 0.012): Trace[] => {
    const sides = ([[u, v, w], [v, w, u], [w, u, v]] as const).map(([a, b, e]) => {
      const k = faces(e) >= 0 ? 1 : -1, m = add(c, e, k);
      const q = [add(add(m, a), b), add(add(m, a, -1), b), add(add(m, a, -1), b, -1), add(add(m, a), b, -1)].map(P);
      // Arriba da la luz; los lados, según hacia dónde miren.
      const top = (e[1] * k) / size(e), side = across(e) * k;
      return { d: `${line(...q)}Z`, lit: top > 0.6 ? 2 : top < -0.5 || side < 0 ? 0 : 1 };
    });
    const all = sides.map((f) => f.d).join('');
    return [{ d: all, c: EDGE, w: round + 0.009 }, ...sides.flatMap((f): Trace[] => [{ d: f.d, c: tone[f.lit] }, { d: f.d, c: tone[f.lit], w: round }])];
  };

  /** Una viga de tubo rectangular, de `a` a `b`, con el brillo del canto. */
  const beam = (a: V3, b: V3, w: number, h: number, tone: Tone): Trace[] => {
    const d = unit(add(b, a, -1)), ref: V3 = Math.abs(d[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0], s = unit(cross(ref, d)), t = cross(d, s), L = size(add(b, a, -1)) / 2, c = half(a, b);
    const out = block(c, mul(d, L), mul(s, w / 2), mul(t, h / 2), tone, 0.006);
    if (lite) return out;
    // El brillo va por la cara más clara, cerca de su arista de arriba.
    const long = ([[mul(s, w / 2), mul(t, h / 2)], [mul(t, h / 2), mul(s, w / 2)]] as const).map(([e, o]) => ({ e: mul(e, faces(e) >= 0 ? 1 : -1), o })).sort((p, q) => faces(unit(q.e)) - faces(unit(p.e)))[0];
    const o = mul(long.o, (long.o[1] || -across(long.o)) >= 0 ? 0.5 : -0.5), m = add(add(c, long.e), o);
    out.push({ d: line(P(add(m, d, -L * 0.97)), P(add(m, d, L * 0.97))), c: '#ffffff', w: 0.006, o: 0.28, flat: true });
    return out;
  };

  /** Un cojín tapizado: esquinas redondas, canto blando, costura y brillo. `u` y `v`, medio largo y medio ancho; `w`, medio grueso. */
  const cushion = (c: V3, u: V3, v: V3, w: V3, tone: Tone = PAD, r = 0.05): Trace[] => {
    const k = faces(w) >= 0 ? 1 : -1;
    const at = (a: number, b: number, h: number): V3 => P(add(add(add(c, u, a), v, b), w, h * k));
    const ring = (m: number, h: number) => {
      const lu = size(u) * m, lv = size(v) * m, q = Math.min(r * m, lu, lv), ru = (1 - q / lu) * m, rv = (1 - q / lv) * m;
      const s = ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).map(([x, y], i): [V3, V3, V3] => { const p = at(x * ru, y * m, h), z = at(x * m, y * rv, h), e = at(x * m, y * m, h); return i % 2 ? [p, e, z] : [z, e, p]; });
      const xy = (p: V3) => `${n(p[0])} ${n(p[1])}`;
      return { d: `M${s.map(([a, e, b]) => `${xy(a)}Q${xy(e)} ${xy(b)}`).join('L')}Z`, pts: s.flatMap(([a, e, b]): V3[] => [a, [(a[0] + 2 * e[0] + b[0]) / 4, (a[1] + 2 * e[1] + b[1]) / 4, 0], b]) };
    };
    const top = ring(0.985, 1), body = `${line(...hull([...ring(0.97, 1).pts, ...ring(1, 0.45).pts, ...ring(1, -0.6).pts, ...ring(0.96, -1).pts]))}Z`;
    const lift = w[1] * k > size(w) * 0.5;
    const out: Trace[] = [{ d: body, c: EDGE, w: 0.014 }, { d: body, c: tone[0] }, { d: top.d, c: tone[1] }];
    if (lite) return out;
    out.push({ d: ring(0.86, 1).d, c: tone[2], o: lift ? 1 : 0.62 }, { d: ring(0.9, 1).d, c: '#0c0c0f', w: 0.004, o: 0.55 });
    return out;
  };

  /** Una pila de placas de peso, desde la altura `y0`: `n1` placas. `s` y `d`: medio ancho y medio fondo. */
  const plates = (c: V3, y0: number, count: number, s: V3, d: V3): Trace[] => {
    const step = 0.036, h = count * step, m: V3 = [c[0], y0 + h / 2, c[2]], out = block(m, s, [0, h / 2, 0], d, ['#1a1a1f', '#2d2d34', '#474751'], 0.005);
    const ks = faces(s) >= 0 ? 1 : -1, kd = faces(d) >= 0 ? 1 : -1, near = add(add(c, s, ks), d, kd), a = add(add(c, s, -ks), d, kd), b = add(add(c, s, ks), d, -kd);
    const at = (p: V3, y: number): V3 => P([p[0], y, p[2]]);
    let gap = '', top = '', dots = '';
    for (let i = 0; i < count; i++) {
      const y = y0 + i * step;
      if (i) gap += line(at(a, y), at(near, y), at(b, y));
      top += line(at(a, y + step - 0.005), at(near, y + step - 0.005), at(b, y + step - 0.005));
      const o = at(add(c, d, kd), y + step * 0.45); dots += `M${n(o[0])} ${n(o[1])}h1`;
    }
    out.push({ d: gap, c: '#0b0b0e', w: 0.005 });
    if (!lite) { out.push({ d: top, c: '#62636e', w: 0.003, o: 0.8 }); if (Math.abs(faces(unit(d))) > 0.35) out.push({ d: dots, c: '#b9bac2', w: 0.009 }); }
    return out;
  };

  return { P, faces, across, disc, block, beam, cushion, plates };
}
