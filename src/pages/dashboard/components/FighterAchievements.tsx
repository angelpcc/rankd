import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Fighter, type FighterAchievement } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import { Empty, Field } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';

interface Props {
  fighter: Fighter | null;
  items: FighterAchievement[];
  onChange: (v: FighterAchievement[]) => void;
  onNeedProfile: () => void;
}

/** Títulos y logros. Es de los pocos sitios donde el dorado tiene sentido. */
export default function FighterAchievements({ fighter, items, onChange, onNeedProfile }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('');
  const [desc, setDesc] = useState('');

  const add = async () => {
    if (!fighter || busy) return;
    setBusy(true);
    const { data, error } = await supabase.from('fighter_achievements')
      .insert({ fighter_id: fighter.id, title: title.trim(), year: year ? parseInt(year, 10) : null, description: desc.trim() || null })
      .select().maybeSingle();
    setBusy(false);
    if (error || !data) { showToast(t('dash_ach_add_error'), 'error'); return; }
    onChange([data, ...items]);
    setTitle(''); setYear(''); setDesc(''); setOpen(false);
    showToast(t('dash_ach_added'));
  };
  const remove = async (a: FighterAchievement) => {
    if (!window.confirm(t('ap_delete_ask', { what: a.title }))) return;
    const { error } = await supabase.from('fighter_achievements').delete().eq('id', a.id);
    if (error) { showToast(t('dash_ach_del_error'), 'error'); return; }
    onChange(items.filter((x) => x.id !== a.id));
    showToast(t('dash_ach_deleted'));
  };

  if (!fighter) return <Empty icon="ri-user-line" title={t('ap_need_profile')} action={t('ap_edit_profile')} onAction={onNeedProfile} />;

  return (
    <>
      {items.length === 0 ? (
        <Empty icon="ri-trophy-line" title={t('ap_titles_empty')} text={t('ap_titles_empty_text')} />
      ) : (
        <div className="ap-list">
          {items.map((a) => (
            <div key={a.id} className="ap-item" style={{ cursor: 'default' }}>
              <i aria-hidden className="ri-trophy-line" style={{ color: 'var(--gold)' }} />
              <div className="ap-item-text"><span>{a.title}</span><small>{[a.year, a.description].filter(Boolean).join(' · ')}</small></div>
              <button type="button" className="ap-icon" aria-label={t('ap_delete')} onClick={() => remove(a)}><i aria-hidden className="ri-delete-bin-line" /></button>
            </div>
          ))}
        </div>
      )}
      <button type="button" className="rk-cta w-full mt-4" onClick={() => setOpen(true)}>{t('dash_ach_add')}</button>

      <BottomSheet open={open} onClose={() => setOpen(false)} title={t('dash_ach_add')}
        footer={<button type="button" className="rk-cta w-full" disabled={busy || !title.trim()} onClick={add}>{busy ? t('dash_saving') : t('mc_save')}</button>}>
        <div className="space-y-5">
          <Field label={t('dash_ach_title_ph')}><input className="ap-input" value={title} maxLength={90} placeholder={t('ap_title_ph')} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label={t('ap_year')}><input className="ap-input" inputMode="numeric" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, ''))} /></Field>
          <Field label={t('dash_ach_desc_ph')}><input className="ap-input" value={desc} maxLength={140} onChange={(e) => setDesc(e.target.value)} /></Field>
        </div>
      </BottomSheet>
    </>
  );
}
