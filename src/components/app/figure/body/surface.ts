// La piel de la figura: cada parte del cuerpo (un muslo, el tronco, la cabeza)
// es una superficie cerrada hecha de anillos alrededor de un hueso. Encima se
// modelan los músculos: cada uno es un contorno dibujado sobre esa superficie
// «desenrollada» y una altura. De ahí salen el volumen, los surcos, las fibras y
// la zona que se pinta de rojo cuando el músculo trabaja.
//
// Aquí solo se construye, una vez. Colocarla en una postura es cosa de skin.ts.

/** Un punto de la superficie: [ángulo, altura]. 0° = delante, 90° = hacia fuera,
 *  180° = detrás, 270° = hacia dentro. La altura, en metros a lo largo del hueso. */
export type UV = [deg: number, y: number];
/** Un anillo: [altura, medio ancho, fondo por delante, fondo por detrás, centro adelante]. */
export type Ring = [y: number, a: number, f: number, b: number, cz?: number];

export interface MuscleDef {
  /** Nombre del músculo: es lo que se pinta de rojo. Sin él, es solo relieve. */
  id?: string;
  pts: UV[];
  /** Cuánto sobresale, en metros. */
  h: number;
  /** Lo que tarda en subir desde el borde, en metros. */
  w?: number;
  /** Fibras: cuántas, y si no van a lo largo del hueso, entre qué dos líneas. */
  fib?: number;
  from?: UV[]; to?: UV[];
  /** El mismo músculo al otro lado (en el tronco, que es una sola pieza). */
  both?: boolean;
  /** Sin línea de contorno: un volumen suave. */
  soft?: boolean;
}

export interface PartDef {
  rings: Ring[];
  /** Cuántos puntos por anillo y cuántos anillos. */
  n: number; m: number;
  /** Radio medio: para medir distancias sobre la piel desenrollada. */
  r: number;
  /** Tapas redondas: cuánto sobresalen por cada punta. */
  capA?: number; capB?: number;
  /** 1 = elipse; menos = más cuadrado. */
  square?: number;
  muscles: MuscleDef[];
  /** Líneas sueltas: surcos, tendones, la línea del abdomen. */
  creases?: UV[][];
}

/** Un punto suelto sobre la malla: la casilla en la que cae y su sitio dentro. */
export interface Pin { a: Int32Array; b: Int32Array; c: Int32Array; d: Int32Array; u: Float32Array; v: Float32Array; ends: Int32Array }

/** `side`: en el tronco, a qué lado está. En brazos y piernas lo dice la propia pieza. */
export interface Muscle { id: string; side?: 'l' | 'r'; mask: Float32Array }
export interface Part {
  n: number; m: number;
  /** Altura de cada anillo, para saber qué ejes le tocan. */
  y: Float32Array;
  /** ¿El anillo es de una de las tapas? Ahí no se dibuja contorno. */
  cap: Uint8Array;
  pos: Float32Array; nor: Float32Array;
  /** Cuánto se hunde: los surcos, más oscuros. */
  cave: Float32Array;
  muscles: Muscle[];
  creases: Pin; fibres: Pin;
}

const RAD = Math.PI / 180;
const wrap = (d: number) => { const x = ((d % 360) + 360) % 360; return x > 180 ? x - 360 : x; };

/** Interpolación suave (Catmull-Rom) de una tabla de anillos. */
function ringAt(rings: Ring[], y: number, k: 1 | 2 | 3 | 4): number {
  let i = 0;
  while (i < rings.length - 2 && y > rings[i + 1][0]) i++;
  const p1 = rings[i], p2 = rings[i + 1], p0 = rings[i - 1] ?? p1, p3 = rings[i + 2] ?? p2;
  const v = (r: Ring) => r[k] ?? 0, d = p2[0] - p1[0], t = Math.max(0, Math.min(1, (y - p1[0]) / d));
  const m1 = ((v(p2) - v(p0)) / (p2[0] - p0[0] || 1)) * d, m2 = ((v(p3) - v(p1)) / (p3[0] - p1[0] || 1)) * d;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * v(p1) + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * v(p2) + (t3 - t2) * m2;
}

/** Redondea un contorno hecho a mano (dos pasadas de Chaikin). */
function round(pts: UV[], closed = true, times = 2): UV[] {
  let p = pts;
  for (let k = 0; k < times; k++) {
    const out: UV[] = [];
    const last = closed ? p.length : p.length - 1;
    if (!closed) out.push(p[0]);
    for (let i = 0; i < last; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    if (!closed) out.push(p[p.length - 1]);
    p = out;
  }
  return p;
}

interface Blob { id?: string; side?: 'l' | 'r'; h: number; w: number; poly: UV[]; cx: number; box: [number, number, number, number] }

/** Distancia con signo al borde del músculo, en metros: + = dentro. */
function inside(b: Blob, deg: number, y: number, r: number): number {
  const x = (wrap(deg - b.cx)) * RAD * r;
  if (x < b.box[0] - 0.03 || x > b.box[1] + 0.03 || y < b.box[2] - 0.03 || y > b.box[3] + 0.03) return -0.03;
  let best = 1e9, odd = false;
  const p = b.poly;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [x1, y1] = p[j], [x2, y2] = p[i];
    const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy;
    const t = l > 0 ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l)) : 0;
    const ex = x - x1 - dx * t, ey = y - y1 - dy * t, d = ex * ex + ey * ey;
    if (d < best) best = d;
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) odd = !odd;
  }
  const d = Math.sqrt(best);
  return odd ? d : -d;
}

