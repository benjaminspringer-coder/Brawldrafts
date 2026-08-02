import { logger } from "./logger";

type CorestatsTeam = {
  code: string;
  name: string;
  logo: string;
  region?: string;
};

let teamsCache: CorestatsTeam[] | null = null;
let lastCacheTime = 0;
const CACHE_TTL = 30 * 60 * 1000;

export async function fetchCorestatsTeams(): Promise<CorestatsTeam[]> {
  if (teamsCache && Date.now() - lastCacheTime < CACHE_TTL) {
    return teamsCache;
  }
  try {
    const res = await fetch("https://corestats.pro/api/teams", {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Referer: "https://corestats.pro/",
        Accept: "application/json",
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { teams?: CorestatsTeam[] } | CorestatsTeam[];
    const list = Array.isArray(data) ? data : data.teams ?? [];
    if (list.length > 0) {
      teamsCache = list;
      lastCacheTime = Date.now();
    }
    return teamsCache ?? list;
  } catch (err) {
    logger.error({ err }, "Failed to fetch corestats teams for logos");
    return teamsCache ?? [];
  }
}

export async function findTeamLogo(teamCode?: string | null, teamName?: string | null): Promise<string | null> {
  if (!teamCode && !teamName) return null;
  const list = await fetchCorestatsTeams();
  if (!list || list.length === 0) return null;

  const codeU = teamCode?.trim().toUpperCase();
  const nameL = teamName?.trim().toLowerCase();

  const found = list.find((t) => {
    if (codeU && t.code.trim().toUpperCase() === codeU) return true;
    if (nameL && t.name.trim().toLowerCase() === nameL) return true;
    if (nameL && (t.name.trim().toLowerCase().includes(nameL) || nameL.includes(t.name.trim().toLowerCase()))) return true;
    return false;
  });

  if (!found || !found.logo) return null;

  if (found.logo.startsWith("http")) {
    return found.logo;
  }
  return `https://corestats.pro${found.logo}`;
}
