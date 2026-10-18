import { useTranslation } from 'react-i18next';
import WorkspaceIntro from '@/design-system/components/WorkspaceIntro';

interface Props {
  name: string;
  onLog?: () => void;
  onAgenda?: () => void;
  streak: number;
  totalSessions: number;
  isHobby: boolean;
}

function slotOfDay(hour: number): 'night' | 'morning' | 'afternoon' | 'evening' {
  if (hour < 6) return 'night';
  if (hour < 13) return 'morning';
  if (hour < 21) return 'afternoon';
  return 'evening';
}

export default function GreetingLine({ name, streak, totalSessions, isHobby, onLog, onAgenda }: Props) {
  const { t, i18n } = useTranslation();
  const now = new Date();
  const locale = i18n.language.startsWith('en') ? 'en-GB' : 'es-ES';
  return <WorkspaceIntro
    eyebrow={now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}
    title={t(`mc_greet_${slotOfDay(now.getHours())}`, { name })}
    description={totalSessions === 0 ? t('mc_greet_first') : t(isHobby ? 'rf_corner_hobby' : 'rf_corner_pro')}
    image="/images/corner-editorial.webp"
    actions={<>
      {onLog && <button className="rk-btn rk-btn-primary" onClick={onLog}><i className="ri-add-line" aria-hidden />{t('mc_ql_title')}</button>}
      {onAgenda && <button className="rk-btn rk-btn-ghost" onClick={onAgenda}>{t('daily_today_plan')}<i className="ri-arrow-right-line" aria-hidden /></button>}
    </>}
    aside={streak > 0 ? <div className="rk-workspace-streak"><i className="ri-fire-line" aria-hidden /><strong>{streak}</strong><span>{t('mc_greet_pill', { count: streak })}</span></div> : undefined}
  />;
}
