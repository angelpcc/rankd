import type { ReactNode } from 'react';
import './tiles.css';

/** Una puerta con foto (o con el muñeco): para lo que se viene a hacer. */
export function PhotoTile({ label, hint, image, art, onClick }: { label: string; hint?: string; image?: string; art?: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="ti-photo" onClick={onClick}>
      {image && <img src={`/images/${image}.webp`} alt="" loading="lazy" decoding="async" />}
      {art && <span className="ti-art" aria-hidden>{art}</span>}
      <span className="ti-text"><b>{label}</b>{hint && <small>{hint}</small>}</span>
    </button>
  );
}

/** Foto detrás de la primera tarjeta de una pantalla. Va la última dentro de
 *  un elemento con la clase `ti-on`: da ambiente sin quitar sitio a los datos. */
export function Backdrop({ image }: { image: string }) {
  return <span className="ti-back" aria-hidden><img src={`/images/${image}.webp`} alt="" decoding="async" /></span>;
}

/** Un acceso con icono. En cuadrícula de tres, para que quepan todos a la vez. */
export function IconTile({ icon, label, value, onClick }: { icon: string; label: string; value?: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="ti-icon" onClick={onClick}>
      <i aria-hidden className={icon} />
      <span>{label}</span>
      {value !== undefined && <small>{value}</small>}
    </button>
  );
}
