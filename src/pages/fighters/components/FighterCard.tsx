import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Profile, Fighter } from '@/lib/supabase';
import VerifiedBadge from '@/components/base/VerifiedBadge';

// Claves i18n para disciplina y nivel (comparten traducción en toda la app).
const disciplineKey: Record<string, string> = {
  boxing: 'disc_boxing', mma: 'disc_mma', kickboxing: 'disc_kickboxing',
  muay_thai: 'disc_muay_thai', wrestling: 'disc_wrestling', bjj: 'disc_bjj', other: 'disc_other',
};
const expKey: Record<string, string> = {
  amateur: 'exp_amateur', semi_pro: 'exp_semipro', professional: 'exp_professional',
};
const disciplineColors: Record<string, string> = {
  boxing: 'bg-red-500/12 text-red-400 border-red-500/25',
  mma: 'bg-orange-500/12 text-orange-400 border-orange-500/25',
  kickboxing: 'bg-[#C9A84C]/12 text-[#C9A84C] border-[#C9A84C]/30',
  muay_thai: 'bg-rose-500/12 text-rose-400 border-rose-500/25',
  wrestling: 'bg-white/[0.06] text-zinc-300 border-white/15',
  bjj: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/25',
  other: 'bg-white/[0.06] text-zinc-400 border-white/15',
};

interface Props {
  profile: Profile;
  fighter: Fighter;
}

export default function FighterCard({ profile, fighter }: Props) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const initials = (profile.full_name || 'F').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
  const disciplineColor = disciplineColors[fighter.discipline || ''] || disciplineColors.other;
  const totalFights = fighter.wins + fighter.losses + fighter.draws;
  const winRate = totalFights > 0 ? Math.round((fighter.wins / totalFights) * 100) : null;

  return (
    <article
      onClick={() => navigate(`/fighter/${fighter.id}`)}
      className="group rs-fighter rk-press"
    >
      <div className="rs-fighter-header">
        <div className="rs-fighter-badges">
          {/* Disponibilidad */}
          <div className="inline-flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${fighter.is_available ? 'bg-green-400' : 'bg-zinc-400'}`}></span>
            {fighter.is_available ? t('fc_available') : t('fc_unavailable')}
          </div>

          {/* Win rate */}
          {winRate !== null && (
            <div className="inline-flex items-center gap-1">
              <i className="ri-fire-line text-orange-400"></i>
              {winRate}%
            </div>
          )}
        </div>
        <div className="rs-fighter-id">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} loading="lazy" alt={profile.full_name || t('label_fighter')} />
          ) : (
            <span className="rs-initials" aria-hidden>{initials.replace(/["“”«»]/g, '')}</span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3>
                {profile.full_name || t('label_fighter')}
              </h3>
              {profile.verified && (
                <VerifiedBadge type="fighter" size="sm" showLabel={false} />
              )}
            </div>
            {fighter.nickname && (
              <p className="text-xs text-red-400 italic font-semibold mt-0.5 drop-shadow">&ldquo;{fighter.nickname}&rdquo;</p>
            )}
            {(fighter.nationality || profile.location) && (
              <p className="flex items-center gap-1 text-xs text-zinc-300 mt-1.5 drop-shadow">
                <i className="ri-map-pin-line"></i>
                {fighter.nationality}{fighter.nationality && profile.location ? ' · ' : ''}{profile.location}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── INFO ── */}
      <div className="p-4">
        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mb-3.5">
          {fighter.discipline && (
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${disciplineColor}`}>
              {disciplineKey[fighter.discipline] ? t(disciplineKey[fighter.discipline]) : fighter.discipline}
            </span>
          )}
          {fighter.weight_class && (
            <span className="text-xs font-medium bg-white/[0.05] text-zinc-300 border border-white/10 px-2.5 py-1 rounded-full">
              <i className="ri-scales-line mr-1"></i>{fighter.weight_class}
            </span>
          )}
          {fighter.experience_level && (
            <span className="text-xs font-medium bg-white/[0.05] text-zinc-300 border border-white/10 px-2.5 py-1 rounded-full">
              {expKey[fighter.experience_level] ? t(expKey[fighter.experience_level]) : fighter.experience_level}
            </span>
          )}
        </div>

        {/* Récord */}
        <div className="rs-record">
          <div className="flex items-center justify-around">
            <div className="text-center">
              <p style={{ fontFamily: "'Bebas Neue', sans-serif" }} className="text-xl text-green-400 leading-none">{fighter.wins}</p>
              <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold mt-1">{t('rec_wins')}</p>
            </div>
            <div className="w-px h-8 bg-white/10"></div>
            <div className="text-center">
              <p style={{ fontFamily: "'Bebas Neue', sans-serif" }} className="text-xl text-red-400 leading-none">{fighter.losses}</p>
              <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold mt-1">{t('rec_losses')}</p>
            </div>
            <div className="w-px h-8 bg-white/10"></div>
            <div className="text-center">
              <p style={{ fontFamily: "'Bebas Neue', sans-serif" }} className="text-xl text-yellow-400 leading-none">{fighter.draws}</p>
              <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold mt-1">{t('rec_draws')}</p>
            </div>
            <div className="w-px h-8 bg-white/10"></div>
            <div className="text-center">
              <p style={{ fontFamily: "'Bebas Neue', sans-serif" }} className="text-xl text-orange-400 leading-none">{fighter.kos}</p>
              <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold mt-1">{t('rec_kos')}</p>
            </div>
          </div>
        </div>

        {/* Redes */}
        {(profile.instagram || profile.tiktok || profile.youtube || profile.twitter) && (
          <div className="rs-social flex items-center gap-1.5 mb-3 flex-wrap">
            {profile.instagram && (
              <span className="flex items-center gap-1 text-xs bg-pink-500/10 border border-pink-500/20 text-pink-400 px-2 py-1 rounded-full whitespace-nowrap">
                <i className="ri-instagram-line text-xs"></i>
                <span className="hidden sm:inline">{profile.instagram}</span>
                <span className="sm:hidden">IG</span>
              </span>
            )}
            {profile.tiktok && (
              <span className="flex items-center gap-1 text-xs bg-white/[0.05] border border-white/10 text-zinc-300 px-2 py-1 rounded-full whitespace-nowrap">
                <i className="ri-tiktok-line text-xs"></i>
                <span className="hidden sm:inline">{profile.tiktok}</span>
                <span className="sm:hidden">TT</span>
              </span>
            )}
            {profile.youtube && (
              <span className="flex items-center gap-1 text-xs bg-red-500/10 border border-red-500/20 text-red-400 px-2 py-1 rounded-full whitespace-nowrap">
                <i className="ri-youtube-line text-xs"></i>
                <span>YT</span>
              </span>
            )}
            {profile.twitter && (
              <span className="flex items-center gap-1 text-xs bg-white/[0.05] border border-white/10 text-zinc-300 px-2 py-1 rounded-full whitespace-nowrap">
                <i className="ri-twitter-x-line text-xs"></i>
                <span className="hidden sm:inline">{profile.twitter}</span>
                <span className="sm:hidden">X</span>
              </span>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="mt-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 text-xs text-zinc-500 min-w-0">
            {fighter.gym && <><i className="ri-building-4-line"></i><span className="truncate max-w-[120px]">{fighter.gym}</span></>}
          </div>
          <span className="flex items-center gap-1 text-xs font-bold text-red-400 group-hover:gap-2 transition-all whitespace-nowrap">
            {t('fc_view_profile')} <i className="ri-arrow-right-line"></i>
          </span>
        </div>
      </div>
    </article>
  );
}
