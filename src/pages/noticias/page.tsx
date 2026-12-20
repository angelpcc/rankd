import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSEO } from '@/hooks/useSEO';
import PublicPage from '@/components/app/PublicPage';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, ScreenHead } from '@/components/app/ui';

interface News { title: string; link: string; image: string | null; pubDate: string; source: string; category: string; lang?: string }
type Filter = 'all' | 'es' | 'Boxeo' | 'MMA';
const PAGE = 12;

/** La foto la sirve cada periódico: si la borra, la fila se queda sin hueco. */
function Photo({ src }: { src: string | null }) {
  const [ok, setOk] = useState(true);
  return src && ok ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setOk(false)} /> : null;
}

/** Titulares de otros medios: la primera en grande y el resto en lista. */
export default function NewsPage() {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState<News[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [max, setMax] = useState(PAGE);
  useSEO({ title: `${t('nav_news')} | RANKD`, description: t('ap_nw_seo') });

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch('/api/news');
      const list = ((await res.json()).items || []) as News[];
      if (!res.ok || list.length === 0) throw new Error('news');
      setItems(list);
    } catch { setFailed(true); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const ago = (d: string) => {
    const min = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
    if (Number.isNaN(min)) return '';
    if (min < 60) return t('news_ago_min', { n: Math.max(1, min) });
    if (min < 1440) return t('news_ago_hour', { n: Math.floor(min / 60) });
    if (min < 10080) return t('news_ago_day', { n: Math.floor(min / 1440) });
    return new Date(d).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'short' });
  };
  const is = (n: News, f: Filter) => f === 'all' || (f === 'es' ? n.lang === 'es' : n.category === f);
  const filters = ([['all', t('ap_all')], ['es', t('news_f_spanish')], ['Boxeo', t('disc_boxing')], ['MMA', 'MMA']] as const).filter(([f]) => items?.some((n) => is(n, f)));
  const shown = (items || []).filter((n) => is(n, filter));

  return (
    <PublicPage>
      <ScreenHead title={t('nav_news')} sub={t('ap_nw_sub')} />
      {failed ? <Empty icon="ri-newspaper-line" title={t('ap_nw_fail')} text={t('ap_nw_fail_text')} action={t('mc_state_retry')} onAction={load} /> : !items ? <ShellLoading /> : (
        <>
          {filters.length > 2 && <div className="ap-chips ap-chips--row ap-chips--page mb-4">{filters.map(([f, l]) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => { setFilter(f); setMax(PAGE); }}>{l}</button>)}</div>}
          <div className="nw">
            {shown.slice(0, max).map((n, i) => (
              <a key={n.link} href={n.link} target="_blank" rel="noopener noreferrer" data-first={(i === 0 && !!n.image) || undefined}>
                <span><b>{n.title}</b><small>{[n.source, ago(n.pubDate)].filter(Boolean).join(' · ')}</small></span>
                <Photo src={n.image} />
              </a>
            ))}
          </div>
          {shown.length > max && <button type="button" className="rk-nav-btn w-full mt-3" onClick={() => setMax(max + PAGE)}>{t('ap_see_more')}</button>}
        </>
      )}
    </PublicPage>
  );
}
