import brawlerIdsRaw from "./brawler-ids.json";

const BRAWLER_IDS: Record<string, number> = brawlerIdsRaw as Record<string, number>;

export const ALL_BRAWLER_NAMES: string[] = Object.keys(BRAWLER_IDS);

export const MODE_LABELS: Record<string, string> = {
  bounty: "Bounty", heist: "Heist", hotZone: "Hot Zone",
  brawlBall: "Brawl Ball", gemGrab: "Gem Grab", knockout: "Knockout",
};
export const MODE_EMOJI: Record<string, string> = {
  bounty: "🎯", heist: "💥", hotZone: "🔥", brawlBall: "⚽", gemGrab: "💎", knockout: "☠️",
};
export const MODE_COLOR: Record<string, string> = {
  bounty: "#f59e0b", heist: "#ef4444", hotZone: "#f97316",
  brawlBall: "#3b82f6", gemGrab: "#8b5cf6", knockout: "#ec4899",
};

export function displayName(name: string) {
  return name.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
}

export function getBrawlerImg(brawlerName: string) {
  if (!brawlerName) return "";
  const nameClean = brawlerName.trim().toUpperCase();
  // 1. Exact match in brawler-ids.json
  if (BRAWLER_IDS[nameClean]) {
    return `https://cdn.brawlify.com/brawlers/borderless/${BRAWLER_IDS[nameClean]}.png`;
  }
  // 2. Stripped alphanumeric match
  const stripped = nameClean.replace(/[^A-Z0-9]/g, "");
  if (BRAWLER_IDS[stripped]) {
    return `https://cdn.brawlify.com/brawlers/borderless/${BRAWLER_IDS[stripped]}.png`;
  }
  // 3. Fallback to slug format
  const slug = brawlerName
    .toLowerCase()
    .trim()
    .replace(/[\s'.]+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
  return `https://cdn.brawlify.com/brawlers/borderless/${slug}.png`;
}

/** Alternative borderless URL using numeric ID */
export function getBrawlerImgById(id: number) {
  return `https://cdn.brawlify.com/brawlers/borderless/${id}.png`;
}

export type ProTeamMeta = { name: string; code: string; logo: string };
export function findTeamLogo(name: string, code: string | null, teams: ProTeamMeta[]): string | null {
  const n = name.toLowerCase().trim();
  const c = code?.toLowerCase().trim();
  const byCode = c ? teams.find((t) => t.code.toLowerCase() === c) : undefined;
  if (byCode?.logo) return byCode.logo;
  const exact = teams.find((t) => t.name.toLowerCase() === n);
  if (exact?.logo) return exact.logo;
  const partial = teams.find((t) => n.length > 2 && (t.name.toLowerCase().includes(n) || n.includes(t.name.toLowerCase())));
  return partial?.logo || null;
}

