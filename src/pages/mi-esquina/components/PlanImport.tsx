import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ACEPTA_DOCUMENTO, LADO_DOCUMENTO, MAX_ADJUNTO_BYTES, mbDe, prepararImagen, TIPO_PDF } from '@/lib/imageInput';
import { useTranslation } from 'react-i18next';
import type { Profile } from '@/lib/supabase';
import VoiceButton from '@/components/feature/VoiceButton';
import { ACTIVITY_KINDS } from '../lib/dayPlan';
import {
  detectPlanKind, PLAN_KIND_LABEL,
  type PlanGuess, type PlanKind,
} from '../lib/planDetect';
import { emptyRoutine, parseRoutineText, saveRoutine, type Routine } from '../lib/routines';
import { emptyProtocol, parseProtocolText, saveProtocol, type Protocol } from '../lib/protocols';
import { importRoutine, checkRoutineTextImportAvailable } from '@/services/routineTextImport';
import { importProtocol, checkProtocolImportAvailable } from '@/services/protocolImport';
import PlanLanding from './PlanLanding';
import { landProtocol, landRoutine, type DayAssignment } from '../lib/planLanding';


interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Avisa de que hay algo nuevo guardado, para que las listas se recarguen. */
  onImported?: () => void;
  /** Manda el texto al planificador de semana, que ya vive en el panel padre. */
  onWeekText?: (text: string) => void;
  /** Manda el texto a la planificación de comidas. */
  onMealsText?: (text: string) => void;
  /** Lunes de la semana en la que se coloca lo importado, y el control para cambiarla. */
  weekStart: Date;
  weekSwitch: ReactNode;
}

const KINDS: PlanKind[] = ['routine', 'protocol', 'week', 'meals'];

/**
 * Prepara el archivo para mandarlo.
 *
 * Se apoya en `prepararImagen`, que es quien sabe la diferencia: una foto se
 * encoge antes de salir y un PDF viaja entero. Antes esto leía el fichero en
 * crudo, así que una foto de la cámara podía pasarse sin avisar.
 *
 * El límite real no es el de la API: es el del cuerpo de la petición, que
 * corta Vercel antes de que la IA exista (ver MAX_ADJUNTOS_B64 en
 * lib/imageInput.ts, con la medida). Por eso el tamaño se mira ya al elegir
 * el fichero, y `prepararImagen` vuelve a mirarlo por si acaso.
 */
async function prepararArchivo(file: File): Promise<{ base64: string; mediaType: string } | null> {
  // Más resolución que en un chat: aquí se fotografía un DOCUMENTO con letra
  // pequeña, y leer mal una tabla de cardio —meter la inclinación en la columna
  // de la velocidad— sale peor que pagar unos tokens de más.
  const listo = await prepararImagen(file, LADO_DOCUMENTO);
  return listo ? { base64: listo.base64, mediaType: listo.mediaType } : null;
}

/**
 * Nombre para lo importado, sacado del propio documento.
 *
 * Casi siempre la primera línea ES el título ("Rutina Push Pull Pierna",
 * "Cardio quema grasa 40'"). Si no sirve —es un número, es kilométrica— se cae
 * a un nombre genérico, que se puede cambiar luego en el editor.
 */
