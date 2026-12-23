// El material de la escena (barras, mancuernas, bancos, poleas…) con el mismo
// aire que el cuerpo: volumen, un tono de luz y otro de sombra, y su filo oscuro.
import { cross, project, unit, type Camera, type Joints, type V3 } from '../rig';
import { spotAt, type Spot, type Thing } from '../things';
import type { Piece, Trace } from './skin';
import { UNIT } from './trace';

const EDGE = '#2b2b33';
const STEEL = ['#6d6e79', '#a4a5ae', '#dcdde1'], IRON = ['#1f1f25', '#34343c', '#55555f'], PAD = ['#26262d', '#3c3c46', '#5a5a66'];
const BOX = ['#8d8a83', '#b1aea6', '#d3d0c8'], RUBBER = ['#16161a', '#2b2b32', '#484852'];

const n = (v: number) => Math.round(v * UNIT);
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const half = (a: V3, b: V3, k = 0.5): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const line = (...p: V3[]) => `M${p.map((q) => `${n(q[0])} ${n(q[1])}`).join('L')}`;

/** Un tubo o una barra: filo, cuerpo y una línea de luz por arriba. */
function rod(a: V3, b: V3, w: number, [dark, mid, lit]: string[], flat = true): Trace[] {
  const up = w * 0.2, d = line(a, b), hi = line([a[0], a[1] - up, 0], [b[0], b[1] - up, 0]);
  return [{ d, c: EDGE, w: w + 0.01, flat }, { d, c: dark, w, flat }, { d: line([a[0], a[1] - w * 0.08, 0], [b[0], b[1] - w * 0.08, 0]), c: mid, w: w * 0.72, flat }, { d: hi, c: lit, w: w * 0.24, flat }];
}
/** Una elipse: medio largo, medio ancho y hacia dónde va el largo. */
export function oval(c: V3, r: number, s: number, x: number, y: number): string {
  const deg = Math.round((Math.atan2(y, x) * 180) / Math.PI), p = `${n(c[0] + x * r)} ${n(c[1] + y * r)}`, q = `${n(c[0] - x * r)} ${n(c[1] - y * r)}`, arc = `A${n(r)} ${Math.max(1, n(s))} ${deg} 1 1 `;
  return `M${p}${arc}${q}${arc}${p}Z`;
}
/** Una bola con su luz. */
const ball = (c: V3, r: number, [dark, mid, lit]: string[]): Trace[] => [
  { d: oval(c, r + 0.005, r + 0.005, 1, 0), c: EDGE }, { d: oval(c, r, r, 1, 0), c: dark },
  { d: oval([c[0] + r * 0.12, c[1] - r * 0.13, 0], r * 0.8, r * 0.8, 1, 0), c: mid }, { d: oval([c[0] + r * 0.3, c[1] - r * 0.36, 0], r * 0.34, r * 0.34, 1, 0), c: lit },
];
/** El balón medicinal: goma oscura con su franja clara, que no se confunda con uno de baloncesto. */
function medicineBall(c: V3, r: number): Trace[] {
  const p = (x: number, y: number) => `${n(c[0] + x * r)} ${n(c[1] + y * r)}`, a = `A${n(r)} ${n(r)} 0 0 1 `;
  return [...ball(c, r, IRON), { d: `M${p(-0.954, -0.3)}Q${p(0, 0.08)} ${p(0.954, -0.3)}${a}${p(0.99, 0.14)}Q${p(0, 0.54)} ${p(-0.99, 0.14)}${a}${p(-0.954, -0.3)}Z`, c: STEEL[1] }];
}

/** El eje de una mancuerna según cómo se agarre. */
function dumbbellAxis(g: Extract<Thing, { t: 'db' }>, j: Joints): V3 {
  const h = g.at === 'hands' ? half(j.lh, j.rh) : j[g.at], fore = unit(add(h, g.at === 'lh' ? j.le : j.re, -1)), x = cross(fore, [1, 0, 0]);
  return g.grip === 'y' ? [0, 1, 0] : g.grip === 'z' ? [0, 0, 1] : g.grip === 'f' ? fore : g.grip === 'n' && Math.hypot(...x) > 0.2 ? unit(x) : [1, 0, 0];
}
/** Hacia dónde va el mango de lo que lleva una mano: dice cómo se cierra el puño. */
export function handleOf(things: Thing[], j: Joints, side: 'l' | 'r'): V3 | null {
  for (const g of things) if (g.t === 'db' && g.at === `${side}h` && g.grip !== 'f') return dumbbellAxis(g, j);
  return null;
}

