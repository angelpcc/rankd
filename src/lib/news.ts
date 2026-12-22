/** Un titular de otro medio, tal como lo sirve /api/news. */
export interface News { title: string; link: string; image: string | null; pubDate: string; source: string; category: string; lang?: string }

const KEEP_MS = 10 * 60 * 1000;
let kept: { at: number; items: News[] } | null = null;

/** Los titulares. Se guardan diez minutos: el Perfil y Noticias piden lo mismo. */
export async function loadNews(): Promise<News[]> {
  if (kept && Date.now() - kept.at < KEEP_MS) return kept.items;
  const res = await fetch('/api/news');
  const items = ((await res.json()).items || []) as News[];
  if (!res.ok || items.length === 0) throw new Error('news');
  kept = { at: Date.now(), items };
  return items;
}
