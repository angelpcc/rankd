import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type Fighter, type Profile } from '@/lib/supabase';
import { DISCIPLINES, LEVELS, recordOf, useTraits, WEIGHTS } from '@/lib/fighterOptions';
import BottomSheet from '@/components/base/BottomSheet';
import { ShellLoading } from './AppShell';
import { Empty, Face, Field, Item, SwitchRow } from './ui';

interface Person { fighter: Fighter; profile: Profile }
interface Filters { weight: string; level: string; country: string; available: boolean; sponsor: boolean }
const NONE: Filters = { weight: '', level: '', country: '', available: false, sponsor: false };
const PAGE = 20;
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const wantsSponsor = (x: Person) => !!x.fighter.looking_for?.includes('Patrocinio');

/**
 * Buscar peleadores: el mismo en el directorio, en el panel de promotoras y en
 * el de marcas. Se escribe o se elige deporte; lo demás, en Filtros. Solo salen
 * los perfiles visibles, con los verificados y los disponibles primero.
 */
export default function FighterFinder({ forBrands }: { forBrands?: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const traits = useTraits();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');
  const [sport, setSport] = useState('');
  const [f, setF] = useState<Filters>(NONE);
  const [sheet, setSheet] = useState(false);
  const [max, setMax] = useState(PAGE);

  const load = useCallback(async () => {
    setFailed(false);
    const { data: fighters, error } = await supabase.from('fighters').select('*').eq('is_public', true).order('created_at', { ascending: false });
    if (error) { setFailed(true); return; }
    if (!fighters?.length) { setPeople([]); return; }
    const { data: profiles, error: e2 } = await supabase.from('profiles').select('*').in('id', fighters.map((x) => x.profile_id));
    if (e2) { setFailed(true); return; }
    const by = new Map((profiles || []).map((p) => [p.id, p as Profile]));
    setPeople((fighters as Fighter[]).flatMap((x) => { const p = by.get(x.profile_id); return p?.full_name?.trim() ? [{ fighter: x, profile: p }] : []; }));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const shown = useMemo(() => {
    const words = plain(q).split(/\s+/).filter(Boolean);
    const score = (x: Person) => (forBrands && wantsSponsor(x) ? 4 : 0) + (x.profile.verified ? 2 : 0) + (x.fighter.is_available ? 1 : 0);
    return (people || []).filter((x) => {
      const { fighter: a, profile: p } = x;
      if ((sport && a.discipline !== sport) || (f.weight && a.weight_class !== f.weight) || (f.level && a.experience_level !== f.level)) return false;
      if ((f.country && a.nationality?.trim() !== f.country) || (f.available && !a.is_available) || (f.sponsor && !wantsSponsor(x))) return false;
      const hay = plain([p.full_name, a.nickname, a.gym, a.nationality, p.location].filter(Boolean).join(' '));
      return words.every((w) => hay.includes(w));
    }).sort((a, b) => score(b) - score(a));
  }, [people, q, sport, f, forBrands]);

  if (failed) return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />;
  if (!people) return <ShellLoading />;

  const sports = DISCIPLINES.filter((d) => people.some((x) => x.fighter.discipline === d));
  const countries = [...new Set(people.map((x) => x.fighter.nationality?.trim()).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b));
  const on = Object.values(f).filter(Boolean).length;
  const clear = () => { setQ(''); setSport(''); setF(NONE); };
  const pick = (v: Partial<Filters>) => { setF({ ...f, ...v }); setMax(PAGE); };
  const select = (k: 'weight' | 'country', label: string, values: string[]) => (
    <Field label={label}>
      <select className="ap-input" value={f[k]} onChange={(e) => pick({ [k]: e.target.value })}>
        <option value="">{t('ap_of_any')}</option>
        {values.map((v) => <option key={v} value={v}>{v}</option>)}
      </select>
    </Field>
  );

  return (
    <>
      <div className="flex gap-2 mb-3">
        <input type="search" className="ap-input flex-1 min-w-0" value={q} placeholder={t('ap_pe_search')} aria-label={t('ap_pe_search')} onChange={(e) => { setQ(e.target.value); setMax(PAGE); }} />
        <button type="button" className="rk-nav-btn" onClick={() => setSheet(true)}>{t('ap_pe_filters')}{on > 0 && ` (${on})`}</button>
      </div>
      {sports.length > 1 && (
        <div className="ap-chips ap-chips--row">
          {['', ...sports].map((d) => <button key={d || 'all'} type="button" aria-pressed={sport === d} onClick={() => { setSport(d); setMax(PAGE); }}>{d ? t(`disc_${d}`) : t('ap_pe_all')}</button>)}
        </div>
      )}

      {shown.length === 0 ? (
        <Empty icon="ri-user-search-line" title={t(people.length ? 'ap_pe_none' : 'ap_pe_empty')} text={t(people.length ? 'ap_pe_none_text' : 'ap_pe_empty_text')} action={people.length ? t('ap_pe_clear') : undefined} onAction={clear} />
      ) : (
        <div className="ap-list">
          {shown.slice(0, max).map(({ fighter: x, profile: p }) => (
            <Item key={x.id} lead={<Face name={p.full_name} src={p.avatar_url} />}
              label={<>{p.full_name}{p.verified && <i aria-label={t('vp_verified')} className="ri-verified-badge-fill ap-verified" />}</>}
              hint={<><span className="ap-cut">{traits(x)}</span><span className="ap-cut">{[x.is_available && t('ap_pe_available'), p.location || x.nationality].filter(Boolean).join(' · ')}</span></>}
              value={x.wins + x.losses + x.draws > 0 ? <b className="ap-rec">{recordOf(x)}</b> : undefined} onClick={() => navigate(`/fighter/${x.id}`)} />
          ))}
        </div>
      )}
      {shown.length > max && <button type="button" className="rk-nav-btn w-full mt-3" onClick={() => setMax(max + PAGE)}>{t('ap_see_more')}</button>}

      <BottomSheet open={sheet} onClose={() => setSheet(false)} title={t('ap_pe_filters')}
        footer={(
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="rk-nav-btn" disabled={!on} onClick={() => setF(NONE)}>{t('ap_pe_clear')}</button>
            <button type="button" className="rk-cta" onClick={() => setSheet(false)}>{t('ap_pe_show', { count: shown.length })}</button>
          </div>
        )}>
        <div className="space-y-5">
          <div className="ap-list ap-list--raised">
            <SwitchRow label={t('ap_pe_only_available')} on={f.available} onChange={(v) => pick({ available: v })} />
            <SwitchRow label={t('ap_pe_only_sponsor')} on={f.sponsor} onChange={(v) => pick({ sponsor: v })} />
          </div>
          <div>
            <p className="ap-legend">{t('dash_exp_level')}</p>
            <div className="ap-chips">{['', ...LEVELS].map((v) => <button key={v || 'any'} type="button" aria-pressed={f.level === v} onClick={() => pick({ level: v })}>{v ? t(`exp_${v}`) : t('ap_of_any')}</button>)}</div>
          </div>
          {select('weight', t('dash_weight_class'), WEIGHTS)}
          {countries.length > 1 && select('country', t('ap_pe_country'), countries)}
        </div>
      </BottomSheet>
    </>
  );
}
