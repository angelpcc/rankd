// ════════════════════════════════════════════════════════════════
// RANKD · Registrar cada deporte por lo que de verdad es
//
// ── EL PROBLEMA ──
//
// Registrar un Hyrox pedía "duración" y "rondas". Con "75 minutos, 8 rondas"
// no se puede comparar nada: no sabes dónde se te fue la carrera, ni cuánto
// moviste en el trineo, ni si el remo fue mejor que el mes pasado. Y un WOD de
// CrossFit no es una duración: es un FORMATO con su resultado propio, y el
// resultado que cuenta cambia según el formato.
//
// Y no es solo cosa de esos dos: una natación sin el estilo ni el largo de la
// piscina tampoco se compara con la de la semana pasada —1500 m a crol en una
// de 50 no es lo mismo que 1500 a braza en una de 25— y un remo sin el ritmo
// por 500 m ni las paladas es un número de metros suelto.
//
// ── LA REGLA ──
//
// Se pide el dato que MIDE ese deporte, no un dato genérico que valga para
// todos. En un AMRAP se piden rondas y repeticiones (la duración la dices tú al
// empezar: preguntarla no mide nada). En un For Time se pide el tiempo (las
// repeticiones son fijas). Preguntar el dato equivocado es la forma más rápida
// de que un registro no sirva dentro de un mes.
//
// Lo que sabe de cada deporte vive en `lib/sportSpecs.ts`. Aquí solo se pinta.
// ════════════════════════════════════════════════════════════════

import { useTranslation } from 'react-i18next';
import {
  HYROX_DIVISIONS, HYROX_STATIONS, WODS_CONOCIDOS, WOD_FORMATS,
  camposDe, hyroxKg, usaHyrox, usaWod, wodFormat,
  type ActivityDetail, type ExtraField, type GenericDetail,
  type HyroxDetail, type HyroxDivision, type WodDetail,
} from '../lib/sportSpecs';

interface Props {
  kind: string;
  value: ActivityDetail | null;
  onChange: (d: ActivityDetail | null) => void;
}

