import type { ReactNode } from 'react';
interface Props { eyebrow: string; title: string; highlight?: string; description: string; image: string; children?: ReactNode; }
/** Shared editorial hierarchy for public directories; data and filters remain local. */
export default function DirectoryHeader({ eyebrow, title, highlight, description, image, children }: Props) {
  return <header className="rk-directory-header">
    <img src={image} alt="" className="rk-directory-image" />
    <div className="rk-directory-inner">
      <p className="rk-hero-eyebrow">{eyebrow}</p>
      <h1>{title}{highlight && <> <span>{highlight}</span></>}</h1>
      <p className="rk-directory-description">{description}</p>
      {children && <div className="rk-directory-meta">{children}</div>}
    </div>
  </header>;
}
