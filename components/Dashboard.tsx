"use client";

import { useState } from "react";
import useSWR from "swr";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from "recharts";
import { WcData, RawGame, AllTimeScorer, CuratedScorer } from "@/lib/types";
import { loadWcData } from "@/lib/buildWc";
import logo from "@/app/logo.png";
import allTimeRaw from "@/data/allTimeScorers.json";
import curatedRaw from "@/data/scorers2026.json";

const allTimeScorers = allTimeRaw as AllTimeScorer[];
const curatedScorers = curatedRaw as CuratedScorer[];

const STAGE_ORDER = ["المجموعات", "دور الـ32", "دور الـ16", "ربع النهائي", "نصف النهائي", "النهائي"];

function stageOf(g: RawGame): string {
  if (g.group && g.type === "group") return "المجموعات";
  const t = (g.type || "").toLowerCase();
  if (t.includes("roundof32") || t.includes("r32")) return "دور الـ32";
  if (t.includes("roundof16") || t.includes("r16")) return "دور الـ16";
  if (t.includes("quarter")) return "ربع النهائي";
  if (t.includes("semi")) return "نصف النهائي";
  if (t.includes("final")) return "النهائي";
  return g.group ? "المجموعات" : "إقصائي";
}

function computeStandings(games: RawGame[]) {
  const map: Record<string, Record<string, any>> = {};
  for (const g of games) {
    if (!g.group) continue;
    const h = parseInt(g.home_score || "0", 10) || 0;
    const a = parseInt(g.away_score || "0", 10) || 0;
    const fin = g.finished === "TRUE";
    const rows = (map[g.group] = map[g.group] || {});
    const add = (team: string, gf: number, ga: number) => {
      const r = (rows[team] = rows[team] || { team, gp: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 });
      if (fin) {
        r.gp++;
        r.gf += gf;
        r.ga += ga;
        if (gf > ga) r.w++;
        else if (gf < ga) r.l++;
        else r.d++;
      }
    };
    add(g.home_team_name_en, h, a);
    add(g.away_team_name_en, a, h);
  }
  const out: Record<string, any[]> = {};
  for (const grp of Object.keys(map)) {
    out[grp] = Object.values(map[grp])
      .map((r) => ({ ...r, gd: r.gf - r.ga, pts: r.w * 3 + r.d }))
      .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);
  }
  return out;
}

/* ---------- GAUGE ---------- */
function polar(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) };
}
function arc(cx: number, cy: number, r: number, start: number, end: number) {
  const s = polar(cx, cy, r, start);
  const e = polar(cx, cy, r, end);
  return `M${s.x},${s.y} A${r},${r} 0 0 1 ${e.x},${e.y}`;
}
function Gauge({ value, label, sub, color = "#1FE09B" }: { value: number; label: string; sub: string; color?: string }) {
  const f = Math.max(0, Math.min(1, value / 100));
  const end = 180 - f * 180;
  const needle = polar(100, 100, 70, end);
  return (
    <div className="flex flex-col items-center justify-center h-full">
      <svg viewBox="0 0 200 130" className="w-full">
        <defs>
          <linearGradient id="gg" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#1FE09B" />
            <stop offset="1" stopColor="#FF2D78" />
          </linearGradient>
        </defs>
        <path d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke="#26415F" strokeWidth={14} strokeLinecap="round" />
        <path d={arc(100, 100, 80, 180, end)} fill="none" stroke="url(#gg)" strokeWidth={14} strokeLinecap="round" />
        <line x1={100} y1={100} x2={needle.x} y2={needle.y} stroke="#EAF1F7" strokeWidth={4} strokeLinecap="round" />
        <circle cx={100} cy={100} r={7} fill="#EAF1F7" />
      </svg>
      <div className="font-arch font-black text-4xl -mt-8" style={{ color }}>
        {label}
      </div>
      <div className="text-muted text-sm mt-1">{sub}</div>
    </div>
  );
}

/* ---------- HEATMAP ---------- */
function heatColor(v: number, max: number) {
  if (v === 0) return "#13283c";
  const t = v / max;
  if (t > 0.75) return "#1FE09B";
  if (t > 0.5) return "#2f8a6c";
  if (t > 0.25) return "#1c5a45";
  return "#16324a";
}
const BUCKETS = ["0-15", "15-30", "30-45", "45-60", "60-75", "75-90+"];

