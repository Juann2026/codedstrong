import { Award, Medal, ShieldCheck, Trophy } from 'lucide-react';
import { ACHIEVEMENTS_CATALOG } from '../data/progressionCatalog';
import { useI18n } from '../i18n/I18nContext';
import type { UserProfile } from '../types/space';
import { computeGlobalProgressSummary, getLevelForXp } from '../utils/progressionEngine';

interface RankingBoardProps {
  profiles: UserProfile[];
  activeProfile: UserProfile;
}

export function RankingBoard({ profiles, activeProfile }: RankingBoardProps) {
  const { language, t } = useI18n();
  const en = language === 'en';

  const activeGlobal = computeGlobalProgressSummary(
    activeProfile.game,
    activeProfile.progression,
  );

  // Tiered campaign milestones derived deterministically from real progressionEngine state
  const tiers = [
    {
      id: 'tier1',
      title: t.game.tierLevel1,
      objective: en
        ? 'Discover 5 Geological POIs and explore 2 destinations in 3D.'
        : 'Descubre 5 puntos de interés (POI) y explora 2 escenarios 3D.',
      current: Math.min(5, activeGlobal.totalPoisDiscovered),
      target: 5,
      rewardXp: 120,
      accent: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
    },
    {
      id: 'tier2',
      title: t.game.tierLevel2,
      objective: en
        ? 'Collect 8 verified rock/soil samples and finish 2 on-foot EVA tasks.'
        : 'Recolecta 8 muestras minerales y completa 2 actividades exclusivas a pie.',
      current: Math.min(8, activeGlobal.totalSamplesCollected),
      target: 8,
      rewardXp: 240,
      accent: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
    },
    {
      id: 'tier3',
      title: t.game.tierLevel3,
      objective: en
        ? 'Complete 4 planetary/analog missions and chart 25 terrain sectors.'
        : 'Completa 4 misiones opcionales y cartografía 25 sectores únicos de terreno.',
      current: Math.min(4, activeProfile.game.completedMissionIds.length),
      target: 4,
      rewardXp: 400,
      accent: 'text-[#fb7185] border-[#E11D2E]/35 bg-[#E11D2E]/10',
    },
  ];

  // Combined ranked profiles sorted by XP + global exploration score
  const rankedProfiles = [...profiles]
    .map((p) => {
      const global = computeGlobalProgressSummary(p.game, p.progression);
      const level = getLevelForXp(p.progression.xp);
      return {
        profile: p,
        global,
        level,
        score: p.progression.xp + global.overallPct * 10,
      };
    })
    .sort((a, b) => b.score - a.score);

  return (
    <div className="space-y-6">
      {/* Tiered Missions */}
      <div className="rounded-2xl border border-slate-800 bg-[#0D1119]/90 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <Trophy className="h-4.5 w-4.5 text-amber-400" />
              {t.game.tierMissionsTitle}
            </h3>
            <p className="text-xs text-slate-400">
              {en
                ? 'Objectives computed directly from your verified 3D discoveries, samples and mapped sectors.'
                : 'Objetivos calculados en vivo desde tus descubrimientos, muestras y sectores reales del simulador.'}
            </p>
          </div>
          <span className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 font-mono text-xs text-sky-300">
            {activeProfile.progression.xp} XP
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {tiers.map((tier) => {
            const pct = Math.round((tier.current / tier.target) * 100);
            const done = tier.current >= tier.target;
            return (
              <div
                key={tier.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#070A11] p-4"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${tier.accent}`}
                    >
                      {tier.title}
                    </span>
                    <span className="font-mono text-xs text-slate-400">+{tier.rewardXp} XP</span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">{tier.objective}</p>
                </div>
                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">
                      {tier.current} / {tier.target}
                    </span>
                    <span className={done ? 'font-bold text-emerald-400' : 'font-semibold text-slate-200'}>
                      {done ? (en ? 'Completed' : 'Completado') : `${pct}%`}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all ${done ? 'bg-emerald-500' : 'bg-[#38BDF8]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Crew Leaderboard + Achievements overview */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0D1119]/90 p-5">
          <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
            <Medal className="h-4 w-4 text-sky-400" />
            {en ? 'Local Explorer Leaderboard' : 'Ranking de Exploradores Locales'}
          </h4>
          <div className="space-y-2.5">
            {rankedProfiles.map((entry, idx) => {
              const isMe = entry.profile.id === activeProfile.id;
              return (
                <div
                  key={entry.profile.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                    isMe
                      ? 'border-sky-500/45 bg-sky-500/10'
                      : 'border-slate-800 bg-[#070A11]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 font-mono text-xs font-bold text-amber-300">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {entry.profile.explorerName}
                        {isMe && (
                          <span className="ml-2 text-[10px] font-bold uppercase text-sky-300">
                            ({en ? 'Active' : 'Activo'})
                          </span>
                        )}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {t.selector.levelPrefix} {entry.level.current.level} · {entry.level.current.title} ·{' '}
                        {entry.global.visitedDestinationsCount}/9 {en ? 'worlds' : 'mundos'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-bold text-white">{entry.score}</p>
                    <p className="text-[10px] text-slate-500">
                      {entry.profile.progression.unlockedAchievementIds.length}/
                      {ACHIEVEMENTS_CATALOG.length} {en ? 'badges' : 'logros'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0D1119]/90 p-5">
          <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
            <Award className="h-4 w-4 text-emerald-400" />
            {en ? 'Unlocked Explorer Badges' : 'Logros Recientes de Campaña'}
          </h4>
          <div className="grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {ACHIEVEMENTS_CATALOG.slice(0, 8).map((ach) => {
              const unlocked = activeProfile.progression.unlockedAchievementIds.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`rounded-xl border p-2.5 text-xs ${
                    unlocked
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100'
                      : 'border-slate-800 bg-[#070A11] text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-white">{ach.title}</span>
                    {unlocked && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug opacity-85">{ach.conditionLabel}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
