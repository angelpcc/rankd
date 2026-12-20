import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Profile } from '@/lib/supabase';
import { BlockHead, Item } from '@/components/app/ui';
import { activityKindCfg, type ActivityPayload } from '../lib/dayPlan';
import { loadTodayTraining, type PlannedEntry, type TodayTraining } from '../lib/todayTraining';
import { puedeMontarGuion } from './useActivityLauncher';

interface Props {
  profile: Profile;
  /** Abre lo que RESUELVE ese bloque: el cronómetro o el registro, según lo que sea. */
  onRun: (entry: PlannedEntry) => void;
  /** Registrar algo que no estaba previsto. */
  onNew: () => void;
  /** id del bloque que se está abriendo, para bloquear el botón mientras. */
  abriendo?: string | null;
  /** Sube al guardar o borrar: obliga a releer. */
  refreshKey?: number;
}

const guided = (x: PlannedEntry) => {
  const p = x.payload as ActivityPayload;
  return !!p.protocol_id || !!p.boxing_id || puedeMontarGuion(x.source, p);
};

/**
 * La acción de la pantalla. Si hoy toca algo, es eso; si no, registrar.
 * La regla de qué toca es la misma que en Hoy y en Fuerza (lib/todayTraining).
 */
export default function ActivityTodayCard({ profile, onRun, onNew, abriendo, refreshKey = 0 }: Props) {
  const { t } = useTranslation();
  const [today, setToday] = useState<TodayTraining | null>(null);

  useEffect(() => {
    let alive = true;
    loadTodayTraining(profile.id, ['activity']).then((r) => { if (alive) setToday(r); });
    return () => { alive = false; };
  }, [profile.id, refreshKey]);

  const name = (x: PlannedEntry) => { const p = x.payload as ActivityPayload; return p.protocol_name || t(activityKindCfg(p.kind).labelKey); };
  const about = (x: PlannedEntry) => {
    const p = x.payload as ActivityPayload;
    return [p.duration_min && `${p.duration_min} min`, p.distance_km && `${p.distance_km} km`, p.meters && `${p.meters} m`, p.rounds && t('mc_hoy_act_rounds', { n: p.rounds }), p.note].filter(Boolean).join(' · ');
  };
  const rows = (xs: PlannedEntry[]) => (
    <div className="ap-list">
      {xs.map((x) => <Item key={x.id} icon={activityKindCfg((x.payload as ActivityPayload).kind).icon} label={name(x)} hint={about(x) || undefined} disabled={abriendo === x.id} onClick={() => onRun(x)} />)}
    </div>
  );

  const [first, ...rest] = today?.pendingActivity ?? [];
  const optional = (today?.optional ?? []).filter((x) => x.kind === 'activity');

  return (
    <>
      {first ? (
        <>
          <div className="ap-note mb-3"><i aria-hidden className="ri-calendar-event-line" style={{ color: 'var(--text)' }} /><span>{t('ap_str_due')} <strong style={{ color: 'var(--text)' }}>{name(first)}</strong>{about(first) && ` · ${about(first)}`}</span></div>
          <button type="button" className="rk-cta w-full" disabled={abriendo === first.id} onClick={() => onRun(first)}>{t(guided(first) ? 'ap_ag_start' : 'ap_str_do_plan')}</button>
          <button type="button" className="rk-nav-btn w-full mt-2" onClick={onNew}>{t('ap_ac_other')}</button>
          {rest.length > 0 && <div className="mt-4">{rows(rest)}</div>}
        </>
      ) : <button type="button" className="rk-cta w-full" onClick={onNew}>{t('mc_av_new')}</button>}
      {optional.length > 0 && <><BlockHead title={t('mc_hoy_opt_label')} />{rows(optional)}</>}
    </>
  );
}
