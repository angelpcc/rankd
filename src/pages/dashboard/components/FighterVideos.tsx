import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Fighter, type FighterVideo } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import { Empty, Field } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';

const TYPES = ['highlight', 'fight', 'training', 'interview'] as const;

interface Props {
  fighter: Fighter | null;
  videos: FighterVideo[];
  onChange: (v: FighterVideo[]) => void;
  onNeedProfile: () => void;
}

/** Vídeos del peleador: la lista y un botón para añadir. */
export default function FighterVideos({ fighter, videos, onChange, onNeedProfile }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [type, setType] = useState<string>('highlight');

  const add = async () => {
    if (!fighter || busy) return;
    setBusy(true);
    const { data, error } = await supabase.from('fighter_videos')
      .insert({ fighter_id: fighter.id, title: title.trim(), url: url.trim(), video_type: type }).select().maybeSingle();
    setBusy(false);
    if (error || !data) { showToast(t('dash_video_add_error'), 'error'); return; }
    onChange([data, ...videos]);
    setTitle(''); setUrl(''); setOpen(false);
    showToast(t('dash_video_added'));
  };
  const remove = async (v: FighterVideo) => {
    if (!window.confirm(t('ap_delete_ask', { what: v.title }))) return;
    const { error } = await supabase.from('fighter_videos').delete().eq('id', v.id);
    if (error) { showToast(t('dash_video_del_error'), 'error'); return; }
    onChange(videos.filter((x) => x.id !== v.id));
    showToast(t('dash_video_deleted'));
  };

  if (!fighter) return <Empty icon="ri-user-line" title={t('ap_need_profile')} action={t('ap_edit_profile')} onAction={onNeedProfile} />;

  return (
    <>
      {videos.length === 0 ? (
        <Empty icon="ri-video-line" title={t('ap_videos_empty')} text={t('ap_videos_empty_text')} />
      ) : (
        <div className="ap-list">
          {videos.map((v) => (
            <div key={v.id} className="ap-item" style={{ cursor: 'default' }}>
              <i aria-hidden className="ri-play-circle-line" />
              <a href={v.url} target="_blank" rel="nofollow noreferrer" className="ap-item-text">
                <span>{v.title}</span><small>{t(`ap_video_${v.video_type}`, { defaultValue: '' })}</small>
              </a>
              <button type="button" className="ap-icon" aria-label={t('ap_delete')} onClick={() => remove(v)}><i aria-hidden className="ri-delete-bin-line" /></button>
            </div>
          ))}
        </div>
      )}
      <button type="button" className="rk-cta w-full mt-4" onClick={() => setOpen(true)}>{t('dash_video_add')}</button>

      <BottomSheet open={open} onClose={() => setOpen(false)} title={t('dash_video_add')}
        footer={<button type="button" className="rk-cta w-full" disabled={busy || !title.trim() || !url.trim()} onClick={add}>{busy ? t('dash_saving') : t('mc_save')}</button>}>
        <div className="space-y-5">
          <Field label={t('dash_video_title_ph')}><input className="ap-input" value={title} maxLength={90} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label={t('ap_video_link')}><input className="ap-input" type="url" inputMode="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} /></Field>
          <div className="ap-chips">
            {TYPES.map((x) => <button key={x} type="button" aria-pressed={type === x} onClick={() => setType(x)}>{t(`ap_video_${x}`)}</button>)}
          </div>
        </div>
      </BottomSheet>
    </>
  );
}
