import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type EventBout, type OrgEvent, type Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import { WEIGHTS } from '@/lib/fighterOptions';
import BottomSheet from '@/components/base/BottomSheet';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, Face, Field, Item, ScreenHead, Stepper, SwitchRow } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';

interface Corner { id: string | null; name: string }

/** Los combates de una velada, en el orden en que se pelean. */
export default function BoutManager({ profile, event, onBack }: { profile: Profile; event: OrgEvent; onBack: () => void }) {
  const { t } = useTranslation();
  const [bouts, setBouts] = useState<EventBout[] | null>(null);
  const [state, setState] = useState<'ok' | 'error' | 'missing'>('ok');
  const [editing, setEditing] = useState<EventBout | 'new' | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('event_bouts').select('*').eq('event_id', event.id).order('bout_order', { ascending: true });
    if (error) { setState(isMissingTable(error) ? 'missing' : 'error'); return; }
    setState('ok');
    setBouts((data || []) as EventBout[]);
  }, [event.id]);
  useEffect(() => { void load(); }, [load]);

  const nameOf = (n: string | null) => n || t('evb_public_tbd');
  const move = async (b: EventBout, dir: -1 | 1) => {
    const list = [...bouts!], i = list.findIndex((x) => x.id === b.id), j = i + dir;
    [list[i], list[j]] = [list[j], list[i]];
    setBouts(list);
    setEditing(null);
    const done = await Promise.all(list.map((x, n) => (x.bout_order === n ? null : supabase.from('event_bouts').update({ bout_order: n }).eq('id', x.id))));
    if (done.some((r) => r?.error)) showToast(t('error_save'), 'error');
    void load();
  };
  const remove = async (b: EventBout) => {
    if (!window.confirm(t('ap_delete_ask', { what: `${nameOf(b.fighter_a_name)} – ${nameOf(b.fighter_b_name)}` }))) return;
    const { error } = await supabase.from('event_bouts').delete().eq('id', b.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setBouts((l) => l && l.filter((x) => x.id !== b.id));
    setEditing(null);
  };

  const at = editing && editing !== 'new' ? bouts!.findIndex((x) => x.id === editing.id) : -1;
  return (
    <>
      <ScreenHead title={t('evb_card')} sub={event.title} onBack={onBack} />
      {state === 'missing' ? <Empty icon="ri-boxing-line" title={t('mc_coming_soon_title')} text={t('mc_coming_soon_desc')} />
        : state === 'error' ? <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />
          : !bouts ? <ShellLoading /> : (
            <>
              <button type="button" className="rk-cta w-full mb-4" onClick={() => setEditing('new')}>{t('evb_add_bout')}</button>
              {bouts.length === 0 ? <Empty icon="ri-boxing-line" title={t('evb_empty_title')} text={t('ap_ev_card_empty')} /> : (
                <div className="ap-list">
                  {bouts.map((b, i) => (
                    <Item key={b.id} lead={<b className="ap-order">{i + 1}</b>} label={`${nameOf(b.fighter_a_name)} – ${nameOf(b.fighter_b_name)}`}
                      hint={[b.is_main && t('evb_main_event'), b.weight_class, b.rounds && t('evb_public_rounds', { n: b.rounds }), b.status === 'tentative' && t('evb_bout_tentative'),
                        b.result && (b.result === 'draw' ? t('evb_result_draw') : t('ap_ev_won', { who: nameOf(b.result === 'a' ? b.fighter_a_name : b.fighter_b_name) }))].filter(Boolean).join(' · ')}
                      onClick={() => setEditing(b)} />
                  ))}
                </div>
              )}
            </>
          )}
      {editing && (
        <BoutForm key={editing === 'new' ? 'new' : editing.id} profile={profile} eventId={event.id} bout={editing === 'new' ? null : editing} order={bouts!.length} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); showToast(t('evb_saved')); void load(); }}>
          {editing !== 'new' && (
            <div className="grid grid-cols-3 gap-2">
              <button type="button" className="rk-nav-btn" disabled={at < 1} onClick={() => move(editing, -1)}>{t('evb_move_up')}</button>
              <button type="button" className="rk-nav-btn" disabled={at >= bouts!.length - 1} onClick={() => move(editing, 1)}>{t('evb_move_down')}</button>
              <button type="button" className="rk-nav-btn" onClick={() => remove(editing)}>{t('ap_delete')}</button>
            </div>
          )}
        </BoutForm>
      )}
    </>
  );
}

