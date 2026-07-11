import { RawGame, RawStadium, RawTeam, RawGroups } from "./types";

const BASE = "https://worldcup26.ir/get";

async function getJson<T>(path: string): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(`${BASE}${path}`, {
      signal: ctrl.signal,
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

export interface FetchedWc {
  games: RawGame[];
  stadiums: RawStadium[];
  teams: RawTeam[];
  groups: RawGroups;
}

export async function fetchWc(): Promise<FetchedWc> {
  const [games, stadiums, teams, groups] = await Promise.all([
    getJson<{ games: RawGame[] }>("/games"),
    getJson<{ stadiums: RawStadium[] }>("/stadiums"),
    getJson<{ teams: RawTeam[] }>("/teams"),
    getJson<RawGroups>("/groups").catch(() => ({}) as RawGroups),
  ]);
  return {
    games: games.games || [],
    stadiums: stadiums.stadiums || [],
    teams: teams.teams || [],
    groups,
  };
}
