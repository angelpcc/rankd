import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { compose, marksOf, SHADE, type Shot } from './body/compose';
import { markup, Painter } from './body/draw';
import { memo, type Hands, type Work } from './body/skin';
import { UNIT } from './body/trace';
import { fitView, type View } from './fit';
import { timeline, type Camera, type Move, type Pose } from './rig';
import type { Thing } from './things';
import './figure.css';

interface Props {
  base: Pose;
  moves: Move[];
  /** Cámara: por defecto, tres cuartos y un poco desde arriba. */
  camera?: Camera;
  /** 1 = normal; 2,5 = a cámara lenta para ver la técnica. */
  speed?: number;
  playing?: boolean;
  /** Por dónde empieza, en segundos: parado, es lo que se ve. */
  start?: number;
  /** Avisa de qué movimiento está haciendo (-1 = en guardia). */
  onMove?: (i: number) => void;
  /** Encuadre [x, y, ancho, alto] en metros de pantalla, o el justo ('fit'). En una miniatura, más cerca: 'body' o 'top' (ver fitView). */
  view?: View | 'fit' | 'body' | 'top';
  label?: string;
  /** Fija el instante (segundos) y no anima: para una imagen quieta. */
  at?: number;
  /** Lo que hay alrededor y en las manos: barra, banco, polea… */
  scene?: Thing[];
  /** Avanza: el suelo pasa por debajo, en metros por segundo. */
  ground?: number;
  /** Segundos quieto antes de repetir. */
  rest?: number;
  /** Con guantes y botas, para los golpes. */
  boxing?: boolean;
  hands?: Hands;
  under?: boolean;
  /** Los músculos que trabajan, en rojo. En una combinación, los de cada golpe. */
  work?: Work | (Work | undefined)[];
  /** Guardia zurda: el dibujo al revés. */
  mirror?: boolean;
  /** Dibuja el recorrido del golpe, con su flecha. */
  path?: boolean;
}

const CAM: Camera = { yaw: -55, pitch: 9 };
const VIEW: View = [-1.05, -1.88, 1.85, 1.98];
const boxOf = (v: View) => v.map((x) => Math.round(x * UNIT));
// La cámara lo ve como en un espejo: se le da la vuelta para que su mano
// derecha sea la derecha. La guardia zurda es justo ese espejo.
const flipOf = (v: View, mirror?: boolean) => (mirror ? undefined : `translate(${Math.round((2 * v[0] + v[2]) * UNIT)} 0) scale(-1 1)`);

export default function Figure(p: Props) {
  return p.at === undefined ? <Moving {...p} /> : <Still {...p} at={p.at} />;
}

const STILL_DEFS = `<defs><radialGradient id="s">${SHADE.map(([at, o]) => `<stop offset="${at}" stop-color="#2a2620" stop-opacity="${o}"/>`).join('')}</radialGradient></defs>`;
const pictures = new WeakMap<Move[], Map<string, string>>();

// Una lista puede pedir veinte de golpe: se dibujan de una en una, sin
// frenar la pantalla mientras.
const queue: (() => void)[] = [];
const drain = () => {
  const end = performance.now() + 8;
  do queue.shift()?.(); while (queue.length && performance.now() < end);
  if (queue.length) setTimeout(drain);
};
const later = (job: () => void) => { if (queue.push(job) === 1) setTimeout(drain); };

