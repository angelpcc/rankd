import { useEffect, useRef, useState } from 'react';
import Figure from '@/components/app/figure/Figure';
import FigureStage, { Stage } from '@/components/app/figure/FigureStage';
import { reducedMotion } from '@/components/app/figure/motion';
import { EXERCISE_ANIMS, exerciseAnim, peakAt, type ExAnim, type ExAnimId } from '@/components/app/figure/exercises';
import { handsOf, still, torso } from '@/components/app/figure/kit';
import { EXERCISE_MEDIA, type Media } from '../lib/exerciseMedia';
import { libExerciseOf, type MuscleGroup } from '../lib/exercises';
import { workOf } from '../lib/muscles';

/** El ejercicio que representa a cada grupo en la portada de la biblioteca. */
const FACE: Record<MuscleGroup, ExAnimId> = { back: 'pullup', chest: 'bench', shoulders: 'ohp', biceps: 'curl', triceps: 'benchDips', legs: 'squat', core: 'plank', power: 'jump', full_body: 'snatch' };

/** Lo que se trabaja de cintura para arriba se ve mejor de cerca. */
const near = (g?: MuscleGroup | null) => (g === 'legs' || g === 'power' || g === 'full_body' ? 'body' : 'top');

interface Props { name: string; group?: MuscleGroup | null }

// De un ejercicio escrito a mano no se sabe el movimiento, y no se inventa: sale
// el cuerpo de pie, por el lado en que se ve lo que trabaja. Nunca un hueco.
const body = (yaw: number): ExAnim => ({ base: torso({ feet: [14, 14] }), moves: still('body', { shrug: 0.006 }, { shrug: 0 }), camera: { yaw, pitch: 5 }, hands: 'open', rest: 0 });
const FRONT = body(-24), BACK = body(156);

const animOf = ({ name, group }: Props): ExAnim => {
  const e = libExerciseOf(name), g = e?.group ?? group;
  return exerciseAnim(e?.es ?? name) ?? (g === 'back' || g === 'triceps' ? BACK : FRONT);
};

/** La animación de un ejercicio en grande: su vídeo si lo tiene (exerciseMedia.ts) y, si no, la figura. */
export default function ExerciseMedia({ name, group, label }: Props & { label: string }) {
  const media = EXERCISE_MEDIA[libExerciseOf(name)?.es ?? name];
  const [broken, setBroken] = useState(false);
  if (media && !broken) return <Clip key={media.src} media={media} label={label} onError={() => setBroken(true)} />;
  return <FigureStage anim={animOf({ name, group })} work={workOf(name, group)} label={label} />;
}

function Clip({ media: { src, poster }, label, onError }: { media: Media; label: string; onError: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.playbackRate = slow ? 0.4 : 1;
    if (playing) void v.play().catch(() => setPlaying(false)); else v.pause();
  }, [playing, slow]);
  // Un GIF no se puede parar ni frenar: va sin botones.
  if (/\.(gif|webp)$/i.test(src)) return <div className="fs-stage"><img className="fs-photo" src={src} alt={label} onError={onError} /></div>;
  return (
    <Stage playing={playing} onPlaying={setPlaying} slow={slow} onSlow={setSlow}>
      {/* Sin portada, «#t» hace que el iPhone enseñe el primer fotograma en vez de un hueco. */}
      <video ref={video} src={poster ? src : `${src}#t=0.001`} poster={poster} aria-label={label} muted loop playsInline preload="auto" onError={onError} />
    </Stage>
  );
}

/** El ejercicio quieto, en su momento clave. */
export function ExerciseStill(p: Props) {
  const poster = EXERCISE_MEDIA[libExerciseOf(p.name)?.es ?? p.name]?.poster;
  if (poster) return <img className="fig" src={poster} alt="" loading="lazy" decoding="async" />;
  const a = animOf(p);
  return <Figure base={a.base} moves={a.moves} camera={a.camera} scene={a.scene} view={near(libExerciseOf(p.name)?.group ?? p.group)} rest={a.rest} at={peakAt(a)} hands={handsOf(a)} under={a.under} work={workOf(p.name, p.group)} />;
}

/** Miniatura redonda, para las listas. */
export const ExerciseDot = (p: Props) => <span className="fig-dot" aria-hidden><ExerciseStill {...p} /></span>;

/** La figura que representa a un grupo muscular. */
export function GroupStill({ group }: { group: MuscleGroup }) {
  const a = EXERCISE_ANIMS[FACE[group]];
  return <Figure base={a.base} moves={a.moves} camera={a.camera} scene={a.scene} view={near(group)} rest={a.rest} at={peakAt(a)} hands={handsOf(a)} under={a.under} work={workOf('', group)} />;
}
