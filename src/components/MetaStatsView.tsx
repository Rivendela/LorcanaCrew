'use client';

import React, { useMemo, useState } from 'react';
import { League, Match, Tournament, User } from '@/types';
import { calculateDeckMetaStats, calculateMetaStats } from '@/lib/league-engine';
import { LORCANA_INKS } from '@/lib/constants';
import { DualInkBadge } from './InkBadge';
import { AvatarBadge } from './AvatarBadge';
import {
  BarChart2,
  Calendar,
  ChevronDown,
  ChevronUp,
  Crown,
  Flame,
  Layers,
  Swords,
  Trophy,
} from 'lucide-react';

interface MetaStatsViewProps {
  leagues?: League[];
  activeLeagueId?: string;
  matches: Match[];
  players: User[];
  tournaments?: Tournament[];
}

function formatRecord(wins: number, losses: number, draws: number): string {
  if (draws > 0) {
    return `${wins}V - ${draws}E - ${losses}D`;
  }
  return `${wins}V - ${losses}D`;
}

export function MetaStatsView({
  leagues = [],
  activeLeagueId,
  matches,
  players,
  tournaments = [],
}: MetaStatsViewProps) {
  const [metaTab, setMetaTab] = useState<'decks' | 'inks'>('decks');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'league' | 'tournaments'>('all');
  const [seasonFilter, setSeasonFilter] = useState<string>(() => {
    if (activeLeagueId) return activeLeagueId;
    if (leagues.length > 0) return 'all';
    return 'all';
  });
  const [expandedDecks, setExpandedDecks] = useState<Record<string, boolean>>({});
  const [hoveredDeckId, setHoveredDeckId] = useState<string | null>(null);

  const handleSeasonChange = (value: string) => {
    setSeasonFilter(value);
    setExpandedDecks({});
    setHoveredDeckId(null);
  };

  const handleScopeChange = (value: 'all' | 'league' | 'tournaments') => {
    setScopeFilter(value);
    setExpandedDecks({});
    setHoveredDeckId(null);
  };

  const toggleDeckPilots = (deckId: string) => {
    setExpandedDecks((prev) => ({
      ...prev,
      [deckId]: !prev[deckId],
    }));
    setHoveredDeckId(null);
  };

  const selectedLeague = useMemo(
    () => (seasonFilter === 'all' ? null : leagues.find((l) => l.id === seasonFilter) || null),
    [leagues, seasonFilter]
  );

  // Filter league matches by selected season
  const seasonLeagueMatches = useMemo(() => {
    if (seasonFilter === 'all') return matches;
    return matches.filter((m) => m.leagueId === seasonFilter);
  }, [matches, seasonFilter]);

  // Filter tournaments by selected season (explicit leagueId or date range fallback for legacy tournaments)
  const seasonTournaments = useMemo(() => {
    if (seasonFilter === 'all' || !selectedLeague) return tournaments;

    const startTs = selectedLeague.startDate ? new Date(selectedLeague.startDate).getTime() : 0;
    const endTs = selectedLeague.endDate
      ? new Date(`${selectedLeague.endDate}T23:59:59`).getTime()
      : Number.MAX_SAFE_INTEGER;

    return tournaments.filter((t) => {
      if (t.leagueId) return t.leagueId === selectedLeague.id;
      const tDate = t.date || t.createdAt;
      if (!tDate) return selectedLeague.status === 'active';
      const ts = new Date(tDate).getTime();
      return ts >= startTs && ts <= endTs;
    });
  }, [tournaments, seasonFilter, selectedLeague]);

  const seasonTournamentMatches = useMemo(
    () => seasonTournaments.flatMap((t) => t.matches),
    [seasonTournaments]
  );

  // Apply scope filter (Liga + Torneos / Solo Liga / Solo Torneos) cleanly to ALL calculations
  const effectiveLeagueMatches = useMemo(
    () => (scopeFilter === 'tournaments' ? [] : seasonLeagueMatches),
    [scopeFilter, seasonLeagueMatches]
  );

  const effectiveTournamentMatches = useMemo(
    () => (scopeFilter === 'league' ? [] : seasonTournamentMatches),
    [scopeFilter, seasonTournamentMatches]
  );

  const inkStats = useMemo(
    () => calculateMetaStats(effectiveLeagueMatches, players, effectiveTournamentMatches),
    [effectiveLeagueMatches, players, effectiveTournamentMatches]
  );

  const deckStats = useMemo(
    () => calculateDeckMetaStats(effectiveLeagueMatches, players, effectiveTournamentMatches),
    [effectiveLeagueMatches, players, effectiveTournamentMatches]
  );

  // Real completed & pending matches (excluding BYEs) in selected season
  const completedLeagueMatches = useMemo(
    () =>
      seasonLeagueMatches.filter(
        (m) => m.status === 'completed' && !m.isBye && Boolean(m.player1Id) && Boolean(m.player2Id)
      ).length,
    [seasonLeagueMatches]
  );

  const pendingLeagueMatches = useMemo(
    () =>
      seasonLeagueMatches.filter(
        (m) => m.status === 'pending' && !m.isBye && Boolean(m.player1Id) && Boolean(m.player2Id)
      ).length,
    [seasonLeagueMatches]
  );

  const completedTournamentMatches = useMemo(
    () =>
      seasonTournamentMatches.filter(
        (m) => m.status === 'completed' && Boolean(m.player1Id) && Boolean(m.player2Id)
      ).length,
    [seasonTournamentMatches]
  );

  const mostPlayedDeck = deckStats[0];
  const highestWinRateDeck = useMemo(() => {
    const qualified = deckStats.filter((d) => d.totalMatches >= 2);
    const pool = qualified.length > 0 ? qualified : deckStats;
    return [...pool].sort((a, b) => {
      if (b.winRate !== a.winRate) return b.winRate - a.winRate;
      return b.totalMatches - a.totalMatches;
    })[0];
  }, [deckStats]);

  const totalEffectiveMatches =
    (scopeFilter === 'tournaments' ? 0 : completedLeagueMatches) +
    (scopeFilter === 'league' ? 0 : completedTournamentMatches);

  return (
    <div className="space-y-6">
      {/* Season Filter Bar */}
      {leagues.length > 0 && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-semibold">Temporada analizada:</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              aria-label="Filtrar Meta por temporada"
              value={seasonFilter}
              onChange={(e) => handleSeasonChange(e.target.value)}
              className="bg-slate-950 border border-amber-500/30 hover:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs font-semibold text-white focus:outline-none focus:border-amber-400 min-h-[40px]"
            >
              <option value="all">Todas las temporadas (Histórico completo)</option>
              {leagues.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.status === 'active'
                    ? `🟢 Temporada Actual · ${l.seasonName}`
                    : `📦 ${l.seasonName} (${l.startDate}${l.endDate ? ` → ${l.endDate}` : ''})`}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Overview KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Most popular deck */}
        <div className="bg-slate-900/60 border border-amber-500/30 p-5 rounded-2xl shadow-xl backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/15 text-amber-400 rounded-xl border border-amber-500/30 shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Mazo Más Jugado</p>
              <h4 className="text-sm sm:text-base font-bold text-white truncate">
                {mostPlayedDeck ? mostPlayedDeck.name : 'Sin datos'}
              </h4>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs font-mono text-slate-400">
            <span>{mostPlayedDeck ? `${mostPlayedDeck.totalMatches} partidas (${mostPlayedDeck.metaShare}%)` : '0 partidas'}</span>
            <span className="text-amber-400 font-bold">{mostPlayedDeck ? `${mostPlayedDeck.winRate}% WR` : '—'}</span>
          </div>
        </div>

        {/* 2. Best winrate deck */}
        <div className="bg-slate-900/60 border border-emerald-500/25 p-5 rounded-2xl shadow-xl backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/15 text-emerald-400 rounded-xl border border-emerald-500/30 shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Mejor Winrate</p>
              <h4 className="text-sm sm:text-base font-bold text-white truncate">
                {highestWinRateDeck ? highestWinRateDeck.name : 'Sin datos'}
              </h4>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs font-mono text-slate-400">
            <span>
              {highestWinRateDeck
                ? formatRecord(
                    highestWinRateDeck.totalWins,
                    highestWinRateDeck.totalLosses,
                    highestWinRateDeck.totalDraws
                  )
                : '0V - 0D'}
            </span>
            <span className="text-emerald-400 font-bold">
              {highestWinRateDeck ? `${highestWinRateDeck.winRate}% WR` : '—'}
            </span>
          </div>
        </div>

        {/* 3. Total League Matches */}
        <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl shadow-xl backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/15 text-blue-400 rounded-xl border border-blue-500/30 shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Partidas Liga Bo3</p>
              <h4 className="text-lg font-bold text-white">{completedLeagueMatches}</h4>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-3 font-mono">
            {pendingLeagueMatches} {pendingLeagueMatches === 1 ? 'encuentro pendiente' : 'encuentros pendientes'}
          </p>
        </div>

        {/* 4. Total Tournament Matches */}
        <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl shadow-xl backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-500/15 text-purple-400 rounded-xl border border-purple-500/30 shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Partidas Torneos</p>
              <h4 className="text-lg font-bold text-white">{completedTournamentMatches}</h4>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-3 font-mono">
            {seasonTournaments.length} {seasonTournaments.length === 1 ? 'torneo en este filtro' : 'torneos en este filtro'}
          </p>
        </div>
      </div>

      {/* Main Content Tabs: Decks vs Individual Inks */}
      <div className="space-y-4">
        {/* Navigation Switcher + Scope Filter (applies to BOTH tabs!) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-1.5 p-1 bg-slate-900/80 border border-slate-800 rounded-2xl self-start">
            <button
              type="button"
              onClick={() => setMetaTab('decks')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[40px] ${
                metaTab === 'decks'
                  ? 'bg-gradient-to-r from-amber-500/25 to-amber-500/15 text-amber-300 border border-amber-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-4 h-4 text-amber-400" />
              <span>Decks y Arquetipos ({deckStats.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setMetaTab('inks')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[40px] ${
                metaTab === 'inks'
                  ? 'bg-gradient-to-r from-amber-500/25 to-amber-500/15 text-amber-300 border border-amber-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BarChart2 className="w-4 h-4 text-amber-400" />
              <span>Tintas Individuales (6)</span>
            </button>
          </div>

          {/* Scope Filter — works for both Decks and Individual Inks */}
          <div className="flex items-center gap-1 bg-slate-900/60 p-1 rounded-xl border border-slate-800/80 text-xs self-start md:self-auto">
            <span className="text-[10px] uppercase font-bold text-slate-500 px-2 hidden sm:inline">
              Origen:
            </span>
            <button
              type="button"
              onClick={() => handleScopeChange('all')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all min-h-[34px] ${
                scopeFilter === 'all'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Liga + Torneos
            </button>
            <button
              type="button"
              onClick={() => handleScopeChange('league')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all min-h-[34px] ${
                scopeFilter === 'league'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Solo Liga
            </button>
            <button
              type="button"
              onClick={() => handleScopeChange('tournaments')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all min-h-[34px] ${
                scopeFilter === 'tournaments'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Solo Torneos
            </button>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* VIEW 1: DECKS & ARCHETYPES (COMBINATIONS OF INKS)              */}
        {/* ------------------------------------------------------------- */}
        {metaTab === 'decks' && (
          <div className="space-y-4">
            {deckStats.length === 0 ? (
              <div className="text-center py-12 bg-slate-900/40 rounded-2xl border border-slate-800 space-y-2">
                <p className="text-sm font-semibold text-slate-300">
                  No hay partidas completadas para este filtro.
                </p>
                <p className="text-xs text-slate-500">
                  Prueba a cambiar la temporada seleccionada o el origen (Liga / Torneos).
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {deckStats.map((deck) => {
                  const p1Info = LORCANA_INKS[deck.primaryInk];

                  return (
                    <div
                      key={deck.id}
                      className="bg-slate-900/70 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-4 shadow-xl transition-all space-y-3"
                    >
                      {/* Top Header */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <DualInkBadge
                            primary={deck.primaryInk}
                            secondary={deck.secondaryInk}
                            visibility="public"
                            size="md"
                          />
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-white truncate">{deck.name}</h4>
                            <p className="text-[11px] text-slate-400 font-mono">
                              {deck.metaShare}% presencia • {deck.totalMatches}{' '}
                              {deck.totalMatches === 1 ? 'partida' : 'partidas'} (
                              {formatRecord(deck.totalWins, deck.totalLosses, deck.totalDraws)})
                            </p>
                          </div>
                        </div>

                        {/* Win Rate Pill */}
                        <div className="text-right shrink-0">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-xl text-xs font-mono font-black border shadow-sm ${
                              deck.winRate >= 60
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : deck.winRate >= 45
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            {deck.winRate}% WR
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full h-2 rounded-full bg-slate-950 border border-slate-800/80 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${deck.totalMatches > 0 ? Math.max(4, deck.winRate) : 0}%`,
                            backgroundColor: p1Info?.color || '#F59E0B',
                            boxShadow: deck.winRate > 0 ? `0 0 8px ${p1Info?.color || '#F59E0B'}80` : undefined,
                          }}
                        />
                      </div>

                      {/* Stats & Source Breakdown (Liga vs Torneos) */}
                      {scopeFilter === 'all' && (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div className="p-2 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs">
                            <span className="text-slate-400 flex items-center gap-1">
                              <Trophy className="w-3 h-3 text-amber-400" /> Liga:
                            </span>
                            <span className="font-mono font-bold text-slate-200">
                              {formatRecord(deck.leagueWins, deck.leagueLosses, deck.leagueDraws)}
                            </span>
                          </div>

                          <div className="p-2 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs">
                            <span className="text-slate-400 flex items-center gap-1">
                              <Swords className="w-3 h-3 text-purple-400" /> Torneos:
                            </span>
                            <span className="font-mono font-bold text-slate-200">
                              {formatRecord(deck.tournamentWins, deck.tournamentLosses, deck.tournamentDraws)}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Pilots (Iluminadores que juegan este deck en el filtro activo) */}
                      {deck.pilots.length > 0 && (() => {
                        const isExpanded = !!expandedDecks[deck.id];
                        const hasOverflow = deck.pilots.length > 4;
                        const remainingPilots = deck.pilots.slice(4);
                        const isHoverOpen = hoveredDeckId === deck.id && !isExpanded;

                        return (
                          <div className="pt-2 border-t border-slate-800/80 space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-[11px] text-slate-400 shrink-0">
                                Iluminadores ({deck.pilots.length}):
                              </span>

                              {!isExpanded ? (
                                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                  {deck.pilots.slice(0, 4).map((p) => (
                                    <span
                                      key={p.id}
                                      title={`${p.name}: ${formatRecord(p.wins, p.losses, p.draws)} (${p.matches} ${p.matches === 1 ? 'partida' : 'partidas'})`}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-semibold text-slate-300"
                                    >
                                      <AvatarBadge avatarId={p.avatar} name={p.name} size="sm" />
                                      <span className="truncate max-w-[85px]">{p.name}</span>
                                    </span>
                                  ))}

                                  {hasOverflow && (
                                    <div
                                      className="relative"
                                      onMouseEnter={() => setHoveredDeckId(deck.id)}
                                      onMouseLeave={() =>
                                        setHoveredDeckId((curr) => (curr === deck.id ? null : curr))
                                      }
                                    >
                                      <button
                                        type="button"
                                        onClick={() => toggleDeckPilots(deck.id)}
                                        aria-expanded={false}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 hover:border-amber-400/60 text-[11px] font-mono font-bold text-amber-300 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                                        title="Ver todos los iluminadores que han jugado este mazo"
                                      >
                                        <span>+{remainingPilots.length} más</span>
                                        <ChevronDown className="w-3 h-3" />
                                      </button>

                                      {/* Quick Hover Popover (Desktop) */}
                                      {isHoverOpen && (
                                        <div
                                          role="tooltip"
                                          className="hidden sm:block absolute bottom-full right-0 mb-2 w-64 z-30 rounded-xl bg-slate-950/95 border border-amber-500/35 shadow-2xl p-3 backdrop-blur-md"
                                        >
                                          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                              +{remainingPilots.length} Iluminadores más
                                            </span>
                                            <span className="text-[10px] text-slate-500">Clic para fijar</span>
                                          </div>
                                          <div className="space-y-1.5 max-h-52 overflow-y-auto">
                                            {remainingPilots.map((p) => (
                                              <div
                                                key={p.id}
                                                className="flex items-center justify-between gap-2 text-xs"
                                              >
                                                <div className="flex items-center gap-1.5 min-w-0">
                                                  <AvatarBadge avatarId={p.avatar} name={p.name} size="sm" />
                                                  <span className="font-semibold text-slate-200 truncate">
                                                    {p.name}
                                                  </span>
                                                </div>
                                                <span className="text-[11px] font-mono text-slate-400 shrink-0">
                                                  {formatRecord(p.wins, p.losses, p.draws)}
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => toggleDeckPilots(deck.id)}
                                  aria-expanded={true}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-amber-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                                >
                                  <span>Ver menos</span>
                                  <ChevronUp className="w-3 h-3" />
                                </button>
                              )}
                            </div>

                            {/* Expanded Full Pilots Grid */}
                            {isExpanded && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                                {deck.pilots.map((p) => {
                                  const pilotWr = p.matches > 0 ? Math.round((p.wins / p.matches) * 100) : 0;
                                  return (
                                    <div
                                      key={p.id}
                                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <AvatarBadge avatarId={p.avatar} name={p.name} size="sm" />
                                        <span className="font-semibold text-slate-200 truncate">{p.name}</span>
                                      </div>
                                      <div className="flex items-center gap-2 font-mono text-[11px] shrink-0">
                                        <span className="text-slate-400">
                                          {formatRecord(p.wins, p.losses, p.draws)}
                                        </span>
                                        <span
                                          className={`font-bold ${
                                            pilotWr >= 60
                                              ? 'text-emerald-400'
                                              : pilotWr >= 45
                                              ? 'text-amber-400'
                                              : 'text-slate-400'
                                          }`}
                                        >
                                          {pilotWr}%
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* VIEW 2: INDIVIDUAL INK STATS (6 LORCANA INKS)                  */}
        {/* ------------------------------------------------------------- */}
        {metaTab === 'inks' && (
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl backdrop-blur-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div className="flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Rendimiento por Tintas de Lorcana</h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                {totalEffectiveMatches} {totalEffectiveMatches === 1 ? 'partido analizado' : 'partidos analizados'} • Ordenado por % WR
              </span>
            </div>

            {totalEffectiveMatches === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No hay partidas completadas en el filtro actual para calcular estadísticas por tinta.
              </div>
            ) : (
              <div className="space-y-5">
                {inkStats.map((item) => {
                  const info = LORCANA_INKS[item.ink];
                  return (
                    <div key={item.ink} className="space-y-1.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: info.color, boxShadow: `0 0 8px ${info.color}99` }}
                          />
                          <span className="font-semibold text-slate-200">
                            {info.label} <span className="text-xs text-slate-500">({item.ink})</span>
                          </span>
                          {item.played > 0 && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-slate-400">
                              {item.metaShare}% presencia
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs font-mono">
                          <span className="text-slate-400">
                            {item.played > 0
                              ? `${formatRecord(item.won, item.lost, item.drawn)} (${item.played} jugadas)`
                              : 'Sin partidas'}
                          </span>
                          <span
                            className={`font-bold w-12 text-right ${
                              item.played === 0
                                ? 'text-slate-600'
                                : item.winRate >= 55
                                ? 'text-emerald-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {item.played > 0 ? `${item.winRate}%` : '—'}
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full h-3 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${item.played > 0 ? Math.max(4, item.winRate) : 0}%`,
                            backgroundColor: info.color,
                            boxShadow: item.played > 0 ? `0 0 10px ${info.color}80` : undefined,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
