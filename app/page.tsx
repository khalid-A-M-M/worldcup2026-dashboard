import { fetchWc } from "@/lib/fetchWc";
import { computeMetrics } from "@/lib/metrics";
import recordsJson from "@/data/records.json";
import { RecordItem, WcData } from "@/lib/types";
import Dashboard from "@/components/Dashboard";

export const dynamic = "force-dynamic";

const EMPTY = {
  totalGoals: 0,
  avgGoals: 0,
  played: 0,
  total: 0,
  progressPct: 0,
  fastestGoal: null,
  biggestWin: null,
  mostGoalsMatch: null,
  stageGoals: [],
  heatmap: [],
  teamStats: [],
};

export default async function Page() {
  let data: WcData;
  try {
    const { games, stadiums, teams, groups } = await fetchWc();
    const m = computeMetrics(games);
    data = {
      games,
      stadiums,
      teams,
      groups,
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
  } catch {
    data = {
      games: [],
      stadiums: [],
      teams: [],
      groups: {},
      records: recordsJson as RecordItem[],
      scorers: [],
      metrics: EMPTY as WcData["metrics"],
      updatedAt: "",
    };
  }
  return <Dashboard initialData={data} />;
}
