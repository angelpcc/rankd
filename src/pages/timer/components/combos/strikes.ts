import type { TFunction } from 'i18next';
import type { RinconCombo, RinconSport } from '../../lib/rincon';
import { notationTokens } from '../../lib/rincon';

// Los golpes de la cuadrícula. El número es el que se usa en cualquier gimnasio.
export const PUNCHES = ['1', '2', '3', '4', '5', '6'] as const;
export const DEFENSE = ['Slip', 'Slip Inside', 'Block'] as const;
export const LEGS = ['R', 'P', 'C'] as const;

const slug = (tok: string) => tok.trim().toLowerCase().replace(/\s+/g, '_');

/** La combinación que se está montando. Con `id`, se está cambiando una guardada. */
export interface Draft { id?: string; name: string; tokens: string[] }
export const EMPTY_DRAFT: Draft = { name: '', tokens: [] };

/** Lo que va dentro de la ficha: el número, la letra o una abreviatura. */
export const shortOf = (tok: string, t: TFunction): string => t(`ap_cb_s_${slug(tok)}`, { defaultValue: tok });

/** Tres claves de técnica. El gancho a la cabeza es el mismo gancho. */
export const tipsOf = (tok: string, t: TFunction): string[] => [1, 2, 3].map((n) => t(`ap_cb_t_${slug(tok) === '3h' ? '3' : slug(tok)}_${n}`));

/** "1-2-R" es de muay thai aunque se esté en boxeo: la rodilla manda. */
export const sportOf = (tokens: string[], now: RinconSport): RinconSport =>
  tokens.some((x) => (LEGS as readonly string[]).includes(x)) ? (now === 'boxeo' ? 'muaythai' : now) : now;

export const tokensOf = (c: Pick<RinconCombo, 'notation'>) => notationTokens(c.notation);