/** Una imagen quieta: se dibuja una vez y el navegador la trata como una foto. */
function Still({ base, moves, camera = CAM, view = VIEW, label, at, scene, rest = 1, boxing = false, hands, under, work, mirror, path }: Props & { at: number }) {
  const key = JSON.stringify([at, camera, view, mirror, boxing, path, work, hands, under]);
  const [made, setMade] = useState({ key: '', src: '' });
  const src = pictures.get(moves)?.get(key) ?? (made.key === key ? made.src : '');
  useEffect(() => {
    if (src) return;
    let wanted = true;
    later(() => {
      if (!wanted) return;
      const known = pictures.get(moves) ?? new Map<string, string>();
      pictures.set(moves, known);
      let out = known.get(key);
      if (!out) {
        const { steps, total } = timeline(base, moves, 1, rest), box = typeof view === 'string' ? fitView({ steps, total, camera, scene, hands }, { at, close: view === 'fit' ? undefined : view, also: path ? marksOf({ steps, total, moves, camera }) : undefined }) : view, b = boxOf(box), flip = flipOf(box, mirror);
        const { pieces } = compose({ steps, total, moves, camera, scene, hands: hands ?? (boxing ? 'glove' : 'fist'), under, work, path, lite: true, shade: 's' }, at);
        out = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.join(' ')}" width="${b[2] / 10}" height="${b[3] / 10}">${STILL_DEFS}<g${flip ? ` transform="${flip}"` : ''}>${markup(pieces)}</g></svg>`], { type: 'image/svg+xml' }));
        known.set(key, out);
      }
      setMade({ key, src: out });
    });
    return () => { wanted = false; };
  }, [src, key, base, moves, camera, view, at, scene, rest, boxing, hands, under, work, mirror, path]);
  return src ? <img className="fig" src={src} alt={label ?? ''} decoding="async" /> : <span className="fig" />;
}

/** La figura repitiendo una secuencia de movimientos en bucle. */
function Moving({ base, moves, camera = CAM, speed = 1, playing = true, start = 0, onMove, view = VIEW, label, scene, ground, rest = 1, boxing = false, hands, under, work, mirror, path }: Props) {
  const shade = useId();
  const root = useRef<SVGGElement>(null), svg = useRef<SVGSVGElement>(null);
  const state = useRef({ painter: null as Painter | null, t: start, move: -2, seen: true, cost: 0, soft: false });
  const plan = useMemo(() => timeline(base, moves, 1, rest), [base, moves, rest]);
  const box = useMemo(() => (typeof view === 'string' ? fitView({ ...plan, camera, scene, hands }, { also: path ? marksOf({ ...plan, moves, camera }) : undefined }) : view), [view, plan, camera, scene, hands, moves, path]);
  const shot = useMemo<Shot>(() => ({ ...plan, moves, camera, scene, ground, work, under, path, hands: hands ?? (boxing ? 'glove' : 'fist'), alive: boxing, shade, memo: memo() }), [plan, moves, camera, scene, ground, work, under, path, hands, boxing, shade]);

  const easy = useMemo<Shot>(() => ({ ...shot, soft: true, memo: memo() }), [shot]);

  // Los trazos se crean una vez; luego solo cambia su dibujo.
  useLayoutEffect(() => {
    const g = root.current!, s = state.current;
    s.painter = new Painter(g);
    return () => { s.painter = null; g.replaceChildren(); };
  }, []);

  // Al cambiar la secuencia, empieza desde el principio.
  useLayoutEffect(() => { state.current.t = start; }, [plan, start]);

  useLayoutEffect(() => {
    const s = state.current;
    const paint = () => {
      const { pieces, move } = compose(s.soft ? easy : shot, s.t);
      s.painter?.paint(pieces);
      if (move !== s.move) { s.move = move; onMove?.(move); }
    };
    paint();
    if (!playing) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      // En una pantalla de 120 imágenes por segundo basta con la mitad: igual de suave y menos batería.
      if (now - last < 10) return;
      // Si la pestaña estuvo oculta, no salta de golpe.
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!s.seen) return;
      // La cámara lenta frena el movimiento, no la espera entre una vez y otra.
      s.t += dt / (s.move < 0 ? 1 : speed);
      const t0 = performance.now();
      paint();
      // Si el móvil va ahogado más de medio segundo seguido, sigue con un sombreado más sencillo.
      s.cost += (performance.now() - t0 - s.cost) * 0.05;
      if (s.cost > 14) s.soft = true;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shot, easy, playing, speed, onMove]);

  // Fuera de la pantalla no gasta batería.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => { state.current.seen = e.isIntersecting; });
    io.observe(svg.current!);
    return () => io.disconnect();
  }, []);

  return (
    <svg ref={svg} className="fig" viewBox={boxOf(box).join(' ')} role="img" aria-label={label}>
      <defs><radialGradient id={shade}>{SHADE.map(([at, o]) => <stop key={at} offset={at} stopColor="#2a2620" stopOpacity={o} />)}</radialGradient></defs>
      <g ref={root} transform={flipOf(box, mirror)} />
    </svg>
  );
}
