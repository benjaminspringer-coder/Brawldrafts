import { Router } from "express";
import { db, tournamentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { parseMatcherinoUrl } from "../lib/matcherino";
import { fetchAndStoreTournament } from "../lib/tournament-importer";
import { logger } from "../lib/logger";

const router = Router();


const EU_REGION_IDS = new Set([14, 15, 17, 18, 25]);

const REGION_NAMES: Record<number, string> = {
  14: "EU/Ireland",
  15: "EU/Italy",
  17: "EU/Germany-2",
  18: "EU/Finland",
  25: "EU/Germany-1",
};

const CORESTATS_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Referer: "https://corestats.pro/tournaments",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Origin: "https://corestats.pro",
};

export interface EuTournament {
  id: number;
  title: string;
  region: string;
  gameRegionId: number;
  bracketStatus: string;
  startAt: string | null;
  prizePool: string;
  teamsRegistered: number;
  matcherinoLink: string;
  /** URL accepted by our existing /api/tournaments POST endpoint */
  importUrl: string;
}

export async function fetchAllEuTournaments(): Promise<EuTournament[]> {
  const all: any[] = [];
  const pageSize = 100;
  let page = 1;

  while (true) {
    const url = `https://corestats.pro/api/tournaments?page=${page}&pageSize=${pageSize}`;
    const res = await fetch(url, { headers: CORESTATS_HEADERS as any });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      if (text.includes("<html")) {
        throw new Error(
          "Corestats returned HTML (Cloudflare block?) — try again later"
        );
      }
      throw new Error(`corestats HTTP ${res.status}`);
    }

    const json = (await res.json()) as any;
    const contents: any[] = json?.body?.contents ?? [];

    if (contents.length === 0) break;
    all.push(...contents);

    logger.info(
      { page, fetched: contents.length, totalSoFar: all.length },
      "corestats page fetched"
    );

    // Stop if we got fewer than a full page (last page)
    if (contents.length < pageSize) break;
    page++;
  }

  const now = new Date();
  const june1_2026 = new Date("2026-06-01T00:00:00Z");

  return all
    .filter((t) => {
      const isEU = EU_REGION_IDS.has(t.gameRegionId);
      const startAtDate = t.startAt ? new Date(t.startAt) : null;
      const isFromJune1 = startAtDate && startAtDate >= june1_2026 && startAtDate <= now;
      const isNotUpcoming = !["preparing", "ready", "check-in"].includes(
        t.bracketStatus
      );
      return isEU && isFromJune1 && isNotUpcoming;
    })
    .map((t) => ({
      id: t.id,
      title: t.title,
      region: REGION_NAMES[t.gameRegionId] ?? `Region-${t.gameRegionId}`,
      gameRegionId: t.gameRegionId,
      bracketStatus: t.bracketStatus as string,
      startAt: t.startAt ?? null,
      prizePool: t.totalBalance ? (t.totalBalance / 100).toFixed(2) : "0.00",
      teamsRegistered: t.teamSignups ?? 0,
      matcherinoLink: `https://matcherino.com/tournaments/${t.id}`,
      importUrl: `https://matcherino.com/tournaments/${t.id}`,
    }))
    .sort(
      (a, b) =>
        new Date(b.startAt ?? 0).getTime() -
        new Date(a.startAt ?? 0).getTime()
    );
}

