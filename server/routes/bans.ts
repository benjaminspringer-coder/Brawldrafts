import { Router } from "express";
import { db, matchesTable, scrimsTable } from "@workspace/db";

const router = Router();

type DraftEntry = { team?: string; value: string; imageUrl?: string | null; type?: string; playerName?: string | null };

router.get("/bans/stats", async (req, res) => {
  try {
    const { mode: modeFilter, map: mapFilter, brawler: brawlerFilter, source = "all" } = req.query as Record<string, string>;

    const brawlerBanMap = new Map<string, {
      name: string;
      totalBans: number;
      byMode: Record<string, number>;
      byMap: Record<string, number>;
    }>();

    const duoBanMap = new Map<string, number>();
    const mapStatsMap = new Map<string, { mapName: string; totalDrafts: number; bans: Record<string, number> }>();
    let totalDraftsScanned = 0;

    // Scan Matcherino matches
    if (source === "all" || source === "matcherino") {
      const allMatches = await db.select().from(matchesTable);
      for (const m of allMatches) {
        if (!Array.isArray(m.maps)) continue;

        for (const mapObj of m.maps as any[]) {
          const gameMode = mapObj.gameMode || "";
          const mapName = mapObj.mapName || "";

          if (modeFilter && gameMode.toLowerCase() !== modeFilter.toLowerCase()) continue;
          if (mapFilter && mapName.toLowerCase() !== mapFilter.toLowerCase()) continue;

          totalDraftsScanned++;

          if (mapName) {
            if (!mapStatsMap.has(mapName)) {
              mapStatsMap.set(mapName, { mapName, totalDrafts: 0, bans: {} });
            }
            mapStatsMap.get(mapName)!.totalDrafts++;
          }

          const bansInMap: string[] = [];

          if (Array.isArray(mapObj.bans)) {
            for (const ban of mapObj.bans as DraftEntry[]) {
              if (!ban || !ban.value) continue;
              const name = ban.value.trim();
              if (!name) continue;

              if (brawlerFilter && name.toLowerCase() !== brawlerFilter.toLowerCase()) continue;

              const key = name.toUpperCase();
              if (!brawlerBanMap.has(key)) {
                brawlerBanMap.set(key, { name, totalBans: 0, byMode: {}, byMap: {} });
              }

              const item = brawlerBanMap.get(key)!;
              item.totalBans++;

              if (gameMode) {
                item.byMode[gameMode] = (item.byMode[gameMode] || 0) + 1;
              }
              if (mapName) {
                item.byMap[mapName] = (item.byMap[mapName] || 0) + 1;
                if (mapStatsMap.has(mapName)) {
                  const mStat = mapStatsMap.get(mapName)!;
                  mStat.bans[name] = (mStat.bans[name] || 0) + 1;
                }
              }

              if (!bansInMap.includes(name)) {
                bansInMap.push(name);
              }
            }
          }

          // Count duo bans
          for (let i = 0; i < bansInMap.length; i++) {
            for (let j = i + 1; j < bansInMap.length; j++) {
              const pair = [bansInMap[i], bansInMap[j]].sort().join(" + ");
              duoBanMap.set(pair, (duoBanMap.get(pair) || 0) + 1);
            }
          }
        }
      }
    }

    // Scan EMEA Scrims bans if available
    if (source === "all" || source === "scrims") {
      try {
        const scrims = await db.select().from(scrimsTable);
        for (const s of scrims) {
          if (!s.map) continue;
          const gameMode = s.mode || "";
          const mapName = s.map || "";

          if (modeFilter && gameMode.toLowerCase() !== modeFilter.toLowerCase()) continue;
          if (mapFilter && mapName.toLowerCase() !== mapFilter.toLowerCase()) continue;

          totalDraftsScanned++;

          if (!mapStatsMap.has(mapName)) {
            mapStatsMap.set(mapName, { mapName, totalDrafts: 0, bans: {} });
          }
          mapStatsMap.get(mapName)!.totalDrafts++;

          const bansInMap: string[] = [];
          const rawBans = (s.bans as any[]) || [];
          for (const b of rawBans) {
            const bName = typeof b === "string" ? b : b?.name || b?.value;
            if (!bName) continue;
            const name = bName.trim();
            if (brawlerFilter && name.toLowerCase() !== brawlerFilter.toLowerCase()) continue;

            const key = name.toUpperCase();
            if (!brawlerBanMap.has(key)) {
              brawlerBanMap.set(key, { name, totalBans: 0, byMode: {}, byMap: {} });
            }

            const item = brawlerBanMap.get(key)!;
            item.totalBans++;
            if (gameMode) item.byMode[gameMode] = (item.byMode[gameMode] || 0) + 1;
            if (mapName) {
              item.byMap[mapName] = (item.byMap[mapName] || 0) + 1;
              if (mapStatsMap.has(mapName)) {
                mapStatsMap.get(mapName)!.bans[name] = (mapStatsMap.get(mapName)!.bans[name] || 0) + 1;
              }
            }
            if (!bansInMap.includes(name)) bansInMap.push(name);
          }

          for (let i = 0; i < bansInMap.length; i++) {
            for (let j = i + 1; j < bansInMap.length; j++) {
              const pair = [bansInMap[i], bansInMap[j]].sort().join(" + ");
              duoBanMap.set(pair, (duoBanMap.get(pair) || 0) + 1);
            }
          }
        }
      } catch {}
    }

    const maxBansInDataset = Math.max(1, ...Array.from(brawlerBanMap.values()).map((b) => b.totalBans));

    // Convert map to array and compute 80/20 weighted ban rates (80% Ban Rate + 20% Volume Ratio)
    const brawlers = Array.from(brawlerBanMap.values())
      .map((b) => {
        const banRate = totalDraftsScanned > 0 ? Number(((b.totalBans / totalDraftsScanned) * 100).toFixed(1)) : 0;
        const normVolume = (b.totalBans / maxBansInDataset) * 100;
        
        // True 80/20 Weighted Formula: 80% Ban Rate + 20% Ban Volume Score
        const weightedBanRate = Number(((banRate * 0.80) + (normVolume * 0.20)).toFixed(1));
        const weightedThreatScore = weightedBanRate;

        return {
          ...b,
          banRate,
          weightedBanRate,
          weightedThreatScore,
        };
      })
      .sort((a, b) => b.weightedThreatScore - a.weightedThreatScore);

    const topDuos = Array.from(duoBanMap.entries())
      .map(([pair, count]) => ({ pair, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);

    const availableMaps = Array.from(mapStatsMap.values())
      .map((m) => ({
        mapName: m.mapName,
        totalDrafts: m.totalDrafts,
        topBans: Object.entries(m.bans)
          .map(([brawler, count]) => ({
            brawler,
            count,
            banRate: m.totalDrafts > 0 ? Number(((count / m.totalDrafts) * 100).toFixed(1)) : 0,
          }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5),
      }))
      .sort((a, b) => b.totalDrafts - a.totalDrafts);

    res.json({
      totalDraftsScanned,
      brawlers,
      topDuos,
      availableMaps,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch ban stats");
    res.status(500).json({ error: "Failed to fetch ban stats" });
  }
});

export default router;

