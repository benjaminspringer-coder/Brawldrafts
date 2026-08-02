import { fetchAllEuTournaments } from "../server/routes/corestats-scanner";
import { db, tournamentsTable, forceSaveDb } from "@workspace/db";
import { fetchAndStoreTournament } from "../server/lib/tournament-importer";
import { syncScrims } from "../server/routes/scrims";
import fs from "fs";

async function main() {
  console.log("=== SEEDING FULL DATABASE DIRECTLY INTO DATA_DB.JSON.GZ ===");
  
  // 1. Sync Scrims
  try {
    console.log("Step 1: Syncing Scrims...");
    await syncScrims();
  } catch (err: any) {
    console.warn("Scrim sync notice:", err.message);
  }

  // 2. Fetch all 122 Matcherino EU Tournaments
  console.log("Step 2: Fetching 122 Matcherino EU Tournaments...");
  const events = await fetchAllEuTournaments();
  console.log(`Found ${events.length} tournaments.`);

  const dbTournaments = await db.select().from(tournamentsTable);
  const existingMap = new Map();
  for (const t of dbTournaments) {
    if (t.externalId) existingMap.set(String(t.externalId), t);
    if (t.slug) existingMap.set(t.slug, t);
  }

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const externalId = String(ev.id);
    const slug = `id_${ev.id}`;
    let existing = existingMap.get(externalId) || existingMap.get(slug);

    if (!existing) {
      const [created] = await db.insert(tournamentsTable).values({
        slug: slug,
        name: ev.title,
        url: ev.importUrl,
        status: "fetching",
        matchCount: 0,
        source: "emea_auto",
        eventDate: ev.startAt ? new Date(ev.startAt) : null,
        externalId: externalId,
      }).returning();
      existing = created;
    }

    if (existing.matchCount === 0 || existing.status === "fetching" || existing.status === "error") {
      try {
        const parsed = { numericId: ev.id, identifier: slug };
        await fetchAndStoreTournament(existing.id, parsed, ev.importUrl);
      } catch (err: any) {
        console.error(`[${i+1}/${events.length}] Error on #${ev.id}:`, err.message);
      }
    }

    if ((i + 1) % 15 === 0 || i === events.length - 1) {
      forceSaveDb();
      console.log(`[Progress ${i+1}/${events.length}] Saved to data_db.json.gz`);
    }
  }

  forceSaveDb();

  if (fs.existsSync("data_db.json")) {
    fs.unlinkSync("data_db.json");
    console.log("Removed uncompressed data_db.json file.");
  }

  console.log("=== SEED COMPLETE AND SAVED TO DATA_DB.JSON.GZ ===");
}

main().catch(console.error);
