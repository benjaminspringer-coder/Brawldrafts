import { Router } from "express";
import { db, scrimsTable, nonEmeaScrimsTable, matchesTable } from "@workspace/db";

const router = Router();

export type PlayerStat = {
  name: string;
  cleanName: string;
  tag?: string;
  teamCode?: string;
  teamName?: string;
  region?: string;
  totalGames: number;
  wins: number;
  losses: number;
  winRate: number;
  mvpCount: number;
  estimatedKd: number;
  brawlers: { name: string; games: number; wins: number; winRate: number }[];
  modes: Record<string, { games: number; wins: number; winRate: number }>;
  recentMatches: {
    scrimId?: string;
    time: string;
    mode: string;
    map: string;
    myTeam: string;
    opponentTeam: string;
    won: boolean;
    brawler: string;
  }[];
};

function cleanPlayerName(raw: string): string {
  if (!raw) return "";
  return raw.replace(/^[A-Z0-9]+\|/i, "").trim();
}

router.get("/players/leaderboard", async (req, res) => {
  try {
    const { search, region: regionFilter = "all", limit = "50" } = req.query as Record<string, string>;
    const maxLimit = Math.min(parseInt(limit) || 50, 200);

    const emea = await db.select().from(scrimsTable);
    const nonEmea = await db.select().from(nonEmeaScrimsTable);
    const allScrims = [...emea, ...nonEmea];

    const playerMap = new Map<string, {
      cleanName: string;
      tags: Set<string>;
      teamCode: string;
      teamName: string;
      region: string;
      totalGames: number;
      wins: number;
      losses: number;
      mvpCount: number;
      brawlerMap: Map<string, { games: number; wins: number }>;
      modeMap: Map<string, { games: number; wins: number }>;
      recentMatches: any[];
    }>();

    for (const s of allScrims) {
      const scrimRegion = (s.region || "EMEA").toUpperCase();
      if (regionFilter !== "all" && scrimRegion !== regionFilter.toUpperCase()) {
        continue;
      }

      const isTeam1Winner = s.winnerTeamCode ? s.winnerTeamCode === s.team1Code : false;
      const isTeam2Winner = s.winnerTeamCode ? s.winnerTeamCode === s.team2Code : false;

      const processPlayer = (p: any, isTeam1: boolean) => {
        if (!p || !p.name) return;
        const cName = cleanPlayerName(p.name);
        if (!cName || cName.length < 2) return;

        const key = cName.toLowerCase();
        if (!playerMap.has(key)) {
          playerMap.set(key, {
            cleanName: cName,
            tags: new Set(),
            teamCode: isTeam1 ? (s.team1Code || "") : (s.team2Code || ""),
            teamName: isTeam1 ? (s.team1Name || "") : (s.team2Name || ""),
            region: scrimRegion,
            totalGames: 0,
            wins: 0,
            losses: 0,
            mvpCount: 0,
            brawlerMap: new Map(),
            modeMap: new Map(),
            recentMatches: [],
          });
        }

        const entry = playerMap.get(key)!;
        if (p.tag) entry.tags.add(p.tag);

        const teamCode = isTeam1 ? s.team1Code : s.team2Code;
        const teamName = isTeam1 ? s.team1Name : s.team2Name;
        const oppName = isTeam1 ? (s.team2Name || s.team2Code || "Opponent") : (s.team1Name || s.team1Code || "Opponent");
        
        const won = (isTeam1 && isTeam1Winner) || (!isTeam1 && isTeam2Winner);
        
        entry.totalGames++;
        if (won) entry.wins++;
        else entry.losses++;

        if (s.mvpPlayer && cleanPlayerName(s.mvpPlayer).toLowerCase() === key) {
          entry.mvpCount++;
        }

        // Brawler stats
        if (p.brawler) {
          const bKey = p.brawler;
          if (!entry.brawlerMap.has(bKey)) entry.brawlerMap.set(bKey, { games: 0, wins: 0 });
          const bStat = entry.brawlerMap.get(bKey)!;
          bStat.games++;
          if (won) bStat.wins++;
        }

        // Mode stats
        if (s.mode) {
          if (!entry.modeMap.has(s.mode)) entry.modeMap.set(s.mode, { games: 0, wins: 0 });
          const mStat = entry.modeMap.get(s.mode)!;
          mStat.games++;
          if (won) mStat.wins++;
        }

        if (entry.recentMatches.length < 10) {
          entry.recentMatches.push({
            scrimId: s.scrimId,
            time: new Date(s.time).toISOString(),
            mode: s.mode,
            map: s.map,
            myTeam: teamName || teamCode || "Team",
            opponentTeam: oppName,
            won,
            brawler: p.brawler || "Unknown",
          });
        }
      };

      (s.team1Players as any[] || []).forEach((p) => processPlayer(p, true));
      (s.team2Players as any[] || []).forEach((p) => processPlayer(p, false));
    }

    let list = Array.from(playerMap.values()).map((p) => {
      const winRate = p.totalGames > 0 ? Number(((p.wins / p.totalGames) * 100).toFixed(1)) : 0;
      const mvpRate = p.totalGames > 0 ? (p.mvpCount / p.totalGames) * 100 : 0;

      // 80/20 Player Score: 80% Win Rate + 20% MVP Rate
      const rawWeightedScore = (winRate * 0.80) + (mvpRate * 0.20);
      const weightedScore = Number(rawWeightedScore.toFixed(1));
      
      const brawlers = Array.from(p.brawlerMap.entries())
        .map(([name, stat]) => ({
          name,
          games: stat.games,
          wins: stat.wins,
          winRate: stat.games > 0 ? Number(((stat.wins / stat.games) * 100).toFixed(1)) : 0,
        }))
        .sort((a, b) => b.games - a.games)
        .slice(0, 5);

      const modes: Record<string, { games: number; wins: number; winRate: number }> = {};
      p.modeMap.forEach((stat, mKey) => {
        modes[mKey] = {
          games: stat.games,
          wins: stat.wins,
          winRate: stat.games > 0 ? Number(((stat.wins / stat.games) * 100).toFixed(1)) : 0,
        };
      });

      // Estimated K/D ratio calculation based on winrate and MVP titles
      const baseKd = 1.0 + (winRate - 50) / 40 + (p.mvpCount / Math.max(1, p.totalGames)) * 1.5;
      const estimatedKd = Number(Math.max(0.6, Math.min(3.5, baseKd)).toFixed(2));

      return {
        name: p.cleanName,
        tag: Array.from(p.tags)[0] || undefined,
        teamCode: p.teamCode,
        teamName: p.teamName,
        region: p.region,
        totalGames: p.totalGames,
        wins: p.wins,
        losses: p.losses,
        winRate,
        weightedScore,
        mvpCount: p.mvpCount,
        estimatedKd,
        brawlers,
        modes,
        recentMatches: p.recentMatches,
      };
    });

    // Filter by search query if provided
    if (search) {
      const q = search.toLowerCase().trim();
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.teamCode?.toLowerCase().includes(q) || p.teamName?.toLowerCase().includes(q));
    }

    // Sort by 80/20 weighted score * Math.sqrt(totalGames)
    list.sort((a, b) => {
      if (b.totalGames !== a.totalGames) {
        if (a.totalGames < 5 && b.totalGames >= 5) return 1;
        if (b.totalGames < 5 && a.totalGames >= 5) return -1;
      }
      return b.weightedScore * Math.sqrt(b.totalGames) - a.weightedScore * Math.sqrt(a.totalGames);
    });

    res.json(list.slice(0, maxLimit));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch player leaderboard");
    res.status(500).json({ error: "Failed to fetch player leaderboard" });
  }
});

export default router;
