import { fetchWc } from "@/lib/fetchWc";
import { buildWcData } from "@/lib/buildWc";
import recordsJson from "@/data/records.json";
import { RecordItem, WcData } from "@/lib/types";
import Dashboard from "@/components/Dashboard";

export const dynamic = "force-static";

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
    data = buildWcData(await fetchWc());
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
