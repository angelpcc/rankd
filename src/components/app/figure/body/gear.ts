// El material de la escena (barras, mancuernas, bancos, máquinas, poleas…) con
// el mismo aire que el cuerpo: volumen, un tono de luz y otro de sombra, y su
// filo oscuro. Las formas salen de solids.ts.
import { cross, unit, type Camera, type Joints, type V3 } from '../rig';
import { fixed, spotAt, type Layer, type Spot, type Thing } from '../things';
import type { Piece, Trace } from './skin';
import { add, ARM, ball, EDGE, FRAME, half, IRON, line, mul, n, oval, PAD, rod, RUBBER, size, solids, STEEL, WOOD, type Tone } from './solids';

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
  for (const g of things) {
    if (g.t === 'db' && g.at === `${side}h` && g.grip !== 'f') return dumbbellAxis(g, j);
    if (g.t === 'grip' && !Array.isArray(g.a) && g.a.on === `${side}h`) return unit(add(spotAt(g.b, j), spotAt(g.a, j), -1));
  }
  return null;
}

type Hands = Record<'l' | 'r', number>;
type Part = [suffix: string, z: number, traces: Trace[]];
/** Lo que no se mueve se dibuja una vez por cámara. */
const still = new WeakMap<Thing, Map<string, Part[]>>();

export function gearPieces(things: Thing[], j: Joints, item: V3 | undefined, cam: Camera, hands: Hands, lite = false): Piece[] {
  const out: Piece[] = [], S = solids(cam, lite), look = `${cam.yaw}|${cam.pitch}|${lite}`;
  things.forEach((g, i) => {
    let parts: Part[] | undefined;
    if (fixed(g)) {
      let m = still.get(g);
      if (!m) still.set(g, m = new Map());
      parts = m.get(look);
      if (!parts) m.set(look, parts = draw(g, j, item, S, hands, lite));
    } else parts = draw(g, j, item, S, hands, lite);
    parts.forEach(([k, z, traces]) => out.push({ key: `g${i}${k}`, z, traces }));
  });
  return out;
}

const BLACK: Tone = ['#101013', '#1d1d22', '#1d1d22'], DECK: Tone = ['#30313a', '#4a4b56', '#6a6b77'];

