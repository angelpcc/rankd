// El encuadre justo: mira por dónde pasa el muñeco en toda la animación y deja
// el hueco exacto, para que se vea lo más grande posible.
import { poseAt, project, solve, type Camera, type Step } from './rig';
import { reachOf, spotAt, type Thing } from './things';

export type View = [number, number, number, number];

/**
 * Con `at`, solo cuenta ese instante: para una imagen quieta. Y si va en
 * pequeño, `close` se acerca al cuerpo ('body': entero, sin el aire de debajo;
 * 'top': de los muslos para arriba si está de pie). `also`: otros puntos de la
 * pantalla que tienen que caber (el recorrido y la flecha de un golpe).
 */
export function fitView(steps: Step[], total: number, camera: Camera, things: Thing[] = [], at?: number, close?: 'body' | 'top', also?: [number, number, number][]): View {
  let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
  const see = (p: [number, number, number], r: number) => { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); y0 = Math.min(y0, p[1] - r); y1 = Math.max(y1, p[1] + r); };
  for (let i = 0; i < (at === undefined ? 36 : 1); i++) {
    const { pose } = poseAt(steps, total, at ?? (total * i) / 36), j = solve(pose);
    Object.entries(j).forEach(([k, v]) => see(project(v, camera), k === 'head' ? 0.16 : k === 'lh' || k === 'rh' ? 0.13 : k === 'lt' || k === 'rt' ? 0.05 : 0.11));
    things.forEach((g) => { if (!close || g.t === 'bar' || g.t === 'ball') reachOf(g).forEach(([s, r]) => see(project(spotAt(s, j, pose.item), camera), r)); });
  }
  also?.forEach((p) => see(p, 0.04));
  if (close) {
    const w = x1 - x0, h = y1 - y0, cut = close === 'top' && h > w * (also ? 1.12 : 1.4), tall = cut ? Math.max(h * 0.6, w * 1.02) : h, m = Math.max(w, tall) * 0.08;
    return [x0 - m, y0 - m, w + 2 * m, tall + (cut ? m : 2 * m)];
  }
  // El suelo siempre se ve, y un gesto pequeño no se agranda sin medida.
  y1 = Math.max(y1, 0.1);
  const w = Math.max(1.15, x1 - x0), h = Math.max(1.05, y1 - y0);
  return [(x0 + x1 - w) / 2, y1 - h, w, h];
}
