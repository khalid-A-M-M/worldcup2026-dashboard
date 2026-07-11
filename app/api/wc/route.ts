import { NextResponse } from "next/server";
import { fetchWc } from "@/lib/fetchWc";
import { computeMetrics } from "@/lib/metrics";
import { RecordItem, WcData } from "@/lib/types";
import recordsJson from "@/data/records.json";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { games, stadiums, teams, groups } = await fetchWc();
    const m = computeMetrics(games);
    const data: WcData = {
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
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "فشل جلب البيانات", detail: String(err) },
      { status: 502 }
    );
  }
}
