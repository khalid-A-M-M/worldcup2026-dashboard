export interface RawGame {
  id: string;
  home_team_id: string;
  away_team_id: string;
  home_score: string;
  away_score: string;
  home_scorers: string | null;
  away_scorers: string | null;
  group: string | null;
  matchday: string;
  local_date: string;
  stadium_id: string;
  finished: string;
  time_elapsed: string;
  type: string;
  home_team_name_en: string;
  away_team_name_en: string;
  home_team_name_fa?: string;
  away_team_name_fa?: string;
}

export interface RawStadium {
  id: string;
  name_en: string;
  fifa_name: string;
  city_en: string;
  country_en: string;
  capacity: number;
}

export interface RawTeam {
  id: string;
  name_en: string;
  name_fa?: string;
  group?: string;
}

export interface RawGroups {
  [key: string]: unknown;
}

export interface Scorer {
  player: string;
  team: string;
  goals: number;
  fastestMinute: number | null;
}

export interface TeamStat {
  team: string;
  goalsFor: number;
  goalsAgainst: number;
  played: number;
}

export interface RecordItem {
  icon: string;
  label: string;
  value: string;
  hl: string;
}

export interface AllTimeScorer {
  player: string;
  country: string;
  goals: number;
}

export interface CuratedScorer {
  rank: number;
  player: string;
  country: string;
  countryEn: string;
  goals: number;
}

export interface WcData {
  games: RawGame[];
  stadiums: RawStadium[];
  teams: RawTeam[];
  groups: RawGroups;
  records: RecordItem[];
  scorers: Scorer[];
  metrics: {
    totalGoals: number;
    avgGoals: number;
    played: number;
    total: number;
    progressPct: number;
    fastestGoal: { player: string; team: string; minute: number } | null;
    biggestWin: { home: string; away: string; homeScore: number; awayScore: number } | null;
    mostGoalsMatch: { home: string; away: string; total: number } | null;
    stageGoals: { stage: string; goals: number }[];
    heatmap: { stage: string; buckets: number[] }[];
    teamStats: TeamStat[];
  };
  updatedAt: string;
}