function nombreDesdeTexto(text: string, porDefecto: string): string {
  const primera = text.split(/\r?\n/).map((l) => l.trim()).find(Boolean) || '';
  const limpia = primera.replace(/^[#*\-•\s]+/, '').trim();
  if (limpia.length < 3 || limpia.length > 60 || /^\d+$/.test(limpia)) return porDefecto;
  return limpia;
}

/** Pegar, dictar o subir un plan. Reconoce de qué es y, si duda, pregunta. */
export default function PlanImport({ profile, showToast, onImported, onWeekText, onMealsText, weekStart, weekSwitch }: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  // Tipo elegido a mano. Mientras sea null manda lo que detecte el texto.
  const [forced, setForced] = useState<PlanKind | null>(null);
  const [activityKind, setActivityKind] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [aiRoutine, setAiRoutine] = useState(false);
  const [aiProtocol, setAiProtocol] = useState(false);
  // Foto del documento. Solo la entiende la IA: el lector del navegador lee
  // texto, no imágenes. Por eso el botón solo aparece si hay IA disponible.
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  // Lo recién importado, esperando a que se le asignen días. Una rutina y un
  // protocolo no traen fecha y la Agenda solo entiende fechas: ese dato falta y
  // se pregunta (ver PlanLanding), no se inventa.
  const [porColocar, setPorColocar] = useState<
    { routine: Routine; id: string | null } | { protocol: Protocol; id: string | null } | null
  >(null);

  useEffect(() => {
    let alive = true;
    checkRoutineTextImportAvailable().then((ok) => { if (alive) setAiRoutine(ok); });
    checkProtocolImportAvailable().then((ok) => { if (alive) setAiProtocol(ok); });
    return () => { alive = false; };
  }, []);

  // La detección se recalcula al escribir. Es puro texto, sin red: no hace
  // falta esperar a que el usuario pulse nada para decirle qué se ha entendido.
  const guess: PlanGuess | null = useMemo(
    () => (text.trim().length >= 12 ? detectPlanKind(text) : null),
    [text],
  );

  // El usuario ha pedido ver todos los tipos aunque la detección fuera clara.
  const [verTodos, setVerTodos] = useState(false);

  const kind: PlanKind | null = forced ?? (guess?.confident ? guess.kind : null);
  // Cuando el detector duda, se pregunta. La sugerencia se enseña igualmente,
  // marcada como sugerencia, para que elegir cueste un toque y no una lectura.
  const preguntando = (!!guess || !!file) && ((!forced && !guess?.confident) || verTodos);

  // Tipo de actividad para un protocolo: el detectado, el elegido a mano, o hay
  // que preguntarlo. Sin él no se puede leer la tabla (las columnas cambian
  // según sea cinta, bici o remo).
  const actKind = activityKind ?? guess?.activityKind ?? null;
  const faltaActividad = kind === 'protocol' && !actKind;

  const reset = () => {
    setText(''); setForced(null); setActivityKind(null); setVerTodos(false);
    setFile(null); if (fileRef.current) fileRef.current.value = '';
  };

  const importar = async () => {
    if (!kind || saving) return;

    // ── Semana y comidas: los resuelve el panel padre ──
    if (kind === 'week') { onWeekText?.(text); return; }
    if (kind === 'meals') { onMealsText?.(text); return; }

    setSaving(true);
    try {
      if (kind === 'routine') {
        // Con IA sale mejor (entiende tablas y abreviaturas); sin ella, el
        // lector del navegador saca lo que puede del mismo texto.
        let rutina: Routine | null = null;
        if (aiRoutine) {
          const adj = file ? await prepararArchivo(file) : null;
          const res = await importRoutine({ text: text.trim() || undefined, imageBase64: adj?.base64, mediaType: adj?.mediaType });
          if (res.routine) {
            rutina = { ...res.routine, source: 'import' } as Routine;
          } else if (res.error) {
            showToast(res.error, 'error');
          }
        }
        if (!rutina) {
          // El lector del navegador devuelve los DÍAS sueltos, no una rutina
          // entera: el envoltorio (id, nombre, origen) lo pone `emptyRoutine`.
          const parsed = parseRoutineText(text);
          if (parsed.days.length === 0) {
            showToast(t('mc_imp_no_routine'), 'error');
            setSaving(false);
            return;
          }
          rutina = { ...emptyRoutine(nombreDesdeTexto(text, t('mc_imp_default_routine'))), days: parsed.days, source: 'import' };
        }
        const guardada = await saveRoutine(profile.id, rutina);
        if (guardada.storedLocally) showToast(t('mc_imp_saved_local'));
        // El id solo existe si llegó a la base: sin él el bloque del día
        // conserva igualmente los ejercicios, solo pierde el checklist en vivo.
        setPorColocar({ routine: guardada.routine, id: guardada.storedLocally ? null : guardada.routine.id });
        setSaving(false);
        return;
      }

      if (kind === 'protocol') {
        if (!actKind) { setSaving(false); return; }
        let prot: Protocol | null = null;
        if (aiProtocol) {
          const adj = file ? await prepararArchivo(file) : null;
          const res = await importProtocol({ text: text.trim() || undefined, imageBase64: adj?.base64, mediaType: adj?.mediaType, kind: actKind });
          if (res.protocol) {
            prot = { ...res.protocol, kind: actKind, source: 'import' } as Protocol;
          } else if (res.error) {
            showToast(res.error, 'error');
          }
        }
        if (!prot) {
          const parsed = parseProtocolText(text, actKind);
          if (parsed.segments.length === 0) {
            showToast(t('mc_imp_no_protocol'), 'error');
            setSaving(false);
            return;
          }
          // Los avisos del lector ("he supuesto que la primera columna eran
          // minutos") se enseñan: son justo lo que hay que revisar después.
          if (parsed.warnings.length > 0) showToast(parsed.warnings[0]);
          prot = { ...emptyProtocol(actKind, nombreDesdeTexto(text, t('mc_imp_default_protocol'))), segments: parsed.segments, source: 'import' };
        }
        const guardado = await saveProtocol(profile.id, prot);
        if (guardado.storedLocally) showToast(t('mc_imp_saved_local'));
        setPorColocar({ protocol: guardado.protocol, id: guardado.storedLocally ? null : guardado.protocol.id });
      }
    } catch {
      showToast(t('error_save'), 'error');
    }
    setSaving(false);
  };

  /** Segundo paso: los días elegidos se convierten en bloques de la Agenda. */
  const colocarRutina = async (a: DayAssignment[]) => {
    if (!porColocar || !('routine' in porColocar)) return;
    setSaving(true);
    const r = await landRoutine(profile.id, porColocar.routine, porColocar.id, a, weekStart);
    setSaving(false);
    if (r.error) { showToast(t('error_save'), 'error'); return; }
    showToast(t('mc_land_added', { n: r.added }));
    setPorColocar(null);
    onImported?.();
    reset();
  };

  const colocarProtocolo = async (dows: number[]) => {
    if (!porColocar || !('protocol' in porColocar)) return;
    setSaving(true);
    const r = await landProtocol(profile.id, porColocar.protocol, porColocar.id, dows, weekStart);
    setSaving(false);
    if (r.error) { showToast(t('error_save'), 'error'); return; }
    showToast(t('mc_land_added', { n: r.added }));
    setPorColocar(null);
    onImported?.();
    reset();
  };

  // ── Paso 2: ¿qué días? ──
  // Sustituye a la caja mientras esté pendiente: dejar las dos a la vez
  // invitaría a pegar otra cosa encima de lo que aún no se ha colocado.
  if (porColocar) {
    return (
      <PlanLanding
        routine={'routine' in porColocar ? porColocar.routine : undefined}
        protocol={'protocol' in porColocar ? porColocar.protocol : undefined}
        saving={saving}
        weekSwitch={weekSwitch}
        onConfirmRoutine={colocarRutina}
        onConfirmProtocol={colocarProtocolo}
        // Saltar no pierde lo importado: sigue guardado y se puede colocar
        // desde la Agenda. Lo que no se hace es meterlo en días a dedo.
        onCancel={() => { setPorColocar(null); onImported?.(); reset(); }}
      />
    );
  }

  return (
    <div className="space-y-3">
      <textarea className="ap-input" style={{ padding: 14 }} rows={6} value={text} aria-label={t('mc_imp_placeholder')} placeholder={t('mc_imp_placeholder')}
        onChange={(e) => { setText(e.target.value); setForced(null); setActivityKind(null); setVerTodos(false); }} />

      <div className="flex flex-wrap items-center gap-2">
        <VoiceButton onResult={(s) => setText((p) => (p ? `${p}\n${s}` : s))} />
        {/* Un PDF o una foto solo los lee el Asesor: sin él, no se ofrecen. */}
        {(aiRoutine || aiProtocol) && (
          <>
            <input ref={fileRef} type="file" accept={ACEPTA_DOCUMENTO} hidden
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                if (f && f.size > MAX_ADJUNTO_BYTES) {
                  showToast(t('mc_chat_file_too_big', { max: mbDe(MAX_ADJUNTO_BYTES), tam: mbDe(f.size) }), 'error');
                  e.target.value = '';
                  return;
                }
                setFile(f);
              }} />
            <button type="button" className="rk-nav-btn" onClick={() => fileRef.current?.click()}>{file ? file.name.slice(0, 28) : t('mc_imp_doc')}</button>
            {file && <button type="button" className="ap-more" style={{ margin: 0 }} onClick={() => { setFile(null); if (fileRef.current) fileRef.current.value = ''; }}>{t('mc_imp_photo_clear')}</button>}
          </>
        )}
      </div>

      {/* Con dudas se pregunta; con la decisión clara se dice cuál es y se puede cambiar. */}
      {preguntando && (
        <div>
          <p className="ap-legend">{t('mc_imp_ask')}</p>
          <div className="ap-chips">
            {KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setForced(k); setVerTodos(false); }}>{t(PLAN_KIND_LABEL[k])}</button>)}
          </div>
        </div>
      )}
      {!preguntando && kind && (
        <p className="ap-sub flex items-center justify-between gap-3">
          <span>{t('mc_imp_detected')}: <strong style={{ color: 'var(--text)' }}>{t(PLAN_KIND_LABEL[kind])}</strong></span>
          <button type="button" className="ap-more" style={{ margin: 0 }} onClick={() => setVerTodos(true)}>{t('ap_pl_change')}</button>
        </p>
      )}

      {/* Sin saber la actividad no se puede leer la tabla: las columnas cambian. */}
      {faltaActividad && (
        <div>
          <p className="ap-legend">{t('mc_imp_which_activity')}</p>
          <div className="ap-chips">
            {ACTIVITY_KINDS.filter((a) => a.value !== 'otro').map((a) => <button key={a.value} type="button" onClick={() => setActivityKind(a.value)}>{t(a.labelKey)}</button>)}
          </div>
        </div>
      )}

      <button type="button" className="rk-cta w-full" onClick={importar} disabled={saving || !kind || faltaActividad}>{saving ? t('mc_saving') : t('ap_ag_next')}</button>
    </div>
  );
}
