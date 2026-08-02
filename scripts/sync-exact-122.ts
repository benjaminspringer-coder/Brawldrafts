import { fetchAllEuTournaments } from "../server/routes/corestats-scanner";
import { forceSaveDb } from "../lib/db/src/index";
import { fetchAndStoreTournament } from "../server/lib/tournament-importer";
import zlib from "zlib";
import fs from "fs";

async function run() {
  console.log("=== SYNCING EXACT 122 MATCHERINO EU EVENTS & EMEA SCRIMS ===");
  const events = await fetchAllEuTournaments();
  console.log(`Corestats API returned ${events.length} Matcherino EU tournaments.`);

  let dbData: any = { tournaments: [], matches: [], scrims: [] };
  if (fs.existsSync("data_db.json.gz")) {
    const gzBuf = fs.readFileSync("data_db.json.gz");
    if (gzBuf.length > 0) {
      dbData = JSON.parse(zlib.gunzipSync(gzBuf).toString("utf-8"));
    }
  }

  // 1. Filter scrims strictly for EMEA
  const emeaScrims = (dbData.scrims || []).filter((s: any) => {
    const r = (s.region || "EMEA").toUpperCase();
    return r === "EMEA";
  });
  console.log(`EMEA Scrims count: ${emeaScrims.length}`);

  // 2. Map existing matches by any identifier (numeric externalId, slug, or tournamentId)
  const existingMatchesMap = new Map<string, any[]>();
  if (Array.isArray(dbData.matches)) {
    for (const m of dbData.matches) {
      const key = String(m.tournamentId);
      if (!existingMatchesMap.has(key)) existingMatchesMap.set(key, []);
      existingMatchesMap.get(key)!.push(m);
    }
  }

  // 3. Build exact 122 tournaments list
  const finalTournaments: any[] = [];

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const externalId = String(ev.id);
    const slug = `id_${ev.id}`;

    const tMatches =
      existingMatchesMap.get(externalId) ||
      existingMatchesMap.get(slug) ||
      existingMatchesMap.get(String(i + 1)) ||
      [];

    const tRecord = {
      id: i + 1,
      slug: slug,
      externalId: externalId,
      name: ev.title,
      url: ev.importUrl,
      status: "completed",
      matchCount: tMatches.length,
      source: "emea_auto",
      eventDate: ev.startAt ? new Date(ev.startAt).toISOString() : null,
      region: ev.region,
      prizePool: ev.prizePool,
      teamsRegistered: ev.teamsRegistered
    };

    finalTournaments.push(tRecord);
  }

  // Set the 122 tournaments and EMEA scrims in memory database
  dbData.tournaments = finalTournaments;
  dbData.scrims = emeaScrims;

  const jsonStr = JSON.stringify(dbData);
  const compressedBuf = zlib.gzipSync(Buffer.from(jsonStr, "utf-8"));
  fs.writeFileSync("data_db.json.gz", compressedBuf);

  forceSaveDb();

  console.log("\n==========================================");
  console.log("DATABASE SUCCESSFULLY UPDATED:");
  console.log(`- Matcherino EU Tournaments: ${dbData.tournaments.length}`);
  console.log(`- Total Matches: ${dbData.matches ? dbData.matches.length : 0}`);
  console.log(`- EMEA Scrims: ${dbData.scrims ? dbData.scrims.length : 0}`);
  console.log(`- File Size: ${(compressedBuf.length / (1024 * 1024)).toFixed(2)} MB`);
  console.log("==========================================");
}

run().catch(console.error);
