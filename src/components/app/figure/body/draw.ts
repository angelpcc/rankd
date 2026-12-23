// Pone los trazos en la pantalla. No pasa por React en cada fotograma: los
// elementos se crean una vez y luego solo cambia su dibujo, que es lo que
// permite ir a 60 imágenes por segundo en el móvil.
import type { Piece, Trace } from './skin';
import { UNIT } from './trace';

const NS = 'http://www.w3.org/2000/svg';
interface Slot { g: SVGGElement; paths: { el: SVGPathElement; d: string; look: string }[]; used: number }

const lookOf = (t: Trace) => (t.w ? `${t.c}|${t.w}|${t.o ?? 1}|${t.flat ? 1 : 0}|${t.dash ?? ''}` : `${t.c}|${t.o ?? 1}`);

export class Painter {
  private slots = new Map<string, Slot>();
  private order = '';
  private root: SVGGElement;
  constructor(root: SVGGElement) { this.root = root; }

  paint(pieces: Piece[]) {
    const order = pieces.map((p) => p.key).join();
    for (const p of pieces) {
      let s = this.slots.get(p.key);
      if (!s) { s = { g: document.createElementNS(NS, 'g'), paths: [], used: 0 }; this.slots.set(p.key, s); }
      p.traces.forEach((t, i) => {
        let q = s.paths[i];
        if (!q) { q = { el: document.createElementNS(NS, 'path'), d: '', look: '' }; s.g.appendChild(q.el); s.paths.push(q); }
        const look = lookOf(t);
        if (q.look !== look) { q.look = look; dress(q.el, t); }
        if (q.d !== t.d) { q.d = t.d; q.el.setAttribute('d', t.d); }
      });
      for (let i = p.traces.length; i < s.used; i++) if (s.paths[i].d) { s.paths[i].d = ''; s.paths[i].el.setAttribute('d', ''); }
      s.used = p.traces.length;
    }
    // Solo se recolocan cuando algo pasa por delante de otra cosa.
    if (order !== this.order) {
      this.order = order;
      const now = new Set(pieces.map((p) => p.key));
      for (const [k, s] of this.slots) if (!now.has(k)) { s.g.remove(); this.slots.delete(k); }
      let at = this.root.firstElementChild;
      for (const p of pieces) { const { g } = this.slots.get(p.key)!; if (at === g) at = at.nextElementSibling; else this.root.insertBefore(g, at); }
    }
  }
}

function dress(el: SVGPathElement, t: Trace) {
  if (t.w) {
    el.setAttribute('fill', 'none'); el.setAttribute('stroke', t.c); el.setAttribute('stroke-width', String(Math.round(t.w * UNIT)));
    el.setAttribute('stroke-linecap', t.flat ? 'butt' : 'round'); el.setAttribute('stroke-linejoin', 'round');
    if (t.dash) el.setAttribute('stroke-dasharray', t.dash); else el.removeAttribute('stroke-dasharray');
  } else {
    el.setAttribute('fill', t.c); el.removeAttribute('stroke');
  }
  if (t.o !== undefined && t.o < 1) el.setAttribute('opacity', String(t.o)); else el.removeAttribute('opacity');
}

const faint = (t: Trace) => (t.o !== undefined && t.o < 1 ? ` opacity="${t.o}"` : '');
/** Lo mismo en texto: para una imagen quieta. */
export const markup = (pieces: Piece[]) => pieces.map((p) => p.traces.map((t) => (t.w
  ? `<path d="${t.d}" fill="none" stroke="${t.c}" stroke-width="${Math.round(t.w * UNIT)}" stroke-linecap="${t.flat ? 'butt' : 'round'}" stroke-linejoin="round"${t.dash ? ` stroke-dasharray="${t.dash}"` : ''}${faint(t)}/>`
  : `<path d="${t.d}" fill="${t.c}"${faint(t)}/>`)).join('')).join('');