const swell = (k: number) => { const u = 1 - Math.max(0, Math.min(1, k)); return Math.sqrt(1 - u * u); };
const mirror = (pts: UV[]): UV[] => pts.map(([d, y]) => [-d, y]);

export function buildPart(def: PartDef): Part {
  const { rings, n, m, r } = def, sq = def.square ?? 1;
  const y0 = rings[0][0], y1 = rings[rings.length - 1][0];
  const K = 4, capA = def.capA ?? 0, capB = def.capB ?? 0;
  const rows = m + (capA ? K : 0) + (capB ? K : 0);

  const defs: (MuscleDef & { side?: 'l' | 'r' })[] = def.muscles.flatMap((d) => (d.both ? [{ ...d, side: 'r' as const }, { ...d, side: 'l' as const, pts: mirror(d.pts), from: d.from && mirror(d.from), to: d.to && mirror(d.to) }] : [d]));
  const blobs: Blob[] = defs.map((d) => {
    const raw = round(d.pts), cx = raw.reduce((s, p) => s + p[0], 0) / raw.length;
    const poly = raw.map(([deg, y]): UV => [(deg - cx) * RAD * r, y]);
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    return { id: d.id, side: d.side, h: d.h, w: d.w ?? 0.018, poly, cx, box: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] };
  });
  // Dónde cae cada fila: el cuerpo y las tapas redondas.
  const rowAt = (i: number): { y: number; at: number; k: number; cap: number } => {
    const a = capA ? K : 0;
    if (i < a) { const p = ((a - i) / a) * (Math.PI / 2); return { y: y0 - capA * Math.sin(p), at: y0, k: Math.cos(p), cap: 1 }; }
    if (i >= a + m) { const p = ((i - a - m + 1) / K) * (Math.PI / 2); return { y: y1 + capB * Math.sin(p), at: y1, k: Math.cos(p), cap: 1 }; }
    const y = y0 + ((y1 - y0) * (i - a)) / (m - 1);
    return { y, at: y, k: 1, cap: 0 };
  };
  const high = (deg: number, y: number) => { let h = 0; for (const b of blobs) { const d = inside(b, deg, y, r); if (d > 0) h = Math.max(h, b.h * swell(d / b.w)) ; } return h; };
  const point = (row: ReturnType<typeof rowAt>, deg: number, h: number): [number, number, number] => {
    const s = Math.sin(deg * RAD), c = Math.cos(deg * RAD);
    const a = ringAt(rings, row.at, 1), d = ringAt(rings, row.at, c >= 0 ? 2 : 3), cz = ringAt(rings, row.at, 4);
    const x = a * Math.sign(s) * Math.abs(s) ** sq, z = d * Math.sign(c) * Math.abs(c) ** sq;
    // El músculo sale hacia fuera, perpendicular a la elipse.
    const nx = s / Math.max(0.01, a), nz = c / Math.max(0.01, d), l = Math.hypot(nx, nz) || 1;
    return [(x + (nx / l) * h) * row.k, row.y, (z + (nz / l) * h) * row.k + cz];
  };

  // Malla el doble de fina para que las normales salgan limpias.
  const N = n * 2, M = rows * 2 - 1;
  const H = new Float32Array(N * M), P = new Float32Array(N * M * 3);
  for (let i = 0; i < M; i++) {
    const lo = rowAt(i >> 1), hi = rowAt((i + 1) >> 1);
    const row = i % 2 ? { y: (lo.y + hi.y) / 2, at: (lo.at + hi.at) / 2, k: Math.sqrt((lo.k * lo.k + hi.k * hi.k) / 2), cap: 0 } : lo;
    for (let j = 0; j < N; j++) {
      const deg = (j * 360) / N, h = high(deg, row.y), q = i * N + j, v = point(row, deg, h);
      H[q] = h * row.k; P[q * 3] = v[0]; P[q * 3 + 1] = v[1]; P[q * 3 + 2] = v[2];
    }
  }
  const pos = new Float32Array(rows * n * 3), nor = new Float32Array(rows * n * 3), cave = new Float32Array(rows * n), y = new Float32Array(rows), cap = new Uint8Array(rows);
  for (let i = 0; i < rows; i++) {
    const row = rowAt(i);
    y[i] = row.y; cap[i] = row.cap;
    for (let j = 0; j < n; j++) {
      const I = i * 2, J = j * 2, q = (I * N + J) * 3, o = (i * n + j) * 3;
      pos[o] = P[q]; pos[o + 1] = P[q + 1]; pos[o + 2] = P[q + 2];
      const i0 = Math.max(0, I - 1), i1 = Math.min(M - 1, I + 1), a = (i0 * N + J) * 3, b = (i1 * N + J) * 3, c = (I * N + ((J - 1 + N) % N)) * 3, d = (I * N + ((J + 1) % N)) * 3;
      const ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], bx = P[d] - P[c], by = P[d + 1] - P[c + 1], bz = P[d + 2] - P[c + 2];
      let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax, l = Math.hypot(nx, ny, nz);
      if (l < 1e-9) { nx = 0; ny = i < rows / 2 ? -1 : 1; nz = 0; l = 1; }
      nor[o] = nx / l; nor[o + 1] = ny / l; nor[o + 2] = nz / l;
      // Más hundido que lo que lo rodea = surco.
      let s = 0;
      for (const [di, dj] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1]]) s += H[Math.max(0, Math.min(M - 1, I + di)) * N + ((J + dj + N) % N)];
      cave[i * n + j] = Math.max(0, Math.min(1, (s / 8 - H[I * N + J]) / 0.006));
    }
  }

  const muscles: Muscle[] = [];
  blobs.forEach((b) => {
    if (!b.id) return;
    const mask = new Float32Array(rows * n);
    for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) mask[i * n + j] = inside(b, (j * 360) / n, y[i], r);
    muscles.push({ id: b.id, side: b.side, mask });
  });

  // Líneas sobre la piel, ancladas a la malla.
  const rowOf = (h: number) => { let i = 0; while (i < rows - 2 && h > y[i + 1]) i++; return { i, v: Math.max(0, Math.min(1, (h - y[i]) / (y[i + 1] - y[i] || 1))) }; };
  const pin = (lines: UV[][]): Pin => {
    const all = lines.flat(), k = all.length;
    const out: Pin = { a: new Int32Array(k), b: new Int32Array(k), c: new Int32Array(k), d: new Int32Array(k), u: new Float32Array(k), v: new Float32Array(k), ends: Int32Array.from(lines.reduce<number[]>((e, l) => [...e, (e[e.length - 1] ?? 0) + l.length], [])) };
    all.forEach(([deg, h], q) => {
      const x = ((((deg % 360) + 360) % 360) / 360) * n, j = Math.floor(x) % n, { i, v } = rowOf(h);
      out.a[q] = i * n + j; out.b[q] = i * n + ((j + 1) % n); out.c[q] = (i + 1) * n + j; out.d[q] = (i + 1) * n + ((j + 1) % n);
      out.u[q] = x - Math.floor(x); out.v[q] = v;
    });
    return out;
  };
  const outlines = defs.filter((d) => !d.soft).map((d) => { const p = round(d.pts, true, 1); return [...p, p[0]]; });
  const fibres = defs.flatMap((d) => (d.fib ? fibresOf(d) : []));
  return { n, m: rows, y, cap, pos, nor, cave, muscles, creases: pin([...outlines, ...(def.creases ?? []).map((c) => round(c, false, 1))]), fibres: pin(fibres) };
}

