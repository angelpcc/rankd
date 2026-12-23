// De una superficie colocada en el espacio a trazos de SVG.
//
// Cada parte llega como una malla ya proyectada, con dos datos por punto:
// cuánto mira hacia la cámara y cuánta luz recibe. Las manchas de tono son las
// curvas de nivel de la luz, como en un mapa: donde pasa de un nivel al
// siguiente, un borde. Salen formas limpias y suaves, sin miles de triángulos.
//
// Esto corre 60 veces por segundo en el móvil: por eso usa tablas fijas, mira
// solo las casillas por las que pasa un borde y escribe números cortos.
import type { Part, Pin } from './surface';

/** Unidades del dibujo por metro: con números enteros sobra precisión. */
export const UNIT = 2000;

/** Una malla proyectada: pantalla, cara vista y luz (0 o menos = no se ve). */
export interface Placed { part: Part; x: Float32Array; y: Float32Array; face: Float32Array; light: Float32Array }
/** De qué fila a qué fila: un brazo es una sola piel, pero se pinta en dos trozos. */
export type Rows = [first: number, last: number];
/** Una zona fija de la piel: dentro donde `mask` > 0. Guarda qué casillas toca. */
export interface Zone { mask: Float32Array; cells: Int32Array; verts: Int32Array }
/** Un hueco redondo en pantalla, en metros: [x, y, radio]. */
export type Hole = [x: number, y: number, r: number];
/** Una escala de tonos, de la sombra a la luz: `at` dice desde cuánta luz va cada uno. */
export interface Ramp { c: string[]; at: number[] }

const MAX = 4000;
const next = new Int32Array(MAX * 2).fill(-1);
const px = new Float32Array(MAX * 2), py = new Float32Array(MAX * 2);
const starts = new Int32Array(MAX * 2);
const lists = Array.from({ length: 8 }, () => new Int32Array(MAX)), sizes = new Int32Array(8);
const field = new Float32Array(MAX);
const X = new Float32Array(MAX), Y = new Float32Array(MAX), ROW = new Int16Array(MAX);
let size = 0, count = 0;

// Los números pequeños ya escritos: convertirlos en texto cada vez es lo más caro.
const TEXT = Array.from({ length: 1201 }, (_, i) => String(i - 600));
const num = (v: number) => (v >= -600 && v <= 600 ? TEXT[v + 600] : String(v));
/** Con su signo o un espacio delante, según toque. */
const more = (v: number) => (v < 0 ? num(v) : ` ${num(v)}`);

export function zoneOf(part: Part, mask: Float32Array): Zone {
  const { n, m } = part, cells: number[] = [], verts = new Set<number>();
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n;
    if (mask[a] > 0 || mask[b] > 0 || mask[c] > 0 || mask[d] > 0) { cells.push(a); verts.add(a).add(b).add(c).add(d); }
  }
  return { mask, cells: Int32Array.from(cells), verts: Int32Array.from(verts) };
}

function link(from: number, to: number) { next[from] = to; starts[count++] = from; }

/** Une los bordes de las casillas dadas. Lo de dentro queda siempre a la izquierda. */
function join(s: Placed, cells: Int32Array, len: number, f: Float32Array, level: number, r0: number, r1: number, inset: number) {
  const { n } = s.part, { x, y } = s;
  count = 0;
  for (let q = 0; q < len; q++) {
    const a = cells[q], i = (a / n) | 0;
    if (i < r0 - 1 || i > r1) continue;
    const b = a - i * n + 1 === n ? a + 1 - n : a + 1, c = a + n, d = b + n, lo = i >= r0, hi = i < r1;
    const fa = lo ? f[a] : -1e9, fb = lo ? f[b] : -1e9, fc = hi ? f[c] : -1e9, fd = hi ? f[d] : -1e9;
    const code = (fa > level ? 1 : 0) | (fb > level ? 2 : 0) | (fc > level ? 4 : 0) | (fd > level ? 8 : 0);
    if (code === 0 || code === 15) continue;
    // Lados: abajo (a-b), arriba (c-d), izquierda (a-c), derecha (b-d).
    const eB = a * 2, eT = c * 2, eL = eB + 1, eR = b * 2 + 1;
    if (((code & 1) !== 0) !== ((code & 2) !== 0)) { const k = (level - fa) / (fb - fa); px[eB] = x[a] + (x[b] - x[a]) * k; py[eB] = y[a] + (y[b] - y[a]) * k; }
    if (((code & 4) !== 0) !== ((code & 8) !== 0)) { const k = (level - fc) / (fd - fc); px[eT] = x[c] + (x[d] - x[c]) * k; py[eT] = y[c] + (y[d] - y[c]) * k; }
    if (lo && hi) {
      if (((code & 1) !== 0) !== ((code & 4) !== 0)) { const k = (level - fa) / (fc - fa); px[eL] = x[a] + (x[c] - x[a]) * k; py[eL] = y[a] + (y[c] - y[a]) * k; }
      if (((code & 2) !== 0) !== ((code & 8) !== 0)) { const k = (level - fb) / (fd - fb); px[eR] = x[b] + (x[d] - x[b]) * k; py[eR] = y[b] + (y[d] - y[b]) * k; }
    } else {
      // Por donde se corta la piel para pintarla en dos trozos, el borde va por el corte;
      // los tonos oscuros, un poco más adentro, para que no asomen y no se note la unión.
      const p = lo ? a : c, g = lo ? b : d, t = lo ? -n : n;
      px[eL] = x[p] + (x[p + t] - x[p]) * inset; py[eL] = y[p] + (y[p + t] - y[p]) * inset;
      px[eR] = x[g] + (x[g + t] - x[g]) * inset; py[eR] = y[g] + (y[g + t] - y[g]) * inset;
    }
    switch (code) {
      case 1: link(eB, eL); break;
      case 2: link(eR, eB); break;
      case 3: link(eR, eL); break;
      case 4: link(eL, eT); break;
      case 5: link(eB, eT); break;
      case 6: link(eR, eB); link(eL, eT); break;
      case 7: link(eR, eT); break;
      case 8: link(eT, eR); break;
      case 9: link(eB, eL); link(eT, eR); break;
      case 10: link(eT, eB); break;
      case 11: link(eT, eL); break;
      case 12: link(eL, eR); break;
      case 13: link(eB, eR); break;
      case 14: link(eL, eB); break;
    }
  }
}

