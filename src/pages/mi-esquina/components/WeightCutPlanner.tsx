import { useTranslation } from 'react-i18next';
import { fmtDecimal } from '@/lib/formatNumber';
import type { CutPlan } from '../lib/weightCut';

const COLOR = { comfortable: 'var(--ok)', ok: 'var(--text)', aggressive: 'var(--red-ink)' };
const ICON = { comfortable: 'ri-checkbox-circle-line', ok: 'ri-information-line', aggressive: 'ri-error-warning-line' };

/** El camino hasta el pesaje: a qué peso hay que llegar cada semana. */
export default function WeightCutPlanner({ plan }: { plan: CutPlan }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const figs: [string, string][] = [
    [fmtDecimal(plan.toLose), t('mc_wc_to_lose')],
    [String(plan.days), t('mc_wc_days')],
    [plan.perWeek === null ? '–' : fmtDecimal(plan.perWeek), t('mc_wc_per_week')],
  ];
  return (
    <div className="space-y-5">
      <div className="ap-figs" style={{ background: 'var(--raised)' }}>
        {figs.map(([n, l]) => <p key={l} className="ap-fig"><strong>{n}</strong><span>{l}</span></p>)}
      </div>
      <p className="ap-note" style={{ background: 'var(--raised)' }}><i aria-hidden className={ICON[plan.verdict]} style={{ color: COLOR[plan.verdict] }} /><span>{t(`mc_wc_verdict_${plan.verdict}`)}</span></p>

      <div className="ap-list ap-list--raised">
        {plan.steps.map((s) => (
          <div key={s.date.toISOString()} className="ap-item" style={{ cursor: 'default' }}>
            <span className="ap-item-text">
              <span>{s.date.toLocaleDateString(locale, { day: 'numeric', month: 'long' })}</span>
              {s.final && <small>{t('ap_w_final', { from: fmtDecimal(plan.fightWeekWeight) })}</small>}
            </span>
            <b className="pw-kg">{fmtDecimal(s.weight)} <small>kg</small></b>
          </div>
        ))}
      </div>

      <div>
        <p className="ap-legend">{t('mc_wc_fightweek_title')}</p>
        <ul className="st-tips">
          {[1, 2, 3, 4].map((n) => <li key={n}><i aria-hidden className="ri-drop-line" style={{ color: 'var(--muted)' }} />{t(`mc_wc_fw_${n}`)}</li>)}
        </ul>
      </div>
      <p className="ap-sub">{t('mc_wc_health')}</p>
    </div>
  );
}
