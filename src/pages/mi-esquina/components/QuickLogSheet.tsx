// ════════════════════════════════════════════════════════════════
// RANKD · Registro rápido
//
// Lo abre el botón Registrar de la barra, desde cualquier pantalla. El peso y
// el agua se apuntan aquí mismo, porque son un número y un toque. Lo demás
// lleva directo a su pantalla, en una cuadrícula que cabe entera.
// ════════════════════════════════════════════════════════════════

import { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Profile } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import DailyCheckin from './DailyCheckin';
import { IconTile } from '@/components/app/Tiles';
import { guardarPesoHoy, leerAgua, leerPeso, sumarAgua } from '../lib/quickLog';

export type QuickDestino =
  | { s: 'nutricion'; tab: 'diario' }
  | { s: 'fuerza' }
  | { s: 'actividad' }
  | { s: 'sparring' }
  | { s: 'combos' }
  | { s: 'timer' };

interface Props {
  open: boolean;
  onClose: () => void;
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Lleva a la pantalla de registro de lo elegido. */
  onGo: (d: QuickDestino) => void;
  /** Algo se ha guardado desde aquí: el Resumen tiene que releer. */
  onLogged: () => void;
}

export default function QuickLogSheet({ open, onClose, profile, showToast, onGo, onLogged }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [peso, setPeso] = useState('');
  const [ultimo, setUltimo] = useState<number | null>(null);
  const [deHoy, setDeHoy] = useState(false);
  const [guardandoPeso, setGuardandoPeso] = useState(false);
  const [agua, setAgua] = useState<number | null>(null);
  const [readError, setReadError] = useState(false);
  const [retryRead, setRetryRead] = useState(0);
  const waterLock = useRef(false);
  const [savingWater, setSavingWater] = useState(false);
  const [checkin, setCheckin] = useState(false);

  // Se lee al abrir: lo de hoy puede haber cambiado desde otra pantalla.
  useEffect(() => {
    if (!open) return;
    let alive = true;
    setReadError(false); setPeso(''); setCheckin(false); setAgua(null); setUltimo(null); setDeHoy(false);
    leerPeso(profile.id).then((p) => { if (alive) { setUltimo(p.ultimo); setDeHoy(p.deHoy); } }).catch(() => { if (alive) setReadError(true); });
    leerAgua(profile.id).then((ml) => { if (alive) setAgua(ml); }).catch(() => { if (alive) setReadError(true); });
    return () => { alive = false; };
  }, [open, profile.id, retryRead]);

  const guardarPeso = async () => {
    const kg = parseFloat(peso.replace(',', '.'));
    if (!kg) return;
    setGuardandoPeso(true);
    const ok = await guardarPesoHoy(profile.id, kg).catch(() => false);
    setGuardandoPeso(false);
    if (!ok) { showToast(t('error_save'), 'error'); return; }
    const d = ultimo != null && !deHoy ? +(kg - ultimo).toFixed(1) : 0;
    showToast(d
      ? t('mc_ql_weight_saved_delta', { n: kg, d: `${d > 0 ? '+' : ''}${d}` })
      : t('mc_ql_weight_saved', { n: kg }));
    setUltimo(kg); setDeHoy(true); setPeso('');
    onLogged();
  };

  const beber = async (ml: number) => {
    if (waterLock.current || agua == null) return;
    waterLock.current = true; setSavingWater(true);
    const antes = agua;
    setAgua(Math.min(10000, agua + ml));
    try {
      const total = await sumarAgua(profile.id, ml);
      if (total == null) throw new Error('water-save');
      setAgua(total); onLogged();
    } catch { setAgua(antes); showToast(t('error_save'), 'error'); }
    finally { waterLock.current = false; setSavingWater(false); }
  };

  const ir = (d: QuickDestino) => { onClose(); onGo(d); };

  return (
    <BottomSheet open={open} onClose={onClose} title={t(checkin ? 'mc_ql_checkin' : 'mc_ql_title')}>
      {readError && (
        <div className="ap-note mb-4" role="status">
          <i aria-hidden className="ri-error-warning-line" />
          <span className="flex-1">{t('mc_state_error')}</span>
          <button className="ap-more" onClick={() => setRetryRead((n) => n + 1)}>{t('mc_state_retry')}</button>
        </div>
      )}

      {checkin ? (
        <DailyCheckin profile={profile} showToast={(m, ty) => { showToast(m, ty); if (ty !== 'error') { onLogged(); onClose(); } }} />
      ) : (
        <div className="space-y-6">
          <form onSubmit={(e) => { e.preventDefault(); guardarPeso(); }}>
            <label htmlFor="ql-peso" className="ap-legend" style={{ display: 'flex', justifyContent: 'space-between' }}>
              {t('mc_ql_weight')}
              <span style={{ color: 'var(--muted)', fontWeight: 400 }}>
                {ultimo != null ? t(deHoy ? 'mc_ql_weight_today' : 'mc_ql_weight_last', { n: ultimo.toLocaleString(locale) }) : ''}
              </span>
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <input id="ql-peso" value={peso} onChange={(e) => setPeso(e.target.value.replace(/[^0-9.,]/g, '').slice(0, 5))}
                  inputMode="decimal" autoComplete="off"
                  placeholder={ultimo != null ? ultimo.toLocaleString(locale) : '75'}
                  className="ap-input ap-input--num" style={{ minHeight: 56, paddingRight: 44 }} />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm" style={{ color: 'var(--muted)' }}>kg</span>
              </div>
              <button type="submit" disabled={!peso || guardandoPeso} className={peso ? 'rk-cta' : 'rk-nav-btn'} style={{ minHeight: 56 }}>
                {guardandoPeso ? t('mc_saving') : t('mc_save')}
              </button>
            </div>
          </form>

          <div className="flex items-center gap-2">
            <p className="flex-1 min-w-0">
              <span className="ap-legend" style={{ marginBottom: 1 }}>{t('mc_ql_water')}</span>
              <span className="text-sm" style={{ color: 'var(--muted)' }}>
                {agua == null ? '…' : t('mc_ql_water_today', { n: (agua / 1000).toLocaleString(locale, { maximumFractionDigits: 2 }) })}
              </span>
            </p>
            {[250, 500].map((ml) => (
              <button key={ml} onClick={() => beber(ml)} disabled={savingWater || agua == null} aria-busy={savingWater} className="rk-nav-btn whitespace-nowrap">
                +{ml} ml
              </button>
            ))}
          </div>

          <div className="ti-three ti-raised">
            <IconTile icon="ri-weight-line" label={t('mc_ql_strength')} onClick={() => ir({ s: 'fuerza' })} />
            <IconTile icon="ri-run-line" label={t('mc_ql_cardio')} onClick={() => ir({ s: 'actividad' })} />
            <IconTile icon="ri-restaurant-line" label={t('mc_ql_meal')} onClick={() => ir({ s: 'nutricion', tab: 'diario' })} />
            <IconTile icon="ri-pulse-line" label={t('mc_ql_checkin')} onClick={() => setCheckin(true)} />
            <IconTile icon="ri-timer-line" label={t('ap_ho2_timer')} onClick={() => ir({ s: 'timer' })} />
            {profile.athlete_mode === 'hobby'
              ? <IconTile icon="ri-boxing-line" label={t('ap_tm_combos')} onClick={() => ir({ s: 'combos' })} />
              : <IconTile icon="ri-boxing-line" label={t('mc_rg_sparring')} onClick={() => ir({ s: 'sparring' })} />}
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
