// El encuadre justo: mira por dónde pasa el muñeco en toda la animación y deja
// el hueco exacto, para que se vea lo más grande posible.
import { poseAt, project, solve, type Camera, type Step } from './rig';
import { spotAt, type Spot, type Thing } from './things';

export type View = [number, number, number, number];

export function fitView(steps: Step[], total: number, camera: Camera, things: Thing[] = []): View {
  let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
  const see = (p: [number, number, number], r: number) => { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); y0 = Math.min(y0, p[1] - r); y1 = Math.max(y1, p[1] + r); };
  for (let i = 0; i < 36; i++) {
    const { pose } = poseAt(steps, total, (total * i) / 36), j = solve(pose);
    Object.entries(j).forEach(([k, v]) => see(project(v, camera), k === 'head' ? 0.14 : 0.1));
    const at = (s: Spot, r: number) => see(project(spotAt(s, j, pose.item), camera), r);
    things.forEach((g) => {
      if (g.t === 'frame' || g.t === 'pad' || g.t === 'cable' || g.t === 'band' || g.t === 'tire' || g.t === 'rope') { at(g.a, 0.05); at(g.b, 0.05); }
      else if (g.t === 'disc' || g.t === 'ball') at(g.at, g.r);
      else if (g.t === 'hammer') at({ on: 'item' }, 0.12);
      else if (g.t === 'mine') at(g.from, 0.05);
      else if (g.t === 'bar' && g.plates) { at({ on: 'hands' }, g.plates); }
      else if (g.t === 'box') { at([g.at[0] - g.size[0] / 2, g.at[1], g.at[2] - g.size[2] / 2], 0.02); at([g.at[0] + g.size[0] / 2, g.at[1] + g.size[1], g.at[2] + g.size[2] / 2], 0.02); }
    });
  }
  // El suelo siempre se ve, y un gesto pequeño no se agranda sin medida.
  y1 = Math.max(y1, 0.1);
  const w = Math.max(1.15, x1 - x0), h = Math.max(1.05, y1 - y0);
  return [(x0 + x1 - w) / 2, y1 - h, w, h];
}
