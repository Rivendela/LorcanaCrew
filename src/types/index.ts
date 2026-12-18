export type InkType = 'Amber' | 'Amethyst' | 'Emerald' | 'Ruby' | 'Sapphire' | 'Steel';

export interface InkInfo {
  name: InkType;
  label: string;
  color: string;
  bgGradient: string;
  borderColor: string;
  textColor: string;
  accentColor: string;
  description: string;
}

export type UserRole = 'admin' | 'player';

export interface User {
  id: string;
  username: string;
  name: string;
  passwordHash: string;
  role: UserRole;
  avatar?: string;
  primaryInk?: InkType;
  secondaryInk?: InkType;
  inksVisibility?: 'public' | 'private';
  bio?: string;
  favoriteCard?: string;
  deckName?: string;
  createdAt: string;
}

export type LeagueStatus = 'draft' | 'active' | 'completed';
export type LeagueFormat = 'core' | 'infiniti' | 'porcana';

export interface ArchivedStandingEntry {
  position: number;
  playerId: string;
  playerName: string;
  username?: string;
  avatar?: string;
  primaryInk?: InkType;
  secondaryInk?: InkType;
  matchesPlayed: number;
  matchesWon: number;
  matchesDrawn: number;
  matchesLost: number;
  gamesWon: number;
  gamesLost: number;
  gameDiff: number;
  gameWinRate: number;
  matchWinRate: number;
  points: number;
  recentForm: ('W' | 'D' | 'L')[];
}

export interface League {
  id: string;
  name: string;
  seasonName: string;
  description: string;
  status: LeagueStatus;
  format: LeagueFormat;
  pointsWin: number;
  pointsDraw: number;
  pointsLoss: number;
  startDate: string;
  endDate?: string;
  playerIds: string[];
  currentRound: number;
  championId?: string | null;
  runnerUpId?: string | null;
  thirdPlaceId?: string | null;
  finalStandings?: ArchivedStandingEntry[];
  totalMatchesCompleted?: number;
  totalRoundsCompleted?: number;
  createdAt: string;
}

export type MatchStatus = 'pending' | 'completed' | 'disputed';

export interface Match {
  id: string;
  leagueId: string;
  roundId: string;
  roundNumber: number;
  player1Id: string;
  player2Id: string | null; // null = BYE
  isBye?: boolean;
  player1Score: number;     // Games won in Bo3 (0, 1, 2)
  player2Score: number;     // Games won in Bo3 (0, 1, 2)
  player1Inks?: [InkType, InkType];
  player2Inks?: [InkType, InkType];
  status: MatchStatus;
  reportedBy?: string;
  notes?: string;
  playedAt?: string;
}

export type RoundStatus = 'upcoming' | 'active' | 'completed';

export interface Round {
  id: string;
  leagueId: string;
  roundNumber: number;
  title: string;
  startDate: string;
  endDate: string;
  status: RoundStatus;
  format?: LeagueFormat;
  isCurrent: boolean;
}

export interface BackupInfo {
  filename: string;
  label: string;
  createdAt: string;
  sizeBytes: number;
}

export interface PlayerStanding {
  position: number;
  player: User;
  matchesPlayed: number;
  matchesWon: number;
  matchesDrawn: number;
  matchesLost: number;
  gamesWon: number;
  gamesLost: number;
  gameDiff: number;
  gameWinRate: number;
  matchWinRate: number;
  points: number;
  recentForm: ('W' | 'D' | 'L')[];
}

export type TournamentType = 'bracket' | 'swiss';
export type TournamentStatus = 'draft' | 'active' | 'completed';
export type TournamentFormat = 'porcana' | 'core' | 'infiniti';

export interface TournamentMatch {
  id: string;
  roundName: string; // 'Cuartos de Final', 'Semifinal', 'Gran Final' o 'Ronda 1 Suizo'
  roundLevel: number; // 1 = Primera ronda, 2 = Semis, 3 = Final, o número de ronda en Suizo
  matchIndex: number;
  nextMatchId?: string;
  nextMatchSlot?: 1 | 2;
  player1Id: string | null;
  player2Id: string | null;
  player1Score: number;
  player2Score: number;
  player1Inks?: [InkType, InkType];
  player2Inks?: [InkType, InkType];
  winnerId: string | null;
  status: 'pending' | 'completed';
  notes?: string;
  playedAt?: string;
  swissRound?: number;
}

export interface SwissStanding {
  position: number;
  player: User;
  matchesPlayed: number;
  matchesWon: number;
  matchesDrawn: number;
  matchesLost: number;
  gamesWon: number;
  gamesLost: number;
  gameDiff: number;
  points: number;
  matchWinRate: number; // MW% del jugador
  gameWinRate: number; // GW% del jugador
  omwRate: number; // Opponents' Match Win % (Criterio #1 oficial Lorcana)
  ogwRate: number; // Opponents' Game Win % (Criterio #3 oficial Lorcana)
  buchholz: number; // Suma de puntos de rivales
}

export interface InkMetaStats {
  ink: InkType;
  played: number;
  won: number;
  lost: number;
  drawn: number;
  winRate: number;
  metaShare: number;
}

export interface DeckMetaStats {
  id: string; // e.g. "Amethyst/Ruby"
  name: string; // e.g. "Amatista / Rubí"
  primaryInk: InkType;
  secondaryInk?: InkType;
  totalMatches: number;
  totalWins: number;
  totalLosses: number;
  totalDraws: number;
  winRate: number;
  metaShare: number; // % del total de mazos
  leagueMatches: number;
  leagueWins: number;
  leagueLosses: number;
  leagueDraws: number;
  tournamentMatches: number;
  tournamentWins: number;
  tournamentLosses: number;
  tournamentDraws: number;
  pilots: {
    id: string;
    name: string;
    avatar?: string;
    matches: number;
    wins: number;
    losses: number;
    draws: number;
  }[];
}

export interface Tournament {
  id: string;
  name: string;
  description?: string;
  type?: TournamentType; // 'bracket' (eliminatoria) o 'swiss' (suizo)
  format: TournamentFormat;
  date: string;
  status: TournamentStatus;
  leagueId?: string;
  playerIds: string[];
  matches: TournamentMatch[];
  swissRoundsTotal?: number;
  currentSwissRound?: number;
  championId?: string | null;
  runnerUpId?: string | null;
  thirdPlaceId?: string | null;
  createdAt: string;
}

export interface DatabaseSchema {
  users: User[];
  leagues: League[];
  rounds: Round[];
  matches: Match[];
  tournaments?: Tournament[];
}
