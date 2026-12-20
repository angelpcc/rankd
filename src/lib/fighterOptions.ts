import { useTranslation } from 'react-i18next';
import type { Fighter } from './supabase';

// Las opciones de un peleador, en un solo sitio: las usan su perfil, los
// buscadores y las ofertas. Los valores se guardan tal cual en la base.

export const DISCIPLINES = ['boxing', 'mma', 'kickboxing', 'muay_thai', 'wrestling', 'bjj', 'other'];
export const WEIGHTS = [
  'Minimosca', 'Mosca', 'Gallo', 'Pluma', 'Ligero', 'Superligero',
  'Welter', 'Superwelter', 'Medio', 'Supermedio', 'Semipesado', 'Crucero', 'Pesado',
];
export const LEVELS = ['amateur', 'semi_pro', 'professional'];

/** Victorias, derrotas y empates: 14-2-0. */
export const recordOf = (f: Pick<Fighter, 'wins' | 'losses' | 'draws'>) => `${f.wins || 0}-${f.losses || 0}-${f.draws || 0}`;

/** "Boxeo · Ligero · Profesional", con lo que haya. */
export function useTraits() {
  const { t } = useTranslation();
  return (x: { discipline?: string | null; weight_class?: string | null; experience_level?: string | null }) => [
    x.discipline && t(`disc_${x.discipline}`, { defaultValue: x.discipline }),
    x.weight_class,
    x.experience_level && t(`exp_${x.experience_level}`, { defaultValue: x.experience_level }),
  ].filter(Boolean).join(' · ');
}
