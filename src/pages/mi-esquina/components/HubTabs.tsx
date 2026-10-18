import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
export interface HubTab { id: string; labelKey: string; icon: string; }
interface Props { tabs: HubTab[]; active: string; onChange: (id: string) => void; color?: string; }

/** Section switches are buttons: consumers own their content and lifecycle. */
export default function HubTabs({ tabs, active, onChange, color }: Props) {
  const { t } = useTranslation();
  const selected = useRef<HTMLButtonElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const button = selected.current;
    const container = scroller.current;
    if (!button || !container) return;
    const target = button.getBoundingClientRect();
    const bounds = container.getBoundingClientRect();
    const delta = target.left < bounds.left ? target.left - bounds.left : target.right > bounds.right ? target.right - bounds.right : 0;
    if (delta) container.scrollBy({ left: delta, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, [active]);
  return <div ref={scroller} className="overflow-x-auto rk-noscroll-x mb-6">
    <div className="rk-hub-tabs" role="group" aria-label={t('ui_sections')}>
      {tabs.map(tab => <button key={tab.id} type="button" ref={tab.id === active ? selected : undefined}
        aria-pressed={tab.id === active} onClick={() => onChange(tab.id)} className="rk-hub-tab rk-ds-focus-ring">
        <i className={tab.icon} style={{ color: tab.id === active ? color : undefined }} aria-hidden="true" />{t(tab.labelKey)}
      </button>)}
    </div>
  </div>;
}
