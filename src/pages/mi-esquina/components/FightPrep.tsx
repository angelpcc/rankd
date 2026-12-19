import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';

interface Props {
  profile: Profile;
}

interface FightEvent {
  id: string;
  event_date: string;
  title: string;
  kind: string;
}

/**
 * Fases de preparación por días restantes: base larga, trabajo específico,
 * afinado, ajuste de peso y semana de pelea. Orientativas, no dogma.
 */
const PHASES = [
  { min: 43, nameKey: 'mc_fp_phase_base', descKey: 'mc_fp_phase_base_desc' },
  { min: 22, nameKey: 'mc_fp_phase_build', descKey: 'mc_fp_phase_build_desc' },
  { min: 15, nameKey: 'mc_fp_phase_peak', descKey: 'mc_fp_phase_peak_desc' },
  { min: 8, nameKey: 'mc_fp_phase_cut', descKey: 'mc_fp_phase_cut_desc' },
  { min: 0, nameKey: 'mc_fp_phase_fight_week', descKey: 'mc_fp_phase_fight_week_desc' },
];

function phaseFor(days: number) {
  return PHASES.find((p) => days >= p.min) || PHASES[PHASES.length - 1];
}

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Cuenta atrás al próximo combate. Al tocarla, qué toca en esta fase. */
export default function FightPrep({ profile }: Props) {
  const { t, i18n } = useTranslation();
  const [fight, setFight] = useState<FightEvent | null>(null);
  const [weighIn, setWeighIn] = useState<FightEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [open, setOpen] = useState(false);

  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('planned_events')
      .select('id, event_date, title, kind')
      .eq('fighter_profile_id', profile.id)
      .in('kind', ['fight', 'weigh_in'])
      .gte('event_date', todayISO())
      .order('event_date', { ascending: true });
    if (isMissingTable(error)) { setUnavailable(true); setLoading(false); return; }
    const rows = (data || []) as FightEvent[];
    setFight(rows.find((r) => r.kind === 'fight') || null);
    setWeighIn(rows.find((r) => r.kind === 'weigh_in') || null);
    setLoading(false);
  }, [profile.id]);

  useEffect(() => { load(); }, [load]);

  if (loading || unavailable) return null;

  // ── Sin combate marcado: no aporta valor, no se muestra nada (el espacio
  //    lo ganan las demás cards del resumen). ──
  if (!fight) return null;

  const days = Math.round((new Date(fight.event_date + 'T12:00:00').getTime() - new Date().setHours(12, 0, 0, 0)) / 86400000); // mediodía contra mediodía: con la medianoche sobraba medio día y el redondeo sumaba uno
  const phase = phaseFor(days);
  const fecha = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <>
      <button type="button" className="camp" aria-expanded={open} onClick={() => setOpen(!open)}>
        <strong>{Math.max(0, days)}<small>{days === 1 ? t('ap_day') : t('ap_days')}</small></strong>
        <span>
          <b>{fight.title}</b>
          {fecha(fight.event_date)}
          {weighIn && <> · {t('mc_fp_weigh_in')} {fecha(weighIn.event_date)}</>}
          <br />{t('ap_fight_phase')}: {t(phase.nameKey)}
        </span>
        <i aria-hidden className={open ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'} style={{ fontSize: 20, color: 'var(--muted)' }} />
      </button>
      {open && <p className="ap-sub" style={{ padding: '0 4px' }}>{t(phase.descKey)}</p>}
    </>
  );
}
