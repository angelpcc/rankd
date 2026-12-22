import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { writeDroppingMissingColumns } from '@/lib/dbState';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import { isViewingAs } from '@/lib/viewAs';
import { isoOf } from '@/lib/week';
import { PageLoading } from '@/components/app/AppShell';
import { showToast } from '@/components/app/toast';
import { ScreenHead } from '@/components/app/ui';
import { loadBoxingById, toTimerConfig, touchBoxingSession, type BoxingSession } from '@/pages/mi-esquina/lib/boxing';
import CombosScreen from './components/combos/CombosScreen';
import { EMPTY_DRAFT, tokensOf, type Draft } from './components/combos/strikes';
import RinconRunner, { type RinconSummary } from './components/RinconRunner';
import RinconSetup from './components/RinconSetup';
import { TimerTabs, type TimerTab } from './components/TimerParts';
import TimerRunner from './components/TimerRunner';
import TimerSetup from './components/TimerSetup';
import { roundComboParts } from './lib/combos';
import {
  RINCON_FACTORY_COMBOS, loadCustomCombos as loadRinconCombos, loadRinconConfig, loadRinconPresets, loadTimerMode,
  saveCustomCombos as saveRinconCombos, saveRinconConfig, saveRinconPresets, saveTimerMode,
  type RinconCombo, type RinconConfig, type RinconPreset, type TimerMode,
} from './lib/rincon';
import {
  DEFAULT_CONFIG, loadCustomCombos, loadPresets, saveCustomCombos, savePresets, totalWorkSeconds,
  type CustomCombo, type Discipline, type Preset, type TimerConfig,
} from './lib/session';
import { armTimerAudio, timerSounds } from './lib/sounds';

const DISCIPLINES: Discipline[] = ['boxing', 'mma', 'kickboxing', 'muay_thai'];

/** Lista guardada en el móvil: lo que se cambia se guarda al momento. */
function useStored<T>(load: () => T[], save: (list: T[]) => void) {
  const [list, setList] = useState<T[]>(load);
  return [list, (next: T[]) => { setList(next); save(next); }] as const;
}

