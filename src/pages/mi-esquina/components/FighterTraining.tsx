import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import { fmtDecimal } from '@/lib/formatNumber';
import { ShellLoading } from '@/components/app/AppShell';
import { TrendBars } from '@/components/app/charts';
import { Backdrop } from '@/components/app/Tiles';
import { BlockHead, Empty, Item } from '@/components/app/ui';
import BottomSheet from '@/components/base/BottomSheet';
import { activityKindCfg, paceLabel, todayISO, type ActivityPayload } from '../lib/dayPlan';
import { reconcileDayTicks } from '../lib/planTicks';
import { resumenDetalle } from '../lib/sportSpecs';
import { startOfWeekISO } from '../lib/strength';
import ActivityForm, { type ActSession, type ActivityStart } from './ActivityForm';
import ActivityTodayCard from './ActivityTodayCard';
import { useActivityLauncher } from './useActivityLauncher';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Viene de un día de la Agenda: abre el registro ya con esa fecha. */
  initialDate?: string;
  /** Viene a resolver algo previsto ("hoy toca correr"): el tipo ya está elegido. */
  initialKind?: string;
  /** Se llama DESPUÉS de cuadrar la Agenda con lo registrado: si no, "hoy toca" releería lo viejo. */
  onLogged?: () => void;
  /** Sube cuando algo cambia en otra pantalla. */
  refreshKey?: number;
}

const WEEKS = 8;
const FIRST = 5;
const PAGE = 20;

type Metric = 'distance_km' | 'meters' | 'rounds' | 'duration_min';
const metricOf = (kind: string): Metric => (['distance_km', 'meters', 'rounds'] as const).find((m) => (activityKindCfg(kind).fields as string[]).includes(m)) ?? 'duration_min';

