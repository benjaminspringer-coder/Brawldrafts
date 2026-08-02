import { syncScrims } from "../server/routes/scrims";
import { fetchCorestatEmeaEvents, parseMatcherinoUrl, isBracketFullyComplete } from "../server/lib/matcherino";
import { fetchAndStoreTournament } from "../server/lib/tournament-importer";
import { db, tournamentsTable, matchesTable } from "@workspace/db";
import { forceSaveDb } from "../lib/db/src/index";
import { eq } from "drizzle-orm";
import fs from "fs";

async function runPrefill() {
  console.log("=== STARTING HISTORICAL DATA PREFILL (JUNE 1 TO TODAY) ===");

  const startDate = new Date("2026-06-01");
  const endDate = new Date("2026-08-01");

  console.log("\n[1/2] Syncing EMEA Scrims by Date...");
  let totalScrimsInserted = 0;

  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().slice(0, 10);
    try {
      const res = await syncScrims(dateStr);
      totalScrimsInserted += res.inserted;
      console.log(` -> Date ${dateStr}: Inserted ${res.inserted}, Skipped ${res.skipped}`);
    } catch (err) {
      console.warn(` -> Date ${dateStr} failed:`, err);
    }
  }
  console.log(`Done syncing scrims! Total newly inserted: ${totalScrimsInserted}`);

  console.log("\n[2/2] Syncing Matcherino EMEA Tournaments (65 days)...");
  try {
    const candidates = await fetchCorestatEmeaEvents(65);
    console.log(`Found ${candidates.length} Matcherino candidates in last 65 days.`);

    let importedCount = 0;
    for (const event of candidates) {
      const externalId = String(event.id);
      const existing = await db
        .select({ id: tournamentsTable.id })
        .from(tournamentsTable)
        .where(eq(tournamentsTable.externalId, externalId))
        .limit(1);

      if (existing.length > 0) continue;

      const parsedUrl = parseMatcherinoUrl(event.matcherinoUrl);
      if (!parsedUrl) continue;

      const [created] = await db
        .insert(tournamentsTable)
        .values({
          slug: parsedUrl.identifier,
          name: event.title,
          url: event.matcherinoUrl,
          status: "fetching",
          matchCount: 0,
          source: "emea_auto",
          eventDate: event.startAt ? new Date(event.startAt) : null,
          externalId,
        })
        .returning();

      await fetchAndStoreTournament(created.id, parsedUrl, event.matcherinoUrl);
      importedCount++;
      console.log(` -> Imported Matcherino tournament #${created.id}: ${event.title}`);
    }
    console.log(`Done syncing Matcherino tournaments! Total imported: ${importedCount}`);
  } catch (err) {
    console.error("Failed Matcherino backfill:", err);
  }

  // Force flush all DB tables into data_db.json.gz
  forceSaveDb();
  console.log("\n=== PREFILL COMPLETE! Data saved to data_db.json.gz and data_db.json ===");
}

runPrefill()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("Fatal prefill error:", e);
    process.exit(1);
  });
