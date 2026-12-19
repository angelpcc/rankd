import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingColumn, isMissingTable } from '@/lib/dbState';
import VoiceButton from '@/components/feature/VoiceButton';
import BottomSheet from '@/components/base/BottomSheet';
import { ShellLoading } from '@/components/app/AppShell';
import { BlockHead, Empty } from '@/components/app/ui';
import CommonFoodPicker, { type PickedFood } from './CommonFoodPicker';
import SupplementQuickAdd from './SupplementQuickAdd';
import { reconcileDayTicks } from '../lib/planTicks';
import { isoOf } from '../lib/dayPlan';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Ha cambiado lo apuntado hoy: las cifras de arriba se releen. */
  onChange?: () => void;
}

interface Meal {
  id: string; entry_date: string; meal_type: string; description: string; calories?: number | null; created_at?: string;
}
type Macros = { calories: number; protein_g: number; carbs_g: number; fat_g: number };
interface PlanRow { id: string; payload: { slot?: string; text?: string } | null }
interface Planned { id: string; slot: string; text: string }

const SLOTS = [
  { value: 'desayuno', labelKey: 'mc_meal_breakfast', icon: 'ri-sun-line' },
  { value: 'comida', labelKey: 'mc_meal_lunch', icon: 'ri-restaurant-2-line' },
  { value: 'cena', labelKey: 'mc_meal_dinner', icon: 'ri-moon-line' },
  { value: 'snack', labelKey: 'mc_meal_snack', icon: 'ri-cup-line' },
];
const COLS = 'id, entry_date, meal_type, description, calories, created_at';
const todayISO = () => isoOf(new Date());

/** La franja que toca por la hora que es: una pregunta menos. */
function slotNow(): string {
  const h = new Date().getHours();
  return h < 11 ? 'desayuno' : h < 17 ? 'comida' : h < 20 ? 'snack' : 'cena';
}

/**
 * Diario de comidas. La pantalla enseña el día entero, franja a franja; apuntar
 * se hace en una hoja que sube desde abajo, con lo de siempre a un toque.
 */
