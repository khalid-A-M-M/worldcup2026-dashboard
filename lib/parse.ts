export function parseScorers(raw: string | null): string[] {
  if (!raw || raw === "null" || raw === "[]") return [];
  const norm = raw.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  try {
    const arr = JSON.parse(norm);
    if (Array.isArray(arr)) return arr.filter((x) => typeof x === "string");
  } catch {
    /* fall through to regex extraction */
  }
  const out: string[] = [];
  const re = /([\p{L}.'\- ]+?)\s*(\d+)(?:\+(\d+))?'\s*(?:\([^)]*\))?/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(norm))) {
    out.push(m[0].trim());
  }
  return out;
}

export interface GoalEvent {
  player: string;
  minute: number;
  ownGoal: boolean;
}

export function extractGoal(str: string): GoalEvent | null {
  const m = str.match(/^(.*?)\s*(\d+)(?:\+(\d+))?'\s*(?:\(([^)]*)\))?\s*$/);
  if (!m) return null;
  const player = m[1].replace(/\s*\(.*\)\s*$/, "").trim();
  const minute = parseInt(m[2], 10) + (m[3] ? parseInt(m[3], 10) : 0);
  const ownGoal = /OG|own/i.test(m[4] || "");
  return { player, minute, ownGoal };
}