const along = (l: UV[], k: number): UV => { const x = k * (l.length - 1), i = Math.min(l.length - 2, Math.floor(x)), f = x - i; return [l[i][0] + (l[i + 1][0] - l[i][0]) * f, l[i][1] + (l[i + 1][1] - l[i][1]) * f]; };

/** Las fibras de un músculo: entre dos líneas dadas, o a lo largo del hueso. */
function fibresOf(d: MuscleDef): UV[][] {
  const count = d.fib!, out: UV[][] = [];
  const wob = (k: number) => 0.07 * Math.abs(Math.sin(k * 12.9898 + d.pts[0][1] * 78));
  if (d.from && d.to) {
    for (let k = 1; k <= count; k++) {
      const a = along(d.from, k / (count + 1)), b = along(d.to, k / (count + 1)), s = 0.08 + wob(k), e = 0.92 - wob(k + 7);
      out.push([0, 0.25, 0.5, 0.75, 1].map((q): UV => { const u = s + (e - s) * q; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }));
    }
    return out;
  }
  const p = round(d.pts), ys = p.map((q) => q[1]), lo = Math.min(...ys), hi = Math.max(...ys);
  const span = (y: number): [number, number] => {
    const xs: number[] = [];
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[j][1] > y !== p[i][1] > y) xs.push(p[j][0] + ((p[i][0] - p[j][0]) * (y - p[j][1])) / (p[i][1] - p[j][1]));
    return [Math.min(...xs), Math.max(...xs)];
  };
  for (let k = 1; k <= count; k++) {
    const s = 0.09 + wob(k), e = 0.91 - wob(k + 5), line: UV[] = [];
    for (let q = 0; q <= 6; q++) { const y = lo + (hi - lo) * (s + ((e - s) * q) / 6), [a, b] = span(y); line.push([a + ((b - a) * k) / (count + 1), y]); }
    out.push(line);
  }
  return out;
}
