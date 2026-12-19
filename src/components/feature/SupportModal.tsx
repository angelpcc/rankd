import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import BottomSheet from '@/components/base/BottomSheet';
import { Empty, Field } from '@/components/app/ui';

const TOPICS = ['bug', 'cuenta', 'pago', 'contenido', 'otro'] as const;
const MAIL = 'hola@rankd.com';

/**
 * Ayuda. Lo que se envía aquí aparece en el panel de administración
 * (Soporte → Incidencias), con su estado y respuesta por correo.
 */
export default function SupportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [topic, setTopic] = useState<string>('bug');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) { setDone(false); setError(''); setEmail(user?.email || ''); }
  }, [open, user?.email]);

  const submit = async () => {
    if (!user) return;
    const text = message.trim();
    if (text.length < 10) { setError(t('hp_short')); return; }
    setSending(true);
    setError('');
    // El asunto sale de la primera línea: un campo menos que rellenar.
    const subject = text.split('\n')[0].slice(0, 90);
    const { error: err } = await supabase.from('support_tickets').insert({
      user_id: user.id, topic, subject, message: text, contact_email: email.trim() || user.email || null,
    });
    setSending(false);
    if (err) { setError(t('hp_error', { mail: MAIL })); return; }
    setDone(true);
    setMessage('');
  };

  const footer = user && !done
    ? <button type="button" className="rk-cta w-full" onClick={submit} disabled={sending}>{t(sending ? 'hp_sending' : 'hp_send')}</button>
    : undefined;

  return (
    <BottomSheet open={open} onClose={onClose} title={t('ap_help')} footer={footer}>
      {done ? (
        <Empty icon="ri-mail-check-line" title={t('hp_done')} text={t('hp_done_text', { mail: email || user?.email })} action={t('mc_close')} onAction={onClose} />
      ) : !user ? (
        <p className="ap-sub">{t('hp_signed_out')} <a className="underline" style={{ color: 'var(--text)' }} href={`mailto:${MAIL}`}>{MAIL}</a></p>
      ) : (
        <div className="space-y-6">
          <div>
            <p className="ap-legend">{t('hp_topic')}</p>
            <div className="ap-chips">
              {TOPICS.map((x) => <button key={x} type="button" aria-pressed={topic === x} onClick={() => setTopic(x)}>{t(`hp_${x}`)}</button>)}
            </div>
          </div>
          <Field label={t('hp_what')}>
            <textarea className="ap-input" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t('hp_what_ph')} />
          </Field>
          <Field label={t('hp_mail')}>
            <input className="ap-input" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {error && <p role="alert" style={{ color: 'var(--red-ink)', fontSize: 14 }}>{error}</p>}
        </div>
      )}
    </BottomSheet>
  );
}