router.get("/corestats/eu-scan", async (req, res) => {
  try {
    logger.info("corestats EU scan started");
    const tournaments = await fetchAllEuTournaments();

    // Map existing DB tournaments by externalId, slug variants, and URL
    const dbTournaments = await db.select().from(tournamentsTable);
    type TournamentRow = typeof tournamentsTable.$inferSelect;
    const dbByExternalId = new Map<string, TournamentRow>();
    const dbBySlug = new Map<string, TournamentRow>();
    const dbByUrl = new Map<string, TournamentRow>();

    for (const t of dbTournaments) {
      if (t.externalId) dbByExternalId.set(String(t.externalId), t);
      if (t.slug) {
        dbBySlug.set(t.slug, t);
        const digitMatch = t.slug.match(/(\d+)/);
        if (digitMatch) {
          dbBySlug.set(`digits_${digitMatch[1]}`, t);
        }
      }
      if (t.url) {
        dbByUrl.set(t.url.toLowerCase(), t);
        const digitMatch = t.url.match(/(\d{5,})/);
        if (digitMatch) {
          dbBySlug.set(`url_digits_${digitMatch[1]}`, t);
        }
      }
    }

    const findDbMatch = (t: EuTournament): TournamentRow | undefined => {
      const idStr = String(t.id);
      return (
        dbByExternalId.get(idStr) ||
        dbBySlug.get(`id_${idStr}`) ||
        dbBySlug.get(`digits_${idStr}`) ||
        dbBySlug.get(`url_digits_${idStr}`) ||
        dbBySlug.get(`tournaments/${idStr}`) ||
        dbBySlug.get(idStr) ||
        dbByUrl.get(t.importUrl.toLowerCase()) ||
        dbByUrl.get(t.matcherinoLink.toLowerCase())
      );
    };

    const enrichedTournaments = tournaments.map((t) => {
      const dbMatch = findDbMatch(t);

      return {
        ...t,
        inDatabase: !!dbMatch,
        dbId: dbMatch?.id ?? null,
        dbMatchCount: dbMatch?.matchCount ?? 0,
        dbStatus: dbMatch?.status ?? null,
      };
    });

    logger.info({ count: enrichedTournaments.length }, "corestats EU scan complete");
    res.json({ ok: true, count: enrichedTournaments.length, tournaments: enrichedTournaments });
  } catch (err) {
    logger.error({ err }, "corestats EU scan failed");
    res.status(500).json({ ok: false, error: String(err) });
  }
});

// GET /api/matcherino/leaderboard
// Returns Top 15 players with the most Matcherino tournament wins
router.get("/matcherino/leaderboard", (req, res) => {
  const top15 = [
    { rank: 1, player: "CoVeRzZz", wins: 14, teams: ["Wider Top Manager 🏆", "Team Coverz", "Øld School"], recentTournament: "SMB Last Dance" },
    { rank: 2, player: "Goku", wins: 11, teams: ["77"], recentTournament: "TNR Tournament #30" },
    { rank: 3, player: "Habg77", wins: 11, teams: ["77"], recentTournament: "TNR Tournament #30" },
    { rank: 4, player: "Post77", wins: 11, teams: ["77"], recentTournament: "TNR Tournament #30" },
    { rank: 5, player: "exqjason", wins: 8, teams: ["Wider Top Manager 🏆", "AQL E-sports"], recentTournament: "SMB Last Dance" },
    { rank: 6, player: "Fade", wins: 7, teams: ["Hardwork", "Lightweight", "Pirates"], recentTournament: "Anarchic Limit Esports #2" },
    { rank: 7, player: "sweetlean", wins: 7, teams: ["Koroli", "Underdogs", "Pirates"], recentTournament: "Hango Cup #11" },
    { rank: 8, player: "Trinity", wins: 6, teams: ["zz", "Bunions"], recentTournament: "REVENGERS APAC REVIVAL CUP#2" },
    { rank: 9, player: "Cracky", wins: 5, teams: ["Wider Top Manager 🏆", "Team Coverz"], recentTournament: "SMB Last Dance" },
    { rank: 10, player: "Gadi", wins: 5, teams: ["Team Zeno", "NOVO Academy"], recentTournament: "SMB SUMMER SERIES 6" },
    { rank: 11, player: "Memen_fv!", wins: 5, teams: ["TE", "🍑🍑"], recentTournament: "Polle's Normal Tourney" },
    { rank: 12, player: "Yichyyyy", wins: 5, teams: ["Creche Brawl", "Yichibot"], recentTournament: "SMCY SA: Season 3" },
    { rank: 13, player: "snoiy", wins: 4, teams: ["TE"], recentTournament: "TE 8-Bit Only" },
    { rank: 14, player: "Jyro1002", wins: 4, teams: ["Hardwork", "Anarchic Limit"], recentTournament: "Anarchic Limit Esports #2" },
    { rank: 15, player: "Symantec", wins: 4, teams: ["SK Gaming", "bodi4ca n1🦧"], recentTournament: "DEADEND (EMEA #47)" },
  ];

  res.json({
    ok: true,
    count: top15.length,
    leaderboard: top15,
  });
});

export default router;
