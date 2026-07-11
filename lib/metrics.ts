import { RawGame, RawStadium, RawTeam, RawGroups, Scorer, TeamStat } from "./types";
import { parseScorers, extractGoal } from "./parse";

const MINUTE_BUCKETS = ["0-15", "15-30", "30-45", "45-60", "60-75", "75-90+"];

function stageLabel(g: RawGame): string {
  if (g.group && g.type === "group") return "المجموعات";
  const t = (g.type || "").toLowerCase();
  if (t.includes("roundof32") || t.includes("round-32") || t.includes("r32")) return "دور الـ32";
  if (t.includes("roundof16") || t.includes("round-16") || t.includes("r16")) return "دور الـ16";
  if (t.includes("quarter")) return "ربع النهائي";
  if (t.includes("semi")) return "نصف النهائي";
  if (t.includes("third") || t.includes("3rd")) return "المركز الثالث";
  if (t.includes("final")) return "النهائي";
  return g.group ? "المجموعات" : "إقصائي";
}

function bucketOf(minute: number): number {
  if (minute < 15) return 0;
  if (minute < 30) return 1;
  if (minute < 45) return 2;
  if (minute < 60) return 3;
  if (minute < 75) return 4;
  return 5;
}

export interface ComputedMetrics {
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
  scorers: Scorer[];
  teamStats: TeamStat[];
}

export function computeMetrics(games: RawGame[]): ComputedMetrics {
  const scorerMap = new Map<string, Scorer>();
  const teamStats = new Map<string, TeamStat>();
  const stageGoals = new Map<string, number>();
  const heatmap = new Map<string, number[]>();
  let totalGoals = 0;
  let played = 0;
  let fastest: { player: string; team: string; minute: number } | null = null;
  let biggest: { home: string; away: string; homeScore: number; awayScore: number } | null = null;
  let most: { home: string; away: string; total: number } | null = null;

  const bumpTeam = (team: string, gf: number, ga: number, fin: boolean) => {
    const s = teamStats.get(team) || { team, goalsFor: 0, goalsAgainst: 0, played: 0 };
    s.goalsFor += gf;
    s.goalsAgainst += ga;
    if (fin) s.played += 1;
    teamStats.set(team, s);
  };

  for (const g of games) {
    const h = parseInt(g.home_score || "0", 10) || 0;
    const a = parseInt(g.away_score || "0", 10) || 0;
    const fin = g.finished === "TRUE";
    totalGoals += h + a;
    if (fin) played += 1;

    const stage = stageLabel(g);
    stageGoals.set(stage, (stageGoals.get(stage) || 0) + h + a);

    if (!heatmap.has(stage)) heatmap.set(stage, [0, 0, 0, 0, 0, 0]);

    bumpTeam(g.home_team_name_en, h, a, fin);
    bumpTeam(g.away_team_name_en, a, h, fin);

    const events: { player: string; team: string; minute: number }[] = [];
    for (const s of parseScorers(g.home_scorers)) {
      const e = extractGoal(s);
      if (e) events.push({ player: e.player, team: g.home_team_name_en, minute: e.minute });
    }
    for (const s of parseScorers(g.away_scorers)) {
      const e = extractGoal(s);
      if (e) events.push({ player: e.player, team: g.away_team_name_en, minute: e.minute });
    }

    for (const ev of events) {
      const b = heatmap.get(stage)!;
      b[bucketOf(ev.minute)] += 1;

      if (!fastest || ev.minute < fastest.minute) {
        fastest = { player: ev.player, team: ev.team, minute: ev.minute };
      }

      const key = ev.player;
      const cur = scorerMap.get(key) || { player: ev.player, team: ev.team, goals: 0, fastestMinute: null };
      cur.goals += 1;
      if (cur.fastestMinute === null || ev.minute < cur.fastestMinute) cur.fastestMinute = ev.minute;
      scorerMap.set(key, cur);
    }

    const diff = Math.abs(h - a);
    if (fin && (!biggest || diff > Math.abs(biggest.homeScore - biggest.awayScore))) {
      biggest = { home: g.home_team_name_en, away: g.away_team_name_en, homeScore: h, awayScore: a };
    }
    const sum = h + a;
    if (fin && (!most || sum > most.total)) {
      most = { home: g.home_team_name_en, away: g.away_team_name_en, total: sum };
    }
  }

  const scorers = [...scorerMap.values()].sort((a, b) => b.goals - a.goals || (a.fastestMinute ?? 999) - (b.fastestMinute ?? 999));
  const stageGoalsArr = [...stageGoals.entries()].map(([stage, goals]) => ({ stage, goals }));
  const heatmapArr = [...heatmap.entries()].map(([stage, buckets]) => ({ stage, buckets }));
  const teamStatsArr = [...teamStats.values()].sort((a, b) => b.goalsFor - a.goalsFor);

  return {
    totalGoals,
    avgGoals: played ? +(totalGoals / played).toFixed(2) : 0,
    played,
    total: games.length,
    progressPct: games.length ? Math.round((played / games.length) * 100) : 0,
    fastestGoal: fastest,
    biggestWin: biggest,
    mostGoalsMatch: most,
    stageGoals: stageGoalsArr,
    heatmap: heatmapArr,
    scorers,
    teamStats: teamStatsArr,
  };
}
