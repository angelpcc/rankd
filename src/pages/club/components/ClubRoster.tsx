import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type GymRosterEntry } from '@/lib/supabase';
import { isMissingTable, writeDroppingMissingColumns } from '@/lib/dbState';
import { initialsOf } from '@/lib/initials';
import BottomSheet from '@/components/base/BottomSheet';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, Field, Tabs } from '@/components/app/ui';
import { CLUB_TYPES, isoOf, typeOf } from '../lib';

interface Props {
  orgId: string;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Entrenador por su cuenta: son sus alumnos, no los boxeadores de un club. */
  freelance?: boolean;
}

interface Activity { last_session: string | null; sessions_week: number; minutes_week: number; }

interface SearchResult { id: string; full_name: string | null; avatar_url: string | null; }

// Mismo vocabulario que fighter_physical.level: un solo lenguaje para el nivel.
const LEVELS = ['principiante', 'amateur', 'competidor', 'profesional'] as const;

/** Edad a partir de la fecha de nacimiento, para pintarla en la ficha. */
function ageFrom(birth?: string | null): number | null {
  if (!birth) return null;
  const b = new Date(birth + 'T12:00:00');
  if (Number.isNaN(b.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age >= 0 && age < 120 ? age : null;
}

export default function ClubRoster({ orgId, showToast, freelance = false }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';

  const [roster, setRoster] = useState<GymRosterEntry[]>([]);
  const [activity, setActivity] = useState<Record<string, Activity>>({});
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [adding, setAdding] = useState(false);
  const [assignFor, setAssignFor] = useState<GymRosterEntry | null>(null);
  const [openRow, setOpenRow] = useState<GymRosterEntry | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('gym_roster').select('*')
      .eq('org_profile_id', orgId).eq('status', 'active').order('created_at', { ascending: true });
    if (isMissingTable(error)) { setUnavailable(true); setLoading(false); return; }
    setRoster((data || []) as GymRosterEntry[]);
    // Resumen de actividad SOLO de quien lo comparte (lo filtra el RPC).
    const { data: act } = await supabase.rpc('rk_roster_activity', { p_org: orgId });
    const map: Record<string, Activity> = {};
    (act as { fighter_profile_id: string; last_session: string | null; sessions_week: number; minutes_week: number }[] | null)?.forEach((r) => {
      map[r.fighter_profile_id] = { last_session: r.last_session, sessions_week: r.sessions_week, minutes_week: r.minutes_week };
    });
    setActivity(map);
    setLoading(false);
  }, [orgId]);

  useEffect(() => { load(); }, [load]);

  const removeBoxer = async (r: GymRosterEntry) => {
    setRoster((list) => list.filter((x) => x.id !== r.id));
    const { error } = await supabase.from('gym_roster').update({ status: 'left' }).eq('id', r.id);
    if (error) { showToast(t('error_save'), 'error'); load(); } else showToast(t('cl_roster_removed'));
  };

  if (loading) return <ShellLoading />;
  if (unavailable) return <Empty icon="ri-group-line" title={t('cl_plan_unavailable_title')} text={t('cl_plan_unavailable_desc')} />;

  const addLabel = t(freelance ? 'cl_roster_add_own' : 'cl_roster_add');
  // Lo que importa de cada uno, en una línea: cuánto ha entrenado si lo
  // comparte; si no, por qué no se ve.
  const status = (r: GymRosterEntry) => {
    if (!r.fighter_profile_id) return t('cl_roster_offline');
    const act = activity[r.fighter_profile_id];
    if (!act) return t('cl_roster_consent_pending');
    const last = act.last_session ? new Date(`${act.last_session}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) : t('cl_roster_never');
    return `${t('cl_sum_sessions_week', { count: act.sessions_week })}: ${act.sessions_week} · ${t('cl_roster_last')}: ${last}`;
  };
  const facts = (r: GymRosterEntry) => [
    r.level && t(`cl_roster_level_${r.level}`),
    r.weight_kg != null && `${r.weight_kg} kg`,
    ageFrom(r.birth_date) !== null && t('cl_roster_years', { n: ageFrom(r.birth_date) }),
  ].filter(Boolean).join(' · ');

  return (
    <>
      {roster.length === 0 ? (
        <Empty icon="ri-group-line" title={t(freelance ? 'cl_roster_empty_title_own' : 'cl_roster_empty_title')} text={t(freelance ? 'cl_roster_empty_desc_own' : 'cl_roster_empty_desc')} />
      ) : (
        <div className="ap-list">
          {roster.map((r) => (
            <button key={r.id} type="button" className="ap-item" onClick={() => setOpenRow(r)}>
              <span className="ap-face" aria-hidden>{initialsOf(r.display_name, 'R')}</span>
              <span className="ap-item-text"><span className="truncate">{r.display_name}</span><small>{status(r)}</small></span>
              <i aria-hidden className="ri-arrow-right-s-line" />
            </button>
          ))}
        </div>
      )}
      <button type="button" className="rk-cta w-full mt-4" onClick={() => setAdding(true)}>{addLabel}</button>

      <BottomSheet open={!!openRow} onClose={() => setOpenRow(null)} title={openRow?.display_name}>
        {openRow && (
          <>
            <p className="ap-sub">{[facts(openRow), openRow.note].filter(Boolean).join(' · ') || t(openRow.fighter_profile_id ? 'cl_roster_rankd' : 'cl_roster_offline')}</p>
            <p className="ap-sub">{status(openRow)}</p>
            <div className="ap-list ap-list--raised mt-4">
              {openRow.fighter_profile_id && (
                <button type="button" className="ap-item" onClick={() => { setAssignFor(openRow); setOpenRow(null); }}>
                  <i aria-hidden className="ri-calendar-line" /><span className="ap-item-text"><span>{t('cl_roster_assign')}</span></span><i aria-hidden className="ri-arrow-right-s-line" />
                </button>
              )}
              {openRow.phone && (
                <a className="ap-item" href={`tel:${openRow.phone}`}>
                  <i aria-hidden className="ri-phone-line" /><span className="ap-item-text"><span>{t('ap_call')}</span></span><span className="ap-item-value">{openRow.phone}</span>
                </a>
              )}
              <button type="button" className="ap-item" onClick={() => { if (window.confirm(t('ap_remove_ask', { who: openRow.display_name }))) { void removeBoxer(openRow); setOpenRow(null); } }}>
                <i aria-hidden className="ri-user-unfollow-line" /><span className="ap-item-text"><span>{t('cl_roster_remove')}</span></span>
              </button>
            </div>
          </>
        )}
      </BottomSheet>

      {adding && <AddSheet orgId={orgId} title={addLabel} onClose={() => setAdding(false)} onError={() => showToast(t('error_save'), 'error')}
        onAdded={() => { setAdding(false); void load(); showToast(t('cl_roster_added')); }} />}
      {assignFor && assignFor.fighter_profile_id && (
        <AssignSheet orgId={orgId} fighterId={assignFor.fighter_profile_id} name={assignFor.display_name}
          onClose={() => setAssignFor(null)} onError={() => showToast(t('error_save'), 'error')}
          onSent={(n) => { setAssignFor(null); showToast(t('cl_assign_sent', { n })); }} />
      )}
    </>
  );
}

function AddSheet({ orgId, title, onClose, onAdded, onError }: {
  orgId: string; title: string; onClose: () => void; onAdded: () => void; onError: () => void;
}) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'search' | 'manual'>('search');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [manualName, setManualName] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  // Ficha básica (migración 0051). Plegada: dar de alta a alguien sigue siendo
  // escribir un nombre y pulsar.
  const [phone, setPhone] = useState('');
  const [birth, setBirth] = useState('');
  const [weight, setWeight] = useState('');
  const [level, setLevel] = useState('');

  useEffect(() => {
    if (tab !== 'search') return;
    const q = query.trim();
    if (q.length < 2) { setResults([]); return; }
    let alive = true;
    setSearching(true);
    const id = setTimeout(async () => {
      const { data } = await supabase.from('profiles').select('id, full_name, avatar_url')
        .eq('user_type', 'fighter').ilike('full_name', `%${q}%`).limit(8);
      if (alive) { setResults((data || []) as SearchResult[]); setSearching(false); }
    }, 300);
    return () => { alive = false; clearTimeout(id); };
  }, [query, tab]);

  // Los campos de la ficha viven en la 0051. Si no está aplicada, se guardan
  // los de siempre en vez de perder el alta entera: writeDroppingMissingColumns
  // quita SOLO la columna que falta, una a una.
  const basics = () => ({
    phone: phone.trim() || null,
    birth_date: birth || null,
    weight_kg: weight ? Number(weight.replace(',', '.')) : null,
    level: level || null,
  });

  const insertRow = async (row: Record<string, unknown>) => {
    const { result } = await writeDroppingMissingColumns(
      [row],
      (rows) => supabase.from('gym_roster').insert(rows),
      ['org_profile_id', 'display_name', 'status'],
    );
    return result.error;
  };

  const addLinked = async (r: SearchResult) => {
    setSaving(true);
    const error = await insertRow({
      org_profile_id: orgId, fighter_profile_id: r.id,
      display_name: r.full_name || t('cl_roster_rankd'), note: note.trim() || null, status: 'active',
      ...basics(),
    });
    setSaving(false);
    if (error) { onError(); return; }
    onAdded();
  };

  const addManual = async () => {
    if (!manualName.trim()) return;
    setSaving(true);
    const error = await insertRow({
      org_profile_id: orgId, fighter_profile_id: null,
      display_name: manualName.trim(), note: note.trim() || null, status: 'active',
      ...basics(),
    });
    setSaving(false);
    if (error) { onError(); return; }
    onAdded();
  };

  return (
    <BottomSheet open onClose={onClose} title={title}
      footer={tab === 'manual' ? <button type="button" className="rk-cta w-full" onClick={addManual} disabled={saving || !manualName.trim()}>{saving ? t('dash_saving') : t('mc_save')}</button> : undefined}>
      <Tabs items={[{ id: 'search', label: t('cl_roster_tab_search') }, { id: 'manual', label: t('cl_roster_tab_manual') }]} value={tab} onChange={(v) => setTab(v as 'search' | 'manual')} />
      <div className="space-y-5">
        {tab === 'search' ? (
          <div>
            <input className="ap-input" autoFocus type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('cl_roster_search_ph')} aria-label={t('cl_roster_search_ph')} />
            {query.trim().length < 2 && <p className="ap-sub">{t('cl_roster_search_hint')}</p>}
            {!searching && query.trim().length >= 2 && results.length === 0 && <p className="ap-sub">{t('cl_roster_no_results')}</p>}
            {results.length > 0 && (
              <div className="ap-list ap-list--raised mt-3">
                {results.map((r) => (
                  <button key={r.id} type="button" className="ap-item" onClick={() => addLinked(r)} disabled={saving}>
                    {r.avatar_url ? <img className="ap-face" src={r.avatar_url} alt="" /> : <span className="ap-face" aria-hidden>{initialsOf(r.full_name || '', 'R')}</span>}
                    <span className="ap-item-text"><span className="truncate">{r.full_name || '—'}</span></span>
                    <i aria-hidden className="ri-add-line" />
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <Field label={t('cl_roster_manual_ph')} hint={t('cl_roster_manual_hint')}><input className="ap-input" autoFocus value={manualName} onChange={(e) => setManualName(e.target.value)} /></Field>
        )}

        <details className="ap-fold">
          <summary>{t('ap_more_data')}</summary>
          <div className="space-y-5 pt-3">
            <Field label={t('cl_roster_note_ph')}><input className="ap-input" value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} /></Field>
            <Field label={t('cl_roster_phone_ph')}><input className="ap-input" type="tel" inputMode="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('cl_roster_birth')}><input className="ap-input" type="date" value={birth} onChange={(e) => setBirth(e.target.value)} style={{ colorScheme: 'dark' }} /></Field>
              <Field label={t('cl_roster_weight')}><input className="ap-input" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^\d.,]/g, ''))} /></Field>
            </div>
            <div className="ap-chips">
              {LEVELS.map((lv) => <button key={lv} type="button" aria-pressed={level === lv} onClick={() => setLevel(level === lv ? '' : lv)}>{t(`cl_roster_level_${lv}`)}</button>)}
            </div>
            <p className="ap-sub">{t('cl_roster_basics_hint')}</p>
          </div>
        </details>
      </div>
    </BottomSheet>
  );
}

function AssignSheet({ orgId, fighterId, name, onClose, onSent, onError }: {
  orgId: string; fighterId: string; name: string; onClose: () => void; onSent: (n: number) => void; onError: () => void;
}) {
  const { t } = useTranslation();
  const [date, setDate] = useState(() => isoOf(new Date()));
  const [type, setType] = useState('tecnica');
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('18:00');
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    setSending(true);
    const finalTitle = title.trim() || t(typeOf(type).key);
    const { data, error } = await supabase.rpc('rk_coach_assign_plan', {
      p_org: orgId, p_fighter_ids: [fighterId], p_event_date: date,
      p_session_type: type, p_title: finalTitle, p_time: time || null, p_notes: notes.trim() || null,
    });
    setSending(false);
    if (error) { onError(); return; }
    onSent((data as { count?: number } | null)?.count ?? 0);
  };

  return (
    <BottomSheet open onClose={onClose} title={t('cl_assign_title')}
      footer={<button type="button" className="rk-cta w-full" onClick={send} disabled={sending}>{sending ? t('cl_assign_sending') : t('cl_assign_send')}</button>}>
      <div className="space-y-6">
        <p className="ap-sub">{name} · {t('cl_assign_desc')}</p>
        <div>
          <p className="ap-legend">{t('ap_what')}</p>
          <div className="ap-chips">
            {CLUB_TYPES.map((s) => <button key={s.value} type="button" aria-pressed={type === s.value} onClick={() => setType(s.value)}><i aria-hidden className={s.icon} />{t(s.key)}</button>)}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('cl_assign_date')}><input className="ap-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ colorScheme: 'dark' }} /></Field>
          <Field label={t('cl_assign_time')}><input className="ap-input" type="time" value={time} onChange={(e) => setTime(e.target.value)} style={{ colorScheme: 'dark' }} /></Field>
        </div>
        <details className="ap-fold">
          <summary>{t('ap_more_options')}</summary>
          <div className="space-y-5 pt-3">
            <Field label={t('cl_assign_field_title')}><input className="ap-input" maxLength={80} value={title} placeholder={t(typeOf(type).key)} onChange={(e) => setTitle(e.target.value)} /></Field>
            <Field label={t('cl_assign_notes')}><textarea className="ap-input" rows={2} maxLength={280} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          </div>
        </details>
      </div>
    </BottomSheet>
  );
}
