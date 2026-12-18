import React from 'react';
import { getActiveLeague, getAllLeagues, getAllMatches, getTournaments, getUsers } from '@/lib/db';
import { MetaStatsView } from '@/components/MetaStatsView';
import { BarChart3 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function MetaPage() {
  const activeLeague = await getActiveLeague();
  const allLeagues = await getAllLeagues();
  const allUsers = await getUsers();
  const players = allUsers.filter((u) => u.role === 'player');
  const allLeagueMatches = await getAllMatches();
  const tournaments = await getTournaments();

  // Order leagues: active first, then completed from most recent to oldest
  const sortedLeagues = [...allLeagues].sort((a, b) => {
    if (a.status === 'active' && b.status !== 'active') return -1;
    if (b.status === 'active' && a.status !== 'active') return 1;
    const dateA = new Date(a.endDate || a.createdAt).getTime();
    const dateB = new Date(b.endDate || b.createdAt).getTime();
    return dateB - dateA;
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Meta y Estadísticas de Tintas</h1>
            <p className="text-xs text-slate-400">
              Análisis del rendimiento de cada mazo y color en partidas Bo3 de liga y torneos, filtrable por temporada
            </p>
          </div>
        </div>
      </div>

      <MetaStatsView
        leagues={sortedLeagues}
        activeLeagueId={activeLeague?.id}
        matches={allLeagueMatches}
        players={players}
        tournaments={tournaments}
      />
    </div>
  );
}
