import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Vuelca el total, en kilos, al campo de peso. */
  onUse: (totalKg: number) => void;
}

const BARS = [20, 15, 10];
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];

/** Cuánto pesa la barra con los discos que le has puesto a cada lado. */
export default function PlateCalculator({ open, onClose, onUse }: Props) {
  const { t } = useTranslation();
  const [bar, setBar] = useState(20);
  const [side, setSide] = useState<number[]>([]);
  const total = +(bar + side.reduce((a, p) => a + p, 0) * 2).toFixed(2);

  return (
    <BottomSheet open={open} onClose={onClose} title={t('mc_plc_title')}
      footer={<button type="button" className="rk-cta w-full" onClick={() => { onUse(total); onClose(); }}>{t('mc_plc_use', { n: total })}</button>}>
      <div className="space-y-5">
        <div>
          <p className="ap-legend">{t('mc_plc_bar_label')}</p>
          <div className="ap-chips">{BARS.map((b) => <button key={b} type="button" aria-pressed={bar === b} onClick={() => setBar(b)}>{b} kg</button>)}</div>
        </div>
        <div>
          <p className="ap-legend">{t('mc_plc_plates_label')}</p>
          <div className="ap-chips">{PLATES.map((p) => <button key={p} type="button" onClick={() => setSide((s) => [...s, p].sort((a, b) => b - a))}>+ {p}</button>)}</div>
        </div>
        {side.length > 0 && (
          <div>
            <p className="ap-legend">{t('ap_str_each_side')}</p>
            <div className="ap-chips">
              {side.map((p, i) => <button key={i} type="button" aria-label={t('ap_str_take_off', { n: p })} onClick={() => setSide((s) => s.filter((_, j) => j !== i))}>{p}<i aria-hidden className="ri-close-line" /></button>)}
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
