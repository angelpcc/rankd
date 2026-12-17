import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

export interface HubTab {
  id: string;
  labelKey: string;
  icon: string;
}

interface Props {
  tabs: HubTab[];
  active: string;
  onChange: (id: string) => void;
  color?: string;
}

export default function HubTabs({ tabs, active, onChange }: Props) {
  const { t } = useTranslation();
  const activaRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    activaRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [active]);

  return (
    <div className="rs-hub-tabs rk-noscroll-x">
      <div role="tablist">
        {tabs.map((tab) => {
          const on = tab.id === active;
          return (
            <button key={tab.id} ref={on ? activaRef : undefined} type="button" role="tab"
              aria-selected={on} onClick={() => onChange(tab.id)}>
              <i aria-hidden className={tab.icon} />
              {t(tab.labelKey)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
