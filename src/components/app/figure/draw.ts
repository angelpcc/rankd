// Cómo se pinta el muñeco: piezas redondeadas que se estrechan, con un filo
// oscuro alrededor para que un brazo delante del cuerpo se distinga del cuerpo.
import type { V3 } from './rig';

/** Un punto de la pantalla con su grosor. */
export type Blob = [p: V3, r: number];

const n = (v: number) => v.toFixed(3);

/** El contorno de dos círculos unidos: un hueso con carne. */
export function hull([a, ra]: Blob, [b, rb]: Blob): string {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
  if (d <= Math.abs(ra - rb) + 1e-4) {
    const [c, r] = ra > rb ? [a, ra] : [b, rb];
    return `M${n(c[0] - r)} ${n(c[1])}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;
  }
  const th = Math.atan2(dy, dx), ph = Math.acos((ra - rb) / d);
  const at = (c: V3, r: number, k: number) => `${n(c[0] + r * Math.cos(k))} ${n(c[1] + r * Math.sin(k))}`;
  return `M${at(a, ra, th + ph)}L${at(b, rb, th + ph)}A${n(rb)} ${n(rb)} 0 ${ph > Math.PI / 2 ? 1 : 0} 0 ${at(b, rb, th - ph)}L${at(a, ra, th - ph)}A${n(ra)} ${n(ra)} 0 ${ph < Math.PI / 2 ? 1 : 0} 0 ${at(a, ra, th + ph)}Z`;
}

/** Varios huesos seguidos como una sola pieza, sin costuras. */
export const chain = (blobs: Blob[]) => blobs.slice(1).map((b, i) => hull(blobs[i], b)).join('');

/** Grosor del filo oscuro. */
export const EDGE = 0.026;


export const between = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** La silueta de varios puntos de la pantalla: para cajones y paredes. */
export function outline(pts: V3[]): string {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: V3[]) => {
    const h: V3[] = [];
    for (const q of list) {
      while (h.length > 1) {
        const a = h[h.length - 2], b = h[h.length - 1];
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 1e-9) break;
        h.pop();
      }
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return `M${[...half(p), ...half([...p].reverse())].map((q) => `${n(q[0])} ${n(q[1])}`).join('L')}Z`;
}