/** Actividad: correr, saco, bici, comba… Registrar y ver cuánto llevas. */
export default function FighterTraining({ profile, showToast, initialDate, initialKind, onLogged, refreshKey = 0 }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<ActSession[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [form, setForm] = useState<ActivityStart | null>(initialDate || initialKind ? { date: initialDate, kind: initialKind } : null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [kind, setKind] = useState('all');
  const [limit, setLimit] = useState(FIRST);
  const [tick, setTick] = useState(0);

  const changed = () => { setTick((k) => k + 1); onLogged?.(); };
  // Quien decide qué abre un cardio previsto: el mismo que usa la Agenda.
  const launcher = useActivityLauncher({
    profile, showToast, onDone: changed,
    onGoBoxing: (id) => navigate(`/mi-esquina/timer?session=${encodeURIComponent(id)}`),
    onLogManual: (date, k) => setForm({ date, kind: k }),
  });

  useEffect(() => { if (initialDate || initialKind) setForm({ date: initialDate, kind: initialKind }); }, [initialDate, initialKind]);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('activity_sessions').select('*').eq('fighter_profile_id', profile.id)
      .order('session_date', { ascending: false }).order('created_at', { ascending: false }).limit(400);
    if (error && !isMissingTable(error)) { setState('error'); return; }
    setSessions((data || []) as ActSession[]);
    setState('ready');
  }, [profile.id]);
  // `tick` sube también cuando una sesión guiada se guarda sola.
  useEffect(() => { void load(); }, [load, tick]);

  const short = useCallback((iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' }), [locale]);
  const weeks = useMemo(() => {
    const ws = Array.from({ length: WEEKS }, (_, i) => ({ start: startOfWeekISO(-(WEEKS - 1 - i)), v: 0, n: 0 }));
    sessions.forEach((s) => { const w = ws.filter((x) => x.start <= s.session_date).pop(); if (w) { w.v += s.duration_min || 0; w.n += 1; } });
    return ws;
  }, [sessions]);

  if (state === 'loading') return <ShellLoading />;
  if (state === 'error') return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={() => { setState('loading'); void load(); }} />;

  const saved = (s: ActSession, days: string[]) => {
    setForm(null);
    setSessions((prev) => [s, ...prev.filter((x) => x.id !== s.id)].sort((a, b) => b.session_date.localeCompare(a.session_date) || (b.created_at || '').localeCompare(a.created_at || '')));
    void Promise.all(days.map((d) => reconcileDayTicks(profile.id, d))).then(changed);
  };
  const remove = async (s: ActSession) => {
    if (!window.confirm(t('mc_av_confirm_delete'))) return;
    const { error } = await supabase.from('activity_sessions').delete().eq('id', s.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setOpenId(null);
    setSessions((prev) => prev.filter((x) => x.id !== s.id));
    showToast(t('mc_av_deleted'));
    // Borrar también cambia lo que toca ese día.
    void reconcileDayTicks(profile.id, s.session_date).then(changed);
  };

  const facts = (s: ActSession) => [
    `${s.duration_min} min`, s.distance_km && `${fmtDecimal(Number(s.distance_km), 2)} km`, s.pace_sec_per_km && `${paceLabel(s.pace_sec_per_km)} /km`,
    s.meters && `${s.meters} m`, s.rounds && t('mc_av_rounds_short', { n: s.rounds }),
  ].filter(Boolean).join(' · ');
  const more = (s: ActSession) => [s.incline_percent ? t('mc_av_incline_chip', { n: s.incline_percent }) : '', s.avg_hr ? `${s.avg_hr} ppm` : '', ...resumenDetalle(s.detail, t)].filter(Boolean).join(' · ');

  const overlays = (
    <>
      {launcher.overlays}
      {form && <ActivityForm key={`${form.from?.id}${form.date}${form.kind}`} profileId={profile.id} start={form} sessions={sessions} showToast={showToast} onClose={() => setForm(null)} onSaved={saved} />}
    </>
  );
  const action = <ActivityTodayCard profile={profile} refreshKey={refreshKey + tick} abriendo={launcher.abriendo} onNew={() => setForm({})}
    onRun={(x) => launcher.abrir({ id: x.id, planDate: todayISO(), payload: x.payload as ActivityPayload, source: x.source })} />;

  if (sessions.length === 0) return <>{action}<div className="mt-4"><Empty icon="ri-run-line" image="actividad" title={t('ap_ac_empty')} text={t('mc_av_sub')} /></div>{overlays}</>;

  const week = weeks[WEEKS - 1];
  const kinds = [...new Set(sessions.map((s) => s.kind))];
  const ofKind = sessions.filter((s) => s.kind === kind);
  // Si casi nunca se apunta la distancia, se miran los minutos.
  const own = metricOf(kind);
  const metric: Metric = ofKind.filter((s) => Number(s[own]) > 0).length > 1 ? own : 'duration_min';
  const unit = kind === 'all' || metric === 'duration_min' ? 'min' : metric === 'distance_km' ? 'km' : metric === 'meters' ? 'm' : t('mc_av_unit_rounds');
  const value = (s: ActSession) => Number(s[metric]) || 0;
  const withData = ofKind.filter((s) => value(s) > 0);
  const bars = kind === 'all' ? weeks.map((w) => ({ label: short(w.start), v: w.v })) : withData.slice(0, 12).reverse().map((s) => ({ label: short(s.session_date), v: value(s) }));
  const paces = ofKind.map((s) => Number(s.pace_sec_per_km) || 0).filter(Boolean);
  const best = paces.length ? `${paceLabel(Math.min(...paces))} /km` : withData.length ? `${fmtDecimal(Math.max(...withData.map(value)))} ${unit}` : '';
  const opened = sessions.find((s) => s.id === openId);

  return (
    <>
      {action}

      <div className="ap-figs ti-on mt-4">
        <p className="ap-fig"><strong>{week.n}</strong><span>{t('ap_ac_week_n', { count: week.n })}</span></p>
        <p className="ap-fig"><strong>{week.v}</strong><span>{t('ap_ac_week_min')}</span></p>
        <Backdrop image="actividad" />
      </div>

      <BlockHead title={t('mc_av_history')} />
      <div className="ap-list">
        {sessions.slice(0, limit).map((s) => (
          <Item key={s.id} icon={activityKindCfg(s.kind).icon} label={t(activityKindCfg(s.kind).labelKey)} hint={facts(s)} value={short(s.session_date)} onClick={() => setOpenId(s.id)} />
        ))}
      </div>
      {sessions.length > limit && <button type="button" className="rk-nav-btn w-full mt-4" onClick={() => setLimit((n) => (n === FIRST ? PAGE : n + PAGE))}>{t('ap_more_items')}</button>}

      <BlockHead title={t('ap_ac_progress')} />
      <select className="ap-input" value={kind} aria-label={t('ap_ac_progress')} onChange={(e) => setKind(e.target.value)}>
        <option value="all">{t('ap_ac_all')}</option>
        {kinds.map((k) => <option key={k} value={k}>{t(activityKindCfg(k).labelKey)}</option>)}
      </select>
      <div className="ap-prog">
        {bars.filter((b) => b.v > 0).length > 0 ? (
          <>
            <small style={{ marginTop: 0 }}>{kind === 'all' ? t('mc_av_trend_title') : `${t(`mc_av_chart_${metric === 'distance_km' ? 'distance' : metric === 'duration_min' ? 'minutes' : metric}`)}${best ? ` · ${t('ap_ac_best', { what: best })}` : ''}`}</small>
            <TrendBars data={bars} unit={unit} />
          </>
        ) : <small style={{ marginTop: 0 }}>{t('ap_str_no_weeks', { n: WEEKS })}</small>}
      </div>

      {opened && (
        <BottomSheet open onClose={() => setOpenId(null)} title={t(activityKindCfg(opened.kind).labelKey)}
          footer={<button type="button" className="rk-cta w-full" onClick={() => { setOpenId(null); setForm({ from: opened }); }}>{t('ap_str_repeat')}</button>}>
          <p className="ap-sub mb-4 first-letter:uppercase">{new Date(`${opened.session_date}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <div className="ap-list ap-list--raised">
            <div className="st-done"><p>{facts(opened)}</p>{more(opened) && <span>{more(opened)}</span>}{opened.note && <small>{opened.note}</small>}</div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <button type="button" className="rk-nav-btn" onClick={() => { setOpenId(null); setForm({ from: opened, edit: true }); }}>{t('ap_pl_edit')}</button>
            <button type="button" className="rk-nav-btn" onClick={() => remove(opened)}>{t('ap_delete')}</button>
          </div>
        </BottomSheet>
      )}
      {overlays}
    </>
  );
}
