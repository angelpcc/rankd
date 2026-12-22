import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { fmtDecimal } from '@/lib/formatNumber';
import { initialsOf } from '@/lib/initials';
import { Backdrop } from './Tiles';

// Piezas que se repiten en todas las pantallas de la app.

/** Título de la pantalla, con flecha de volver si cuelga de otra. */
export function ScreenHead({ title, sub, onBack, action, image }: {
  title: ReactNode; sub?: ReactNode; onBack?: () => void; action?: ReactNode; image?: string;
}) {
  const { t } = useTranslation();
  return (
    <header className={image ? 'ap-head ap-head--photo ti-on' : 'ap-head'}>
      {onBack && (
        <button type="button" className="ap-icon" onClick={onBack} aria-label={t('ap_back')}>
          <i aria-hidden className="ri-arrow-left-line" />
        </button>
      )}
      <div className="ap-head-text">
        <h1 className="ap-title">{title}</h1>
        {sub && <p className="ap-sub">{sub}</p>}
      </div>
      {action}
      {image && <Backdrop image={image} />}
    </header>
  );
}

/** Título de un bloque, con un enlace opcional a la derecha. */
export function BlockHead({ title, action, onAction }: { title: ReactNode; action?: string; onAction?: () => void }) {
  return (
    <div className="ap-row-head">
      <h2 className="ap-h2">{title}</h2>
      {action && (
        <button type="button" className="ap-more" onClick={onAction}>
          {action}<i aria-hidden className="ri-arrow-right-s-line" />
        </button>
      )}
    </div>
  );
}

export interface ItemProps {
  icon?: string;
  /** En lugar del icono: una cara, una miniatura. */
  lead?: ReactNode;
  label: ReactNode;
  hint?: ReactNode;
  value?: ReactNode;
  badge?: number;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
}

/** Una fila de una lista: icono, texto y a dónde lleva. */
export function Item({ icon, lead, label, hint, value, badge, onClick, href, disabled }: ItemProps) {
  const inner = (
    <>
      {lead ?? <i aria-hidden className={icon} />}
      <span className="ap-item-text"><span>{label}</span>{hint && <small>{hint}</small>}</span>
      {value && <span className="ap-item-value">{value}</span>}
      {!!badge && <span className="ap-badge">{badge > 9 ? '9+' : badge}</span>}
      {!disabled && <i aria-hidden className="ri-arrow-right-s-line" />}
    </>
  );
  if (href) return <a className="ap-item" href={href} target="_blank" rel="noopener noreferrer">{inner}</a>;
  return <button type="button" className="ap-item" onClick={onClick} disabled={disabled}>{inner}</button>;
}

/** Foto redonda de una persona, o sus iniciales. */
export function Face({ name, src }: { name?: string | null; src?: string | null }) {
  return src ? <img className="ap-face" src={src} alt="" loading="lazy" /> : <span className="ap-face" aria-hidden>{initialsOf(name || '', 'R')}</span>;
}

/** Datos sueltos, etiqueta y valor. Lo que está vacío no sale. */
export function Facts({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className="ap-facts">
      {items.filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl>
  );
}

/** Cambiar entre apartados hermanos. El elegido va en blanco, no en rojo. */
export function Switch<T extends string>({ items, value, onChange, label }: {
  items: { id: T; label: string }[]; value: T; onChange: (id: T) => void; label?: string;
}) {
  return (
    <div className="ap-switch" role="tablist" aria-label={label}>
      {items.map((x) => (
        <button key={x.id} type="button" role="tab" aria-selected={x.id === value}
          ref={(el) => { if (el && x.id === value) { const p = el.parentElement!; if (el.offsetLeft < p.scrollLeft || el.offsetLeft + el.offsetWidth > p.scrollLeft + p.clientWidth) p.scrollLeft = el.offsetLeft - 16; } }}
          onClick={() => onChange(x.id)}>{x.label}</button>
      ))}
    </div>
  );
}

/** Pestañas dentro de un apartado: una línea, por debajo en importancia. */
export function Tabs<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: string; onChange: (id: T) => void }) {
  return (
    <div className="ap-tabs" role="tablist">
      {items.map((x) => (
        <button key={x.id} type="button" role="tab" aria-selected={x.id === value} onClick={() => onChange(x.id)}>{x.label}</button>
      ))}
    </div>
  );
}

/** Pantalla o bloque sin datos: qué es y qué hacer. */
export function Empty({ icon, title, text, action, onAction, image }: {
  icon: string; title: string; image?: string; text?: string; action?: string; onAction?: () => void;
}) {
  return (
    <div className={image ? 'ap-empty ti-on' : 'ap-empty'}>
      {image ? <Backdrop image={image} /> : <i aria-hidden className={icon} />}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action && <button type="button" className="rk-nav-btn" onClick={onAction}>{action}</button>}
    </div>
  );
}

/** Interruptor con su texto: toda la fila se puede tocar. */
export function SwitchRow({ label, hint, on, onChange, disabled }: {
  label: string; hint?: ReactNode; on: boolean; onChange: (v: boolean) => void; disabled?: boolean;
}) {
  return (
    <div className="ap-switch-row" onClick={() => { if (!disabled) onChange(!on); }}>
      <p className="flex-1 min-w-0">{label}{hint && <small>{hint}</small>}</p>
      <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className="ap-toggle"
        onClick={(e) => { e.stopPropagation(); onChange(!on); }} />
    </div>
  );
}

/** Campo con su etiqueta encima. */
export function Field({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="ap-field">
      <span>{label}</span>
      {children}
      {hint && <small className="ap-sub block">{hint}</small>}
    </label>
  );
}

/** Cantidad con − y +: para gramos, dosis o minutos sin abrir el teclado. */
export function Stepper({ label, value, onChange, step = 1, min = 0, max = 9999, unit }: {
  label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; unit?: string;
}) {
  // Mientras se escribe manda el texto: si no, la coma de "5,5" desaparecía.
  const [draft, setDraft] = useState<string | null>(null);
  const set = (v: number) => onChange(Math.round(Math.min(max, Math.max(min, v)) * 100) / 100);
  return (
    <div className="ap-stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" aria-label={`− ${step}`} disabled={value <= min} onClick={() => set(value - step)}><i aria-hidden className="ri-subtract-line" /></button>
      <label>
        <input inputMode="decimal" aria-label={label} placeholder="0" value={draft ?? (value ? fmtDecimal(value, 2) : '')}
          onFocus={(e) => { const el = e.target; setDraft(value ? fmtDecimal(value, 2) : ''); requestAnimationFrame(() => el.select()); }} onBlur={() => setDraft(null)}
          onChange={(e) => { const raw = e.target.value.replace(/[^\d.,]/g, ''); setDraft(raw); onChange(Math.min(max, Number(raw.replace(',', '.')) || 0)); }} />
        {unit && <small>{unit}</small>}
      </label>
      <button type="button" aria-label={`+ ${step}`} disabled={value >= max} onClick={() => set(value + step)}><i aria-hidden className="ri-add-line" /></button>
    </div>
  );
}
