import type { ReactElement } from 'react';
import { cross, project, unit, type Camera, type Joints, type V3 } from './rig';
import { between, chain, EDGE, outline, type Blob } from './draw';
import { spotAt, type Spot, type Thing } from './things';

/** Una pieza lista para pintar, con su profundidad. */
export interface Layer { z: number; el: ReactElement }

/** Un disco cuyo eje es `axis`: de canto es una raya, de frente un círculo. */
function plate(key: string, c: V3, axis: V3, r: number, cam: Camera): Layer {
  const p = project(c, cam), q = project([c[0] + axis[0], c[1] + axis[1], c[2] + axis[2]], cam);
  const dx = q[0] - p[0], dy = q[1] - p[1], side = Math.min(1, Math.hypot(dx, dy));
  const thin = Math.max(0.028, r * Math.sqrt(1 - side * side));
  return { z: p[2] + 0.06, el: <ellipse key={key} cx={p[0]} cy={p[1]} rx={thin} ry={r} transform={`rotate(${(Math.atan2(dy, dx) * 180) / Math.PI} ${p[0]} ${p[1]})`} className="fig-plate" strokeWidth={r > 0.1 ? 0.03 : 0.022} /> };
}

/** Todo el material de la escena, colocado para este instante. */
export function gearLayers(things: Thing[], j: Joints, item: V3 | undefined, cam: Camera): Layer[] {
  const out: Layer[] = [];
  const at = (s: Spot) => spotAt(s, j, item);
  const line = (key: string, a: V3, b: V3, w: number, cls: string, z: number) => out.push({ z, el: <line key={key} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className={cls} strokeWidth={w} /> });

  things.forEach((g, i) => {
    const key = `g${i}`;
    if (g.t === 'frame' || g.t === 'pad') {
      const a = project(at(g.a), cam), b = project(at(g.b), cam), z = g.front ? Math.max(a[2], b[2]) + 0.1 : Math.min(a[2], b[2]) - 0.2;
      if (g.t === 'pad') line(`${key}e`, a, b, g.w + EDGE, 'fig-scene-edge', z);
      line(key, a, b, g.w, g.t === 'pad' ? 'fig-pad' : 'fig-scene', z + 1e-4);
    } else if (g.t === 'tire') {
      const a = project(at(g.a), cam), b = project(at(g.b), cam), z = Math.min(a[2], b[2]) - 0.15;
      line(`${key}e`, a, b, g.w, 'fig-tire-edge', z);
      line(key, a, b, g.w - 0.05, 'fig-tire', z + 1e-4);
      line(`${key}t`, a, b, g.w - 0.05, 'fig-tread', z + 2e-4);
    } else if (g.t === 'hammer') {
      // El mango pasa por las dos manos y sobresale un poco por abajo.
      const h = at({ on: 'item' }), d = unit([h[0] - j.lh[0], h[1] - j.lh[1], h[2] - j.lh[2]]), n = unit(cross([1, 0, 0], d));
      const end: V3 = [j.lh[0] - d[0] * 0.08, j.lh[1] - d[1] * 0.08, j.lh[2] - d[2] * 0.08];
      const a = project(end, cam), b = project(h, cam), z = Math.max(a[2], b[2]) + 0.04;
      line(key, a, b, 0.035, 'fig-bar', z);
      const [p, q] = [-0.1, 0.1].map((k) => project([h[0] + n[0] * k, h[1] + n[1] * k, h[2] + n[2] * k], cam));
      line(`${key}e`, p, q, 0.13, 'fig-tire-edge', z + 1e-4);
      line(`${key}h`, p, q, 0.09, 'fig-head', z + 2e-4);
    } else if (g.t === 'cable') {
      const a = project(at(g.a), cam), b = project(at(g.b), cam), z = Math.min(a[2], b[2]) - 0.02;
      line(key, a, b, 0.014, 'fig-cable', z);
      out.push({ z, el: <circle key={`${key}p`} cx={a[0]} cy={a[1]} r={0.045} className="fig-plate" strokeWidth={0.02} /> });
    } else if (g.t === 'rope') {
      const pa = at(g.a), pb = at(g.b), a = project(pa, cam), b = project(pb, cam), m = between(pa, pb, 0.45), q = project([m[0], m[1] * 0.15, m[2]], cam);
      out.push({ z: Math.min(a[2], b[2]) - 0.02, el: <path key={key} d={`M${a[0]} ${a[1]}Q${q[0]} ${q[1]} ${b[0]} ${b[1]}`} className="fig-rope" strokeWidth={0.05} /> });
    } else if (g.t === 'band') {
      const pa = at(g.a), pb = at(g.b), a = project(pa, cam), b = project(pb, cam);
      const L = Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]);
      line(key, a, b, Math.max(0.018, Math.min(0.04, 0.026 / Math.max(0.4, L))), 'fig-band', Math.min(a[2], b[2]) + 0.03);
    } else if (g.t === 'disc' || g.t === 'ball') {
      const p = project(at(g.at), cam), ball = g.t === 'ball';
      out.push({ z: p[2] + (ball || g.front ? 0.05 : -0.2), el: <circle key={key} cx={p[0]} cy={p[1]} r={g.r} className={ball ? 'fig-ball' : 'fig-plate'} strokeWidth={0.026} /> });
      if (ball) out.push({ z: p[2] + 0.0501, el: <path key={`${key}s`} d={`M${p[0] - g.r * 0.72} ${p[1] - g.r * 0.35}Q${p[0]} ${p[1] + g.r * 0.25} ${p[0] + g.r * 0.72} ${p[1] - g.r * 0.35}`} className="fig-seam" strokeWidth={0.018} /> });
    } else if (g.t === 'box') {
      const c: V3[] = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => project([g.at[0] + g.size[0] * ((n & 1) - 0.5), g.at[1] + g.size[1] * (n >> 2), g.at[2] + g.size[2] * (((n >> 1) & 1) - 0.5)], cam));
      const z = c.reduce((s, p) => s + p[2], 0) / 8 - 0.12;
      out.push({ z, el: <g key={key}><path d={outline(c)} className="fig-box" strokeWidth={0.022} /><path d={outline(c.slice(4))} className="fig-box-top" strokeWidth={0.014} /></g> });
    } else if (g.t === 'wall') {
      const f = g.from ?? -0.7, to = g.to ?? 0.7, h = g.h ?? 2.1;
      const c = ([[f, 0], [to, 0], [to, h], [f, h]] as const).map(([u, y]) => project(g.axis === 'z' ? [u, y, g.at] : [g.at, y, u], cam));
      out.push({ z: -9, el: <path key={key} d={outline(c)} className="fig-wall" strokeWidth={0.05} /> });
    } else if (g.t === 'bar') {
      const mid = between(j.lh, j.rh, 0.5), d: V3 = [j.rh[0] - j.lh[0], j.rh[1] - j.lh[1], j.rh[2] - j.lh[2]], span = Math.hypot(...d);
      const ax: V3 = span > 0.05 ? unit(d) : [1, 0, 0], half = g.half ?? Math.max(g.plates ? 0.62 : 0.3, span / 2 + (g.plates ? 0.2 : 0.06));
      const ends = [-half, half].map((k): V3 => [mid[0] + ax[0] * k, mid[1] + ax[1] * k, mid[2] + ax[2] * k]);
      const [a, b] = ends.map((e) => project(e, cam));
      line(key, a, b, g.plates ? 0.035 : 0.03, 'fig-bar', (a[2] + b[2]) / 2 + 0.05);
      if (g.plates) ends.forEach((e, n) => out.push(plate(`${key}${n}`, e, ax, g.plates!, cam)));
    } else if (g.t === 'db') {
      const two = g.at === 'hands', h = two ? between(j.lh, j.rh, 0.5) : j[g.at as 'lh'], e = g.at === 'lh' ? j.le : j.re;
      const fore = unit([h[0] - e[0], h[1] - e[1], h[2] - e[2]]);
      const n = cross(fore, [1, 0, 0]);
      const ax: V3 = g.grip === 'y' ? [0, 1, 0] : g.grip === 'z' ? [0, 0, 1] : g.grip === 'f' ? fore : g.grip === 'n' && Math.hypot(...n) > 0.2 ? unit(n) : [1, 0, 0];
      const c = [-0.085, 0.085].map((k): V3 => [h[0] + ax[0] * k, h[1] + ax[1] * k, h[2] + ax[2] * k]);
      const [a, b] = c.map((p) => project(p, cam));
      line(key, a, b, 0.034, 'fig-bar', (a[2] + b[2]) / 2 + 0.05);
      c.forEach((p, k) => out.push(plate(`${key}${k}`, p, ax, 0.068, cam)));
    } else if (g.t === 'bell') {
      const h = g.at === 'hands' ? between(j.lh, j.rh, 0.5) : j[g.at], o = g.off ?? [0, -0.13, 0];
      const k = project([h[0] + o[0], h[1] + o[1], h[2] + o[2]], cam), ph = project(h, cam);
      line(`${key}h`, ph, k, 0.05, 'fig-bar', k[2] + 0.035);
      out.push({ z: k[2] + 0.04, el: <circle key={key} cx={k[0]} cy={k[1]} r={0.1} className="fig-plate" strokeWidth={0.025} /> });
    } else {
      const to = at(g.to), d = unit([to[0] - g.from[0], to[1] - g.from[1], to[2] - g.from[2]]), k = g.past ?? 0.12, load = k > 0.2 ? 0.2 : -0.2;
      const tip: V3 = [to[0] + d[0] * k, to[1] + d[1] * k, to[2] + d[2] * k], disc: V3 = [to[0] + d[0] * load, to[1] + d[1] * load, to[2] + d[2] * load];
      const a = project(g.from, cam), b = project(tip, cam);
      line(key, a, b, 0.04, 'fig-bar', project(to, cam)[2] - 0.03);
      const blob: Blob[] = [[a, 0.05], [between(a, b, 0.05), 0.04]];
      out.push({ z: a[2], el: <path key={`${key}a`} d={chain(blob)} className="fig-plate" strokeWidth={0.02} /> });
      out.push(plate(`${key}p`, disc, d, 0.15, cam));
    }
  });
  return out;
}