function draw(g: Thing, j: Joints, item: V3 | undefined, S: ReturnType<typeof solids>, hands: Hands, lite: boolean): Part[] {
  const { P, faces, disc, block, beam, cushion, plates } = S;
  const out: Part[] = [], at = (s: Spot) => spotAt(s, j, item), deep = (v: V3) => P(v)[2];
  const put = (k: string, z: number, traces: Trace[]) => { out.push([k, z, traces]); };
  /** Detrás o delante de todo el cuerpo, guardando el orden entre las piezas. */
  const rank = (z: number, l?: Layer) => (l === 'back' ? -5 + z * 0.1 : l === 'front' ? 5 + z * 0.1 : z);
  /** Si va en una mano, justo detrás de ella. */
  const inHand = (s: Spot) => (Array.isArray(s) ? undefined : s.on === 'lh' ? hands.l : s.on === 'rh' ? hands.r : undefined);

  switch (g.t) {
    case 'frame': {
      const a = at(g.a), b = at(g.b), za = deep(a), zb = deep(b);
      put('', g.front ? Math.max(za, zb) + 0.1 : Math.min(za, zb) - 0.2, rod(P(a), P(b), g.w, STEEL, false));
      break;
    }
    case 'beam': {
      const a = at(g.a), b = at(g.b), t = beam(a, b, g.w, g.h, g.wood ? WOOD : g.dark ? ARM : FRAME);
      // Lo que apoya en el suelo lleva tacos de goma en las puntas.
      if (!lite && a[1] < 0.07 && b[1] < 0.07) {
        const d = unit(add(b, a, -1)), side = unit(cross([0, 1, 0], d)), far = deep(a) < deep(b) ? 1 : -1;
        const cap = (p: V3) => block([p[0], p[1] - 0.002, p[2]], mul(d, 0.022), mul(side, g.w / 2 + 0.005), [0, g.h / 2 + 0.004, 0], RUBBER, 0.006);
        t.unshift(...cap(far > 0 ? a : b)); t.push(...cap(far > 0 ? b : a));
      }
      put('', rank((deep(a) + deep(b)) / 2, g.layer), t);
      break;
    }
    case 'pad': {
      const a = at(g.a), b = at(g.b), d = unit(add(b, a, -1)), z = g.front ? Math.max(deep(a), deep(b)) + 0.1 : (deep(a) + deep(b)) / 2 - 0.04;
      // Un cojín atravesado va tumbado; los demás, a lo largo del cuerpo.
      const lat = g.side ? unit(cross(d, [1, 0, 0])) : Math.abs(d[0]) > 0.7 ? unit(cross(d, [0, 1, 0])) : unit(add([1, 0, 0], d, -d[0])), nor = unit(cross(d, lat)), len = size(add(b, a, -1)) / 2 + g.w / 2;
      put('', z, cushion(half(a, b), mul(d, len), mul(lat, (g.wide ?? 0.28) / 2), mul(nor, g.w * 0.42)));
      break;
    }
    case 'roller': {
      const a = at(g.a), b = at(g.b), d = unit(add(b, a, -1)), L = size(add(b, a, -1)) + 2 * (g.over ?? 0), c = half(a, b);
      // Con su eje de acero asomando por las puntas.
      put('', rank(g.layer ? deep(c) : Math.max(deep(a), deep(b)) + 0.03, g.layer), [...rod(P(add(c, d, -L / 2 - 0.03)), P(add(c, d, L / 2 + 0.03)), 0.026, STEEL), ...disc(c, d, g.r, L, PAD, false), ...discEnd(S, c, d, g.r, L)]);
      break;
    }
    case 'stack': {
      const s: V3 = g.turn ? [0, 0, 0.15] : [0.15, 0, 0], d: V3 = g.turn ? [0.06, 0, 0] : [0, 0, 0.06], { from, to, rest, k = 1, plus = 0 } = g.lift;
      const up = Math.round(Math.max(0, size(add(at(to), from, -1)) - rest) * k * 200) / 200 + plus, low = 10, high = 6, y1 = g.at[1] + low * 0.036, y2 = y1 + up, y3 = y2 + high * 0.036;
      const guide = (x: number): Trace[] => { const p = add(g.at, s, x); return rod(P(p), P([p[0], g.top, p[2]]), 0.022, STEEL); };
      const z = rank(deep([g.at[0], 0.4, g.at[2]]), g.layer), stem = P([g.at[0], y3, g.at[2]]), end = P([g.at[0], g.top, g.at[2]]);
      put('a', z - 0.002, [...guide(-0.68), ...guide(0.68)]);
      put('b', z - 0.001, plates(g.at, g.at[1], low, s, d));
      put('c', z, [{ d: line(stem, end), c: '#2e2e37', w: 0.012, flat: true }, ...rod(stem, P([g.at[0], y3 + 0.07, g.at[2]]), 0.03, STEEL), ...plates(g.at, y2, high, s, d),
        // El pasador que elige el peso.
        ...(lite ? [] : ball(P(add([g.at[0], y2 + 0.018, g.at[2]], unit(d), (faces(d) >= 0 ? 1 : -1) * 0.075)), 0.013, STEEL))]);
      break;
    }
    case 'wire': {
      const q = g.pts.map(at).map(P), d = line(...q), z = Math.min(...q.map((p) => p[2])) - 0.02;
      put('', rank(z, g.layer), [{ d, c: '#2b2b34', w: 0.0115 }, { d, c: '#7d7e89', w: 0.0035 }]);
      break;
    }
    case 'wheel': {
      const c = at(g.at), r = g.r ?? 0.055;
      put('', rank(deep(c) + 0.02, g.layer), [...disc(c, g.axis, r, 0.034, IRON, false), ...disc(c, g.axis, r * 0.36, 0.05, STEEL, false)]);
      break;
    }
    case 'grip': {
      const a = at(g.a), b = at(g.b), own = inHand(g.a);
      put('', own !== undefined && !g.layer ? own - 0.003 : rank((deep(a) + deep(b)) / 2, g.layer), rod(P(a), P(b), 0.036, RUBBER, false));
      break;
    }
    case 'deck': {
      const a = at(g.a), b = at(g.b), c = half(a, b), u = mul(add(b, a, -1), 0.5), d = unit(u), lat = unit(add([1, 0, 0], d, -d[0])), nor = unit(cross(d, lat)), k = faces(nor) >= 0 ? 1 : -1;
      const t = block(c, u, mul(lat, g.wide / 2), mul(nor, 0.016), DECK, 0.008);
      if (!lite) {
        let lines = '';
        for (let i = -4; i <= 4; i++) { const m = add(add(c, nor, 0.017 * k), u, i / 4.8); lines += line(P(add(m, lat, -g.wide * 0.45)), P(add(m, lat, g.wide * 0.45))); }
        t.push({ d: lines, c: '#1d1d23', w: 0.007, o: 0.7 });
      }
      put('', rank(deep(c), g.layer), t);
      break;
    }
    case 'plates': {
      const c = at(g.at), count = g.count ?? 1, near = faces(g.axis) >= 0, ks = Array.from({ length: count }, (_, i) => i * 0.052);
      const horn = rod(P(add(c, g.axis, -0.08)), P(add(c, g.axis, count * 0.052 + 0.05)), 0.04, STEEL);
      const t = (near ? ks : [...ks].reverse()).flatMap((k) => disc(add(c, g.axis, k), g.axis, g.r, 0.046, IRON));
      // La punta del soporte asoma por delante de los discos si miran hacia aquí.
      const tip = near ? rod(P(add(c, g.axis, count * 0.052 - 0.028)), P(add(c, g.axis, count * 0.052 + 0.05)), 0.04, STEEL) : [];
      put('', rank(deep(c) + 0.04, g.layer), [...horn, ...t, ...tip]);
      break;
    }
    case 'stirrup': {
      // El estribo de una polea: dos tiras del cable a las puntas del agarre.
      const h = at({ on: g.at }), to = at(g.to), d = unit(add(to, h, -1)), ax = unit(add(g.axis ?? [1, 0, 0], d, -((g.axis ?? [1, 0, 0])[0] * d[0] + (g.axis ?? [1, 0, 0])[1] * d[1] + (g.axis ?? [1, 0, 0])[2] * d[2]))), tip = add(h, d, 0.12), z = hands[g.at === 'lh' ? 'l' : 'r'];
      put('', z - 0.003, [...[-0.056, 0.056].map((k): Trace => ({ d: line(P(add(h, ax, k)), P(tip)), c: '#2b2b34', w: 0.015 })), ...rod(P(add(h, ax, -0.062)), P(add(h, ax, 0.062)), 0.032, RUBBER, false), ...ball(P(tip), 0.014, STEEL)]);
      break;
    }
    case 'cuff': {
      const c = at({ on: g.at, bone: [0.045, 0] }), top = at({ on: g.at, bone: [0.2, 0] });
      put('', deep(c) + 0.03, disc(c, unit(add(top, c, -1)), 0.05, 0.05, RUBBER, false));
      break;
    }
    case 'cord': {
      // Un cabo de cuerda, con su nudo en la punta, por debajo del puño.
      const a = at(g.a), h = j[g.b], d = unit(add(h, a, -1)), end = add(h, d, 0.075), l = line(P(a), P(end));
      put('', hands[g.b === 'lh' ? 'l' : 'r'] - 0.003, [{ d: l, c: EDGE, w: 0.04 }, { d: l, c: '#3a3a43', w: 0.03 }, ...(lite ? [] : [{ d: l, c: '#6d6e79', w: 0.022, dash: '18 34', flat: true }]), ...ball(P(end), 0.027, RUBBER)]);
      break;
    }
    case 'tire': {
      const a = at(g.a), b = at(g.b), d = unit(add(b, a, -1)), nor = cross(d, [1, 0, 0]), r = size(add(b, a, -1)) / 2;
      put('', Math.min(deep(a), deep(b)) - 0.15, disc(half(a, b), nor, r + 0.04, g.w * 0.8, RUBBER, false).concat(disc(half(a, b), nor, (r + 0.04) * 0.5, g.w * 0.82, BLACK, false)));
      break;
    }
    case 'hammer': {
      const h = at({ on: 'item' }), d = unit(add(h, j.lh, -1)), nor = unit(cross([1, 0, 0], d)), end = add(j.lh, d, -0.08), z = Math.max(deep(end), deep(h)) - 0.01;
      put('', z, [...rod(P(end), P(h), 0.032, ['#6f543b', '#9a7a58', '#c6a67f']), ...disc(h, nor, 0.055, 0.2, IRON, false)]);
      break;
    }
    case 'towel': {
      const a = P(g.a), b = P(g.b), k = (x: number) => line([a[0] + x, a[1], 0], [b[0] + x, b[1], 0]);
      put('', Math.min(a[2], b[2]) - 0.02, [{ d: k(0), c: EDGE, w: 0.092 }, { d: k(0), c: '#c9c6bd', w: 0.08 }, { d: k(0.012), c: '#e6e4dc', w: 0.036 }, { d: k(-0.022), c: '#a5a299', w: 0.006 }]);
      break;
    }
    case 'rope': {
      const pa = at(g.a), pb = at(g.b), a = P(pa), b = P(pb), m = half(pa, pb, 0.45), q = P([m[0], m[1] * 0.15, m[2]]);
      const d = `M${n(a[0])} ${n(a[1])}Q${n(q[0])} ${n(q[1])} ${n(b[0])} ${n(b[1])}`;
      put('', Math.min(a[2], b[2]) - 0.02, [{ d, c: EDGE, w: 0.052 }, { d, c: '#7a6a52', w: 0.042 }, { d, c: '#a8977a', w: 0.018 }]);
      break;
    }
    case 'band': {
      const pa = at(g.a), pb = at(g.b), a = P(pa), b = P(pb), L = size(add(pa, pb, -1)), w = Math.max(0.016, Math.min(0.036, 0.026 / Math.max(0.4, L)));
      put('', Math.min(a[2], b[2]) + 0.03, [{ d: line(a, b), c: EDGE, w: w + 0.008 }, { d: line(a, b), c: '#b8953f', w }]);
      break;
    }
    case 'disc': {
      const c = at(g.at);
      put('', deep(c) + (g.front ? 0.05 : -0.2), g.r > 0.12 ? disc(c, [1, 0, 0], g.r, 0.05, IRON) : ball(P(c), g.r, PAD));
      break;
    }
    case 'ball': {
      const c = P(at(g.at));
      put('', c[2] + 0.05, medicineBall(c, g.r));
      break;
    }
    case 'box': {
      const [w, h, d] = g.size, c: V3 = [g.at[0], g.at[1] + h / 2, g.at[2]], u: V3 = [w / 2, 0, 0], v: V3 = [0, h / 2, 0], e: V3 = [0, 0, d / 2], t = block(c, u, v, e, g.step ? RUBBER : WOOD);
      if (g.step && !lite) {
        // Un escalón de goma: relieve por arriba.
        let lines = '';
        for (let i = -3; i <= 3; i++) lines += line(P([c[0] - w * 0.44, h + g.at[1], c[2] + (i / 3.6) * d * 0.5]), P([c[0] + w * 0.44, h + g.at[1], c[2] + (i / 3.6) * d * 0.5]));
        t.push({ d: lines, c: '#6a6b77', w: 0.006, o: 0.8 });
      } else if (!g.step && !lite) {
        // Un cajón de madera: el asa en los lados y el canto del tablero.
        for (const [m, a] of [[e, u], [u, e]] as const) {
          const k = faces(m) >= 0 ? 1 : -1, o = add([c[0], c[1] + h * 0.16, c[2]], m, k), q = unit(a);
          if (Math.abs(faces(unit(m))) > 0.2) t.push({ d: line(P(add(o, q, -0.05)), P(add(o, q, 0.05))), c: '#5b4327', w: 0.034 }, { d: line(P(add([o[0], o[1] - 0.004, o[2]], q, -0.05)), P(add([o[0], o[1] - 0.004, o[2]], q, 0.05))), c: '#3a2a18', w: 0.022 });
        }
      }
      put('', deep(c) - 0.12, t);
      break;
    }
    case 'mat': {
      // Dos capas: el canto, que asoma por debajo, y la tela con su costura.
      const x = g.x ?? 0, w = (g.wide ?? 0.62) / 2, side = (y: number, m: number) => `${line(...([[-1, 0], [1, 0], [1, 1], [-1, 1]] as const).map(([k, i]) => P([x + k * (w - m), y, g.z[i] + (i ? -m : m)])))}Z`;
      put('', -9, [{ d: side(-0.012, 0.012), c: '#8d929d', w: 0.024 }, { d: side(-0.012, 0.012), c: '#8d929d' }, { d: side(0, 0.012), c: '#b4b9c4', w: 0.022 }, { d: side(0, 0.012), c: '#b4b9c4' }, ...(lite ? [] : [{ d: side(0, 0.03), c: '#9aa0ac', w: 0.004 }])]);
      break;
    }
    case 'wall': {
      const f = g.from ?? -0.7, to = g.to ?? 0.7, h = g.h ?? 2.1;
      const q = ([[f, 0], [to, 0], [to, h], [f, h]] as const).map(([u, y]) => P(g.axis === 'z' ? [u, y, g.at] : [g.at, y, u]));
      put('', -9, [{ d: `${line(...q)}Z`, c: '#d9d7d1' }, { d: `${line(...q)}Z`, c: '#b9b7b0', w: 0.014 }]);
      break;
    }
    case 'bar': {
      const d = add(j.rh, j.lh, -1), span = size(d), ax: V3 = span > 0.05 ? unit(d) : [1, 0, 0], mid = half(j.lh, j.rh);
      const reach = g.half ?? Math.max(g.plates ? 0.62 : 0.3, span / 2 + (g.plates ? 0.2 : 0.06)), ends = [-reach, reach].map((k) => add(mid, ax, k)), w = g.plates ? 0.028 : 0.026;
      // En tres tramos: cada mano tapa el suyo, y lo que queda detrás del cuerpo se tapa.
      ([[ends[0], j.lh, hands.l], [j.rh, ends[1], hands.r]] as const).forEach(([a, b, z], k) => {
        const t = rod(P(a), P(b), w, STEEL);
        // La barra del jalón: las puntas caen, con su goma.
        if (g.bent) { const e = k ? b : a, tip = add(add(e, ax, k ? 0.13 : -0.13), [0, -0.075, 0]); t.push(...rod(P(e), P(tip), w, STEEL, false), ...rod(P(half(e, tip, 0.25)), P(tip), 0.036, RUBBER, false)); }
        put(`s${k}`, z - 0.003 + (deep(half(a, b)) - deep(k ? j.rh : j.lh)) * 0.5, t);
      });
      put('m', Math.min(hands.l, hands.r, deep(mid)) - 0.003, rod(P(j.lh), P(j.rh), w, STEEL));
      if (g.plates) ends.forEach((e, k) => { const c = add(e, ax, k ? -0.05 : 0.05); put(`p${k}`, deep(c) + 0.03, disc(c, ax, g.plates!, 0.05, IRON)); put(`q${k}`, deep(e) + 0.03 + (deep(e) > deep(c) ? 0.001 : -0.001), rod(P(c), P(add(e, ax, k ? 0.02 : -0.02)), 0.036, STEEL)); });
      break;
    }
    case 'db': {
      const two = g.at === 'hands', h = two ? half(j.lh, j.rh) : j[g.at as 'lh'], ax = dumbbellAxis(g, j);
      const z = two ? Math.max(hands.l, hands.r) : hands[g.at === 'lh' ? 'l' : 'r'];
      put('h', z - 0.002, rod(P(add(h, ax, -0.08)), P(add(h, ax, 0.08)), 0.03, STEEL));
      [-0.088, 0.088].forEach((k, q) => { const c = add(h, ax, k); put(`${q}`, z + (deep(c) - deep(h)) + (deep(c) > deep(h) ? 0.006 : -0.004), disc(c, ax, 0.062, 0.058, IRON)); });
      break;
    }
    case 'bell': {
      const h = g.at === 'hands' ? half(j.lh, j.rh) : j[g.at], c = add(h, g.off ?? [0, -0.13, 0]), z = g.at === 'hands' ? Math.max(hands.l, hands.r) : hands[g.at === 'lh' ? 'l' : 'r'], p = P(c), q = P(h);
      const side = 0.052, d = `M${n(p[0] - side)} ${n(p[1] - 0.05)}Q${n(q[0] - side * 1.1)} ${n(q[1])} ${n(q[0])} ${n(q[1])}Q${n(q[0] + side * 1.1)} ${n(q[1])} ${n(p[0] + side)} ${n(p[1] - 0.05)}`;
      put('', z - 0.003, [{ d, c: EDGE, w: 0.036 }, { d, c: IRON[2], w: 0.026 }, ...ball(p, 0.098, IRON)]);
      break;
    }
    case 'mine': {
      const to = at(g.to), d = unit(add(to, g.from, -1)), k = g.past ?? 0.12, load = k > 0.2 ? 0.2 : -0.2, a = P(g.from);
      // El anclaje: una plancha en el suelo y el casquillo que gira, donde encaja la barra.
      put('', deep(to) - 0.03, [...block([g.from[0], 0.012, g.from[2]], [0.16, 0, 0], [0, 0.012, 0], [0, 0, 0.13], ARM, 0.008), ...rod(a, P(add(to, d, k)), 0.036, STEEL), ...rod(P(add(g.from, d, -0.03)), P(add(g.from, d, 0.27)), 0.06, ARM), ...disc(g.from, [1, 0, 0], 0.045, 0.1, IRON, false)]);
      put('p', deep(add(to, d, load)) + 0.05, disc(add(to, d, load), d, 0.15, 0.05, IRON));
      break;
    }
  }
  return out;
}

/** La tapa de un rodillo: el aro y el tornillo del eje. */
function discEnd(S: ReturnType<typeof solids>, c: V3, d: V3, r: number, L: number): Trace[] {
  const k = S.faces(d) >= 0 ? 1 : -1, f = S.P(add(c, d, (k * L) / 2)), a = S.P(d), o = S.P([0, 0, 0]), dx = a[0] - o[0], dy = a[1] - o[1], side = Math.min(1, Math.hypot(dx, dy)), q = Math.sqrt(1 - side * side);
  return q < 0.12 ? [] : [{ d: oval(f, r * 0.3, r * 0.3 * q, side > 1e-3 ? -dy / side : 1, side > 1e-3 ? dx / side : 0), c: STEEL[1] }];
}