function Card({ eyebrow, title, children, className = "" }: any) {
  return (
    <div className={`bg-surface border border-line rounded-2xl p-5 ${className}`}>
      <div className="font-mono text-[11px] tracking-[2px] text-turf uppercase">{eyebrow}</div>
      <h2 className="font-aj font-black text-xl mt-1 mb-3">{title}</h2>
      {children}
    </div>
  );
}

/* ================= PAGE ================= */
export default function Dashboard({ initialData }: { initialData: WcData }) {
  const { data: sd } = useSWR<WcData>("wc-live", loadWcData, {
    refreshInterval: 30000,
    fallbackData: initialData,
    revalidateOnFocus: true,
  });
  const data = sd ?? initialData;

  const m = data.metrics;
  const standings = computeStandings(data.games);
  const groupLetters = Object.keys(standings).sort();

  const live =
    data.games.find((g) => g.finished !== "TRUE" && g.time_elapsed && g.time_elapsed !== "finished") ||
    [...data.games].reverse().find((g) => g.finished === "TRUE");

  const currentStage = (() => {
    const present = new Set(data.games.map(stageOf));
    let last = "المجموعات";
    for (const s of STAGE_ORDER) if (present.has(s)) last = s;
    return last;
  })();

  const tickerGames = [...data.games].filter((g) => g.finished === "TRUE").slice(-8).reverse();

  const sortedGames = [...data.games].sort((a, b) => (a.local_date || "").localeCompare(b.local_date || ""));

  /* ----- Views ----- */
  const Overview = (
    <>
      <nav className="flex flex-wrap gap-1.5 bg-surface border border-line rounded-2xl p-2 mb-5">
        {STAGE_ORDER.map((s) => (
          <div
            key={s}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-bold ${
              s === currentStage ? "bg-brand text-ink" : "text-muted"
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${s === currentStage ? "bg-kickoff" : "bg-line"}`} />
            {s}
          </div>
        ))}
      </nav>

      {/* SCORE BUG */}
      {live && (
        <div className="relative rounded-2xl p-[2px] bg-brand shadow-[0_18px_50px_-18px_rgba(123,47,247,.55)] mb-4">
          <div className="absolute -top-3 right-6 bg-kickoff text-white font-mono text-xs font-bold px-3 py-1 rounded-full flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-white animate-pulseDot" />
            {live.finished === "TRUE" ? "انتهت" : `مباشر · ${live.time_elapsed}'`}
          </div>
          <div className="bg-gradient-to-b from-[#0f2236] to-[#0c1b2a] rounded-2xl p-5 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            <div className="flex flex-col items-center gap-1">
              <span className="text-3xl">🇲🇽</span>
              <span className="font-aj font-black text-2xl">{live.home_team_name_en}</span>
            </div>
            <div className="font-arch font-black text-6xl bg-brand bg-clip-text text-transparent flex gap-4">
              <span>{live.home_score}</span>
              <span>—</span>
              <span>{live.away_score}</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-3xl">🇿🇦</span>
              <span className="font-aj font-black text-2xl">{live.away_team_name_en}</span>
            </div>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Kpi v={String(m.played)} l="مباراة لُعبت" c="text-turf" />
        <Kpi v={m.avgGoals.toFixed(2)} l="معدل الأهداف/مباراة" c="text-flood" />
        <Kpi v={m.fastestGoal ? `${m.fastestGoal.minute}'` : "—"} l={`أسرع هدف · ${m.fastestGoal?.player ?? ""}`} c="" />
        <Kpi v={String(m.totalGoals)} l="إجمالي الأهداف" c="" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card eyebrow="MATCHDAY" title="جدول المباريات">
          <div className="max-h-[320px] overflow-auto no-scrollbar">
            {sortedGames.slice(0, 12).map((g) => (
              <div key={g.id} className="flex items-center gap-3 py-2 border-b border-line/60">
                <span className="font-mono text-xs text-muted w-12">{g.local_date?.slice(0, 10)}</span>
                <span className="font-bold flex-1 truncate">{g.home_team_name_en}</span>
                <span className="font-arch font-black text-lg w-16 text-center">
                  {g.home_score} - {g.away_score}
                </span>
                <span className="font-bold flex-1 truncate text-left">{g.away_team_name_en}</span>
                <span className={`text-[11px] px-2 py-0.5 rounded-full font-mono ${g.finished === "TRUE" ? "bg-surface2 text-muted" : "bg-kickoff/15 text-kickoff"}`}>
                  {g.finished === "TRUE" ? stageOf(g) : "مباشر"}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card eyebrow="STANDINGS" title="الترتيب">
          {groupLetters.slice(0, 2).map((grp) => (
            <div key={grp} className="mb-3">
              <div className="font-aj font-extrabold text-flood text-sm mb-1">المجموعة {grp}</div>
              <table className="w-full text-sm">
                <tbody>
                  {standings[grp].map((r: any, i: number) => (
                    <tr key={r.team} className={i < 2 ? "bg-turf/5" : ""}>
                      <td className="py-1 text-muted font-mono text-xs w-6">{i + 1}</td>
                      <td className="py-1 font-bold">{r.team}</td>
                      <td className="py-1 text-center text-muted font-mono text-xs">{r.w}/{r.d}/{r.l}</td>
                      <td className="py-1 text-center font-mono text-xs">{r.gf}-{r.ga}</td>
                      <td className="py-1 text-center font-arch font-black">{r.pts}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </Card>

        <Card eyebrow="TOP SCORERS" title="الهدافون">
          {data.scorers.slice(0, 6).map((s, i) => (
            <div key={s.player} className="flex items-center gap-3 my-2">
              <span className="font-mono font-bold text-muted w-5">{i + 1}</span>
              <span className="flex-1 font-bold truncate">{s.player}</span>
              <span className="text-xs text-muted">{s.team}</span>
              <div className="w-28 h-2 rounded-full bg-surface2 overflow-hidden">
                <div className="h-full bg-brand" style={{ width: `${(s.goals / (data.scorers[0]?.goals || 1)) * 100}%` }} />
              </div>
              <span className="font-arch font-black w-6 text-end">{s.goals}</span>
            </div>
          ))}
        </Card>

        <Card eyebrow="RECORDS" title="الأرقام القياسية">
          {[
            m.fastestGoal && { icon: "⚡", label: "أسرع هدف", value: `${m.fastestGoal.player} (${m.fastestGoal.team})`, hl: `${m.fastestGoal.minute}'` },
            m.biggestWin && { icon: "🔥", label: "أكبر فوز", value: `${m.biggestWin.home} - ${m.biggestWin.away}`, hl: `${m.biggestWin.homeScore}-${m.biggestWin.awayScore}` },
            m.mostGoalsMatch && { icon: "⚽", label: "أكثر مباراة أهدافاً", value: `${m.mostGoalsMatch.home} - ${m.mostGoalsMatch.away}`, hl: `${m.mostGoalsMatch.total} أهداف` },
            ...data.records,
          ]
            .filter(Boolean)
            .map((r: any, i) => (
              <div key={i} className="flex gap-3 py-2.5 border-b border-line/60 last:border-0">
                <span className="text-xl leading-none">{r.icon}</span>
                <div>
                  <div className="text-muted text-xs">{r.label}</div>
                  <div className="font-aj font-extrabold text-sm mt-0.5">
                    {r.value} <span className="text-flood">{r.hl}</span>
                  </div>
                </div>
              </div>
            ))}
        </Card>

        <Card eyebrow="VENUES" title="الملاعب المضيفة" className="md:col-span-2">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {data.stadiums.map((s) => (
              <div key={s.id} className="bg-surface2 border border-line rounded-xl p-3">
                <div className="font-bold text-sm">{s.fifa_name}</div>
                <div className="text-muted text-[11px] font-mono mt-1">{s.city_en}</div>
                <div className="text-turf font-mono text-xs mt-1">{s.capacity.toLocaleString()}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );

  /* ----- Analytics ----- */
  const stageData = m.stageGoals.map((s) => ({ name: s.stage, value: s.goals }));
  const pieColors = ["#1FE09B", "#FFC83D", "#2D8CFF", "#FF2D78", "#7B2FF7", "#1FE09B"];
  const maxBucket = Math.max(1, ...m.heatmap.flatMap((h) => h.buckets));
  const top2 = m.teamStats.slice(0, 2);
  const maxFor = Math.max(1, ...m.teamStats.map((t) => t.goalsFor));
  const maxAg = Math.max(1, ...m.teamStats.map((t) => t.goalsAgainst));
  const radarData = [
    { axis: "هجوم", a: Math.round((top2[0]?.goalsFor / maxFor) * 100), b: Math.round((top2[1]?.goalsFor / maxFor) * 100) },
    { axis: "دفاع", a: Math.round(100 - (top2[0]?.goalsAgainst / maxAg) * 100), b: Math.round(100 - (top2[1]?.goalsAgainst / maxAg) * 100) },
    { axis: "فعالية", a: Math.round(((top2[0]?.goalsFor || 0) / Math.max(1, (top2[0]?.goalsFor || 0) + (top2[0]?.goalsAgainst || 0))) * 100), b: Math.round(((top2[1]?.goalsFor || 0) / Math.max(1, (top2[1]?.goalsFor || 0) + (top2[1]?.goalsAgainst || 0))) * 100) },
    { axis: "تقدّم", a: Math.round(((top2[0]?.played || 0) / Math.max(1, m.played)) * 100), b: Math.round(((top2[1]?.played || 0) / Math.max(1, m.played)) * 100) },
    { axis: "فارق", a: Math.round((((top2[0]?.goalsFor || 0) - (top2[0]?.goalsAgainst || 0)) / maxFor) * 100 + 50), b: Math.round((((top2[1]?.goalsFor || 0) - (top2[1]?.goalsAgainst || 0)) / maxFor) * 100 + 50) },
  ];

  const Analytics = (
    <div className="grid grid-cols-12 gap-4">
      <Card eyebrow="PROGRESS" title="تقدّم البطولة" className="col-span-12 md:col-span-4">
        <Gauge value={m.progressPct} label={`${m.progressPct}%`} sub={`${m.played} من ${m.total} مباراة`} />
      </Card>
      <Card eyebrow="GOALS BY STAGE" title="الأهداف حسب المرحلة" className="col-span-12 md:col-span-4">
        <div className="flex items-center gap-4">
          <div className="relative w-[150px] h-[150px] rounded-full" style={{ background: `conic-gradient(${stageData.map((s, i) => `${pieColors[i % pieColors.length]} ${i === 0 ? 0 : stageData.slice(0, i).reduce((a, b) => a + b.value, 0) / m.totalGoals * 100}% ${stageData.slice(0, i + 1).reduce((a, b) => a + b.value, 0) / m.totalGoals * 100}%`).join(",")})` }}>
            <div className="absolute inset-[34px] rounded-full bg-surface flex items-center justify-center">
              <div className="text-center">
                <div className="font-arch font-black text-2xl">{m.totalGoals}</div>
                <div className="text-[11px] text-muted">هدف</div>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 text-sm">
            {stageData.map((s, i) => (
              <div key={s.name} className="flex items-center gap-2">
                <i className="w-3 h-3 rounded" style={{ background: pieColors[i % pieColors.length] }} />
                {s.name} · {s.value}
              </div>
            ))}
          </div>
        </div>
      </Card>
      <Card eyebrow="INTENSITY" title="كثافة التسجيل" className="col-span-12 md:col-span-4">
        <Gauge value={(m.avgGoals / 4) * 100} label={m.avgGoals.toFixed(2)} sub="متوسط الأهداف لكل مباراة" color="#FFC83D" />
      </Card>

      <Card eyebrow="GOAL TIMING HEATMAP" title="خريطة توقيت الأهداف" className="col-span-12 md:col-span-7">
        <div className="grid grid-cols-[90px_repeat(6,1fr)] gap-1 text-xs">
          <div />
          {BUCKETS.map((b) => (
            <div key={b} className="bg-surface2 rounded text-center text-muted font-mono py-2">{b}</div>
          ))}
          {m.heatmap.map((h) => (
            <FragmentRow key={h.stage} stage={h.stage} buckets={h.buckets} max={maxBucket} />
          ))}
        </div>
        <div className="flex items-center gap-2 mt-3 text-muted text-xs">
          <span>أقل</span>
          <span className="h-2.5 w-40 rounded-full" style={{ background: "linear-gradient(90deg,#13283c,#1c5a45,#1FE09B)" }} />
          <span>أكثر</span>
        </div>
      </Card>

      <Card eyebrow="HEAD TO HEAD" title={`مقارنة: ${top2[0]?.team} × ${top2[1]?.team}`} className="col-span-12 md:col-span-5">
        <div className="flex justify-center">
          <ResponsiveContainer width="100%" height={240}>
            <RadarChart data={radarData} outerRadius={90}>
              <PolarGrid stroke="#26415F" />
              <PolarAngleAxis dataKey="axis" tick={{ fill: "#9DB2C7", fontSize: 11 }} />
              <Radar name={top2[0]?.team} dataKey="a" stroke="#1FE09B" fill="#1FE09B" fillOpacity={0.3} />
              <Radar name={top2[1]?.team} dataKey="b" stroke="#FF2D78" fill="#FF2D78" fillOpacity={0.28} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-4 justify-center font-bold text-sm mt-1">
          <span className="text-turf">● {top2[0]?.team}</span>
          <span className="text-[#FF2D78]">● {top2[1]?.team}</span>
        </div>
      </Card>

      <Card eyebrow="TEAM OUTPUT" title="الأكثر تسجيلاً (أهداف الفريق)" className="col-span-12">
        {m.teamStats.slice(0, 8).map((t, i) => (
          <div key={t.team} className="flex items-center gap-3 my-1.5">
            <span className="w-32 font-bold text-sm truncate">{t.team}</span>
            <div className="flex-1 h-4 rounded-full bg-surface2 overflow-hidden">
              <div className="h-full bg-brand rounded-full" style={{ width: `${(t.goalsFor / maxFor) * 100}%` }} />
            </div>
            <span className="font-arch font-black w-8 text-end">{t.goalsFor}</span>
          </div>
        ))}
      </Card>
    </div>
  );

  /* ----- Standings tab ----- */
  const StandingsTab = (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
      {groupLetters.map((grp) => (
        <Card key={grp} eyebrow={`GROUP ${grp}`} title={`المجموعة ${grp}`}>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted font-mono text-[11px]">
                <th className="text-start py-1">#</th>
                <th className="text-start py-1">فريق</th>
                <th>ل</th>
                <th>ف</th>
                <th>ت</th>
                <th>خ</th>
                <th>+/-</th>
                <th>ن</th>
              </tr>
            </thead>
            <tbody>
              {standings[grp].map((r: any, i: number) => (
                <tr key={r.team} className={i < 2 ? "bg-turf/5" : ""}>
                  <td className="py-1 text-muted font-mono text-xs">{i + 1}</td>
                  <td className="py-1 font-bold">{r.team}</td>
                  <td className="text-center font-mono text-xs">{r.gp}</td>
                  <td className="text-center font-mono text-xs">{r.w}</td>
                  <td className="text-center font-mono text-xs">{r.d}</td>
                  <td className="text-center font-mono text-xs">{r.l}</td>
                  <td className="text-center font-mono text-xs">{r.gd > 0 ? "+" + r.gd : r.gd}</td>
                  <td className="text-center font-arch font-black">{r.pts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ))}
    </div>
  );

  /* ----- Fixtures tab ----- */
  const FixturesTab = (
    <Card eyebrow="MATCHDAY" title="كل المباريات">
      <div className="grid md:grid-cols-2 gap-2">
        {sortedGames.map((g) => (
          <div key={g.id} className="flex items-center gap-3 bg-surface2 border border-line rounded-xl p-3">
            <span className="font-mono text-xs text-muted w-20">{g.local_date?.slice(0, 10)}</span>
            <span className="font-bold flex-1 truncate text-sm">{g.home_team_name_en}</span>
            <span className="font-arch font-black text-lg w-16 text-center">{g.home_score} - {g.away_score}</span>
            <span className="font-bold flex-1 truncate text-sm text-left">{g.away_team_name_en}</span>
            <span className={`text-[11px] px-2 py-0.5 rounded-full font-mono ${g.finished === "TRUE" ? "bg-surface text-muted" : "bg-kickoff/15 text-kickoff"}`}>
              {g.finished === "TRUE" ? stageOf(g) : "مباشر"}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );

  const tabs = [
    { id: "overview", label: "نظرة عامة", node: Overview },
    { id: "fixtures", label: "الجدول", node: FixturesTab },
    { id: "standings", label: "الترتيب", node: StandingsTab },
    { id: "scorers", label: "الهدافون", node: <ScorersTab data={data} curated={curatedScorers} /> },
    { id: "records", label: "الأرقام القياسية", node: <RecordsTab data={data} /> },
    { id: "stadiums", label: "الملاعب", node: <StadiumsTab data={data} /> },
    { id: "analytics", label: "تحليلات", node: Analytics },
    { id: "alltime", label: "عبر التاريخ", node: <AllTimeTab items={allTimeScorers} /> },
  ];
  const initialTab =
    (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("tab")) || "overview";
  const [tab, setTab] = useTabState(initialTab);

  return (
    <div className="wrap max-w-[1280px] mx-auto px-6 pb-24">
      <header className="flex items-center gap-4 py-6 flex-wrap">
        <img src={logo.src} alt="كأس العالم 2026" className="h-14 w-auto drop-shadow-[0_4px_14px_rgba(0,0,0,.5)]" />
        <div className="flex flex-col leading-none">
          <span className="font-kf font-bold text-3xl brand-text">كأس العالم ٢٠٢٦</span>
          <span className="font-mono text-xs tracking-[2px] text-muted mt-1">FIFA WORLD CUP · USA · CANADA · MEXICO</span>
        </div>
      </header>

      <nav className="flex gap-1.5 flex-wrap bg-surface border border-line rounded-2xl p-2 mb-6 no-scrollbar overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap transition ${
              tab === t.id ? "bg-brand text-ink" : "text-muted hover:text-chalk"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tabs.find((t) => t.id === tab)?.node}

      {/* TICKER */}
      <div className="fixed bottom-0 left-0 right-0 h-12 bg-brand flex items-center z-50 overflow-hidden">
        <div className="bg-ink text-white font-mono font-bold text-xs px-4 h-full flex items-center tracking-wider">مباشر</div>
        <div className="flex gap-10 whitespace-nowrap animate-ticker px-10 font-bold text-ink">
          {[...tickerGames, ...tickerGames].map((g, i) => (
            <span key={i} className="text-sm">
              ⚽ {g.home_team_name_en} {g.home_score} - {g.away_score} {g.away_team_name_en}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* small helpers as components */
function useTabState(init: string) {
  const [t, setT] = useState(init);
  return [t, setT] as const;
}

function Kpi({ v, l, c }: { v: string; l: string; c?: string }) {
  return (
    <div className="bg-surface border border-line rounded-2xl p-4">
      <div className={`font-arch font-black text-3xl ${c || ""}`}>{v}</div>
      <div className="text-muted text-sm mt-1">{l}</div>
    </div>
  );
}

function FragmentRow({ stage, buckets, max }: { stage: string; buckets: number[]; max: number }) {
  return (
    <>
      <div className="bg-surface2 rounded flex items-center px-2 font-bold text-sm">{stage}</div>
      {buckets.map((v, i) => (
        <div key={i} className="h-9 rounded flex items-center justify-center font-mono font-bold text-[#06121d]" style={{ background: heatColor(v, max) }}>
          {v}
        </div>
      ))}
    </>
  );
}

function ScorersTab({ data, curated }: { data: WcData; curated: CuratedScorer[] }) {
  const top = data.scorers[0]?.goals || 1;
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <Card eyebrow="LIVE · يتحدّث تلقائياً" title="الهدافون — مباشر">
        <div className="text-[11px] text-muted mb-2 font-mono">المصدر: worldcup26.ir (يتحدّث كل 30 ثانية)</div>
        {data.scorers.map((s, i) => (
          <div key={s.player} className="flex items-center gap-3 my-2">
            <span className="font-mono font-bold text-muted w-6">{i + 1}</span>
            <span className="flex-1 font-bold">{s.player}</span>
            <span className="text-xs text-muted">{s.team}</span>
            <div className="w-28 h-2.5 rounded-full bg-surface2 overflow-hidden">
              <div className="h-full bg-brand" style={{ width: `${(s.goals / top) * 100}%` }} />
            </div>
            <span className="font-arch font-black w-7 text-end">{s.goals}</span>
          </div>
        ))}
      </Card>

      <Card eyebrow="موثّق حسب المصادر" title="هدافو 2026 — القائمة الموثّقة">
        <div className="text-[11px] text-muted mb-2 font-mono">القائمة المعتمدة لهدافي البطولة الحالية</div>
        {curated.map((s, i) => (
          <div key={s.player} className="flex items-center gap-3 my-2">
            <span className="font-mono font-bold text-muted w-6">{s.rank}</span>
            <span className="flex-1 font-bold">{s.player}</span>
            <span className="text-xs text-muted">{s.country}</span>
            <div className="w-28 h-2.5 rounded-full bg-surface2 overflow-hidden">
              <div className="h-full bg-flood" style={{ width: `${(s.goals / (curated[0]?.goals || 1)) * 100}%` }} />
            </div>
            <span className="font-arch font-black w-7 text-end">{s.goals}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}

function AllTimeTab({ items }: { items: AllTimeScorer[] }) {
  const top = items[0]?.goals || 1;
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <Card eyebrow="ALL-TIME" title="هدافو كأس العالم عبر التاريخ">
        <div className="text-[11px] text-muted mb-2 font-mono">إحصاءات رسمية 1930 — 2026 (FIFA / Statista)</div>
        {items.map((s, i) => (
          <div key={s.player} className="flex items-center gap-3 my-2">
            <span className="font-mono font-bold text-muted w-6">{i + 1}</span>
            <span className="flex-1 font-bold">{s.player}</span>
            <span className="text-xs text-muted">{s.country}</span>
            <div className="w-32 h-2.5 rounded-full bg-surface2 overflow-hidden">
              <div className="h-full bg-brand" style={{ width: `${(s.goals / top) * 100}%` }} />
            </div>
            <span className="font-arch font-black w-7 text-end">{s.goals}</span>
          </div>
        ))}
      </Card>

      <Card eyebrow="LEGENDS" title="أعلى الهدافين عبر العصور">
        <div className="flex items-end gap-2 h-[260px] mt-4">
          {items.slice(0, 10).map((s) => (
            <div key={s.player} className="flex-1 flex flex-col items-center justify-end gap-2">
              <span className="font-arch font-black text-sm">{s.goals}</span>
              <div
                className="w-full rounded-t-lg bg-gradient-to-t from-[#7B2FF7] to-[#1FE09B]"
                style={{ height: `${(s.goals / top) * 200}px` }}
              />
              <span className="text-[10px] text-muted text-center leading-tight h-8 overflow-hidden">{s.player}</span>
            </div>
          ))}
        </div>
        <div className="text-[11px] text-muted mt-3 font-mono">أول 10 هدافين في تاريخ كأس العالم</div>
      </Card>
    </div>
  );
}

function RecordsTab({ data }: { data: WcData }) {
  const items = [
    data.metrics.fastestGoal && { icon: "⚡", label: "أسرع هدف", value: `${data.metrics.fastestGoal.player} (${data.metrics.fastestGoal.team})`, hl: `${data.metrics.fastestGoal.minute}'` },
    data.metrics.biggestWin && { icon: "🔥", label: "أكبر فوز", value: `${data.metrics.biggestWin.home} - ${data.metrics.biggestWin.away}`, hl: `${data.metrics.biggestWin.homeScore}-${data.metrics.biggestWin.awayScore}` },
    data.metrics.mostGoalsMatch && { icon: "⚽", label: "أكثر مباراة أهدافاً", value: `${data.metrics.mostGoalsMatch.home} - ${data.metrics.mostGoalsMatch.away}`, hl: `${data.metrics.mostGoalsMatch.total} أهداف` },
    ...data.records,
  ].filter(Boolean);
  return (
    <div className="grid md:grid-cols-2 gap-4">
      {items.map((r: any, i) => (
        <Card key={i} eyebrow="RECORD" title={r.label}>
          <div className="flex gap-3 items-start">
            <span className="text-2xl">{r.icon}</span>
            <div className="font-aj font-extrabold text-lg">
              {r.value} <span className="text-flood">{r.hl}</span>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

function StadiumsTab({ data }: { data: WcData }) {
  return (
    <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
      {data.stadiums.map((s) => (
        <Card key={s.id} eyebrow={s.city_en} title={s.fifa_name}>
          <div className="text-muted text-xs font-mono">{s.country_en}</div>
          <div className="text-turf font-mono text-sm mt-2">{s.capacity.toLocaleString()} مقعد</div>
        </Card>
      ))}
    </div>
  );
}
