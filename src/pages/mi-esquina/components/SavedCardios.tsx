import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import { BlockHead, Field, Item } from '@/components/app/ui';
import ProtocolPlayer from './ProtocolPlayer';
import { deleteProtocol, finishRun, loadProtocols, protocolTotals, ultimaVezDe, type Protocol, type ProtocolRun, type RunDone } from '../lib/protocols';
import { activityKindCfg, todayISO } from '../lib/dayPlan';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Para refrescar la agenda cuando uno de estos se pone en un día. */
  onChanged?: () => void;
}

/** Cardios por tramos guardados, sin fecha: se hacen ahora o se ponen en un día. */
export default function SavedCardios({ profile, showToast, onChanged }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [items, setItems] = useState<Protocol[]>([]);
  const [open, setOpen] = useState<Protocol | null>(null);
  const [date, setDate] = useState(todayISO());
  const [player, setPlayer] = useState<{ protocol: Protocol; last: ProtocolRun | null } | null>(null);
  const [saving, setSaving] = useState(false);

  // Sin tramos no hay nada que reproducir.
  const load = useCallback(async () => setItems((await loadProtocols(profile.id)).protocols.filter((p) => (p.segments || []).length > 0)), [profile.id]);
  useEffect(() => { void load(); }, [load]);

  const minutes = (p: Protocol) => Math.round(protocolTotals(p).seconds / 60);

  const play = async (p: Protocol) => {
    const last = await ultimaVezDe(profile.id, p.id, p.name, p.kind).catch(() => null);
    setOpen(null);
    setPlayer({ protocol: p, last });
  };

  const finish = async (done: RunDone) => {
    if (!player) return;
    setSaving(true);
    const res = await finishRun(profile.id, player.protocol, done);
    setSaving(false);
    setPlayer(null);
    if (res.sessionFailed) { showToast(t('error_save'), 'error'); return; }
    showToast(t('mc_sc_logged'));
    onChanged?.();
  };

  const remove = async (p: Protocol) => {
    if (!window.confirm(t('ap_delete_ask', { what: p.name }))) return;
    setOpen(null);
    setItems((prev) => prev.filter((x) => x.id !== p.id));
    try {
      await deleteProtocol(profile.id, p.id);
      showToast(t('mc_sc_deleted'));
    } catch {
      showToast(t('error_save'), 'error');
      void load();
    }
  };

  const place = async (p: Protocol) => {
    setSaving(true);
    const { error } = await supabase.from('day_plan_items').insert({
      fighter_profile_id: profile.id, plan_date: date, kind: 'activity', source: 'manual', completed: false,
      payload: { kind: p.kind, protocol_id: p.id, protocol_name: p.name, duration_min: minutes(p) },
    });
    setSaving(false);
    if (error) { showToast(t('error_save'), 'error'); return; }
    showToast(t('mc_sc_placed', { date: new Date(`${date}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }) }));
    setOpen(null);
    onChanged?.();
  };

  if (items.length === 0) return null;

  return (
    <section>
      <BlockHead title={t('mc_sc_title')} />
      <div className="ap-list">
        {items.map((p) => <Item key={p.id} icon={activityKindCfg(p.kind).icon} label={p.name} hint={`${t(activityKindCfg(p.kind).labelKey)} · ${minutes(p)} min`} onClick={() => setOpen(p)} />)}
      </div>

      {open && (
        <BottomSheet open onClose={() => setOpen(null)} title={open.name}
          footer={<button type="button" className="rk-cta w-full" onClick={() => play(open)}>{t('mc_sc_do_now')}</button>}>
          <div className="space-y-4">
            <Field label={t('mc_sc_place_title')}>
              <input type="date" className="ap-input" value={date} min={todayISO()} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <button type="button" className="rk-nav-btn w-full" disabled={!date || saving} onClick={() => place(open)}>{t('ap_pl_place')}</button>
            <button type="button" className="ap-more" style={{ marginInline: 'auto', display: 'flex' }} onClick={() => remove(open)}>{t('ap_delete')}</button>
          </div>
        </BottomSheet>
      )}
      {player && (
        <ProtocolPlayer protocol={player.protocol} saving={saving} ultima={player.last} onExit={() => setPlayer(null)} onFinish={finish} />
      )}
    </section>
  );
}