/** "7:30" → 450. Vacío o ilegible → undefined, que es "no lo apunté". */
function mmssASeg(s: string): number | undefined {
  const t = s.trim();
  if (!t) return undefined;
  const m = t.match(/^(\d{1,3})[:'.](\d{1,2})$/);
  if (m) return parseInt(m[1], 10) * 60 + Math.min(59, parseInt(m[2], 10));
  const solo = t.match(/^(\d{1,4})$/);
  // Un número suelto son MINUTOS: nadie apunta "450" queriendo decir 7:30.
  return solo ? parseInt(solo[1], 10) * 60 : undefined;
}

function segAMmss(n?: number): string {
  if (!n || n <= 0) return '';
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

const campo = 'ap-input';

export default function SportDetailFields({ kind, value, onChange }: Props) {
  const { t } = useTranslation();
  if (usaHyrox(kind)) return <Hyrox value={value as HyroxDetail | null} onChange={onChange} t={t} />;
  if (usaWod(kind)) return <Wod value={value as WodDetail | null} onChange={onChange} t={t} />;
  const campos = camposDe(kind);
  if (campos.length === 0) return null;
  return <Generico campos={campos} value={value as GenericDetail | null} onChange={onChange} t={t} />;
}

type TFn = (k: string, o?: Record<string, unknown>) => string;

// ── EL RESTO DE DEPORTES ─────────────────────────────────────────

/**
 * Pinta los dos o tres campos propios de un deporte cualquiera.
 *
 * Uno solo para los catorce, movido por la lista de `sportSpecs`. Hacer un
 * formulario por deporte sería catorce sitios donde arreglar el mismo fallo, y
 * añadir un deporte dejaría de ser añadir una línea.
 */
function Generico({ campos, value, onChange, t }: {
  campos: ExtraField[]; value: GenericDetail | null;
  onChange: (d: ActivityDetail | null) => void; t: TFn;
}) {
  const d: GenericDetail = value || { sport: 'generic', values: {} };
  const set = (id: string, v: string | number | undefined) => {
    const values = { ...d.values };
    // Vacío no se guarda: un cero o una cadena vacía apuntados sin querer se
    // leerían luego como un dato real ("0 W de media").
    if (v === undefined || v === '') delete values[id];
    else values[id] = v;
    onChange(Object.keys(values).length ? { sport: 'generic', values } : null);
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      {campos.map((c) => (
        <div key={c.id} className={c.wide ? 'col-span-2' : ''}>
          <p className="ap-legend">{t(c.labelKey)}</p>

          {c.type === 'choice' ? (
            <div className="ap-chips">
              {(c.options || []).map((o) => {
                const on = d.values[c.id] === o;
                return (
                  <button key={o} type="button" aria-pressed={on} onClick={() => set(c.id, on ? undefined : o)}>
                    <span className="inline-block first-letter:uppercase">{t(o)}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="relative">
              <input
                inputMode={c.type === 'number' ? 'decimal' : 'text'}
                placeholder={c.placeholder}
                defaultValue={c.type === 'time' ? segAMmss(d.values[c.id] as number) : (d.values[c.id] ?? '')}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (c.type === 'time') set(c.id, mmssASeg(v));
                  else if (c.type === 'number') set(c.id, v ? Number(v.replace(',', '.')) : undefined);
                  else set(c.id, v || undefined);
                }}
                className={campo} style={{ paddingRight: c.unit ? 48 : undefined }} />
              {c.unit && (
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sm pointer-events-none" style={{ color: 'var(--muted)' }}>
                  {c.unit}
                </span>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── HYROX ────────────────────────────────────────────────────────

function Hyrox({ value, onChange, t }: { value: HyroxDetail | null; onChange: (d: ActivityDetail | null) => void; t: TFn }) {
  const d: HyroxDetail = value || { sport: 'hyrox', stations: [] };
  const div: HyroxDivision = d.division || 'open_m';

  const estacion = (id: string) => d.stations.find((s) => s.id === id) || { id };
  const set = (id: string, patch: { seconds?: number; kg?: number }) => {
    const resto = d.stations.filter((s) => s.id !== id);
    onChange({ ...d, division: div, stations: [...resto, { ...estacion(id), ...patch }] });
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="ap-legend">{t('mc_sp_hx_division')}</p>
        {/* La división manda los pesos estándar. Va primero porque cambia lo
            que se sugiere en cada trineo de abajo. */}
        <div className="ap-chips">
          {HYROX_DIVISIONS.map((o) => (
            <button key={o.value} type="button" aria-pressed={div === o.value} onClick={() => onChange({ ...d, division: o.value, stations: d.stations })}>
              {t(o.labelKey)}
            </button>
          ))}
        </div>
      </div>

      <p className="ap-sub">{t('mc_sp_hx_intro')}</p>

      <div className="ap-list ap-list--raised">
        {HYROX_STATIONS.map((st, i) => {
          const log = estacion(st.id);
          const estandar = hyroxKg(st, div);
          return (
            <div key={st.id} className="st-done">
              <div className="flex items-center gap-2.5">
                                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white leading-tight">{t(st.labelKey)}</p>
                  <p className="text-[10px] text-zinc-500 leading-tight">
                    {st.metric === 'reps' ? t('mc_sp_reps_n', { n: st.reps?.m ?? 0 }) : `${st.meters} m`}
                    {st.hintKey ? ` · ${t(st.hintKey)}` : ''}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <label className="block">
                  <span className="ap-legend" style={{ fontWeight: 400, color: 'var(--muted)' }}>{t('mc_sp_time')}</span>
                  <input inputMode="numeric" placeholder="4:30" defaultValue={segAMmss(log.seconds)}
                    onBlur={(e) => set(st.id, { seconds: mmssASeg(e.target.value) })}
                    className={campo} />
                </label>
                {estandar !== undefined && (
                  <label className="block">
                    <span className="ap-legend" style={{ fontWeight: 400, color: 'var(--muted)' }}>{t('mc_sp_kg')}</span>
                    <input inputMode="decimal" placeholder={String(estandar)} defaultValue={log.kg ?? ''}
                      onBlur={(e) => set(st.id, { kg: e.target.value ? Number(e.target.value.replace(',', '.')) : undefined })}
                      className={campo} />
                  </label>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <label className="block">
        <span className="ap-legend">{t('mc_sp_hx_run')}</span>
        <input inputMode="numeric" placeholder="40:00" defaultValue={segAMmss(d.runSeconds)}
          onBlur={(e) => onChange({ ...d, division: div, runSeconds: mmssASeg(e.target.value) })}
          className={campo} />
        <span className="ap-sub block">{t('mc_sp_hx_run_h')}</span>
      </label>
    </div>
  );
}

// ── CROSSFIT / FUNCIONAL / CALISTENIA ────────────────────────────

function Wod({ value, onChange, t }: { value: WodDetail | null; onChange: (d: ActivityDetail | null) => void; t: TFn }) {
  const d: WodDetail = value || { sport: 'wod', format: 'amrap', movements: [] };
  const fmt = wodFormat(d.format) || WOD_FORMATS[0];

  const setMov = (i: number, patch: Partial<{ name: string; reps: number; kg: number }>) => {
    const movements = d.movements.map((m, k) => (k === i ? { ...m, ...patch } : m));
    onChange({ ...d, movements });
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="ap-legend">{t('mc_sp_wod_format')}</p>
        {/* El formato primero porque decide QUÉ resultado se pide abajo. */}
        <div className="ap-chips">
          {WOD_FORMATS.map((f) => (
            <button key={f.id} type="button" aria-pressed={d.format === f.id} onClick={() => onChange({ ...d, format: f.id })}>{t(f.labelKey)}</button>
          ))}
        </div>
        <p className="ap-sub mt-2 first-letter:uppercase">{t(fmt.descKey)}</p>
      </div>

      {/* Los clásicos, para no teclear "21-15-9 thrusters y dominadas" cada vez
          que haces Fran. Rellenan formato, tope y movimientos de una vez. */}
      <div>
        <p className="ap-legend">{t('mc_sp_wod_known')}</p>
        <div className="ap-chips">
          {WODS_CONOCIDOS.map((w) => (
            <button key={w.name} type="button" aria-pressed={d.name === w.name}
              onClick={() => onChange({ ...d, name: w.name, format: w.format, capMin: w.capMin, movements: w.movements.map((m) => ({ ...m })) })}
              >
              {w.name}
            </button>
          ))}
        </div>
      </div>

      {fmt.timed && (
        <label className="block">
          <span className="ap-legend">{t('mc_sp_wod_cap')}</span>
          <input inputMode="numeric" placeholder="20" defaultValue={d.capMin ?? ''}
            onBlur={(e) => onChange({ ...d, capMin: e.target.value ? parseInt(e.target.value, 10) : undefined })}
            className={campo} />
        </label>
      )}

      {/* ── Movimientos ── */}
      <div>
        <p className="ap-legend">{t('mc_sp_wod_movements')}</p>
        <div className="space-y-1.5">
          {d.movements.map((m, i) => (
            <div key={i} className="flex gap-1.5 items-center">
              <input value={m.name} onChange={(e) => setMov(i, { name: e.target.value })}
                placeholder={t('mc_sp_wod_mov_ph')} className={`${campo} flex-1 min-w-0`} />
              <input inputMode="numeric" defaultValue={m.reps ?? ''} placeholder={t('mc_sp_reps')}
                onBlur={(e) => setMov(i, { reps: e.target.value ? parseInt(e.target.value, 10) : undefined })}
                className={campo} style={{ width: 74, flex: 'none' }} />
              <input inputMode="decimal" defaultValue={m.kg ?? ''} placeholder="kg"
                onBlur={(e) => setMov(i, { kg: e.target.value ? Number(e.target.value.replace(',', '.')) : undefined })}
                className={campo} style={{ width: 70, flex: 'none' }} />
              <button type="button" onClick={() => onChange({ ...d, movements: d.movements.filter((_, k) => k !== i) })}
                aria-label={t('mc_sp_wod_mov_del')}
                className="ap-icon">
                <i className="ri-close-line" />
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => onChange({ ...d, movements: [...d.movements, { name: '' }] })}
          className="rk-nav-btn mt-2">
          <i className="ri-add-line" />{t('mc_sp_wod_mov_add')}
        </button>
      </div>

      {/* ── El resultado, en la unidad que pida ESTE formato ── */}
      <div>
        <p className="ap-legend">{t('mc_sp_wod_result')}</p>
        {fmt.result === 'rounds_reps' && (
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="ap-legend" style={{ fontWeight: 400, color: 'var(--muted)' }}>{t('mc_sp_wod_rounds')}</span>
              <input inputMode="numeric" defaultValue={d.rounds ?? ''} placeholder="12"
                onBlur={(e) => onChange({ ...d, rounds: e.target.value ? parseInt(e.target.value, 10) : undefined })}
                className={campo} />
            </label>
            <label className="block">
              <span className="ap-legend" style={{ fontWeight: 400, color: 'var(--muted)' }}>{t('mc_sp_extra_reps')}</span>
              <input inputMode="numeric" defaultValue={d.extraReps ?? ''} placeholder="7"
                onBlur={(e) => onChange({ ...d, extraReps: e.target.value ? parseInt(e.target.value, 10) : undefined })}
                className={campo} />
            </label>
          </div>
        )}
        {fmt.result === 'time' && (
          <input inputMode="numeric" defaultValue={segAMmss(d.seconds)} placeholder="8:45"
            onBlur={(e) => onChange({ ...d, seconds: mmssASeg(e.target.value) })}
            className={campo} />
        )}
        {fmt.result === 'reps' && (
          <input inputMode="numeric" defaultValue={d.reps ?? ''} placeholder="120"
            onBlur={(e) => onChange({ ...d, reps: e.target.value ? parseInt(e.target.value, 10) : undefined })}
            className={campo} />
        )}
        {fmt.result === 'load' && (
          <input inputMode="decimal" defaultValue={d.kg ?? ''} placeholder="80"
            onBlur={(e) => onChange({ ...d, kg: e.target.value ? Number(e.target.value.replace(',', '.')) : undefined })}
            className={campo} />
        )}
      </div>
    </div>
  );
}
