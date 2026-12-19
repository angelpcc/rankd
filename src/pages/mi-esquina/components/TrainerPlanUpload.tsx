import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import BottomSheet from '@/components/base/BottomSheet';
import { Item } from '@/components/app/ui';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

interface PlanPhoto {
  id: string;
  file_path: string;
  notes: string | null;
  created_at: string;
}

// Reutiliza el bucket privado 'fighter-docs' (migración 0016): mismas
// políticas por carpeta <uid>/..., solo cambia el subdirectorio.
const BUCKET = 'fighter-docs';
const ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
const MAX_BYTES = 10 * 1024 * 1024;

/** El papel o mensaje del entrenador, guardado para tenerlo a mano en el gimnasio. */
export default function TrainerPlanUpload({ profile, showToast }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [photos, setPhotos] = useState<PlanPhoto[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  const signUrls = useCallback(async (rows: PlanPhoto[]) => {
    const paths = rows.map((r) => r.file_path);
    if (paths.length === 0) return;
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
    if (!data) return;
    const map: Record<string, string> = {};
    data.forEach((d, i) => { if (d.signedUrl) map[paths[i]] = d.signedUrl; });
    setUrls((prev) => ({ ...prev, ...map }));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('trainer_plan_photos')
      .select('*')
      .eq('fighter_profile_id', profile.id)
      .order('created_at', { ascending: false });
    if (isMissingTable(error)) { setUnavailable(true); setLoading(false); return; }
    const rows = (data || []) as PlanPhoto[];
    setPhotos(rows);
    setLoading(false);
    signUrls(rows);
  }, [profile.id, signUrls]);

  useEffect(() => { load(); }, [load]);

  const onPickFile = (f: File | null) => {
    if (!f) { setFile(null); setPreview(null); return; }
    if (!ACCEPT.split(',').includes(f.type)) { showToast(t('mc_tp_err_type'), 'error'); return; }
    if (f.size > MAX_BYTES) { showToast(t('mc_tp_err_size'), 'error'); return; }
    setFile(f);
    setPreview(f.type === 'application/pdf' ? null : URL.createObjectURL(f));
  };

  const resetForm = () => { setFile(null); setPreview(null); setNotes(''); };

  const upload = async () => {
    if (!file || saving) return;
    setSaving(true);
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const filePath = `${profile.id}/plans/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(filePath, file);
    if (upErr) { setSaving(false); showToast(t('mc_tp_upload_fail'), 'error'); return; }

    const { data, error } = await supabase.from('trainer_plan_photos')
      .insert({ fighter_profile_id: profile.id, file_path: filePath, notes: notes.trim() || null })
      .select().maybeSingle();
    setSaving(false);
    if (error || !data) {
      await supabase.storage.from(BUCKET).remove([filePath]);
      showToast(t('mc_tp_save_fail'), 'error');
      return;
    }
    const row = data as PlanPhoto;
    setPhotos((prev) => [row, ...prev]);
    signUrls([row]);
    resetForm();
    showToast(t('mc_tp_saved'));
  };

  const remove = async (photo: PlanPhoto) => {
    if (!window.confirm(t('mc_tp_delete_confirm'))) return;
    const { error } = await supabase.from('trainer_plan_photos').delete().eq('id', photo.id);
    if (error) { showToast(t('mc_tp_delete_fail'), 'error'); return; }
    await supabase.storage.from(BUCKET).remove([photo.file_path]);
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    setPicked(null);
    showToast(t('mc_tp_deleted'));
  };

  if (loading || unavailable) return null;

  const close = () => { setOpen(false); setPicked(null); resetForm(); };
  const shown = photos.find((p) => p.id === picked);
  const day = (p: PlanPhoto) => new Date(p.created_at).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  const isPdf = (p: PlanPhoto) => p.file_path.toLowerCase().endsWith('.pdf');

  return (
    <div className="ap-list mt-4">
      <Item icon="ri-image-line" label={t('mc_tp_title')} hint={t('ap_pl_photo_hint')} value={photos.length || undefined} onClick={() => setOpen(true)} />

      <BottomSheet open={open && !shown} onClose={close} title={t('mc_tp_title')}
        footer={file && <button type="button" className="rk-cta w-full" disabled={saving} onClick={upload}>{saving ? t('mc_saving') : t('mc_save')}</button>}>
        <div className="space-y-4">
          <label className="rk-nav-btn w-full" style={{ minHeight: preview ? 0 : 88, padding: preview ? 8 : undefined, cursor: 'pointer' }}>
            {preview ? <img src={preview} alt="" className="max-h-56 rounded-lg object-contain" /> : <><i aria-hidden className="ri-camera-line" style={{ fontSize: 22 }} />{file ? file.name : t('mc_tp_pick_hint')}</>}
            <input type="file" accept={ACCEPT} className="sr-only" onChange={(e) => onPickFile(e.target.files?.[0] || null)} />
          </label>
          {file && <input className="ap-input" value={notes} maxLength={500} placeholder={t('mc_tp_notes_ph')} aria-label={t('mc_tp_notes_ph')} onChange={(e) => setNotes(e.target.value)} />}
          {!file && photos.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {photos.map((p) => (
                <button key={p.id} type="button" aria-label={day(p)} onClick={() => setPicked(p.id)} className="aspect-square grid place-items-center overflow-hidden" style={{ borderRadius: 'var(--r-chip)', background: 'var(--raised)' }}>
                  {!isPdf(p) && urls[p.file_path] ? <img src={urls[p.file_path]} alt="" loading="lazy" className="w-full h-full object-cover" /> : <i aria-hidden className="ri-file-text-line" style={{ fontSize: 28, color: 'var(--body)' }} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </BottomSheet>

      {shown && (
        <BottomSheet open onClose={close} onBack={() => setPicked(null)} title={day(shown)}
          footer={<button type="button" className="rk-nav-btn w-full" onClick={() => remove(shown)}>{t('ap_delete')}</button>}>
          {shown.notes && <p className="mb-3" style={{ fontSize: 16 }}>{shown.notes}</p>}
          {isPdf(shown)
            ? <a className="rk-nav-btn w-full" href={urls[shown.file_path]} target="_blank" rel="noopener noreferrer">{t('ap_pl_open_pdf')}</a>
            : <img src={urls[shown.file_path]} alt={shown.notes || ''} className="w-full" style={{ borderRadius: 'var(--r-chip)' }} />}
        </BottomSheet>
      )}
    </div>
  );
}
