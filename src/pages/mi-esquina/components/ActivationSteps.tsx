import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import { loadPhysical, completeness } from '@/lib/physicalProfile';
import PhysicalProfileForm from './PhysicalProfileForm';

// Tres pasos para quien acaba de llegar, con lo que gana en cada uno.
// Desaparece cuando están hechos.

interface Props {
  profile: Profile;
  /** Nº total de sesiones registradas (viene del Resumen, ya calculado). */
  totalSessions: number;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  onDefineGoal: () => void;
  onLogFirst: () => void;
  /** Tras completar el perfil se ofrece montar el plan: en la Agenda. */
  onGoPlanificar?: () => void;
}

interface Step {
  id: 'perfil' | 'objetivo' | 'registro';
  done: boolean;
  titleKey: string;
  benefitKey: string;
  run: () => void;
}

export default function ActivationSteps({ profile, totalSessions, showToast, onDefineGoal, onLogFirst, onGoPlanificar}: Props) {
  const { t } = useTranslation();
  const [ready, setReady] = useState(false);
  const [physicalPct, setPhysicalPct] = useState(0);
  const [physicalOff, setPhysicalOff] = useState(false); // migración 0031 ausente
  const [hasPlan, setHasPlan] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const reload = useCallback(async () => {
    const [{ data: phys, unavailable }, planRes] = await Promise.all([
      loadPhysical(profile.id),
      supabase.from('objective_plans').select('id').eq('fighter_profile_id', profile.id).eq('status', 'active').limit(1).maybeSingle(),
    ]);
    setPhysicalOff(unavailable);
    setPhysicalPct(unavailable ? 100 : completeness(phys).pct);
    setHasPlan(!isMissingTable(planRes.error) && !!planRes.data);
    setReady(true);
  }, [profile.id]);

  useEffect(() => { reload(); }, [reload]);

  if (!ready) return null;

  const steps: Step[] = [
    ...(physicalOff ? [] : [{
      id: 'perfil' as const,
      done: physicalPct >= 100,
      titleKey: 'mc_act_s1_title',
      benefitKey: 'mc_act_s1_benefit',
      run: () => setFormOpen(true),
    }]),
    {
      id: 'objetivo',
      done: hasPlan,
      titleKey: 'mc_act_s2_title',
      benefitKey: 'mc_act_s2_benefit',
      run: onDefineGoal,
    },
    {
      id: 'registro',
      done: totalSessions > 0,
      titleKey: 'mc_act_s3_title',
      benefitKey: 'mc_act_s3_benefit',
      run: onLogFirst,
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  // Todo hecho → no molestamos (igual que PhysicalProfileCard con hideWhenComplete).
  if (doneCount === steps.length) return null;

  return (
    <>
      <section className="steps">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="ap-h2">{t('mc_act_title')}</h2>
          <span className="ap-sub">{t('mc_act_progress', { done: doneCount, total: steps.length })}</span>
        </div>
        <ol>
          {steps.map((s, i) => (
            <li key={s.id} data-done={s.done}>
              <button type="button" onClick={s.run} disabled={s.done && s.id !== 'perfil'}>
                <b>{s.done ? <i aria-hidden className="ri-check-line" /> : i + 1}</b>
                <span>{t(s.titleKey)}{!s.done && <small>{t(s.benefitKey)}</small>}</span>
                {!s.done && <i aria-hidden className="ri-arrow-right-s-line" />}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <PhysicalProfileForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        profileId={profile.id}
        showToast={showToast}
        onSaved={() => reload()}
        onGoPlanificar={onGoPlanificar}
      />
    </>
  );
}
