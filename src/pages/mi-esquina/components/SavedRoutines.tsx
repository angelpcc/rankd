import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import { BlockHead, Item } from '@/components/app/ui';
import RoutineRunner from './RoutineRunner';
import {
  deleteRoutine, loadRoutines, saveRoutineSession, touchRoutine,
  type LoggedSet, type Routine, type RoutineDay,
} from '../lib/routines';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Para refrescar lo que dependa de las sesiones al terminar un día. */
  onChanged?: () => void;
}

/** Rutinas de fuerza guardadas: se entrena cualquiera de sus días o se borra. */
export default function SavedRoutines({ profile, showToast, onChanged }: Props) {
  const { t } = useTranslation();
  const [items, setItems] = useState<Routine[]>([]);
  const [open, setOpen] = useState<Routine | null>(null);
  const [runner, setRunner] = useState<{ routine: Routine; day: RoutineDay } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => setItems((await loadRoutines(profile.id)).routines), [profile.id]);
  useEffect(() => { void load(); }, [load]);

  /** Los días de la Agenda que la usan siguen ahí, pero ya no abren la rutina: se avisa. */
  const remove = async (r: Routine) => {
    let uses = 0;
    if (!r.id.startsWith('rt_')) {
      const { count } = await supabase.from('day_plan_items').select('id', { count: 'exact', head: true })
        .eq('fighter_profile_id', profile.id).eq('kind', 'strength').eq('completed', false).eq('payload->>routine_id', r.id);
      uses = count || 0;
    }
    if (!window.confirm(`${t('ap_delete_ask', { what: r.name })}\n\n${uses > 0 ? t('mc_sr_delete_used', { count: uses }) : t('mc_sr_delete_free')}`)) return;
    setOpen(null);
    setItems((prev) => prev.filter((x) => x.id !== r.id));
    try {
      await deleteRoutine(profile.id, r.id);
      showToast(t('mc_sr_deleted'));
    } catch {
      showToast(t('error_save'), 'error');
      void load();
    }
  };

  const finish = async (date: string, slot: string | null, sets: LoggedSet[]) => {
    if (!runner) return;
    setSaving(true);
    const res = await saveRoutineSession(profile.id, date, slot, sets);
    setSaving(false);
    if (!res.ok) { showToast(t('error_save'), 'error'); return; }
    void touchRoutine(profile.id, runner.routine);
    setRunner(null);
    showToast(t('mc_sr_logged'));
    onChanged?.();
    void load();
  };

  if (items.length === 0) return null;

  return (
    <section>
      <BlockHead title={t('mc_sr_title')} />
      <div className="ap-list">
        {items.map((r) => <Item key={r.id} icon="ri-weight-line" label={r.name} hint={t('mc_sr_days', { count: r.days.length })} onClick={() => setOpen(r)} />)}
      </div>

      {open && (
        <BottomSheet open onClose={() => setOpen(null)} title={open.name}
          footer={<button type="button" className="rk-nav-btn w-full" onClick={() => remove(open)}>{t('ap_delete')}</button>}>
          <p className="ap-legend">{t('ap_pl_train_day')}</p>
          <div className="ap-list ap-list--raised">
            {open.days.map((d) => (
              <Item key={d.id} icon="ri-play-line" label={d.name} disabled={d.exercises.length === 0}
                hint={d.exercises.length > 0 ? d.exercises.map((e) => e.name).join(', ') : t('mc_sr_no_exercises')}
                onClick={() => { setRunner({ routine: open, day: d }); setOpen(null); }} />
            ))}
          </div>
        </BottomSheet>
      )}
      {runner && (
        <RoutineRunner profile={profile} routine={runner.routine} day={runner.day} saving={saving}
          onExit={() => setRunner(null)} onFinish={finish} />
      )}
    </section>
  );
}
