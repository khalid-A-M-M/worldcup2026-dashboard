import { fetchWc, FetchedWc } from "./fetchWc";
import { computeMetrics } from "./metrics";
import recordsJson from "@/data/records.json";
import { RecordItem, WcData } from "./types";

export function buildWcData(f: FetchedWc): WcData {
  const m = computeMetrics(f.games);
  return {
    games: f.games,
    stadiums: f.stadiums,
    teams: f.teams,
    groups: f.groups,
    records: recordsJson as RecordItem[],
    scorers: m.scorers,
    metrics: {
      totalGoals: m.totalGoals,
      avgGoals: m.avgGoals,
      played: m.played,
      total: m.total,
      progressPct: m.progressPct,
      fastestGoal: m.fastestGoal,
      biggestWin: m.biggestWin,
      mostGoalsMatch: m.mostGoalsMatch,
      stageGoals: m.stageGoals,
      heatmap: m.heatmap,
      teamStats: m.teamStats,
    },
    updatedAt: new Date().toISOString(),
  };
}

export async function loadWcData(): Promise<WcData> {
  return buildWcData(await fetchWc());
}
