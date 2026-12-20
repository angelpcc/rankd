import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { showToast } from './toast';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 5;

/** Una foto dentro de un formulario: se elige, se ve y se puede cambiar o quitar. */
export default function PhotoField({ label, url, file, onFile, onClear }: {
  label: string;
  /** La que ya estaba guardada. */
  url?: string | null;
  /** La recién elegida, aún sin subir. */
  file: File | null;
  onFile: (f: File) => void;
  onClear: () => void;
}) {
  const { t } = useTranslation();
  const local = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (local) URL.revokeObjectURL(local); }, [local]);
  const src = local || url;

  return (
    <div className="ap-photo" data-full={!!src || undefined}>
      <label>
        {src ? <img src={src} alt="" /> : <><i aria-hidden className="ri-image-add-line" /><span>{label}</span></>}
        <input type="file" accept={TYPES.join(',')} aria-label={label} className="sr-only" onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          if (!TYPES.includes(f.type) || f.size > MAX_MB * 1048576) { showToast(t('ap_ph_bad', { n: MAX_MB }), 'error'); return; }
          onFile(f);
        }} />
        {src && <b>{t('ap_ph_change')}</b>}
      </label>
      {src && <button type="button" className="ap-more" onClick={onClear}>{t('ap_ph_remove')}</button>}
    </div>
  );
}
