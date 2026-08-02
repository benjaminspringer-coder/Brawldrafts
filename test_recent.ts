import { db, tournamentsTable, matchesTable } from "./lib/db/src/index";
import { eq } from "drizzle-orm";

async function test() {
  const allDb = await db.select().from(tournamentsTable);
  console.log("allDb total:", allDb.length);
  const uniqueMap = new Map<string, any>();
  for (const t of allDb || []) {
    const key = t.externalId || t.name || String(t.id);
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, t);
    }
  }
  const sortedTourneys = Array.from(uniqueMap.values()).sort(
    (a: any, b: any) => new Date(b.eventDate || b.createdAt).getTime() - new Date(a.eventDate || a.createdAt).getTime()
  );
  console.log("sortedTourneys total:", sortedTourneys.length);
  for (const t of sortedTourneys.slice(0, 5)) {
    console.log(`Tourney ${t.id}: name="${t.name}", extId="${t.externalId}", eventDate=${t.eventDate}`);
  }
}
test();
