import TrainingPhoto from './TrainingPhoto';
import './ringside.css';
import './public.css';

type Subject = 'vendas' | 'barra' | 'saco' | 'evento' | 'silueta' | 'correr-2';

export default function EditorialArt({ subject }: { subject: Subject }) {
  return (
    <div className="rs-editorial-art" aria-hidden="true" data-subject={subject}>
      {subject === 'vendas' || subject === 'barra' || subject === 'saco' ? (
        <TrainingPhoto subject={subject} sizes="(max-width: 720px) 72vw, 52vw" decorative />
      ) : (
        <img src={`/images/${subject}.webp`} loading="lazy" decoding="async" alt="" />
      )}
      <span className="rs-stripes" />
    </div>
  );
}
