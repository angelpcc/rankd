import { useTranslation } from 'react-i18next';
import type { Fighter, Opportunity, OpportunityType, Profile } from '@/lib/supabase';
import { calendarDaysUntil, isPastEvent } from '@/lib/opportunityDate';
import { useTraits } from '@/lib/fighterOptions';

export type Publisher = Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'user_type' | 'location'>;
export type Offer = Opportunity & { publisher?: Publisher | null };

export const OFFER_SELECT = '*, publisher:profiles(id, full_name, avatar_url, user_type, location)';

export const OFFER_ICON: Record<OpportunityType, string> = {
  combate: 'ri-boxing-line', sparring: 'ri-user-shared-line', campamento: 'ri-tent-line', entrenamiento: 'ri-run-line',
  contrato: 'ri-file-text-line', patrocinio: 'ri-hand-coin-line', scouting: 'ri-eye-line',
};
export const OFFER_TYPES = Object.keys(OFFER_ICON) as OpportunityType[];

/**
 * A quién va dirigida. Un patrocinio que publica una promotora o un gimnasio
 * busca marcas; si lo publica una marca, busca peleadores. El resto es siempre
 * para peleadores.
 */
export const isForBrands = (o: Offer) => o.type === 'patrocinio' && o.publisher?.user_type !== 'brand';

/** ¿Encaja con el peleador? Lo que la oferta no pide no descarta. */
export const fits = (o: Offer, f: Fighter | null) => !f || (['discipline', 'weight_class', 'experience_level'] as const)
  .every((k) => !o[k] || !f[k] || o[k] === f[k]);

/** Tipo y fecha de una oferta, escritos. */
export function useOfferText() {
  const { t, i18n } = useTranslation();
  const traits = useTraits();
  const when = (o: Opportunity) => {
    if (!o.event_date) return '';
    if (isPastEvent(o.event_date)) return t('op_expired');
    const n = calendarDaysUntil(o.event_date);
    if (n === 0) return t('op_date_today');
    if (n === 1) return t('op_date_tomorrow');
    const d = new Date(`${o.event_date}T12:00:00`);
    return d.toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
  };
  const typeOf = (o: Opportunity) => t(`opp_type_${o.type}`, { defaultValue: o.type });
  return { when, typeOf, traits, line: (o: Opportunity) => [typeOf(o), o.location, when(o)].filter(Boolean).join(' · ') };
}
