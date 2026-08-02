import { fetchAllEuTournaments } from "../server/routes/corestats-scanner";
import { forceSaveDb, getGlobalStores } from "../lib/db/src/index";
import { fetchAndStoreTournament } from "../server/lib/tournament-importer";
import zlib from "zlib";
import fs from "fs";

const CORESTATS_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Referer: "https://corestats.pro/tournaments",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Origin: "https://corestats.pro",
};

const KNOWN_TEAM_REGIONS: Record<string, string> = {
  "2012": "EMEA", "HMB": "EMEA", "TTM": "EMEA", "NOVO": "EMEA", "MZP": "EMEA",
  "FUT2": "EMEA", "SK": "EMEA", "MAD": "EMEA", "KBP": "EMEA", "SXS": "EMEA",
  "TLF": "EMEA", "FUT": "EMEA", "WW": "EMEA", "NAVI": "EMEA", "BIG": "EMEA",
  "ZEN": "EMEA", "TH": "EMEA", "AQL": "EMEA", "BC": "EMEA", "BIZZA": "EMEA",
};

function detectScrimRegion(s: any): string {
  const t1wt = s.teams?.[0]?.worlds_teams?.[0];
  const t2wt = s.teams?.[1]?.worlds_teams?.[0];
  const c1 = t1wt?.team_code?.toUpperCase();
  const c2 = t2wt?.team_code?.toUpperCase();
  if (c1 && KNOWN_TEAM_REGIONS[c1]) return KNOWN_TEAM_REGIONS[c1];
  if (c2 && KNOWN_TEAM_REGIONS[c2]) return KNOWN_TEAM_REGIONS[c2];
  return "EMEA";
}

async function fetchEmeaScrims(): Promise<any[]> {
  console.log("Fetching EMEA Scrims...");
  const startDate = new Date("2026-06-01");
  const endDate = new Date("2026-08-01");
  const emeaScrims: any[] = [];
  const seenIds = new Set<string>();

  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().slice(0, 10);
    try {
      const url = `https://corestats.pro/api/scrims?date=${dateStr}&limit=1000`;
      const res = await fetch(url, { headers: CORESTATS_HEADERS });
      if (!res.ok) continue;
      const json: any = await res.json();
      const scrims = json.scrims ?? [];

      for (const s of scrims) {
        if (s.is_tournament || s.type === "matcherino" || s.is_matcherino) continue;
        if (seenIds.has(s.scrim_id)) continue;
        if (detectScrimRegion(s) !== "EMEA") continue;
        seenIds.add(s.scrim_id);

        const t1wt = s.teams?.[0]?.worlds_teams?.[0];
        const t2wt = s.teams?.[1]?.worlds_teams?.[0];
        const t1RawPlayers = t1wt?.players?.length > 0 ? t1wt.players : s.teams?.[0]?.other_players ?? [];
        const t2RawPlayers = t2wt?.players?.length > 0 ? t2wt.players : s.teams?.[1]?.other_players ?? [];

        const mapRawPlayers = (players: any[]) =>
          (players ?? []).map((p: any) => ({
            name: p.name ?? "",
            brawler: p.brawler ?? "",
            brawlerId: p.brawler_id ?? 0,
            tag: p.tag ?? "",
            country: p.country ?? "",
            isSubstitute: p.is_substitute ?? false,
          }));

        const inferTeam = (wt: any, players: any[]) => {
          if (wt?.team_code && wt.team_code.trim()) {
            return { code: wt.team_code.trim(), name: wt.team_name?.trim() || wt.team_code.trim() };
          }
          return { code: null, name: players.map((p: any) => p.name).join(", ") || null };
        };

        const t1Info = inferTeam(t1wt, t1RawPlayers);
        const t2Info = inferTeam(t2wt, t2RawPlayers);

        emeaScrims.push({
          id: emeaScrims.length + 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          scrimId: s.scrim_id,
          time: s.time ? new Date(s.time).toISOString() : new Date().toISOString(),
          mode: s.mode ?? "",
          map: s.map ?? "",
          duration: s.duration ?? null,
          scoreline: s.scoreline ?? null,
          winnerTeamCode: s.winner_team_code ?? null,
          isTournament: false,
          team1Code: t1Info.code,
          team1Name: t1Info.name,
          team2Code: t2Info.code,
          team2Name: t2Info.name,
          team1Players: mapRawPlayers(t1RawPlayers),
          team2Players: mapRawPlayers(t2RawPlayers),
          mvpPlayer: s.mvp?.player_name ?? null,
          mvpTeam: s.mvp?.team ?? null,
          region: "EMEA"
        });
      }
    } catch {
      // ignore date errors
    }
  }
  return emeaScrims;
}

