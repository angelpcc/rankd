import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Item } from '@/components/app/ui';
import { OFFER_ICON, OFFER_TYPES, useOfferText, type Offer } from './offers';

const PAGE = 20;

/** Lista de ofertas, con los tipos como filtro solo si hay más de uno. */
export default function OfferList({ offers, onOpen, stateOf }: { offers: Offer[]; onOpen: (o: Offer) => void; stateOf?: (o: Offer) => string | undefined }) {
  const { t } = useTranslation();
  const { line } = useOfferText();
  const [type, setType] = useState('');
  const [max, setMax] = useState(PAGE);
  const types: string[] = OFFER_TYPES.filter((x) => offers.some((o) => o.type === x));
  const active = types.includes(type) ? type : '';
  const shown = offers.filter((o) => !active || o.type === active);

  return (
    <>
      {types.length > 1 && (
        <div className="ap-chips ap-chips--row">
          {['', ...types].map((x) => <button key={x || 'all'} type="button" aria-pressed={active === x} onClick={() => { setType(x); setMax(PAGE); }}>{x ? t(`opp_type_${x}`) : t('ap_of_all')}</button>)}
        </div>
      )}
      <div className="ap-list">
        {shown.slice(0, max).map((o) => <Item key={o.id} icon={OFFER_ICON[o.type]} label={o.title} hint={[line(o), o.publisher?.full_name].filter(Boolean).join(' · ')} value={stateOf?.(o)} onClick={() => onOpen(o)} />)}
      </div>
      {shown.length > max && <button type="button" className="rk-nav-btn w-full mt-3" onClick={() => setMax(max + PAGE)}>{t('ap_see_more')}</button>}
    </>
  );
}
