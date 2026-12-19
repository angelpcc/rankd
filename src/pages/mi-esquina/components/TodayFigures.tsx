import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { fmtDecimal } from '@/lib/formatNumber';
import { Item } from '@/components/app/ui';
import { activityKindCfg, KIND_META, strengthTitle, type ActivityPayload, type StrengthPayload } from '../lib/dayPlan';
import { cargarObjetivoDiario } from '../lib/objetivoDiario';
import { localISO } from '../lib/trainingSummary';

interface Props {
  profile: Profile;
  /** Entrenos de esta semana. */
  week: number;
  /** Sube cuando se registra algo: se vuelve a leer. */
  refreshKey: number;
  onWeight: () => void;
  onFood: () => void;
  onAgenda: () => void;
}

interface Data {
  weight: number | null;
  target: number | null;
  kcal: number;
  goalKcal: number | null;
  next: { date: string; icon: string; title: string } | null;
}

/** Las tres cifras de Hoy (peso, comida y semana) y el próximo entreno. */
export default function TodayFigures({ profile, week, refreshKey, onWeight, onFood, onAgenda }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [d, setD] = useState<Data | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const today = localISO(new Date());
      const [w, goal, meals, plan, objetivo] = await Promise.all([
        supabase.from('weight_entries').select('weight_kg')
          .eq('fighter_profile_id', profile.id).order('entry_date', { ascending: false }).limit(1),
        supabase.from('nutrition_goals').select('target_weight_kg').eq('fighter_profile_id', profile.id).maybeSingle(),
        supabase.from('meal_entries').select('calories').eq('fighter_profile_id', profile.id).eq('entry_date', today),
        // Lo de hoy ya está en la tarjeta de arriba: aquí, lo que viene después.
        supabase.from('day_plan_items').select('plan_date, kind, payload, completed, source')
          .eq('fighter_profile_id', profile.id).gt('plan_date', today).in('kind', ['strength', 'activity'])
          .order('plan_date', { ascending: true }).limit(30),
        cargarObjetivoDiario(profile.id).catch(() => null),
      ]);
      if (!alive) return;

      type Row = { plan_date: string; kind: string; payload: Record<string, unknown> | null; completed: boolean; source: string | null };
      const first = ((plan.data || []) as Row[])
        .find((r) => r.source !== 'logged' && !r.completed && !(r.payload as { optional?: boolean } | null)?.optional);
      let next: Data['next'] = null;
      if (first?.kind === 'strength') {
        next = { date: first.plan_date, icon: KIND_META.strength.icon, title: strengthTitle((first.payload || {}) as unknown as StrengthPayload, t) };
      } else if (first) {
        const p = (first.payload || {}) as unknown as ActivityPayload;
        const cfg = activityKindCfg(p.kind);
        next = { date: first.plan_date, icon: cfg.icon, title: p.protocol_name || t(cfg.labelKey) };
      }
      const kg = w.data?.[0]?.weight_kg;
      const target = (goal.data as { target_weight_kg?: number | null } | null)?.target_weight_kg;
      setD({
        weight: kg != null ? Number(kg) : null,
        target: target != null ? Number(target) : null,
        kcal: Math.round(((meals.data || []) as { calories: number | null }[]).reduce((a, m) => a + (Number(m.calories) || 0), 0)),
        goalKcal: objetivo?.kcal ?? null,
        next,
      });
    })();
    return () => { alive = false; };
  }, [profile.id, t, refreshKey]);

  const left = d?.weight != null && d.target != null ? Math.abs(d.weight - d.target) : null;
  const when = (iso: string) => {
    const days = Math.round((new Date(iso + 'T12:00:00').getTime() - new Date().setHours(12, 0, 0, 0)) / 86400000);
    if (days === 1) return t('mc_metric_next_tomorrow');
    const s = new Date(iso + 'T12:00:00').toLocaleDateString(locale, days < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'short' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  return (
    <>
      <div className="ap-figs">
        <button type="button" className="ap-fig" onClick={onWeight}>
          <strong>{d?.weight != null ? <>{fmtDecimal(d.weight)}<small>kg</small></> : '–'}</strong>
          <span>{left == null ? t('ap_fig_weight') : left < 0.05 ? t('ap_fig_weight_done') : t('ap_fig_weight_left', { n: fmtDecimal(left) })}</span>
        </button>
        <button type="button" className="ap-fig" onClick={onFood}>
          <strong>{d ? d.kcal.toLocaleString(locale) : '–'}</strong>
          <span>{d?.goalKcal ? t('ap_fig_kcal_of', { n: d.goalKcal.toLocaleString(locale) }) : t('ap_fig_kcal')}</span>
        </button>
        <button type="button" className="ap-fig" onClick={onAgenda}>
          <strong>{week}</strong>
          <span>{t('ap_fig_week', { count: week })}</span>
        </button>
      </div>
      {d?.next && (
        <div className="ap-list">
          <Item icon={d.next.icon} label={d.next.title} hint={t('mc_metric_next')} value={when(d.next.date)} onClick={onAgenda} />
        </div>
      )}
    </>
  );
}
