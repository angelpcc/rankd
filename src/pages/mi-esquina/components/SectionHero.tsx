import TrainingPhoto from '@/design-system/TrainingPhoto';

export type HeroKind = 'strength' | 'activity' | 'agenda' | 'nutrition' | 'ring' | 'advisor' | 'weight';

const artwork = {
  activity: 'correr-2',
  nutrition: 'comida',
  weight: 'silueta',
  ring: 'evento',
};

interface Props {
  kind: HeroKind;
  /** Eyebrow corto (mayúsculas). */
  eyebrow?: string;
  title: string;
  /** Una línea con un dato de la sección. */
  subtitle?: string;
  /** Acción opcional (botón secundario: el rojo se reserva a la acción principal). */
  action?: { label: string; icon?: string; onClick: () => void };
}

export default function SectionHero({ kind, eyebrow, title, subtitle, action }: Props) {
  return (
    <header className="rs-cover" data-art={kind}>
      {kind !== 'agenda' && (
        <div className="rs-cover-art" aria-hidden="true">
          {kind === 'strength' || kind === 'advisor' ? (
            <TrainingPhoto subject={kind === 'strength' ? 'barra' : 'vendas'} sizes="(max-width: 700px) 57vw, 560px" decorative />
          ) : (
            <img src={`/images/${artwork[kind]}.webp`} loading="lazy" decoding="async" alt="" />
          )}
          <span className="rs-stripes" />
        </div>
      )}
      <div className="rs-cover-text">
        {eyebrow && <p className="rs-kicker">{eyebrow}</p>}
        <h1 className="rs-title">{title}</h1>
        {subtitle && <p className="rs-deck">{subtitle}</p>}
      </div>
      {action && (
        <button type="button" onClick={action.onClick} className="rs-action">
          {action.icon && <i aria-hidden className={action.icon} />}{action.label}
        </button>
      )}
    </header>
  );
}