export default function MealLog({ profile, showToast, onChange }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [meals, setMeals] = useState<Meal[]>([]);
  const [planned, setPlanned] = useState<Planned[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [sheet, setSheet] = useState<'add' | 'food' | 'shake' | null>(null);
  const [type, setType] = useState(slotNow);
  const [desc, setDesc] = useState('');
  const [frequent, setFrequent] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const descRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const query = (cols: string) => supabase.from('meal_entries').select(cols).eq('fighter_profile_id', profile.id)
      .order('entry_date', { ascending: false }).order('created_at', { ascending: true }).limit(80);
    let { data, error } = await query(COLS);
    // Sin la migración 0036 no hay calorías: la lista sale igual.
    if (isMissingColumn(error)) ({ data, error } = await query('id, entry_date, meal_type, description, created_at'));
    if (isMissingTable(error)) { setUnavailable(true); setLoading(false); return; }
    setMeals((data as unknown as Meal[]) || []);
    setLoading(false);
  }, [profile.id]);

  /**
   * Lo que el plan de la Agenda dice que toca comer hoy. No se escribe solo en
   * el diario: una cosa es lo que tienes que comer y otra lo que has comido.
   */
  const loadPlanned = useCallback(async () => {
    const { data } = await supabase.from('day_plan_items').select('id, payload')
      .eq('fighter_profile_id', profile.id).eq('plan_date', todayISO()).eq('kind', 'meal').eq('completed', false);
    setPlanned(((data || []) as PlanRow[])
      .map((r) => ({ id: r.id, slot: String(r.payload?.slot || ''), text: String(r.payload?.text || '').trim() }))
      .filter((r) => r.text));
  }, [profile.id]);

  /** Lo que más repites EN ESA FRANJA en los últimos 60 días. Con dos veces basta. */
  const loadFrequent = useCallback(async () => {
    const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 60);
    const { data } = await supabase.from('meal_entries').select('description')
      .eq('fighter_profile_id', profile.id).eq('meal_type', type).gte('entry_date', isoOf(cutoff)).limit(500);
    const map = new Map<string, { display: string; count: number }>();
    ((data || []) as { description: string }[]).forEach((r) => {
      const k = (r.description || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (!k) return;
      const cur = map.get(k);
      if (cur) cur.count++; else map.set(k, { display: r.description.trim(), count: 1 });
    });
    setFrequent([...map.values()].filter((v) => v.count >= 2).sort((a, b) => b.count - a.count).slice(0, 5).map((v) => v.display));
  }, [profile.id, type]);

  useEffect(() => { void load(); void loadPlanned(); }, [load, loadPlanned]);
  useEffect(() => { if (sheet === 'add') void loadFrequent(); }, [sheet, loadFrequent]);

  /** Guarda una comida en la franja elegida. Devuelve si se pudo. */
  const save = async (description: string, macros?: Macros): Promise<boolean> => {
    if (saving || !description.trim()) return false;
    setSaving(true);
    const row = { fighter_profile_id: profile.id, entry_date: todayISO(), meal_type: type, description: description.trim() };
    let { data, error } = await supabase.from('meal_entries').insert({ ...row, ...macros }).select(COLS).maybeSingle();
    if (error && isMissingColumn(error)) {
      ({ data, error } = await supabase.from('meal_entries').insert(row).select('id, entry_date, meal_type, description, created_at').maybeSingle());
    }
    setSaving(false);
    if (error || !data) { showToast(t('error_save'), 'error'); return false; }
    setMeals((prev) => [...prev, data as Meal]);
    setDesc('');
    setSheet(null);
    showToast(t('mc_meal_saved'));
    // También sale en la Agenda de ese día. Si falla, la comida ya está guardada.
    void reconcileDayTicks(profile.id, (data as Meal).entry_date);
    onChange?.();
    return true;
  };

  const eatPlanned = async (p: Planned) => {
    if (!(await save(p.text))) return;
    await supabase.from('day_plan_items').update({ completed: true }).eq('id', p.id);
    void loadPlanned();
  };

  const remove = async (m: Meal) => {
    if (!window.confirm(t('ap_delete_ask', { what: m.description }))) return;
    const { error } = await supabase.from('meal_entries').delete().eq('id', m.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setMeals((prev) => prev.filter((x) => x.id !== m.id));
    void reconcileDayTicks(profile.id, m.entry_date);
    onChange?.();
  };

  /** "Lo de siempre, pero sin el plátano": lo baja al campo para cambiarlo. */
  const edit = (text: string) => {
    // El foco, dentro del gesto: Safari de iPhone solo abre el teclado así.
    descRef.current?.focus();
    setDesc(text);
    requestAnimationFrame(() => descRef.current?.setSelectionRange(text.length, text.length));
  };

  const pastDays = useMemo(() => {
    const map = new Map<string, Meal[]>();
    meals.filter((m) => m.entry_date !== todayISO()).forEach((m) => map.set(m.entry_date, [...(map.get(m.entry_date) || []), m]));
    return [...map.entries()].slice(0, 6);
  }, [meals]);

  if (loading) return <ShellLoading />;
  if (unavailable) return <Empty icon="ri-restaurant-2-line" title={t('mc_meal_unavailable_title')} text={t('mc_meal_unavailable_desc')} />;

  const today = meals.filter((m) => m.entry_date === todayISO());
  const openAdd = (slot: string) => { setType(slot); setSheet('add'); };
  const slotLabel = t(SLOTS.find((s) => s.value === type)?.labelKey || 'mc_meal_lunch');
  const plannedHere = planned.filter((p) => p.slot === type);

  return (
    <>
      <div className="ap-list">
        {SLOTS.map((s) => {
          const items = today.filter((m) => m.meal_type === s.value);
          const todo = planned.filter((p) => p.slot === s.value);
          const kcal = items.reduce((n, m) => n + (m.calories || 0), 0);
          return (
            <div key={s.value} className="nu-slot">
              <button type="button" className="nu-slot-head" onClick={() => openAdd(s.value)}>
                <i aria-hidden className={s.icon} />
                <span>{t(s.labelKey)}</span>
                {kcal > 0 && <small>{Math.round(kcal).toLocaleString(locale)} kcal</small>}
                <i aria-hidden className="ri-add-line" />
              </button>
              {items.map((m) => (
                <div key={m.id} className="nu-meal">
                  <p>{m.description}</p>
                  <button type="button" className="ap-icon" aria-label={t('ap_delete')} onClick={() => remove(m)}><i aria-hidden className="ri-close-line" /></button>
                </div>
              ))}
              {items.length === 0 && todo.map((p) => <div key={p.id} className="nu-meal nu-meal--todo"><p>{t('ap_planned', { what: p.text })}</p></div>)}
            </div>
          );
        })}
      </div>
      <button type="button" className="rk-cta w-full mt-4" onClick={() => openAdd(slotNow())}>{t('ap_add_meal')}</button>

      {pastDays.length > 0 && (
        <details className="ap-fold mt-4">
          <summary>{t('mc_meal_past_days')}</summary>
          {pastDays.map(([date, list]) => (
            <div key={date}>
              <BlockHead title={new Date(`${date}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })} />
              <div className="ap-list px-4 py-2">
                {list.map((m) => (
                  <p key={m.id} className="nu-past"><small>{t(SLOTS.find((s) => s.value === m.meal_type)?.labelKey || 'mc_meal_lunch')}</small>{m.description}</p>
                ))}
              </div>
            </div>
          ))}
        </details>
      )}

      <BottomSheet open={sheet === 'add'} onClose={() => setSheet(null)} title={slotLabel}
        footer={<button type="button" className="rk-cta w-full" onClick={() => save(desc)} disabled={saving || !desc.trim()}>{saving ? t('dash_saving') : t('mc_save')}</button>}>
        <div className="space-y-6">
          <div className="ap-chips">
            {SLOTS.map((s) => <button key={s.value} type="button" aria-pressed={type === s.value} onClick={() => setType(s.value)}>{t(s.labelKey)}</button>)}
          </div>

          <div className="flex gap-2">
            <input ref={descRef} className="ap-input" value={desc} onChange={(e) => setDesc(e.target.value)} enterKeyHint="done"
              onKeyDown={(e) => { if (e.key === 'Enter') void save(desc); }} placeholder={t('mc_meal_ph')} aria-label={t('ap_add_meal')} />
            <VoiceButton onResult={(txt) => setDesc((prev) => (prev.trim() ? `${prev} ${txt}` : txt))} compact />
          </div>

          {plannedHere.length > 0 && (
            <div>
              <p className="ap-legend">{t('mc_meal_planned')}</p>
              <div className="ap-list ap-list--raised">
                {plannedHere.map((p) => (
                  <button key={p.id} type="button" className="ap-item" disabled={saving} onClick={() => eatPlanned(p)}>
                    <i aria-hidden className="ri-checkbox-blank-circle-line" /><span className="ap-item-text"><span>{p.text}</span></span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {frequent.length > 0 && (
            <div>
              <p className="ap-legend">{t('ap_usual')}</p>
              <div className="ap-list ap-list--raised">
                {frequent.map((f) => (
                  // Dos botones hermanos: el texto lo apunta, el lápiz lo baja al campo.
                  <div key={f} className="ap-item" style={{ cursor: 'default' }}>
                    <button type="button" className="ap-item-text text-left cursor-pointer" disabled={saving} onClick={() => save(f)}><span>{f}</span></button>
                    <button type="button" className="ap-icon" aria-label={t('mc_meal_frequent_edit')} onClick={() => edit(f)}><i aria-hidden className="ri-pencil-line" /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="ap-list ap-list--raised">
            <button type="button" className="ap-item" onClick={() => setSheet('food')}>
              <i aria-hidden className="ri-search-line" /><span className="ap-item-text"><span>{t('mc_food_picker_title')}</span><small>{t('ap_food_hint')}</small></span><i aria-hidden className="ri-arrow-right-s-line" />
            </button>
            <button type="button" className="ap-item" onClick={() => setSheet('shake')}>
              <i aria-hidden className="ri-flask-line" /><span className="ap-item-text"><span>{t('mc_bat_title')}</span><small>{t('ap_shake_hint')}</small></span><i aria-hidden className="ri-arrow-right-s-line" />
            </button>
          </div>
        </div>
      </BottomSheet>

      {sheet === 'food' && <CommonFoodPicker onPick={(f: PickedFood) => save(f.description, f)} onClose={() => setSheet('add')} />}
      {sheet === 'shake' && (
        <SupplementQuickAdd profileId={profile.id} inicial={desc || undefined} showToast={showToast} onClose={() => setSheet('add')} onAdd={(d, m) => save(d, m)} />
      )}
    </>
  );
}
