import { useNavigate } from 'react-router-dom';
import { useSEO } from '@/hooks/useSEO';
import PublicPage, { BackLink } from '@/components/app/PublicPage';
import { Item, ScreenHead } from '@/components/app/ui';

export interface LegalSection { h: string; p?: string[]; ul?: string[]; }

interface Props {
  title: string;
  updatedLabel: string;
  sections: LegalSection[];
  footerNote: string;
  altHref: string;
  altLabel: string;
  seoDescription: string;
}

// Layout compartido de las páginas legales (términos / privacidad). El contenido
// llega ya en el idioma activo; aquí solo va el marco (barra, título, secciones).
export default function LegalPage({ title, updatedLabel, sections, footerNote, altHref, altLabel, seoDescription }: Props) {
  const navigate = useNavigate();

  useSEO({ title: `${title} | RANKD`, description: seoDescription });

  // Convierte correos y URLs sueltas en enlaces, sin HTML embebido.
  const render = (text: string) => {
    const parts = text.split(/(\S+@\S+\.\S+|https?:\/\/\S+)/g);
    return parts.map((part, i) => {
      if (/^\S+@\S+\.\S+$/.test(part)) return <a key={i} href={`mailto:${part}`}>{part}</a>;
      if (/^https?:\/\//.test(part)) return <a key={i} href={part} target="_blank" rel="noreferrer">{part}</a>;
      return part;
    });
  };

  return (
    <PublicPage>
      <BackLink to="/beta" />
      <ScreenHead title={title} sub={updatedLabel} />
      <div className="lg">
        {sections.map((s, i) => (
          <section key={i}>
            <h2>{s.h}</h2>
            {s.p?.map((para, j) => <p key={j}>{render(para)}</p>)}
            {s.ul && <ul>{s.ul.map((li, j) => <li key={j}>{render(li)}</li>)}</ul>}
          </section>
        ))}
        <p><small>{footerNote}</small></p>
      </div>
      <div className="ap-list mt-5"><Item icon="ri-file-text-line" label={altLabel} onClick={() => navigate(altHref)} /></div>
    </PublicPage>
  );
}