export function gearPieces(things: Thing[], j: Joints, item: V3 | undefined, cam: Camera, hands: Record<'l' | 'r', number>): Piece[] {
  const out: Piece[] = [], at = (s: Spot) => spotAt(s, j, item), P = (v: V3) => project(v, cam), deep = (v: V3) => P(v)[2];
  const put = (key: string, z: number, traces: Trace[]) => { out.push({ key, z, traces }); };

  /** Un disco con grosor: la cara que se ve y el canto. */
  const disc = (c: V3, axis: V3, r: number, thick: number, [dark, mid, lit]: string[], hub = true): Trace[] => {
    const near = P(add([0, 0, 0], axis))[2] >= 0 ? 1 : -1, front = add(c, axis, (near * thick) / 2), back = add(c, axis, (-near * thick) / 2);
    const f = P(front), b = P(back), o = P([0, 0, 0]), a = P(axis), dx = a[0] - o[0], dy = a[1] - o[1], side = Math.min(1, Math.hypot(dx, dy)), s = r * Math.sqrt(1 - side * side);
    // El largo de la elipse va de través a la barra.
    const x = side > 1e-3 ? -dy / side : 1, y = side > 1e-3 ? dx / side : 0;
    const wall = (k: number) => `M${n(f[0] + x * k)} ${n(f[1] + y * k)}L${n(b[0] + x * k)} ${n(b[1] + y * k)}L${n(b[0] - x * k)} ${n(b[1] - y * k)}L${n(f[0] - x * k)} ${n(f[1] - y * k)}Z`;
    const e = 0.005, t: Trace[] = [{ d: wall(r + e) + oval(b, r + e, s + e, x, y) + oval(f, r + e, s + e, x, y), c: EDGE }, { d: wall(r) + oval(b, r, s, x, y), c: dark }, { d: oval(f, r, s, x, y), c: mid }];
    if (hub) t.push({ d: oval(f, r * 0.74, s * 0.74, x, y), c: lit, w: 0.007 }, { d: oval(f, r * 0.2, s * 0.2, x, y), c: STEEL[1] });
    return t;
  };
  /** Un cajón con tres caras a la vista. */
  const block = (c: V3, u: V3, v: V3, w: V3, [dark, mid, lit]: string[], round = 0.012): Trace[] => {
    const faces = ([[u, v, w], [v, w, u], [w, u, v]] as const).map(([a, b, e]) => {
      const len = Math.hypot(...e), k = (P(e)[2] - P([0, 0, 0])[2]) >= 0 ? 1 : -1, m = add(c, e, k);
      const q = [add(add(m, a), b), add(add(m, a, -1), b), add(add(m, a, -1), b, -1), add(add(m, a), b, -1)].map(P);
      // Arriba da la luz; los lados, según hacia dónde miren.
      const top = (e[1] * k) / len, side = (P(e)[0] - P([0, 0, 0])[0]) * k;
      return { d: `${line(...q)}Z`, lit: top > 0.6 ? 2 : top < -0.5 || side < 0 ? 0 : 1 };
    });
    const all = faces.map((f) => f.d).join('');
    return [{ d: all, c: EDGE, w: round + 0.012 }, ...faces.flatMap((f): Trace[] => { const col = [dark, mid, lit][f.lit]; return [{ d: f.d, c: col }, { d: f.d, c: col, w: round }]; })];
  };

  things.forEach((g, i) => {
    const key = `g${i}`;
    if (g.t === 'frame') {
      const a = at(g.a), b = at(g.b), za = deep(a), zb = deep(b);
      put(key, g.front ? Math.max(za, zb) + 0.1 : Math.min(za, zb) - 0.2, rod(P(a), P(b), g.w, STEEL, false));
    } else if (g.t === 'pad') {
      const a = at(g.a), b = at(g.b), d = unit(add(b, a, -1)), z = g.front ? Math.max(deep(a), deep(b)) + 0.1 : (deep(a) + deep(b)) / 2 - 0.04;
      if (Math.abs(d[0]) > 0.7) { put(key, z, rod(P(a), P(b), g.w, PAD, false)); return; }
      const lat = unit(add([1, 0, 0], d, -d[0])), nor = cross(d, lat), len = Math.hypot(...add(b, a, -1)) / 2 + g.w / 2;
      put(key, z, block(half(a, b), [d[0] * len, d[1] * len, d[2] * len], [lat[0] * 0.13, lat[1] * 0.13, lat[2] * 0.13], [nor[0] * g.w * 0.42, nor[1] * g.w * 0.42, nor[2] * g.w * 0.42], PAD));
    } else if (g.t === 'tire') {
      const a = at(g.a), b = at(g.b), d = unit(add(b, a, -1)), nor = cross(d, [1, 0, 0]), r = Math.hypot(...add(b, a, -1)) / 2;
      put(key, Math.min(deep(a), deep(b)) - 0.15, disc(half(a, b), nor, r + 0.04, g.w * 0.8, RUBBER, false).concat(disc(half(a, b), nor, (r + 0.04) * 0.5, g.w * 0.82, ['#101013', '#1d1d22', '#1d1d22'], false)));
    } else if (g.t === 'hammer') {
      const h = at({ on: 'item' }), d = unit(add(h, j.lh, -1)), nor = unit(cross([1, 0, 0], d)), end = add(j.lh, d, -0.08), z = Math.max(deep(end), deep(h)) - 0.01;
      put(key, z, [...rod(P(end), P(h), 0.032, ['#6f543b', '#9a7a58', '#c6a67f']), ...disc(h, nor, 0.055, 0.2, IRON, false)]);
    } else if (g.t === 'cable') {
      const a = P(at(g.a)), b = P(at(g.b));
      put(key, Math.min(a[2], b[2]) - 0.02, [{ d: line(a, b), c: '#3b3b45', w: 0.011 }, ...ball(a, 0.042, IRON), { d: oval(a, 0.016, 0.016, 1, 0), c: STEEL[2] }]);
    } else if (g.t === 'rope') {
      const pa = at(g.a), pb = at(g.b), a = P(pa), b = P(pb), m = half(pa, pb, 0.45), q = P([m[0], m[1] * 0.15, m[2]]);
      const d = `M${n(a[0])} ${n(a[1])}Q${n(q[0])} ${n(q[1])} ${n(b[0])} ${n(b[1])}`;
      put(key, Math.min(a[2], b[2]) - 0.02, [{ d, c: EDGE, w: 0.052 }, { d, c: '#7a6a52', w: 0.042 }, { d, c: '#a8977a', w: 0.018 }]);
    } else if (g.t === 'band') {
      const pa = at(g.a), pb = at(g.b), a = P(pa), b = P(pb), L = Math.hypot(...add(pa, pb, -1)), w = Math.max(0.016, Math.min(0.036, 0.026 / Math.max(0.4, L)));
      put(key, Math.min(a[2], b[2]) + 0.03, [{ d: line(a, b), c: EDGE, w: w + 0.008 }, { d: line(a, b), c: '#b8953f', w }]);
    } else if (g.t === 'disc') {
      const c = at(g.at); put(key, deep(c) + (g.front ? 0.05 : -0.2), g.r > 0.12 ? disc(c, [1, 0, 0], g.r, 0.05, IRON) : ball(P(c), g.r, PAD));
    } else if (g.t === 'ball') {
      const c = P(at(g.at));
      put(key, c[2] + 0.05, medicineBall(c, g.r));
    } else if (g.t === 'box') {
      const c: V3 = [g.at[0], g.at[1] + g.size[1] / 2, g.at[2]];
      put(key, deep(c) - 0.12, block(c, [g.size[0] / 2, 0, 0], [0, g.size[1] / 2, 0], [0, 0, g.size[2] / 2], BOX));
    } else if (g.t === 'wall') {
      const f = g.from ?? -0.7, to = g.to ?? 0.7, h = g.h ?? 2.1;
      const q = ([[f, 0], [to, 0], [to, h], [f, h]] as const).map(([u, y]) => P(g.axis === 'z' ? [u, y, g.at] : [g.at, y, u]));
      put(key, -9, [{ d: `${line(...q)}Z`, c: '#d9d7d1' }, { d: `${line(...q)}Z`, c: '#b9b7b0', w: 0.014 }]);
    } else if (g.t === 'bar') {
      const d = add(j.rh, j.lh, -1), span = Math.hypot(...d), ax: V3 = span > 0.05 ? unit(d) : [1, 0, 0], mid = half(j.lh, j.rh);
      const reach = g.half ?? Math.max(g.plates ? 0.62 : 0.3, span / 2 + (g.plates ? 0.2 : 0.06)), ends = [-reach, reach].map((k) => add(mid, ax, k)), w = g.plates ? 0.028 : 0.026;
      // En tres tramos: cada mano tapa el suyo, y lo que queda detrás del cuerpo se tapa.
      ([[ends[0], j.lh, hands.l], [j.rh, ends[1], hands.r]] as const).forEach(([a, b, z], k) => put(`${key}s${k}`, z - 0.003 + (deep(half(a, b)) - deep(k ? j.rh : j.lh)) * 0.5, rod(P(a), P(b), w, STEEL)));
      put(`${key}m`, Math.min(hands.l, hands.r, deep(mid)) - 0.003, rod(P(j.lh), P(j.rh), w, STEEL));
      if (g.plates) ends.forEach((e, k) => { const c = add(e, ax, k ? -0.05 : 0.05); put(`${key}p${k}`, deep(c) + 0.03, disc(c, ax, g.plates!, 0.05, IRON)); put(`${key}q${k}`, deep(e) + 0.03 + (deep(e) > deep(c) ? 0.001 : -0.001), rod(P(c), P(add(e, ax, k ? 0.02 : -0.02)), 0.036, STEEL)); });
    } else if (g.t === 'db') {
      const two = g.at === 'hands', h = two ? half(j.lh, j.rh) : j[g.at as 'lh'], ax = dumbbellAxis(g, j);
      const z = two ? Math.max(hands.l, hands.r) : hands[g.at === 'lh' ? 'l' : 'r'];
      put(`${key}h`, z - 0.002, rod(P(add(h, ax, -0.08)), P(add(h, ax, 0.08)), 0.03, STEEL));
      [-0.088, 0.088].forEach((k, q) => { const c = add(h, ax, k); put(`${key}${q}`, z + (deep(c) - deep(h)) + (deep(c) > deep(h) ? 0.006 : -0.004), disc(c, ax, 0.062, 0.058, IRON)); });
    } else if (g.t === 'bell') {
      const h = g.at === 'hands' ? half(j.lh, j.rh) : j[g.at], c = add(h, g.off ?? [0, -0.13, 0]), z = g.at === 'hands' ? Math.max(hands.l, hands.r) : hands[g.at === 'lh' ? 'l' : 'r'], p = P(c), q = P(h);
      const side = 0.052, d = `M${n(p[0] - side)} ${n(p[1] - 0.05)}Q${n(q[0] - side * 1.1)} ${n(q[1])} ${n(q[0])} ${n(q[1])}Q${n(q[0] + side * 1.1)} ${n(q[1])} ${n(p[0] + side)} ${n(p[1] - 0.05)}`;
      put(key, z - 0.003, [{ d, c: EDGE, w: 0.036 }, { d, c: IRON[2], w: 0.026 }, ...ball(p, 0.098, IRON)]);
    } else {
      const to = at(g.to), d = unit(add(to, g.from, -1)), k = g.past ?? 0.12, load = k > 0.2 ? 0.2 : -0.2, a = P(g.from);
      put(key, deep(to) - 0.03, [...rod(a, P(add(to, d, k)), 0.036, STEEL), ...ball(a, 0.05, IRON)]);
      put(`${key}p`, deep(add(to, d, load)) + 0.05, disc(add(to, d, load), d, 0.15, 0.05, IRON));
    }
  });
  return out;
}
