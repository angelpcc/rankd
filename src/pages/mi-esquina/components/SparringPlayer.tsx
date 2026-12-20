import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import { fmtDecimal } from '@/lib/formatNumber';
import { BlockHead, ScreenHead } from '@/components/app/ui';
import VoiceButton from '@/components/feature/VoiceButton';

export interface SparringLite {
  id: string;
  session_date: string;
  rounds: number;
  round_minutes: number;
  partner: string | null;
  video_path: string | null;
  video_url: string | null;
  video_kind: string | null;
}

interface Note {
  id: string;
  ts_seconds: number | null;
  body: string;
  created_at: string;
}

interface Props {
  profile: Profile;
  sparring: SparringLite;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  onBack: () => void;
}

const VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i;

function fmt(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

/** Devuelve una URL embebible (YouTube/Vimeo) o null si no se reconoce. */
function embedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace('www.', '');
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = u.searchParams.get('v');
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (host === 'youtu.be') {
      const id = u.pathname.slice(1);
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (host === 'youtube.com' && u.pathname.startsWith('/embed/')) return url;
    if (host === 'vimeo.com') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
  } catch { /* url inválida */ }
  return null;
}

/**
 * Reproductor de sparring dentro de la app + notas ancladas al momento del
 * vídeo. Los vídeos subidos y los enlaces directos usan <video> nativo, así
 * que la nota puede saltar al segundo exacto. Los embeds de YouTube/Vimeo se
 * reproducen aquí mismo, pero sus notas quedan a nivel de sesión (sin salto).
 */
export default function SparringPlayer({ profile, sparring, showToast, onBack }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [src, setSrc] = useState<string | null>(null);
  const [loadingSrc, setLoadingSrc] = useState(true);
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesUnavailable, setNotesUnavailable] = useState(false);
  const [body, setBody] = useState('');
  const [attachTime, setAttachTime] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [saving, setSaving] = useState(false);

  const isUpload = sparring.video_kind === 'upload' && !!sparring.video_path;
  const external = sparring.video_url || '';
  const embed = !isUpload && external ? embedUrl(external) : null;
  const directFile = !isUpload && external && VIDEO_EXT.test(external) ? external : null;
  // ¿Hay un <video> nativo? Solo entonces las notas pueden saltar al segundo.
  const nativePlayer = isUpload || !!directFile;

  // URL del vídeo: firmada para subidas privadas, directa para enlaces.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingSrc(true);
      if (isUpload && sparring.video_path) {
        const { data, error } = await supabase.storage.from('sparring-videos').createSignedUrl(sparring.video_path, 3600);
        if (!cancelled) { setSrc(error ? null : data?.signedUrl || null); setLoadingSrc(false); }
      } else if (directFile) {
        if (!cancelled) { setSrc(directFile); setLoadingSrc(false); }
      } else {
        if (!cancelled) { setSrc(null); setLoadingSrc(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [isUpload, sparring.video_path, directFile]);

  const loadNotes = useCallback(async () => {
    const { data, error } = await supabase
      .from('sparring_notes').select('*')
      .eq('sparring_id', sparring.id)
      .order('ts_seconds', { ascending: true, nullsFirst: true })
      .order('created_at', { ascending: true });
    if (isMissingTable(error)) { setNotesUnavailable(true); return; }
    setNotes((data || []) as Note[]);
  }, [sparring.id]);

  useEffect(() => { loadNotes(); }, [loadNotes]);

  const addNote = async () => {
    if (!body.trim() || saving) return;
    setSaving(true);
    const ts = nativePlayer && attachTime ? Math.floor(currentTime) : null;
    const { data, error } = await supabase.from('sparring_notes').insert({
      sparring_id: sparring.id,
      fighter_profile_id: profile.id,
      ts_seconds: ts,
      body: body.trim(),
    }).select().maybeSingle();
    setSaving(false);
    if (error || !data) { showToast(t('error_save'), 'error'); return; }
    setNotes((prev) => [...prev, data as Note].sort((a, b) => (a.ts_seconds ?? -1) - (b.ts_seconds ?? -1)));
    setBody('');
    showToast(t('mc_sv_note_saved'));
  };

  const removeNote = async (id: string) => {
    if (!window.confirm(t('ap_rg_confirm_delete'))) return;
    setNotes((prev) => prev.filter((n) => n.id !== id));
    const { error } = await supabase.from('sparring_notes').delete().eq('id', id);
    if (error) { showToast(t('error_save'), 'error'); loadNotes(); }
  };

  const seekTo = (s: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = s;
    v.play().catch(() => { /* el navegador puede bloquear autoplay */ });
  };

  const dateLabel = new Date(`${sparring.session_date}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <ScreenHead onBack={onBack} title={`${sparring.rounds} × ${fmtDecimal(Number(sparring.round_minutes))} min`}
        sub={[dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1), sparring.partner && `${t('mc_sp_with')} ${sparring.partner}`].filter(Boolean).join(' · ')} />

      <div className="rg-video">
        {loadingSrc ? <p>{t('mc_state_loading')}</p>
          : nativePlayer && src ? <video ref={videoRef} src={src} controls playsInline onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)} />
            : embed ? <iframe src={embed} title={t('mc_sv_video')} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
              : external ? <><p>{t('mc_sv_external_only')}</p><a href={external} target="_blank" rel="noopener noreferrer" className="rk-cta">{t('mc_sv_open_link')}</a></>
                : <p>{t('mc_sv_no_video')}</p>}
      </div>

      <BlockHead title={t('mc_sv_notes_title')} />
      {notesUnavailable ? <p className="ap-sub">{t('mc_coming_soon_desc')}</p> : (
        <>
          <div className="flex items-start gap-2">
            <textarea className="ap-input" rows={2} value={body} maxLength={400} placeholder={t('mc_sv_note_ph')} aria-label={t('mc_sv_note_ph')} onChange={(e) => setBody(e.target.value)} />
            <VoiceButton onResult={(txt) => setBody((prev) => (prev.trim() ? `${prev} ${txt}` : txt))} compact />
          </div>
          <div className="flex items-center gap-2 mt-2">
            {nativePlayer && <button type="button" className="ap-chip" aria-pressed={attachTime} onClick={() => setAttachTime((v) => !v)}><i aria-hidden className="ri-time-line" />{attachTime ? t('mc_sv_at_time', { time: fmt(currentTime) }) : t('mc_sv_no_time')}</button>}
            <button type="button" className="rk-nav-btn flex-1" onClick={addNote} disabled={saving || !body.trim()}>{saving ? t('mc_saving') : t('mc_sv_add_note')}</button>
          </div>
          {notes.length > 0 && (
            <div className="ap-list mt-4">
              {notes.map((n) => (
                <div key={n.id} className="rg-note">
                  {n.ts_seconds != null && <button type="button" className="ap-chip" disabled={!nativePlayer} onClick={() => seekTo(n.ts_seconds as number)}><i aria-hidden className="ri-play-line" />{fmt(n.ts_seconds)}</button>}
                  <p>{n.body}</p>
                  <button type="button" className="ap-icon" aria-label={t('ap_delete')} onClick={() => removeNote(n.id)}><i aria-hidden className="ri-delete-bin-line" /></button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
