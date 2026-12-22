import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';
import { tokenKey } from '../../lib/rincon';
import ComboStage from './ComboStage';
import { tipsOf } from './strikes';

/** Un golpe: el muñeco en bucle, tres claves y añadirlo a la combinación. */
export default function StrikeSheet({ token, onAdd, onClose }: { token: string; onAdd: () => void; onClose: () => void }) {
  const { t } = useTranslation();
  const number = /^\d$/.test(token);
  return (
    <BottomSheet open onClose={onClose} title={`${number ? `${token} · ` : ''}${t(tokenKey(token))}`}
      footer={<button type="button" className="rk-cta w-full cb-add" onClick={onAdd}><i aria-hidden className="ri-add-line" />{t('ap_tm_demo_add')}</button>}>
      <ComboStage tokens={[token]} />
      <ul className="cb-keys">
        {tipsOf(token, t).map((x) => <li key={x}>{x}</li>)}
      </ul>
    </BottomSheet>
  );
}