export default function TimerPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, profile, loading: authLoading } = useAuth();
  useSEO({ title: 'Temporizador | RANKD', description: 'Temporizador de asaltos con cambios de ritmo y combinaciones cantadas por voz.' });

  const [mode, setMode] = useState<TimerMode>(loadTimerMode);
  const [phase, setPhase] = useState<'setup' | 'run'>('setup');
  const [muted, setMuted] = useState(false);

  // Un entreno ya preparado llega por la dirección (?session=<id>) y no por el
  // estado de navegación: así no se pierde al recargar.
  // Las Combinaciones también van en la dirección (?ver=combinaciones): se llega
  // directo desde Hoy y desde Registrar.
  const [params, setParams] = useSearchParams();
  const inCombos = params.get('ver') === 'combinaciones';
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const boxingId = params.get('session');
  const [boxing, setBoxing] = useState<BoxingSession | null>(null);

  const [config, setConfig] = useState<TimerConfig>(() => ({ ...DEFAULT_CONFIG, combos: [] }));
  const [presets, setPresets] = useStored<Preset>(loadPresets, savePresets);
  const [custom, setCustom] = useStored<CustomCombo>(loadCustomCombos, saveCustomCombos);
  const [discipline, setDiscipline] = useState<Discipline>();

  const [voice, setVoice] = useState<RinconConfig>(loadRinconConfig);
  const [voiceCustom, setVoiceCustom] = useStored<RinconCombo>(loadRinconCombos, saveRinconCombos);
  const [voicePresets, setVoicePresets] = useStored<RinconPreset>(loadRinconPresets, saveRinconPresets);
  const voiceCombos = [...RINCON_FACTORY_COMBOS, ...voiceCustom];

  useEffect(() => { if (!authLoading && !user && !isViewingAs()) navigate('/esquina'); }, [authLoading, user, navigate]);
  useEffect(() => armTimerAudio(), []);
  useEffect(() => { saveRinconConfig(voice); }, [voice]);

  // Deja el temporizador listo, pero NO arranca solo: empezar lo decide la persona.
  useEffect(() => {
    if (!boxingId || !profile?.id) return;
    let alive = true;
    loadBoxingById(profile.id, boxingId).then((s) => {
      if (!alive || !s) return;
      setBoxing(s);
      setConfig(toTimerConfig(s));
      setMode('classic');
      setPhase('setup');
    });
    return () => { alive = false; };
  }, [boxingId, profile?.id]);

  useEffect(() => {
    if (!profile?.id) return;
    supabase.from('fighters').select('discipline').eq('profile_id', profile.id).maybeSingle()
      .then(({ data }) => { const d = data?.discipline as Discipline; if (DISCIPLINES.includes(d)) setDiscipline(d); });
  }, [profile?.id]);

  /** Queda en Actividad como boxeo y marca lo previsto en la Agenda para hoy. */
  const save = useCallback(async (s: { minutes: number; rounds: number; roundSec: number; note: string | null }): Promise<boolean> => {
    if (!profile?.id) return false;
    const today = isoOf(new Date());
    const { result } = await writeDroppingMissingColumns([{
      fighter_profile_id: profile.id, session_date: today, kind: 'boxeo', duration_min: Math.max(1, s.minutes),
      rounds: s.rounds, round_duration_sec: s.roundSec, note: s.note?.slice(0, 500) || null,
    }], (rows) => supabase.from('activity_sessions').insert(rows), ['fighter_profile_id', 'session_date', 'kind', 'duration_min']);
    if (result.error) { showToast(t('error_save'), 'error'); return false; }
    import('@/pages/mi-esquina/lib/planTicks').then((m) => m.reconcileDayTicks(profile.id, today)).catch(() => { /* sin Agenda en esta base: da igual */ });
    return true;
  }, [profile?.id, t]);

  const saveClassic = async () => {
    if (boxing) {
      const ok = await save({ minutes: Math.round((boxing.rounds * boxing.roundSec) / 60) + boxing.warmupMin + boxing.cooldownMin, rounds: boxing.rounds, roundSec: boxing.roundSec, note: boxing.name });
      if (ok && profile) void touchBoxingSession(profile.id, boxing.id);
      return ok;
    }
    const texts = config.combos.slice(0, config.rounds).map((rc) => { const p = roundComboParts(rc); return p.text || p.moves.map((m) => t(`tm_move_${m}`, m)).join(', '); }).filter(Boolean);
    return save({ minutes: Math.round(totalWorkSeconds(config) / 60), rounds: config.rounds, roundSec: config.roundSec, note: texts.length ? [...new Set(texts)].slice(0, 8).join(' · ') : null });
  };
  const saveVoice = (s: RinconSummary) => save({ minutes: Math.round(s.workSec / 60), rounds: s.rounds, roundSec: s.roundSec, note: s.combos.slice(0, 8).join(' · ') || null });

  /** El Asesor reparte una combinación por asalto. Solo se puede tocar con la API activa. */
  const askAdvisor = async (): Promise<boolean> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify({ section: 'training', timerCombos: { rounds: config.rounds, discipline, prompt: '' }, messages: [{ role: 'user', content: `Prepárame ${config.rounds} asaltos con una combinación distinta para cada uno.` }] }),
      });
      const list = res.ok ? ((await res.json()) as { combos?: string[] }).combos ?? [] : [];
      if (list.length === 0) { showToast(t('tm_ai_error'), 'error'); return false; }
      setConfig((c) => ({ ...c, combos: Array.from({ length: c.rounds }, (_, i) => ({ kind: 'custom' as const, text: list[i % list.length] })) }));
      return true;
    } catch { showToast(t('tm_ai_error'), 'error'); return false; }
  };

  if (authLoading || !user || !profile) return <PageLoading />;

  const isHobby = profile.athlete_mode === 'hobby';
  const changeMode = (m: TimerTab) => {
    if (m === 'combos') { setParams({ ver: 'combinaciones' }, { replace: true }); return; }
    setMode(m); saveTimerMode(m);
    if (inCombos) setParams({}, { replace: true });
  };
  /** Abre Combinaciones; con una dada, para cambiarla. */
  const build = (c?: RinconCombo) => {
    if (c) setDraft({ id: c.id, name: c.name === c.notation ? '' : c.name, tokens: tokensOf(c) });
    setParams({ ver: 'combinaciones' });
  };
  const back = () => { if ((window.history.state as { idx?: number } | null)?.idx) navigate(-1); else navigate('/mi-esquina'); };
  const run = () => { timerSounds.muted = muted; timerSounds.unlock(); try { window.speechSynthesis?.cancel(); } catch { /* sin voz */ } setPhase('run'); };
  const shared = { muted, onToggleMute: () => setMuted((m) => !m), onExit: () => setPhase('setup') };

  const updateVoiceCustom = (c: RinconCombo) => setVoiceCustom(voiceCustom.map((x) => (x.id === c.id ? c : x)));
  const deleteVoiceCustom = (id: string) => { setVoiceCustom(voiceCustom.filter((x) => x.id !== id)); setVoice((v) => ({ ...v, comboIds: v.comboIds.filter((x) => x !== id) })); };

  if (inCombos && phase === 'setup') {
    return (
      <div className="ap tm">
        <main className="ap-main">
          <ScreenHead title={t(isHobby ? 'ap_tm_title' : 'ap_tm_combos')} onBack={back} />
          {isHobby && <TimerTabs value="combos" onChange={changeMode} withCombos />}
          <CombosScreen config={voice} combos={voiceCombos} draft={draft} onDraft={setDraft} showToast={showToast}
            onSaveCustom={(c) => setVoiceCustom([c, ...voiceCustom])} onUpdateCustom={updateVoiceCustom} onDeleteCustom={deleteVoiceCustom}
            onTrain={(c) => { setVoice((v) => ({ ...v, sport: c.sport, comboIds: [c.id] })); changeMode('rincon'); }} />
        </main>
      </div>
    );
  }

  if (mode === 'rincon') {
    return phase === 'run' ? <RinconRunner config={voice} combos={voiceCombos} onSave={saveVoice} {...shared} /> : (
      <RinconSetup mode={mode} onMode={changeMode} config={voice} onConfig={setVoice} onStart={run} onBack={back} combos={voiceCombos}
        onBuild={build} onDeleteCustom={deleteVoiceCustom} withCombos={isHobby}
        presets={voicePresets} onSavePreset={(p) => setVoicePresets([p, ...voicePresets])} onDeletePreset={(id) => setVoicePresets(voicePresets.filter((x) => x.id !== id))} showToast={showToast} />
    );
  }
  return phase === 'run' ? <TimerRunner config={config} onSave={saveClassic} {...shared} /> : (
    <TimerSetup mode={mode} onMode={changeMode} withCombos={isHobby} config={config} onConfig={setConfig} onStart={run} onBack={back} loaded={boxing} discipline={discipline}
      presets={presets} onSavePreset={(p) => setPresets([p, ...presets])} onDeletePreset={(id) => setPresets(presets.filter((x) => x.id !== id))}
      customCombos={custom} onSaveCustom={(c) => setCustom([c, ...custom])} onDeleteCustom={(id) => setCustom(custom.filter((x) => x.id !== id))} onAdvisor={askAdvisor} showToast={showToast} />
  );
}
