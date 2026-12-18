'use client';

import React, { useMemo, useState } from 'react';
import { League, PlayerStanding } from '@/types';
import { LORCANA_FORMATS } from '@/lib/constants';
import { StandingsTable } from './StandingsTable';
import { AvatarBadge } from './AvatarBadge';
import { DualInkBadge } from './InkBadge';
import {
  Archive,
  Award,
  Calendar,
  ChevronDown,
  ChevronUp,
  Crown,
  Medal,
  Trophy,
} from 'lucide-react';

export interface ArchivedSeasonItem {
  league: League;
  standings: PlayerStanding[];
}

interface LeagueStandingsHubProps {
  activeLeague?: League;
  standings: PlayerStanding[];
  top3: PlayerStanding[];
  archivedSeasons: ArchivedSeasonItem[];
  playersCount: number;
  currentUserId?: string;
  currentUserRole?: string;
}

export function LeagueStandingsHub({
  activeLeague,
  standings,
  top3,
  archivedSeasons,
  playersCount,
  currentUserId,
  currentUserRole,
}: LeagueStandingsHubProps) {
  const [activeTab, setActiveTab] = useState<'current' | 'history'>('current');
  const [expandedSeasonIds, setExpandedSeasonIds] = useState<Record<string, boolean>>(() => {
    // Expand the most recent archived season by default when viewing history
    if (archivedSeasons.length > 0) {
      return { [archivedSeasons[0].league.id]: true };
    }
    return {};
  });

  const toggleSeasonExpanded = (leagueId: string) => {
    setExpandedSeasonIds((prev) => ({
      ...prev,
      [leagueId]: !prev[leagueId],
    }));
  };

  // Compute Hall of Fame / Palmarés across all archived seasons
  const hallOfFame = useMemo(() => {
    const map = new Map<
      string,
      {
        playerId: string;
        name: string;
        avatar?: string;
        gold: number;
        silver: number;
        bronze: number;
        seasonsPlayed: number;
        totalPoints: number;
        titles: string[];
      }
    >();

    archivedSeasons.forEach(({ league, standings: seasonStandings }) => {
      seasonStandings.forEach((entry) => {
        if (!map.has(entry.player.id)) {
          map.set(entry.player.id, {
            playerId: entry.player.id,
            name: entry.player.name,
            avatar: entry.player.avatar,
            gold: 0,
            silver: 0,
            bronze: 0,
            seasonsPlayed: 0,
            totalPoints: 0,
            titles: [],
          });
        }
        const rec = map.get(entry.player.id)!;
        rec.seasonsPlayed += 1;
        rec.totalPoints += entry.points;
        if (entry.position === 1 && entry.matchesPlayed > 0) {
          rec.gold += 1;
          rec.titles.push(league.seasonName);
        } else if (entry.position === 2 && entry.matchesPlayed > 0) {
          rec.silver += 1;
        } else if (entry.position === 3 && entry.matchesPlayed > 0) {
          rec.bronze += 1;
        }
      });
    });

    return Array.from(map.values())
      .filter((r) => r.gold > 0 || r.silver > 0 || r.bronze > 0)
      .sort((a, b) => {
        if (b.gold !== a.gold) return b.gold - a.gold;
        if (b.silver !== a.silver) return b.silver - a.silver;
        if (b.bronze !== a.bronze) return b.bronze - a.bronze;
        return b.totalPoints - a.totalPoints;
      });
  }, [archivedSeasons]);

  return (
    <div className="space-y-6">
      {/* Main Tabs Switcher: Current Season vs Season History */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div
          className="inline-flex items-center gap-1.5 p-1 bg-slate-900/80 border border-slate-800 rounded-2xl self-start"
          role="tablist"
          aria-label="Vistas de Clasificación"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'current'}
            onClick={() => setActiveTab('current')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all min-h-[40px] ${
              activeTab === 'current'
                ? 'bg-gradient-to-r from-amber-500/25 to-amber-500/15 text-amber-300 border border-amber-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Temporada Actual</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all min-h-[40px] ${
              activeTab === 'history'
                ? 'bg-gradient-to-r from-amber-500/25 to-amber-500/15 text-amber-300 border border-amber-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Archive className="w-4 h-4 text-amber-400" />
            <span>Historial de Temporadas</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                activeTab === 'history'
                  ? 'bg-amber-400/20 text-amber-200'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {archivedSeasons.length}
            </span>
          </button>
        </div>

        {activeTab === 'current' && (
          <span className="text-xs text-slate-400 font-mono">
            {playersCount} Iluminadores en el Crew
          </span>
        )}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: TEMPORADA ACTUAL                                           */}
      {/* ================================================================= */}
      {activeTab === 'current' && (
        <div className="space-y-8">
          {/* If no active league exists but we have archived seasons, show helpful banner */}
          {!activeLeague && archivedSeasons.length > 0 && (
            <div className="bg-slate-900/70 border border-amber-500/30 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 shrink-0">
                  <Archive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Entre temporadas · Esperando el próximo Set
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    La última temporada ({archivedSeasons[0].league.seasonName}) ya está cerrada y archivada. Puedes consultar su clasificación final en el historial.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-colors shrink-0 self-start sm:self-auto"
              >
                Ver Historial ({archivedSeasons.length})
              </button>
            </div>
          )}

          {/* Top 3 Podium (Only if matches have been completed in active league) */}
          {activeLeague && top3.length >= 3 && (
            <div>
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <span>Podio de la Liga</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Rank 2 */}
                <div className="order-2 md:order-1 bg-slate-900/60 border border-slate-700/60 rounded-2xl p-5 shadow-xl flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-800 border border-slate-600 flex items-center justify-center font-black text-xl text-slate-200 shrink-0">
                    2º
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-100 truncate">{top3[1].player.name}</p>
                    <div className="mt-1">
                      <DualInkBadge
                        primary={top3[1].player.primaryInk}
                        secondary={top3[1].player.secondaryInk}
                        visibility={top3[1].player.inksVisibility}
                        isOwnerOrAdmin={currentUserId === top3[1].player.id || currentUserRole === 'admin'}
                        size="sm"
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-2 font-mono">
                      <strong className="text-white">{top3[1].points} pts</strong> • {top3[1].matchesWon}V - {top3[1].matchesLost}D
                    </p>
                  </div>
                </div>

                {/* Rank 1 */}
                <div className="order-1 md:order-2 bg-gradient-to-b from-amber-500/15 to-slate-900 border-2 border-amber-500/50 rounded-2xl p-5 shadow-2xl flex items-center gap-4 md:scale-[1.02]">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/60 flex items-center justify-center font-black text-2xl text-amber-300 shrink-0 shadow-lg shadow-amber-500/20">
                    👑
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block mb-0.5">
                      Líder Actual
                    </span>
                    <p className="font-extrabold text-lg text-white truncate">{top3[0].player.name}</p>
                    <div className="mt-1">
                      <DualInkBadge
                        primary={top3[0].player.primaryInk}
                        secondary={top3[0].player.secondaryInk}
                        visibility={top3[0].player.inksVisibility}
                        isOwnerOrAdmin={currentUserId === top3[0].player.id || currentUserRole === 'admin'}
                        size="sm"
                      />
                    </div>
                    <p className="text-xs text-slate-300 mt-2 font-mono">
                      <strong className="text-amber-400 text-sm">{top3[0].points} pts</strong> • {top3[0].matchesWon}V - {top3[0].matchesLost}D
                    </p>
                  </div>
                </div>

                {/* Rank 3 */}
                <div className="order-3 md:order-3 bg-slate-900/60 border border-amber-800/40 rounded-2xl p-5 shadow-xl flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-950/40 border border-amber-700/50 flex items-center justify-center font-black text-xl text-amber-500 shrink-0">
                    3º
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-100 truncate">{top3[2].player.name}</p>
                    <div className="mt-1">
                      <DualInkBadge
                        primary={top3[2].player.primaryInk}
                        secondary={top3[2].player.secondaryInk}
                        visibility={top3[2].player.inksVisibility}
                        isOwnerOrAdmin={currentUserId === top3[2].player.id || currentUserRole === 'admin'}
                        size="sm"
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-2 font-mono">
                      <strong className="text-white">{top3[2].points} pts</strong> • {top3[2].matchesWon}V - {top3[2].matchesLost}D
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Main Standings Table */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  <span>Tabla de Clasificación General</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Puntos: Victoria (3 pts), Empate (1 pt), Derrota (0 pts). Criterio de desempate: Puntos &gt; +/- Partidas Bo3 &gt; Cara a Cara.
                </p>
              </div>
            </div>

            <StandingsTable
              standings={standings}
              currentUserId={currentUserId}
              currentUserRole={currentUserRole}
            />
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: HISTORIAL DE TEMPORADAS Y PALMARÉS                         */}
      {/* ================================================================= */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          {archivedSeasons.length === 0 ? (
            <div className="bg-slate-900/60 border border-dashed border-slate-800 rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center mx-auto text-amber-400">
                <Archive className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Aún no hay temporadas cerradas</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                Cuando concluya una temporada de Lorcana y el Comisionado pulse en <strong className="text-slate-200">"Cerrar y Archivar Temporada"</strong>, aquí se guardará para siempre el campeón, el podio y la tabla de clasificación final.
              </p>
            </div>
          ) : (
            <>
              {/* Hall of Fame / Palmarés Acumulado */}
              {hallOfFame.length > 0 && (
                <div className="bg-gradient-to-br from-slate-900/90 via-slate-900/70 to-amber-950/20 border border-amber-500/25 rounded-2xl p-5 shadow-xl space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-amber-400" />
                      <h3 className="text-base font-bold text-white">Salón de la Fama · Palmarés CCREW</h3>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {archivedSeasons.length} {archivedSeasons.length === 1 ? 'temporada completada' : 'temporadas completadas'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {hallOfFame.slice(0, 6).map((rec, idx) => (
                      <div
                        key={rec.playerId}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                          idx === 0 && rec.gold > 0
                            ? 'bg-amber-500/10 border-amber-500/40'
                            : 'bg-slate-950/60 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AvatarBadge avatarId={rec.avatar} name={rec.name} size="sm" />
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-white truncate flex items-center gap-1.5">
                              <span>{rec.name}</span>
                              {rec.gold > 0 && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                            </p>
                            <p className="text-[11px] text-slate-400 font-mono truncate">
                              {rec.seasonsPlayed} {rec.seasonsPlayed === 1 ? 'temp.' : 'temps.'} • {rec.totalPoints} pts totales
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs font-mono font-bold shrink-0">
                          {rec.gold > 0 && (
                            <span
                              title={`Campeón en: ${rec.titles.join(', ')}`}
                              className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30"
                            >
                              🥇 {rec.gold}
                            </span>
                          )}
                          {rec.silver > 0 && (
                            <span
                              title={`${rec.silver} subcampeonato(s)`}
                              className="px-2 py-0.5 rounded-lg bg-slate-300/15 text-slate-200 border border-slate-400/30"
                            >
                              🥈 {rec.silver}
                            </span>
                          )}
                          {rec.bronze > 0 && (
                            <span
                              title={`${rec.bronze} tercer(os) puesto(s)`}
                              className="px-2 py-0.5 rounded-lg bg-amber-800/25 text-amber-400 border border-amber-700/40"
                            >
                              🥉 {rec.bronze}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Archived Seasons List */}
              <div className="space-y-4">
                {archivedSeasons.map(({ league, standings: seasonStandings }) => {
                  const isExpanded = !!expandedSeasonIds[league.id];
                  const fmt = LORCANA_FORMATS[league.format] || LORCANA_FORMATS.porcana;
                  const seasonTop3 = seasonStandings.slice(0, 3);

                  return (
                    <div
                      key={league.id}
                      className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-xl"
                    >
                      {/* Season Card Header */}
                      <div className="p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">
                                <Calendar className="w-3 h-3" />
                                <span>{league.seasonName}</span>
                              </span>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${fmt.badgeClass}`}>
                                {fmt.label}
                              </span>
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-mono">
                                Archivada
                              </span>
                            </div>
                            <h3 className="text-base sm:text-lg font-bold text-white">{league.name}</h3>
                            <p className="text-xs text-slate-400 font-mono">
                              {league.startDate} → {league.endDate || 'Finalizada'} • {seasonStandings.length} jugadores
                              {typeof league.totalMatchesCompleted === 'number'
                                ? ` • ${league.totalMatchesCompleted} partidos Bo3`
                                : ''}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleSeasonExpanded(league.id)}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition-colors shrink-0 min-h-[40px]"
                          >
                            <span>{isExpanded ? 'Ocultar Clasificación' : 'Ver Clasificación Final'}</span>
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>

                        {/* Quick Podium Strip */}
                        {seasonTop3.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            {seasonTop3.map((entry, idx) => (
                              <div
                                key={entry.player.id}
                                className={`p-3 rounded-xl border flex items-center gap-3 ${
                                  idx === 0
                                    ? 'bg-gradient-to-r from-amber-500/15 to-slate-950/60 border-amber-500/40'
                                    : idx === 1
                                    ? 'bg-slate-950/60 border-slate-700/70'
                                    : 'bg-slate-950/60 border-amber-800/40'
                                }`}
                              >
                                <div className="text-xl shrink-0">
                                  {idx === 0 ? '🏆' : idx === 1 ? '🥈' : '🥉'}
                                </div>
                                <AvatarBadge avatarId={entry.player.avatar} name={entry.player.name} size="sm" />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <p className="font-bold text-xs sm:text-sm text-white truncate">
                                      {entry.player.name}
                                    </p>
                                    <DualInkBadge
                                      primary={entry.player.primaryInk}
                                      secondary={entry.player.secondaryInk}
                                      visibility="public"
                                      size="sm"
                                    />
                                  </div>
                                  <p className="text-[11px] font-mono text-slate-400">
                                    <strong className={idx === 0 ? 'text-amber-300' : 'text-slate-200'}>
                                      {entry.points} pts
                                    </strong>{' '}
                                    • {entry.matchesWon}V-{entry.matchesDrawn > 0 ? `${entry.matchesDrawn}E-` : ''}
                                    {entry.matchesLost}D ({entry.gameDiff > 0 ? `+${entry.gameDiff}` : entry.gameDiff})
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Expandable Full Standings Table */}
                      {isExpanded && (
                        <div className="px-4 pb-5 pt-2 border-t border-slate-800/80 bg-slate-950/30 space-y-3">
                          <div className="flex items-center gap-2 text-xs text-slate-400 px-1">
                            <Medal className="w-3.5 h-3.5 text-amber-400" />
                            <span>Clasificación final oficial congelada de {league.seasonName}</span>
                          </div>
                          <StandingsTable
                            standings={seasonStandings}
                            currentUserId={currentUserId}
                            currentUserRole="admin"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
