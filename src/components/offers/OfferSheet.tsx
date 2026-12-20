import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';
import { Face, Facts } from '@/components/app/ui';
import { isForBrands, useOfferText, type Offer } from './offers';

/** Responder a una oferta: qué pone el botón, qué se escribe y qué pasa al enviar. */
export interface Reply { label: string; placeholder: string; start?: string; required?: boolean; onSend: (msg: string) => Promise<boolean> }

/** La oferta entera y, si se puede responder, un segundo paso para escribir. */
export default function OfferSheet({ offer, reply, note, footer, children, onClose }: {
  offer: Offer; reply?: Reply; note?: ReactNode; footer?: ReactNode; children?: ReactNode; onClose: () => void;
}) {
  const { t } = useTranslation();
  const { typeOf, when, traits } = useOfferText();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pub = offer.publisher;

  const send = async () => {
    if (!reply || busy) return;
    setBusy(true);
    const ok = await reply.onSend((msg || '').trim());
    setBusy(false);
    if (ok) onClose();
  };

  if (reply && msg !== null) {
    return (
      <BottomSheet open onClose={onClose} onBack={() => setMsg(null)} title={reply.label}
        footer={<button type="button" className="rk-cta w-full" disabled={busy || (reply.required && !msg.trim())} onClick={send}>{t(busy ? 'op_sending' : 'ap_of_send')}</button>}>
        <p className="ap-sub mb-4">{offer.title}</p>
        <label className="ap-field">
          <span>{t(reply.required ? 'ap_of_msg' : 'ap_of_msg_opt')}</span>
          <textarea className="ap-input" rows={5} maxLength={500} value={msg} placeholder={reply.placeholder} onChange={(e) => setMsg(e.target.value)} />
        </label>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet open onClose={onClose} title={offer.title}
      footer={footer ?? (reply && <button type="button" className="rk-cta w-full" onClick={() => setMsg(reply.start ?? '')}>{reply.label}</button>)}>
      <div className="space-y-5">
        {pub && (
          <div className="flex items-center gap-3">
            <Face name={pub.full_name} src={pub.avatar_url} />
            <p className="ap-sub"><b style={{ color: 'var(--text)' }}>{pub.full_name}</b><br />{t(`msg_type_${pub.user_type}`, { defaultValue: '' })}</p>
          </div>
        )}
        <Facts items={[[t('ap_of_type'), typeOf(offer)], [t('ap_of_when'), when(offer)], [t('ap_of_where'), offer.location], [t('ap_of_who'), isForBrands(offer) ? t('nav_brands') : traits(offer) || t('ap_of_anyone')]]} />
        {offer.description && <p className="ap-read" style={{ whiteSpace: 'pre-wrap' }}>{offer.description}</p>}
        {note && <p className="ap-note ap-note--raised">{note}</p>}
        {children}
      </div>
    </BottomSheet>
  );
}
