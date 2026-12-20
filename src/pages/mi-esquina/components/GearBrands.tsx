import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import { Item } from '@/components/app/ui';

interface Props {
  profile: Profile;
  /** Al aficionado se le enseñan antes las más accesibles. */
  mode?: 'pro' | 'hobby';
}

type Level = 'beginner' | 'intermediate' | 'advanced';
type Price = 'low' | 'mid' | 'high' | 'premium';

interface Brand {
  slug: string;
  /** Nombre propio: NO se traduce a propósito */
  name: string;
  origin: string;
  level: Level;
  disciplines: string[];
  price: Price;
  /** Durabilidad orientativa 1-5 según uso habitual en el sector */
  durability: number;
}

/**
 * Guía orientativa de marcas reales de deportes de contacto.
 * El criterio sale del uso habitual en gimnasios, no de acuerdos comerciales:
 * RANKD no cobra de ninguna de estas marcas (ver aviso al pie del componente).
 */
const BRANDS: Brand[] = [
  { slug: 'everlast', name: 'Everlast', origin: 'USA', level: 'beginner', disciplines: ['boxing', 'mma'], price: 'low', durability: 2 },
  { slug: 'rdx', name: 'RDX', origin: 'UK', level: 'beginner', disciplines: ['boxing', 'mma', 'kickboxing', 'muay_thai'], price: 'low', durability: 3 },
  { slug: 'venum', name: 'Venum', origin: 'FR', level: 'intermediate', disciplines: ['mma', 'muay_thai', 'boxing', 'kickboxing'], price: 'mid', durability: 4 },
  { slug: 'booster', name: 'Booster', origin: 'NL', level: 'intermediate', disciplines: ['muay_thai', 'kickboxing'], price: 'mid', durability: 4 },
  { slug: 'leone', name: 'Leone 1947', origin: 'IT', level: 'intermediate', disciplines: ['boxing', 'kickboxing', 'mma'], price: 'mid', durability: 4 },
  { slug: 'fairtex', name: 'Fairtex', origin: 'TH', level: 'advanced', disciplines: ['muay_thai', 'mma', 'kickboxing'], price: 'high', durability: 5 },
  { slug: 'twins', name: 'Twins Special', origin: 'TH', level: 'advanced', disciplines: ['muay_thai', 'kickboxing'], price: 'high', durability: 5 },
  { slug: 'yokkao', name: 'Yokkao', origin: 'TH', level: 'advanced', disciplines: ['muay_thai', 'kickboxing'], price: 'high', durability: 4 },
  { slug: 'hayabusa', name: 'Hayabusa', origin: 'CA', level: 'advanced', disciplines: ['mma', 'boxing', 'kickboxing'], price: 'high', durability: 5 },
  { slug: 'reyes', name: 'Cleto Reyes', origin: 'MX', level: 'advanced', disciplines: ['boxing'], price: 'premium', durability: 5 },
  { slug: 'winning', name: 'Winning', origin: 'JP', level: 'advanced', disciplines: ['boxing'], price: 'premium', durability: 5 },
  { slug: 'rival', name: 'Rival', origin: 'CA', level: 'advanced', disciplines: ['boxing'], price: 'high', durability: 4 },
];

const LEVEL: Record<Level, string> = { beginner: 'mc_gear_level_beginner', intermediate: 'mc_gear_level_intermediate', advanced: 'mc_gear_level_advanced' };
const PRICE: Record<Price, string> = { low: '€', mid: '€€', high: '€€€', premium: '€€€€' };
const ORDER: Record<Level, number> = { beginner: 0, intermediate: 1, advanced: 2 };
const DISCIPLINES = [
  { value: 'boxing', key: 'disc_boxing' }, { value: 'mma', key: 'disc_mma' },
  { value: 'muay_thai', key: 'disc_muay_thai' }, { value: 'kickboxing', key: 'disc_kickboxing' },
];

/** Marcas de referencia para tu deporte. Se toca una y se ve en qué destaca. */
export default function GearBrands({ profile, mode = 'pro' }: Props) {
  const { t } = useTranslation();
  const [sport, setSport] = useState('all');
  const [open, setOpen] = useState<Brand | null>(null);

  // Se abre por tu deporte, que es lo que te importa.
  useEffect(() => {
    let alive = true;
    supabase.from('fighters').select('discipline').eq('profile_id', profile.id).maybeSingle().then(({ data }) => {
      if (alive && DISCIPLINES.some((x) => x.value === data?.discipline)) setSport(data!.discipline);
    });
    return () => { alive = false; };
  }, [profile.id]);

  const list = useMemo(() => BRANDS.filter((b) => sport === 'all' || b.disciplines.includes(sport))
    .sort((a, b) => (mode === 'hobby' ? 1 : -1) * (ORDER[a.level] - ORDER[b.level])), [sport, mode]);
  const sports = (b: Brand) => DISCIPLINES.filter((x) => b.disciplines.includes(x.value)).map((x) => t(x.key)).join(', ');

  return (
    <>
      <div className="ap-chips ap-chips--row">
        {[{ value: 'all', key: 'mc_gear_all' }, ...DISCIPLINES].map((d) => <button key={d.value} type="button" aria-pressed={sport === d.value} onClick={() => setSport(d.value)}>{t(d.key)}</button>)}
      </div>
      <div className="ap-list">
        {list.map((b) => <Item key={b.slug} icon="ri-price-tag-3-line" label={b.name} hint={t(LEVEL[b.level])} value={PRICE[b.price]} onClick={() => setOpen(b)} />)}
      </div>
      <p className="ap-sub mt-4">{t('ap_br_note')}</p>

      <BottomSheet open={!!open} onClose={() => setOpen(null)} title={open?.name}>
        {open && (
          <div className="space-y-4">
            <p className="ap-sub">{sports(open)}</p>
            <div className="ap-figs ap-figs--raised">
              <p className="ap-fig"><strong>{PRICE[open.price]}</strong><span>{t('mc_gear_price')}</span></p>
              <p className="ap-fig"><strong>{open.durability}<small>/5</small></strong><span>{t('mc_gear_durability')}</span></p>
            </div>
            <div><p className="ap-legend">{t('mc_gear_best_for')}</p><p className="ap-read">{t(`mc_br_${open.slug}_for`)}</p></div>
            <div><p className="ap-legend">{t('mc_gear_watch')}</p><p className="ap-read">{t(`mc_br_${open.slug}_watch`)}</p></div>
          </div>
        )}
      </BottomSheet>
    </>
  );
}
