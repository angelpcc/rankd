import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingTable, isMissingColumn } from '@/lib/dbState';
import BottomSheet from '@/components/base/BottomSheet';
import { Empty, Field, Item } from '@/components/app/ui';
import { activeSupplementsOn, todayISO } from '../lib/supplements';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

interface CommonSupplement {
  id: string; name: string; category: string;
  description: string | null; benefits: string[] | null; timing: string | null;
  /** Explicación larga (migración 0049). Ausente = migración sin aplicar. */
  detail?: string | null;
}
interface UserSupplement {
  id: string; supplement_id: string | null; custom_name: string | null;
  time_of_day: string | null; slot: string | null;
  /** Vigencia (migración 0048). Ausentes = migración sin aplicar. */
  started_on?: string | null;
  ended_on?: string | null;
}

// Las 8 categorías de la base, en 4 grupos para el filtro.
const GROUP_OF: Record<string, string> = {
  creatine: 'rendimiento', preworkout: 'rendimiento', protein: 'recuperacion', amino: 'recuperacion',
  vitamin: 'salud', mineral: 'salud', omega: 'salud', other: 'otro',
};
const GROUPS = ['all', 'rendimiento', 'recuperacion', 'salud', 'otro'] as const;

const SLOTS = [
  { id: 'manana', labelKey: 'mc_sup_slot_manana', time: '08:00', icon: 'ri-sun-line' },
  { id: 'con_comidas', labelKey: 'mc_sup_slot_meals', time: '14:00', icon: 'ri-restaurant-line' },
  { id: 'post_entreno', labelKey: 'ap_su_post', time: '18:00', icon: 'ri-flashlight-line' },
  { id: 'antes_dormir', labelKey: 'mc_sup_slot_sleep', time: '22:30', icon: 'ri-moon-line' },
  { id: 'otro', labelKey: 'ap_su_other', time: '', icon: 'ri-time-line' },
];
const slotOf = (id: string | null) => SLOTS.find((s) => s.id === id);

