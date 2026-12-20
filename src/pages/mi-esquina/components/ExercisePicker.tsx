import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { exercisesByGroup, type MuscleGroup } from '../lib/exercises';

interface Props {
  groups: MuscleGroup[];
  isOn: (name: string) => boolean;
  onToggle: (name: string, group: MuscleGroup) => void;
  /** Ejercicios que ya ha hecho: salen los primeros de su grupo. */
  own?: { label: string; group: MuscleGroup | 'other' }[];
}

const FIRST = 5;
const norm = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');

/** Marcar ejercicios: pocos por grupo a la vista, buscador y "Ver todos". */
export default function ExercisePicker({ groups, isOn, onToggle, own = [] }: Props) {
  const { t, i18n } = useTranslation();
  const lang: 'es' | 'en' = i18n.language === 'en' ? 'en' : 'es';
  const [query, setQuery] = useState('');
  const [all, setAll] = useState<MuscleGroup[]>([]);

  const lists = useMemo(() => {
    const q = norm(query);
    return groups.map((group) => {
      const pool = [...new Set([...own.filter((e) => e.group === group).map((e) => e.label), ...exercisesByGroup(group, lang)])];
      const found = q ? pool.filter((x) => norm(x).includes(q)) : pool;
      const full = !!q || all.includes(group);
      return { group, names: full ? found : found.slice(0, FIRST), more: !full && found.length > FIRST };
    }).filter((l) => l.names.length > 0);
  }, [groups, own, query, all, lang]);

  const row = (name: string, group: MuscleGroup) => (
    <button key={name} type="button" className="ap-item" style={{ minHeight: 48 }} aria-pressed={isOn(name)} onClick={() => onToggle(name, group)}>
      <span className="ap-item-text"><span>{name}</span></span>
      <i aria-hidden className={isOn(name) ? 'ri-checkbox-circle-fill' : 'ri-checkbox-blank-circle-line'} style={{ fontSize: 22, color: isOn(name) ? 'var(--text)' : 'var(--muted)' }} />
    </button>
  );

  return (
    <>
      <input type="search" className="ap-input mb-5" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('mc_exlib_search_ph')} aria-label={t('mc_exlib_search_ph')} />
      <div className="space-y-5">
        {lists.map((l) => (
          <div key={l.group}>
            <p className="ap-legend">{t(`mc_str_mg_${l.group}`)}</p>
            <div className="ap-list ap-list--raised">{l.names.map((name) => row(name, l.group))}</div>
            {l.more && <button type="button" className="ap-more mt-1" style={{ marginInline: 0 }} onClick={() => setAll((a) => [...a, l.group])}>{t('ap_ag_see_all')}</button>}
          </div>
        ))}
        {lists.length === 0 && query.trim() && groups[0] && (
          <button type="button" className="rk-nav-btn w-full" onClick={() => { onToggle(query.trim(), groups[0]); setQuery(''); }}>{t('ap_ag_use_name', { name: query.trim() })}</button>
        )}
      </div>
    </>
  );
}
