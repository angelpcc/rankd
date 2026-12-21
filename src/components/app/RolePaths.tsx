import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export type Role = 'fighter' | 'hobby' | 'gym' | 'promoter' | 'brand';

const ROLES: Record<Role, { label: string; points: [icon: string, key: string][] }> = {
  fighter: { label: 'ap_ro_fighter', points: [['ri-boxing-line', 'ap_ro_f1'], ['ri-profile-line', 'ap_ro_f2'], ['ri-megaphone-line', 'ap_ro_f3']] },
  hobby: { label: 'ap_ro_hobby', points: [['ri-boxing-line', 'ap_ro_h1'], ['ri-timer-line', 'ap_ro_h2'], ['ri-calendar-event-line', 'ap_ro_h3']] },
  gym: { label: 'ap_ro_gym', points: [['ri-group-line', 'ap_ro_g1'], ['ri-calendar-check-line', 'ap_ro_g2'], ['ri-search-line', 'ap_ro_g3']] },
  promoter: { label: 'ap_ro_promoter', points: [['ri-calendar-event-line', 'ap_ro_p1'], ['ri-search-line', 'ap_ro_p2'], ['ri-megaphone-line', 'ap_ro_p3']] },
  brand: { label: 'ap_ro_brand', points: [['ri-hand-coin-line', 'ap_ro_b1'], ['ri-store-2-line', 'ap_ro_b2'], ['ri-line-chart-line', 'ap_ro_b3']] },
};

/** Quién eres y qué haces aquí: tres líneas por tipo de cuenta. */
export default function RolePaths({ start = 'fighter' }: { start?: Role }) {
  const { t } = useTranslation();
  const [role, setRole] = useState<Role>(start);
  return (
    <>
      <div className="ap-chips ap-chips--page mb-4">
        {(Object.keys(ROLES) as Role[]).map((r) => <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(r)}>{t(ROLES[r].label)}</button>)}
      </div>
      <ul className="ho-points" aria-live="polite">
        {ROLES[role].points.map(([icon, k]) => <li key={k}><i aria-hidden className={icon} /><div><b>{t(k)}</b><p>{t(`${k}d`)}</p></div></li>)}
      </ul>
    </>
  );
}