/** Saca la siguiente vuelta cerrada que empieza en `e`, en X, Y y ROW. */
function take(e: number, n: number): boolean {
  if (next[e] < 0) return false;
  size = 0;
  while (next[e] >= 0) { X[size] = px[e] * UNIT; Y[size] = py[e] * UNIT; ROW[size++] = (e >> 1) / n; const to = next[e]; next[e] = -1; e = to; }
  return size > 3;
}

/** Puntos más juntos que esto (en unidades) no aportan nada a la curva. */
let NEAR = 15;
/** Una mancha con menos superficie que esto solo ensucia. */
let TINY = 1500;
/** Una miniatura no necesita tanto detalle. */
export function rough(on: boolean) { NEAR = on ? 56 : 15; TINY = on ? 12000 : 1500; }
/** Todas las vueltas, cerradas y con los bordes suaves: curvas por la mitad de cada lado. */
function loops(n: number): string {
  let out = '';
  for (let q = 0; q < count; q++) {
    if (!take(starts[q], n)) continue;
    let k = 0;
    for (let i = 0; i < size; i++) if (k === 0 || Math.abs(X[i] - X[k - 1]) + Math.abs(Y[i] - Y[k - 1]) > NEAR) { X[k] = X[i]; Y[k++] = Y[i]; }
    while (k > 3 && Math.abs(X[0] - X[k - 1]) + Math.abs(Y[0] - Y[k - 1]) <= NEAR) k--;
    if (k < 3) continue;
    let area = 0;
    for (let i = 0, j = k - 1; i < k; j = i++) area += X[j] * Y[i] - X[i] * Y[j];
    if (Math.abs(area) < TINY) continue;
    let x = Math.round((X[k - 1] + X[0]) / 2), y = Math.round((Y[k - 1] + Y[0]) / 2);
    out += `M${num(x)}${more(y)}q`;
    for (let i = 0; i < k; i++) {
      const j = i + 1 === k ? 0 : i + 1, ex = Math.round((X[i] + X[j]) / 2), ey = Math.round((Y[i] + Y[j]) / 2);
      out += (i ? more(Math.round(X[i]) - x) : num(Math.round(X[i]) - x)) + more(Math.round(Y[i]) - y) + more(ex - x) + more(ey - y);
      x = ex; y = ey;
    }
    out += 'z';
  }
  return out;
}

/** Reparte las casillas según qué niveles de luz las cruzan: una sola pasada para todos los tonos. */
function sift(s: Placed, at: number[], r0: number, r1: number) {
  const { n, m } = s.part, f = s.light, top = at.length;
  sizes.fill(0);
  for (let i = Math.max(0, r0 - 1), last = Math.min(m - 2, r1); i <= last; i++) {
    const lo = i >= r0, hi = i < r1;
    for (let j = 0, a = i * n; j < n; j++, a++) {
      const b = j + 1 === n ? a + 1 - n : a + 1;
      const fa = lo ? f[a] : -1, fb = lo ? f[b] : -1, fc = hi ? f[a + n] : -1, fd = hi ? f[b + n] : -1;
      const max = Math.max(fa, fb, fc, fd);
      if (max <= at[0]) continue;
      const min = Math.min(fa, fb, fc, fd);
      for (let k = 0; k < top; k++) if (min <= at[k] && max > at[k]) lists[k][sizes[k]++] = a;
    }
  }
}