async function rebuild() {
  console.log("=== REBUILDING PERSISTENT DB WITH EXACTLY 122 MATCHERINO EU TOURNAMENTS ===");
  const events = await fetchAllEuTournaments();
  console.log(`Corestats returned ${events.length} Matcherino EU tournaments.`);

  let existingData: any = { tournaments: [], matches: [], scrims: [] };
  if (fs.existsSync("data_db.json.gz")) {
    try {
      const gzBuf = fs.readFileSync("data_db.json.gz");
      if (gzBuf.length > 0) {
        let text = "";
        try { text = zlib.gunzipSync(gzBuf).toString("utf-8"); }
        catch { text = gzBuf.toString("utf-8"); }
        if (text.trim().startsWith("{")) {
          existingData = JSON.parse(text);
        }
      }
    } catch (err: any) {
      console.warn("Could not parse existing data_db.json.gz:", err.message);
    }
  }

  const existingMatches = existingData.matches || [];
  let emeaScrims = existingData.scrims || [];
  if (emeaScrims.length === 0) {
    emeaScrims = await fetchEmeaScrims();
  }
  console.log(`EMEA Scrims count: ${emeaScrims.length}`);

  // Fetch missing tournament drafts in parallel batches of 8
  const BATCH_SIZE = 8;
  for (let i = 0; i < events.length; i += BATCH_SIZE) {
    const chunk = events.slice(i, i + BATCH_SIZE);
    console.log(`[Processing batch ${i + 1}-${Math.min(i + BATCH_SIZE, events.length)} / ${events.length}]`);
    await Promise.all(
      chunk.map(async (ev, idx) => {
        const tourneyNum = i + idx + 1;
        const externalId = String(ev.id);
        const slug = `id_${ev.id}`;
        try {
          const parsed = { numericId: ev.id, identifier: slug };
          await fetchAndStoreTournament(tourneyNum, parsed, ev.importUrl);
        } catch (err: any) {
          console.warn(`Could not fetch tournament #${ev.id}:`, err.message);
        }
      })
    );
  }

  // Force Save all in-memory tables to global store
  forceSaveDb();

  // Populate data_db.json.gz explicitly
  const stores = getGlobalStores();
  const dbData: Record<string, any[]> = {};
  for (const [k, v] of stores.entries()) {
    dbData[k] = v;
  }

  const allMatches = dbData.matches || [];
  const matchCountByTId = new Map<number, number>();
  for (const m of allMatches) {
    matchCountByTId.set(m.tournamentId, (matchCountByTId.get(m.tournamentId) || 0) + 1);
  }

  dbData.tournaments = events.map((ev, i) => ({
    id: i + 1,
    slug: `id_${ev.id}`,
    externalId: String(ev.id),
    name: ev.title,
    url: ev.importUrl,
    status: "completed",
    matchCount: matchCountByTId.get(i + 1) || 0,
    source: "emea_auto",
    eventDate: ev.startAt ? new Date(ev.startAt).toISOString() : null,
    region: ev.region,
    prizePool: ev.prizePool,
    teamsRegistered: ev.teamsRegistered,
  }));

  dbData.scrims = emeaScrims;

  const jsonStr = JSON.stringify(dbData);
  const compressedBuf = zlib.gzipSync(Buffer.from(jsonStr, "utf-8"));
  fs.writeFileSync("data_db.json.gz", compressedBuf);

  console.log("\n==========================================");
  console.log("DATABASE SUCCESSFULLY REBUILT AND SAVED!");
  console.log(`- Matcherino EU Tournaments: ${dbData.tournaments?.length ?? 0}`);
  console.log(`- Matches: ${dbData.matches?.length ?? 0}`);
  console.log(`- EMEA Scrims: ${emeaScrims.length}`);
  console.log(`- Compressed size: ${(compressedBuf.length / (1024 * 1024)).toFixed(2)} MB`);
  console.log("==========================================");
}

rebuild().catch(console.error);