/** Lo que tomas y cuándo. Añadir uno abre la lista; cada suplemento explica para qué sirve. */
export default function SupplementTracker({ profile, showToast }: Props) {
  const { t } = useTranslation();
  const [catalog, setCatalog] = useState<CommonSupplement[]>([]);
  const [items, setItems] = useState<UserSupplement[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'off' | 'error'>('loading');

  // Una sola hoja: la lista para elegir o la ficha (de la lista o de las mías).
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<{ sup?: CommonSupplement; item?: UserSupplement } | null>(null);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<typeof GROUPS[number]>('all');
  const [slot, setSlot] = useState('manana');
  const [time, setTime] = useState('09:00');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [{ data: cat }, { data: rows, error }] = await Promise.all([
      supabase.from('common_supplements').select('*').order('name', { ascending: true }),
      supabase.from('user_supplements').select('*').eq('fighter_profile_id', profile.id),
    ]);
    if (isMissingTable(error)) { setState('off'); return; }
    if (error) { setState('error'); return; }
    setCatalog(((cat || []) as CommonSupplement[]).map((c) => ({ ...c, benefits: Array.isArray(c.benefits) ? c.benefits : null })));
    // Solo los vigentes hoy. Los que dejaste siguen en la base para que la
    // Agenda los enseñe en los días en que sí los tomabas.
    setItems(activeSupplementsOn(((rows || []) as UserSupplement[]).map((r) => ({ ...r, slot: r.slot ?? null })), todayISO()));
    setState('ready');
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  const byId = useMemo(() => new Map(catalog.map((c) => [c.id, c])), [catalog]);
  const nameOf = (x: UserSupplement) => x.custom_name || byId.get(x.supplement_id || '')?.name || '—';
  const mine = useMemo(() => [...items].sort((a, b) => (a.time_of_day || '99').localeCompare(b.time_of_day || '99')), [items]);
  const added = useMemo(() => new Set(items.map((i) => i.supplement_id)), [items]);
  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((c) => (group === 'all' || (GROUP_OF[c.category] || 'otro') === group)
      && (!q || `${c.name} ${c.description || ''}`.toLowerCase().includes(q)));
  }, [catalog, query, group]);

  const whenOf = (x: UserSupplement) => {
    const s = slotOf(x.slot);
    if (!s || s.id === 'otro') return x.time_of_day ? x.time_of_day.slice(0, 5) : t('ap_su_no_time');
    return t(s.labelKey);
  };

  const show = (sup?: CommonSupplement, item?: UserSupplement) => {
    setSlot(item ? (item.slot || 'otro') : 'manana');
    setTime(item?.time_of_day?.slice(0, 5) || '09:00');
    setOpen({ sup, item });
  };
  const close = () => { setOpen(null); setAdding(false); setQuery(''); setGroup('all'); };

  const save = async () => {
    if (!open) return;
    const time_of_day = slot === 'otro' ? time || null : slotOf(slot)?.time || null;
    setSaving(true);
    // Cada intento quita una columna que puede faltar en la base.
    const tries: Record<string, unknown>[] = open.item
      ? [{ slot, time_of_day }, { time_of_day }]
      : [{ slot, time_of_day, started_on: todayISO() }, { slot, time_of_day }, { time_of_day }]
        .map((r) => ({ fighter_profile_id: profile.id, supplement_id: open.sup!.id, custom_name: null, ...r }));
    let row: UserSupplement | null = null;
    for (const r of tries) {
      const q = open.item ? supabase.from('user_supplements').update(r).eq('id', open.item.id) : supabase.from('user_supplements').insert(r);
      const res = await q.select().maybeSingle();
      row = res.data as UserSupplement | null;
      if (!isMissingColumn(res.error)) break;
    }
    setSaving(false);
    if (!row) { showToast(t('error_save'), 'error'); return; }
    const saved = { ...row, slot: row.slot ?? slot };
    setItems((prev) => [...prev.filter((x) => x.id !== saved.id), saved]);
    showToast(t(open.item ? 'ap_su_changed' : 'ap_su_added'));
    close();
  };

  /**
   * Dejar de tomarlo le pone fecha de fin en vez de borrarlo: los días en que
   * sí lo tomabas se quedan como estaban en la Agenda.
   */
  const stop = async (item: UserSupplement) => {
    if (!window.confirm(t('ap_su_stop_ask', { what: nameOf(item) }))) return;
    let { error } = await supabase.from('user_supplements').update({ ended_on: todayISO() }).eq('id', item.id);
    if (error && isMissingColumn(error)) ({ error } = await supabase.from('user_supplements').delete().eq('id', item.id));
    if (error) { showToast(t('error_save'), 'error'); return; }
    setItems((prev) => prev.filter((x) => x.id !== item.id));
    showToast(t('ap_su_stopped'));
    close();
  };

  if (state === 'loading') return <div className="ap-empty" role="status">{t('mc_state_loading')}</div>;
  if (state === 'off') return <Empty icon="ri-capsule-line" title={t('ap_soon')} />;
  if (state === 'error') return <Empty icon="ri-wifi-off-line" title={t('mc_state_error')} action={t('mc_state_retry')} onAction={() => { setState('loading'); void load(); }} />;

  const sup = open?.sup;
  const more = [sup?.detail, ...(sup?.benefits || [])].filter(Boolean) as string[];

  return (
    <>
      <button type="button" className="rk-cta w-full" onClick={() => setAdding(true)}>{t('ap_su_add')}</button>
      <div className="mt-4">
        {mine.length === 0 ? <Empty icon="ri-capsule-line" title={t('ap_su_empty')} text={t('ap_su_empty_text')} /> : (
          <>
            <div className="ap-list">
              {mine.map((x) => <Item key={x.id} icon={slotOf(x.slot)?.icon || 'ri-time-line'} label={nameOf(x)} hint={whenOf(x)} onClick={() => show(byId.get(x.supplement_id || ''), x)} />)}
            </div>
            <p className="ap-sub mt-3">{t('ap_su_agenda')}</p>
          </>
        )}
      </div>

      <BottomSheet open={adding || !!open} onClose={close} onBack={adding && open ? () => setOpen(null) : undefined}
        title={open ? (open.item ? nameOf(open.item) : sup?.name) : t('ap_su_add')}
        footer={open && (
          <div className="space-y-2">
            <button type="button" className="rk-cta w-full" disabled={saving} onClick={save}>{t(open.item ? 'mc_save' : 'ap_su_take')}</button>
            {open.item && <button type="button" className="rk-nav-btn w-full" onClick={() => stop(open.item!)}>{t('ap_su_stop')}</button>}
          </div>
        )}>
        {open ? (
          <div className="space-y-5">
            {sup?.description && <p className="ap-read">{sup.description}</p>}
            <div>
              <p className="ap-legend">{t('ap_su_when')}</p>
              <div className="ap-chips">{SLOTS.map((s) => <button key={s.id} type="button" aria-pressed={slot === s.id} onClick={() => setSlot(s.id)}>{t(s.labelKey)}</button>)}</div>
              {sup?.timing && <p className="ap-sub mt-3">{sup.timing}</p>}
            </div>
            {slot === 'otro' && <Field label={t('mc_sup_time')}><input type="time" className="ap-input" value={time} onChange={(e) => setTime(e.target.value)} /></Field>}
            {more.length > 0 && (
              <details className="ap-fold">
                <summary>{t('mc_sup_benefits')}</summary>
                <div className="ap-read space-y-2 pb-2">{more.map((x) => <p key={x}>{x}</p>)}</div>
              </details>
            )}
            <p className="ap-sub">{t('ap_su_disclaimer')}</p>
          </div>
        ) : (
          <>
            <input className="ap-input mb-3" type="search" value={query} placeholder={t('mc_sup_search_ph')} aria-label={t('mc_sup_search_ph')} onChange={(e) => setQuery(e.target.value)} />
            <div className="ap-chips ap-chips--row nu-chips">
              {GROUPS.map((g) => <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>{t(`mc_sup_grp_${g}`)}</button>)}
            </div>
            {found.length === 0 ? <p className="ap-sub py-6 text-center">{t('mc_sup_none')}</p> : (
              <div className="ap-list ap-list--raised">
                {found.map((c) => <Item key={c.id} icon="ri-capsule-line" label={c.name} hint={c.description} value={added.has(c.id) ? t('ap_su_have') : undefined}
                  onClick={() => show(c, items.find((x) => x.supplement_id === c.id))} />)}
              </div>
            )}
          </>
        )}
      </BottomSheet>
    </>
  );
}
