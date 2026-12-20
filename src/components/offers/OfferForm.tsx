import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Opportunity, type OpportunityType } from '@/lib/supabase';
import { todayISO, validateEventDate } from '@/lib/opportunityDate';
import { DISCIPLINES, LEVELS, WEIGHTS } from '@/lib/fighterOptions';
import BottomSheet from '@/components/base/BottomSheet';
import { Field } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import { OFFER_TYPES } from './offers';

/** Publicar o cambiar una oferta. Lo imprescindible a la vista: qué, título, fecha y dónde. */
export default function OfferForm({ profileId, start, onClose, onSaved }: {
  profileId: string; start: Partial<Opportunity>; onClose: () => void; onSaved: (o: Opportunity) => void;
}) {
  const { t } = useTranslation();
  const [f, setF] = useState(start);
  const [busy, setBusy] = useState(false);
  const put = (v: Partial<Opportunity>) => setF((x) => ({ ...x, ...v }));
  const type = f.type || 'combate';

  const save = async () => {
    const bad = validateEventDate(f.event_date || '');
    if (bad) { showToast(t(bad), 'error'); return; }
    setBusy(true);
    const row = {
      profile_id: profileId, title: f.title!.trim(), type, discipline: f.discipline || null, weight_class: f.weight_class || null,
      experience_level: f.experience_level || null, location: f.location?.trim() || null, event_date: f.event_date,
      description: f.description?.trim() || null, updated_at: new Date().toISOString(),
    };
    const { data, error } = f.id
      ? await supabase.from('opportunities').update(row).eq('id', f.id).select().maybeSingle()
      : await supabase.from('opportunities').insert({ ...row, status: 'open' }).select().maybeSingle();
    setBusy(false);
    if (error || !data) { showToast(t('error_save'), 'error'); return; }
    showToast(t(f.id ? 'ap_of_saved' : 'ap_of_published'));
    onSaved(data);
  };

  const chips = (label: string, key: 'discipline' | 'experience_level', values: string[], pre: string) => (
    <div>
      <p className="ap-legend">{label}</p>
      <div className="ap-chips">
        <button type="button" aria-pressed={!f[key]} onClick={() => put({ [key]: null })}>{t('ap_of_any')}</button>
        {values.map((v) => <button key={v} type="button" aria-pressed={f[key] === v} onClick={() => put({ [key]: v })}>{t(pre + v)}</button>)}
      </div>
    </div>
  );

  return (
    <BottomSheet open onClose={onClose} title={t(f.id ? 'ap_of_edit' : 'ap_new_offer')}
      footer={<button type="button" className="rk-cta w-full" disabled={busy || !f.title?.trim() || !f.event_date} onClick={save}>{t(busy ? 'mc_saving' : f.id ? 'mc_save' : 'ap_publish')}</button>}>
      <div className="space-y-5">
        <div>
          <p className="ap-legend">{t('ap_of_looking')}</p>
          <div className="ap-chips">{OFFER_TYPES.map((v) => <button key={v} type="button" aria-pressed={type === v} onClick={() => put({ type: v as OpportunityType })}>{t(`opp_type_${v}`)}</button>)}</div>
        </div>
        <Field label={t('ap_of_title')}><input className="ap-input" value={f.title ?? ''} maxLength={120} placeholder={t('ap_of_title_ph')} onChange={(e) => put({ title: e.target.value })} /></Field>
        <Field label={t('ap_of_when')} hint={t('ap_of_when_hint')}><input type="date" className="ap-input" value={f.event_date?.slice(0, 10) ?? ''} min={todayISO()} onChange={(e) => put({ event_date: e.target.value || null })} /></Field>
        <Field label={t('ap_of_where')}><input className="ap-input" value={f.location ?? ''} maxLength={80} placeholder="Madrid" onChange={(e) => put({ location: e.target.value })} /></Field>
        <details className="ap-fold" open={!!f.id}>
          <summary>{t('ap_more_data')}</summary>
          <div className="space-y-5 pt-2">
            <Field label={t('ap_of_desc')}><textarea className="ap-input" rows={4} maxLength={500} value={f.description ?? ''} placeholder={t('ap_of_desc_ph')} onChange={(e) => put({ description: e.target.value })} /></Field>
            {chips(t('dash_discipline'), 'discipline', DISCIPLINES.slice(0, -1), 'disc_')}
            <Field label={t('dash_weight_class')}>
              <select className="ap-input" value={f.weight_class ?? ''} onChange={(e) => put({ weight_class: e.target.value || null })}>
                <option value="">{t('ap_of_any')}</option>
                {WEIGHTS.map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
            </Field>
            {chips(t('dash_exp_level'), 'experience_level', LEVELS, 'exp_')}
          </div>
        </details>
      </div>
    </BottomSheet>
  );
}