/** Pinta la parte entera con su escala de tonos: uno encima de otro, cada vez más claro. */
export function shade(s: Placed, { c, at }: Ramp, [r0, r1]: Rows, put: (d: string, c: string) => void) {
  sift(s, at, r0, r1);
  for (let k = 0; k < at.length; k++) {
    join(s, lists[k], sizes[k], s.light, at[k], r0, r1, (at.length - 1 - k) * 0.12);
    const d = loops(s.part.n);
    if (d) put(d, c[k]);
  }
}

/** Pinta solo una zona: un músculo que trabaja, el pantalón, la suela. Llega justo hasta el corte, para que dos trozos seguidos casen. */
export function shadeZone(s: Placed, z: Zone, { c, at }: Ramp, [r0, r1]: Rows, put: (d: string, c: string) => void) {
  const { mask, cells, verts } = z, { light } = s;
  for (let k = 0; k < at.length; k++) {
    const cut = at[k];
    let any = false;
    for (let q = 0; q < verts.length; q++) { const v = verts[q], a = mask[v] * 40, b = light[v] - cut; field[v] = a < b ? a : b; if (field[v] > 0) any = true; }
    if (!any) return;
    join(s, cells, cells.length, field, 0, r0, r1, 0);
    const d = loops(s.part.n);
    if (d) put(d, c[k]);
  }
}

const EX = new Float32Array(MAX), EY = new Float32Array(MAX);
/** Una línea abierta, con los mismos puntos y las mismas curvas que el relleno. */
function open(k: number): string {
  let x = Math.round(EX[0]), y = Math.round(EY[0]), out = `M${num(x)}${more(y)}q`;
  for (let i = 1; i < k - 1; i++) {
    const last = i === k - 2, ex = Math.round(last ? EX[k - 1] : (EX[i] + EX[i + 1]) / 2), ey = Math.round(last ? EY[k - 1] : (EY[i] + EY[i + 1]) / 2);
    out += (i > 1 ? more(Math.round(EX[i]) - x) : num(Math.round(EX[i]) - x)) + more(Math.round(EY[i]) - y) + more(ex - x) + more(ey - y);
    x = ex; y = ey;
  }
  return out;
}

/** El perfil de la parte, menos donde sigue otra: las tapas, el corte y los huecos. */
export function edge(s: Placed, [r0, r1]: Rows, holes: Hole[] = []): string {
  const { cap, m, n } = s.part;
  const shut = (r: number) => cap[r] === 1 || (r0 > 0 && r <= r0) || (r1 < m - 1 && r >= r1);
  const off = (i: number) => shut(ROW[i]) || holes.some(([x, y, r]) => (X[i] - x * UNIT) ** 2 + (Y[i] - y * UNIT) ** 2 < (r * UNIT) ** 2);
  sift(s, [0], r0, r1);
  join(s, lists[0], sizes[0], s.light, 0, r0, r1, 0);
  let out = '';
  for (let q = 0; q < count; q++) {
    if (!take(starts[q], n)) continue;
    // Empieza donde se interrumpe, para no partir una línea por la mitad.
    let from = 0;
    for (let i = 0; i < size; i++) if (off(i)) { from = i; break; }
    let k = 0;
    const end = () => { if (k > 2) out += open(k); k = 0; };
    for (let p = 0; p <= size; p++) {
      const i = (from + p) % size;
      if (off(i)) { end(); continue; }
      if (k && Math.abs(X[i] - EX[k - 1]) + Math.abs(Y[i] - EY[k - 1]) < NEAR) continue;
      EX[k] = X[i]; EY[k++] = Y[i];
    }
    end();
  }
  return out;
}

/** Líneas pegadas a la piel (surcos, fibras): solo el trozo que mira a la cámara. */
export function strokes(s: Placed, pin: Pin, least: number, rows: Rows): string {
  const { x, y, face, part: { n } } = s, { a, b, c, d, u, v, ends } = pin;
  const lo = rows[0] * n, hi = (rows[1] + 1) * n;
  let out = '', from = 0;
  for (let l = 0; l < ends.length; l++) {
    let on = false, lx = 0, ly = 0;
    for (let q = from; q < ends[l]; q++) {
      const A = a[q], B = b[q], C = c[q], E = d[q];
      if (A < lo || C >= hi) { on = false; continue; }
      const U = u[q], V = v[q], w0 = (1 - U) * (1 - V), w1 = U * (1 - V), w2 = (1 - U) * V, w3 = U * V;
      if (face[A] * w0 + face[B] * w1 + face[C] * w2 + face[E] * w3 < least) { on = false; continue; }
      const nx = Math.round((x[A] * w0 + x[B] * w1 + x[C] * w2 + x[E] * w3) * UNIT), ny = Math.round((y[A] * w0 + y[B] * w1 + y[C] * w2 + y[E] * w3) * UNIT);
      out += on ? `l${num(nx - lx)}${more(ny - ly)}` : `M${num(nx)}${more(ny)}`;
      on = true; lx = nx; ly = ny;
    }
    from = ends[l];
  }
  return out;
}