/** Un peleador de Rankd (se busca al escribir) o un nombre a mano. */
function CornerField({ label, value, onChange }: { label: string; value: Corner; onChange: (c: Corner) => void }) {
  const { t } = useTranslation();
  const [found, setFound] = useState<{ id: string; full_name: string | null; avatar_url: string | null }[]>([]);
  const q = value.id ? '' : value.name.trim();

  useEffect(() => {
    if (q.length < 2) { setFound([]); return; }
    let alive = true;
    const id = setTimeout(async () => {
      const { data } = await supabase.from('profiles').select('id, full_name, avatar_url').eq('user_type', 'fighter').ilike('full_name', `%${q.replace(/[%_\\]/g, '')}%`).limit(4);
      if (alive) setFound(data || []);
    }, 300);
    return () => { alive = false; clearTimeout(id); };
  }, [q]);

  return (
    <div>
      <Field label={label} hint={value.id ? t('ap_ev_linked') : undefined}><input className="ap-input" value={value.name} maxLength={80} placeholder={t('evb_name_ph')} onChange={(e) => onChange({ id: null, name: e.target.value })} /></Field>
      {found.length > 0 && !value.id && (
        <div className="ap-list ap-list--raised mt-2">
          {found.map((p) => <Item key={p.id} lead={<Face name={p.full_name} src={p.avatar_url} />} label={p.full_name} onClick={() => onChange({ id: p.id, name: p.full_name || '' })} />)}
        </div>
      )}
    </div>
  );
}

function BoutForm({ profile, eventId, bout, order, onClose, onSaved, children }: {
  profile: Profile; eventId: string; bout: EventBout | null; order: number; onClose: () => void; onSaved: () => void; children?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const [a, setA] = useState<Corner>({ id: bout?.fighter_a_profile_id ?? null, name: bout?.fighter_a_name ?? '' });
  const [b, setB] = useState<Corner>({ id: bout?.fighter_b_profile_id ?? null, name: bout?.fighter_b_name ?? '' });
  const [weight, setWeight] = useState(bout?.weight_class ?? '');
  const [rounds, setRounds] = useState(bout?.rounds ?? 3);
  const [main, setMain] = useState(!!bout?.is_main);
  const [sure, setSure] = useState(bout?.status !== 'tentative');
  const [result, setResult] = useState(bout?.result ?? null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    const row = {
      event_id: eventId, org_profile_id: profile.id, fighter_a_profile_id: a.id, fighter_a_name: a.name.trim(), fighter_b_profile_id: b.id, fighter_b_name: b.name.trim(),
      weight_class: weight || null, rounds: rounds || null, is_main: main, status: sure ? 'confirmed' : 'tentative', result,
    };
    const { error } = bout ? await supabase.from('event_bouts').update(row).eq('id', bout.id) : await supabase.from('event_bouts').insert({ ...row, bout_order: order });
    setBusy(false);
    if (error) { showToast(t('error_save'), 'error'); return; }
    onSaved();
  };
  const results = [[null, t('evb_result_pending')], ['a', t('ap_ev_wins', { who: a.name || 'A' })], ['b', t('ap_ev_wins', { who: b.name || 'B' })], ['draw', t('evb_result_draw')]] as const;

  return (
    <BottomSheet open onClose={onClose} title={t(bout ? 'evb_edit_bout' : 'evb_new_bout')}
      footer={<button type="button" className="rk-cta w-full" disabled={busy || !a.name.trim() || !b.name.trim()} onClick={save}>{t(busy ? 'mc_saving' : 'mc_save')}</button>}>
      <div className="space-y-5">
        <CornerField label={t('ap_ev_red')} value={a} onChange={setA} />
        <CornerField label={t('ap_ev_blue')} value={b} onChange={setB} />
        <Field label={t('dash_weight_class')}>
          <select className="ap-input" value={weight} onChange={(e) => setWeight(e.target.value)}>
            <option value="">{t('ap_ev_no_weight')}</option>
            {[...(weight && !WEIGHTS.includes(weight) ? [weight] : []), ...WEIGHTS].map((w) => <option key={w} value={w}>{w}</option>)}
          </select>
        </Field>
        <Stepper label={t('evb_rounds')} value={rounds} min={1} max={15} onChange={setRounds} />
        <div className="ap-list ap-list--raised">
          <SwitchRow label={t('evb_main_event')} on={main} onChange={setMain} />
          <SwitchRow label={t('evb_bout_confirmed')} on={sure} onChange={setSure} />
        </div>
        {bout && (
          <div>
            <p className="ap-legend">{t('evb_result')}</p>
            <div className="ap-chips">{results.map(([v, label]) => <button key={v ?? 'none'} type="button" aria-pressed={result === v} onClick={() => setResult(v)}>{label}</button>)}</div>
          </div>
        )}
        {children}
      </div>
    </BottomSheet>
  );
}
