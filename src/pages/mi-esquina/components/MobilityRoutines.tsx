import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';
import { BlockHead, Item, Switch } from '@/components/app/ui';
import {
  FULL_ROUTINES, itemsFor, mobilityDoneToday, routineItems, toggleMobilityDone, totalSeconds, zonesWith,
  type MobilityItem, type MobilityKind, type MobilityZone,
} from '../lib/mobility';

const minutes = (s: number) => `${Math.max(1, Math.round(s / 60))} min`;

/** Movilidad (antes de entrenar) y estiramientos (después), por zona del cuerpo. */
export default function MobilityRoutines() {
  const { t, i18n } = useTranslation();
  const lang: 'es' | 'en' = i18n.language === 'en' ? 'en' : 'es';
  const [kind, setKind] = useState<MobilityKind>('mobility');
  const [picked, setPicked] = useState<Record<MobilityKind, MobilityZone>>({ mobility: 'shoulder', stretch: 'legs' });
  const [done, setDone] = useState<Set<string>>(() => mobilityDoneToday());
  const [open, setOpen] = useState<string | null>(null);

  const zones = zonesWith(kind);
  const zone = zones.includes(picked[kind]) ? picked[kind] : zones[0];
  const items = itemsFor(kind, zone);
  const key = `${kind}:${zone}`;
  const routine = FULL_ROUTINES.find((r) => r.id === open);

  const list = (xs: MobilityItem[]) => (
    <div className={`ap-list ${routine ? 'ap-list--raised' : ''}`}>
      {xs.map((m) => (
        <details key={m.id} className="st-mob">
          <summary><span>{m.name[lang]}<small>{m.cue[lang]}</small></span><b>{m.seconds} s{m.perSide && <small>{t('mc_mob_per_side')}</small>}</b></summary>
          <p>{m.how[lang]}</p>
        </details>
      ))}
    </div>
  );
  const doneButton = (id: string) => (
    <button type="button" className={done.has(id) ? 'rk-nav-btn w-full' : 'rk-cta w-full'} aria-pressed={done.has(id)} onClick={() => setDone(toggleMobilityDone(id))}>
      {done.has(id) && <i aria-hidden className="ri-check-line" style={{ color: 'var(--ok)' }} />}{t(done.has(id) ? 'mc_mob_done' : 'mc_mob_mark_done')}
    </button>
  );

  return (
    <>
      <Switch<MobilityKind> value={kind} onChange={setKind} items={[{ id: 'mobility', label: t('ap_str_before') }, { id: 'stretch', label: t('ap_str_after') }]} />
      <div className="ap-chips ap-chips--row" role="group" aria-label={t('mc_mob_zone')}>
        {zones.map((z) => <button key={z} type="button" aria-pressed={zone === z} onClick={() => setPicked((p) => ({ ...p, [kind]: z }))}>{t(`mc_mob_zone_${z}`)}</button>)}
      </div>
      {list(items)}
      <div className="mt-4">{doneButton(key)}</div>

      <BlockHead title={t('mc_mob_full_routines')} />
      <div className="ap-list">
        {FULL_ROUTINES.map((r) => (
          <Item key={r.id} icon={done.has(r.id) ? 'ri-checkbox-circle-fill' : 'ri-timer-line'} label={r.title[lang]} hint={r.subtitle[lang]} value={minutes(totalSeconds(routineItems(r)))} onClick={() => setOpen(r.id)} />
        ))}
      </div>
      <p className="ap-sub mt-4">{t('mc_mob_disclaimer')}</p>

      {routine && <BottomSheet open onClose={() => setOpen(null)} title={routine.title[lang]} footer={doneButton(routine.id)}>{list(routineItems(routine))}</BottomSheet>}
    </>
  );
}
