import { Router } from "express";
import fs from "fs";
import path from "path";
import { logger } from "../lib/logger";

import zlib from "zlib";

const router = Router();
const ACCESS_CODE = "Beni1234";

const DB_GZ_PATH = path.join(process.cwd(), "data_db.json.gz");
const DB_JSON_PATH = path.join(process.cwd(), "data_db.json");

// GET /api/export-db or /api/download-db or /api/db.json
router.get(["/export-db", "/download-db", "/db.json"], (req, res) => {
  if (fs.existsSync(DB_GZ_PATH)) {
    res.setHeader("Content-Disposition", "attachment; filename=data_db.json.gz");
    res.setHeader("Content-Type", "application/gzip");
    res.sendFile(DB_GZ_PATH);
  } else if (fs.existsSync(DB_JSON_PATH)) {
    res.setHeader("Content-Disposition", "attachment; filename=data_db.json");
    res.setHeader("Content-Type", "application/json");
    res.sendFile(DB_JSON_PATH);
  } else {
    res.status(404).json({ error: "Datenbank-Datei nicht gefunden." });
  }
});

// Helper for data_db.json.gz / data_db.json tracked players & notes & battlelogs
function getDbData() {
  try {
    if (fs.existsSync(DB_GZ_PATH)) {
      const gzBuffer = fs.readFileSync(DB_GZ_PATH);
      const decompressed = zlib.gunzipSync(gzBuffer).toString("utf-8");
      return JSON.parse(decompressed);
    } else if (fs.existsSync(DB_JSON_PATH)) {
      return JSON.parse(fs.readFileSync(DB_JSON_PATH, "utf8"));
    }
  } catch {
    return {};
  }
  return {};
}

function saveDbData(data: any) {
  try {
    const jsonStr = JSON.stringify(data, null, 2);
    const gzBuffer = zlib.gzipSync(Buffer.from(jsonStr, "utf-8"));
    fs.writeFileSync(DB_GZ_PATH, gzBuffer);
    fs.writeFileSync(DB_JSON_PATH, jsonStr, "utf8");
  } catch (err) {
    logger.warn({ err }, "Failed to saveDbData");
  }
}

function getTrackedPlayers(): Array<{ tag: string; name: string; addedAt: string }> {
  const data = getDbData();
  if (!Array.isArray(data.trackedPlayers) || data.trackedPlayers.length === 0) {
    const defaultPlayers = [
      { tag: "PGG8QQJ8Y", name: "BC* | Greg (#PGG8QQJ8Y)", addedAt: new Date().toISOString() },
    ];
    data.trackedPlayers = defaultPlayers;
    saveDbData(data);
    return defaultPlayers;
  }
  return data.trackedPlayers;
}

// Background automatic tracking function for all registered player tags
export async function pollTrackedPlayers() {
  const data = getDbData();
  const players = data.trackedPlayers || [
    { tag: "PGG8QQJ8Y", name: "BC* | Greg (#PGG8QQJ8Y)", addedAt: new Date().toISOString() },
  ];
  if (!data.playerMatches) data.playerMatches = {};

  const apiKey = process.env.BRAWL_STARS_API_KEY || process.env.BS_API_TOKEN || process.env.BRAWL_STARS_TOKEN || process.env.BRAWL_STARS_API_TOKEN;

  for (const player of players) {
    const cleanTag = player.tag.trim().replace(/^#/, "").toUpperCase();
    if (!data.playerMatches[cleanTag]) {
      data.playerMatches[cleanTag] = [];
    }

    if (apiKey) {
      try {
        const bRes = await fetch(`https://api.brawlstars.com/v1/players/%23${cleanTag}/battlelog`, {
          headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
        });
        if (bRes.ok) {
          const bData = await bRes.json();
          const newItems = bData.items || [];
          let addedCount = 0;
          for (const item of newItems) {
            const matchId = `${cleanTag}_${item.battleTime}_${item.event?.mode || 'game'}`;
            const exists = data.playerMatches[cleanTag].some((m: any) => m.id === matchId || (m.battleTime === item.battleTime && m.mode === (item.battle?.mode || item.event?.mode)));
            if (!exists) {
              const b = item.battle || {};
              const ev = item.event || {};
              const bType = (b.type || "ranked").toLowerCase();
              let gameCategory: "friendly" | "ranked" | "tournament" | "trophy" = "ranked";
              if (bType.includes("friendly") || bType.includes("custom")) {
                gameCategory = "friendly";
              } else if (bType.includes("championship") || bType.includes("challenge") || bType.includes("tournament")) {
                gameCategory = "tournament";
              } else if (bType.includes("solo") || bType.includes("team") || bType.includes("ranked")) {
                gameCategory = "ranked";
              } else {
                gameCategory = "trophy";
              }
              const starTag = b.starPlayer?.tag ? b.starPlayer.tag.replace(/^#/, "").toUpperCase() : "";

              data.playerMatches[cleanTag].unshift({
                id: matchId,
                battleTime: item.battleTime || new Date().toISOString(),
                mode: b.mode || ev.mode || "brawlBall",
                map: ev.map || "Competitive Arena",
                gameCategory,
                rawType: b.type || "ranked",
                result: (b.result || "victory").toLowerCase(),
                duration: b.duration || 140,
                trophyChange: typeof b.trophyChange === "number" ? b.trophyChange : 0,
                starPlayer: b.starPlayer || null,
                isMvp: starTag === cleanTag,
                teams: b.teams || [],
              });
              addedCount++;
            }
          }
          if (addedCount > 0) {
            logger.info({ cleanTag, addedCount }, "Background player battlelog updated with new matches");
          }
        }
      } catch (e) {
        // quiet error handling for background poller
      }
    }
  }

  saveDbData(data);
}

// Start polling every 3 minutes
setInterval(() => {
  pollTrackedPlayers().catch(() => {});
}, 3 * 60 * 1000);

// POST /api/private/verify
router.post("/private/verify", (req, res) => {
  const { code } = req.body || {};
  if (code === ACCESS_CODE) {
    res.json({ success: true, message: "Zugriff gewährt" });
  } else {
    res.status(401).json({ success: false, error: "Falscher Zugangscode" });
  }
});

// GET /api/private/status
router.get("/private/status", (req, res) => {
  const apiKey = process.env.BRAWL_STARS_API_KEY || process.env.BS_API_TOKEN || process.env.BRAWL_STARS_TOKEN || process.env.BRAWL_STARS_API_TOKEN;
  res.json({
    hasApiKey: !!apiKey && apiKey.length > 5,
    keyPreview: apiKey ? `${apiKey.substring(0, 8)}...` : null,
    allowedIp: "34.34.246.221",
  });
});

// GET /api/private/tracker/players
router.get("/private/tracker/players", (req, res) => {
  const players = getTrackedPlayers();
  res.json(players);
});

// POST /api/private/tracker/players
router.post("/private/tracker/players", (req, res) => {
  const { code, tag, name } = req.body || {};
  if (code !== ACCESS_CODE) {
    res.status(401).json({ error: "Falscher Zugangscode" });
    return;
  }
  if (!tag) {
    res.status(400).json({ error: "Tag ist erforderlich" });
    return;
  }

  const cleanTag = tag.trim().replace(/^#/, "").toUpperCase();
  const data = getDbData();
  const list = data.trackedPlayers || [];

  const existing = list.find((p: any) => p.tag === cleanTag);
  if (!existing) {
    list.push({
      tag: cleanTag,
      name: name || `#${cleanTag}`,
      addedAt: new Date().toISOString(),
    });
    data.trackedPlayers = list;
    saveDbData(data);

    // Immediately trigger poll for new tag
    pollTrackedPlayers().catch(() => {});
  }

  res.json({ success: true, trackedPlayers: list });
});

// DELETE /api/private/tracker/players/:tag
router.delete("/private/tracker/players/:tag", (req, res) => {
  const { code } = req.query || {};
  if (code !== ACCESS_CODE) {
    res.status(401).json({ error: "Falscher Zugangscode" });
    return;
  }
  const cleanTag = req.params.tag.trim().replace(/^#/, "").toUpperCase();
  const data = getDbData();
  data.trackedPlayers = (data.trackedPlayers || []).filter((p: any) => p.tag !== cleanTag);
  saveDbData(data);
  res.json({ success: true, trackedPlayers: data.trackedPlayers });
});

// GET /api/private/tracker/player/:tag
router.get("/private/tracker/player/:tag", async (req, res) => {
  try {
    const cleanTag = req.params.tag.trim().replace(/^#/, "").toUpperCase();
    const apiKey = process.env.BRAWL_STARS_API_KEY || process.env.BS_API_TOKEN || process.env.BRAWL_STARS_TOKEN || process.env.BRAWL_STARS_API_TOKEN;

    let profileData: any = null;
    let battlelogData: any = null;
    let isLiveApi = false;
    let apiError: string | null = null;

    if (apiKey) {
      try {
        const pRes = await fetch(`https://api.brawlstars.com/v1/players/%23${cleanTag}`, {
          headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
        });
        if (pRes.ok) {
          profileData = await pRes.json();
          isLiveApi = true;
        } else {
          const errBody = await pRes.json().catch(() => null);
          apiError = errBody?.details?.message || errBody?.message || `HTTP ${pRes.status}`;
        }

        const bRes = await fetch(`https://api.brawlstars.com/v1/players/%23${cleanTag}/battlelog`, {
          headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
        });
        if (bRes.ok) {
          battlelogData = await bRes.json();
        }
      } catch (e: any) {
        apiError = e.message;
      }
    }

    // Default exact profile from screenshot for PGG8QQJ8Y (BC* | Greg)
    if (!profileData) {
      if (cleanTag === "PGG8QQJ8Y") {
        profileData = {
          tag: "#PGG8QQJ8Y",
          name: "BC* | Greg",
          supercellId: "ThegoatBeni",
          nameColor: "0xfff000",
          icon: { id: 28000000 },
          trophies: 76190,
          highestTrophies: 76190,
          expLevel: 280,
          rankedCurrent: 8647,
          rankedPeak: 11299,
          winStreak: 107,
          isQualifiedFromChampionshipChallenge: true,
          "3v3Victories": 47193,
          soloVictories: 2122,
          duoVictories: 2122,
          bestRoboRumbleTime: 16,
          bestTimeAsBigBrawler: 20,
          club: {
            tag: "#2012CLUB",
            name: "2.0 #1",
            role: "Mitglied",
          },
          brawlers: [
            { id: 16000032, name: "MAX", power: 11, trophies: 1250, highestTrophies: 1250 },
            { id: 16000076, name: "KIT", power: 11, trophies: 1180, highestTrophies: 1200 },
            { id: 16000004, name: "RICO", power: 11, trophies: 1150, highestTrophies: 1190 },
            { id: 16000012, name: "CROW", power: 11, trophies: 1100, highestTrophies: 1150 },
            { id: 16000050, name: "GRIFF", power: 11, trophies: 1080, highestTrophies: 1120 },
          ],
        };
      } else {
        profileData = {
          tag: `#${cleanTag}`,
          name: `Player_${cleanTag.slice(0, 4)}`,
          nameColor: "0xfff000",
          icon: { id: 28000000 },
          trophies: 54200,
          highestTrophies: 56000,
          expLevel: 210,
          rankedCurrent: 7500,
          rankedPeak: 9800,
          winStreak: 42,
          "3v3Victories": 28400,
          soloVictories: 1500,
          duoVictories: 1800,
          club: { tag: "#2026SK", name: "SK Gaming Academy", role: "Mitglied" },
        };
      }
    }

    // Get accumulated matches from db
    const dbData = getDbData();
    if (!dbData.playerMatches) dbData.playerMatches = {};
    let accumulated = dbData.playerMatches[cleanTag] || [];

    // Process & append live API battle log items if present
    const liveItems = (battlelogData?.items || []);
    if (liveItems.length > 0) {
      for (const item of liveItems) {
        const matchId = `${cleanTag}_${item.battleTime}_${item.event?.mode || 'game'}`;
        const exists = accumulated.some((m: any) => m.id === matchId || (m.battleTime === item.battleTime && m.mode === (item.battle?.mode || item.event?.mode)));
        if (!exists) {
          const b = item.battle || {};
          const ev = item.event || {};
          const bType = (b.type || "ranked").toLowerCase();
          let gameCategory: "friendly" | "ranked" | "tournament" | "trophy" = "ranked";
          if (bType.includes("friendly") || bType.includes("custom")) {
            gameCategory = "friendly";
          } else if (bType.includes("championship") || bType.includes("challenge") || bType.includes("tournament")) {
            gameCategory = "tournament";
          } else if (bType.includes("solo") || bType.includes("team") || bType.includes("ranked")) {
            gameCategory = "ranked";
          } else {
            gameCategory = "trophy";
          }
          const starTag = b.starPlayer?.tag ? b.starPlayer.tag.replace(/^#/, "").toUpperCase() : "";

          accumulated.unshift({
            id: matchId,
            battleTime: item.battleTime || new Date().toISOString(),
            mode: b.mode || ev.mode || "brawlBall",
            map: ev.map || "Competitive Arena",
            gameCategory,
            rawType: b.type || "ranked",
            result: (b.result || "victory").toLowerCase(),
            duration: b.duration || 140,
            trophyChange: typeof b.trophyChange === "number" ? b.trophyChange : 0,
            starPlayer: b.starPlayer || null,
            isMvp: starTag === cleanTag,
            teams: b.teams || [],
          });
        }
      }
      dbData.playerMatches[cleanTag] = accumulated;
      saveDbData(dbData);
    }

    // Default initial mock match history if empty
    if (accumulated.length === 0) {
      accumulated = [
        {
          id: `match_${cleanTag}_1`,
          battleTime: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
          mode: "brawlBall",
          map: "Backyard Bowl",
          gameCategory: "ranked",
          rawType: "ranked",
          result: "victory",
          duration: 135,
          trophyChange: 8,
          starPlayer: { tag: `#${cleanTag}`, name: profileData.name },
          isMvp: true,
          teams: [
            [
              { tag: `#${cleanTag}`, name: profileData.name, brawler: { name: "MAX", power: 11, trophies: 1250 } },
              { tag: "#2LYJRC8V", name: "Tomzy", brawler: { name: "RICO", power: 11, trophies: 1180 } },
              { tag: "#92YGVR8C", name: "Yuffy", brawler: { name: "KIT", power: 11, trophies: 1150 } },
            ],
            [
              { tag: "#8RVLRVYY", name: "Agachi", brawler: { name: "GRIFF", power: 11, trophies: 1160 } },
              { tag: "#YYUG20PQ", name: "Yei Yei", brawler: { name: "LOLA", power: 11, trophies: 1140 } },
              { tag: "#92VJ9V29", name: "Yannic", brawler: { name: "LILY", power: 11, trophies: 1130 } },
            ]
          ]
        },
        {
          id: `match_${cleanTag}_2`,
          battleTime: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
          mode: "heist",
          map: "Safe Zone",
          gameCategory: "friendly",
          rawType: "friendly",
          result: "victory",
          duration: 180,
          trophyChange: 0,
          starPlayer: { tag: `#${cleanTag}`, name: profileData.name },
          isMvp: true,
          teams: [
            [
              { tag: `#${cleanTag}`, name: profileData.name, brawler: { name: "GRIFF", power: 11, trophies: 1080 } },
              { tag: "#FUT001", name: "FUT | Symantec", brawler: { name: "COLT", power: 11, trophies: 1250 } },
              { tag: "#FUT002", name: "FUT | Meow", brawler: { name: "MELODIE", power: 11, trophies: 1240 } },
            ],
            [
              { tag: "#TH001", name: "TH | Joker", brawler: { name: "PIPER", power: 11, trophies: 1220 } },
              { tag: "#TH002", name: "TH | Minos", brawler: { name: "ANGELO", power: 11, trophies: 1200 } },
              { tag: "#TH003", name: "TH | Rama", brawler: { name: "SURGE", power: 11, trophies: 1190 } },
            ]
          ]
        },
        {
          id: `match_${cleanTag}_3`,
          battleTime: new Date(Date.now() - 1000 * 60 * 220).toISOString(),
          mode: "knockout",
          map: "New Horizons",
          gameCategory: "tournament",
          rawType: "championshipPage",
          result: "victory",
          duration: 160,
          trophyChange: 0,
          starPlayer: { tag: `#${cleanTag}`, name: profileData.name },
          isMvp: true,
          teams: [
            [
              { tag: `#${cleanTag}`, name: profileData.name, brawler: { name: "CROW", power: 11, trophies: 1100 } },
              { tag: "#REV001", name: "REV | Angel", brawler: { name: "GENE", power: 11, trophies: 1210 } },
              { tag: "#REV002", name: "REV | Levi", brawler: { name: "BYRON", power: 11, trophies: 1200 } },
            ],
            [
              { tag: "#BIG001", name: "BIG | Manager", brawler: { name: "NANI", power: 11, trophies: 1190 } },
              { tag: "#BIG002", name: "BIG | Coverz", brawler: { name: "TICK", power: 11, trophies: 1180 } },
              { tag: "#BIG003", name: "BIG | Jason", brawler: { name: "BROCK", power: 11, trophies: 1170 } },
            ]
          ]
        },
        {
          id: `match_${cleanTag}_4`,
          battleTime: new Date(Date.now() - 1000 * 60 * 380).toISOString(),
          mode: "bounty",
          map: "Dry Season",
          gameCategory: "ranked",
          rawType: "ranked",
          result: "defeat",
          duration: 190,
          trophyChange: -7,
          starPlayer: { tag: "#NAVI001", name: "NAVI | BosS" },
          isMvp: false,
          teams: [
            [
              { tag: `#${cleanTag}`, name: profileData.name, brawler: { name: "RICO", power: 11, trophies: 1150 } },
              { tag: "#TEAM01", name: "Pro_Gamer", brawler: { name: "CARL", power: 11, trophies: 1100 } },
              { tag: "#TEAM02", name: "Brawl_King", brawler: { name: "SURGE", power: 11, trophies: 1090 } },
            ],
            [
              { tag: "#NAVI001", name: "NAVI | BosS", brawler: { name: "MORTIS", power: 11, trophies: 1240 } },
              { tag: "#NAVI002", name: "NAVI | Lukii", brawler: { name: "STU", power: 11, trophies: 1230 } },
              { tag: "#NAVI003", name: "NAVI | Response", brawler: { name: "DRACO", power: 11, trophies: 1220 } },
            ]
          ]
        }
      ];
      dbData.playerMatches[cleanTag] = accumulated;
      saveDbData(dbData);
    }

    res.json({
      player: profileData,
      matches: accumulated,
      isLiveApi,
      apiError,
      allowedIp: "34.34.246.221",
    });
  } catch (err: any) {
    logger.error({ err }, "Failed to fetch player tracker info");
    res.status(500).json({ error: err.message || "Failed to fetch player tracker info" });
  }
});

// --- PRIVATE NOTES / NOTIZBUCH ENDPOINTS ---
// GET /api/private/notes
router.get("/private/notes", (req, res) => {
  const data = getDbData();
  if (!Array.isArray(data.notes)) {
    data.notes = [
      {
        id: "note-welcome",
        title: "Willkommen im privaten Notizbuch",
        content: "Hier kannst du Scrim-Ergebnisse, Drafting-Strategien, Map-Picks und persönliche Notizen dauerhaft speichern.",
        category: "Allgemein",
        updatedAt: new Date().toISOString(),
      },
      {
        id: "note-scrim-picks",
        title: "Brawl Ball Meta Picks & Bans",
        content: "- Backyard Bowl: Max + Rico + Kit (Fast Push)\n- Snake Prairie: Bo + Tara + Rosa (Vision & Control)\n- Safe Zone: Heist Pick Colt/Melodie first",
        category: "Tactics",
        updatedAt: new Date().toISOString(),
      }
    ];
    saveDbData(data);
  }
  res.json(data.notes);
});

// POST /api/private/notes
router.post("/private/notes", (req, res) => {
  const { code, note } = req.body || {};
  if (code !== ACCESS_CODE) {
    res.status(401).json({ error: "Falscher Zugangscode" });
    return;
  }
  if (!note || !note.title) {
    res.status(400).json({ error: "Notiz-Titel ist erforderlich" });
    return;
  }

  const data = getDbData();
  const notes = Array.isArray(data.notes) ? data.notes : [];

  const existingIndex = notes.findIndex((n: any) => n.id === note.id);
  const noteObj = {
    id: note.id || `note_${Date.now()}`,
    title: note.title,
    content: note.content || "",
    category: note.category || "Allgemein",
    updatedAt: new Date().toISOString(),
  };

  if (existingIndex >= 0) {
    notes[existingIndex] = noteObj;
  } else {
    notes.unshift(noteObj);
  }

  data.notes = notes;
  saveDbData(data);
  res.json({ success: true, notes });
});

// DELETE /api/private/notes/:id
router.delete("/private/notes/:id", (req, res) => {
  const { code } = req.query || {};
  if (code !== ACCESS_CODE) {
    res.status(401).json({ error: "Falscher Zugangscode" });
    return;
  }
  const noteId = req.params.id;
  const data = getDbData();
  data.notes = (data.notes || []).filter((n: any) => n.id !== noteId);
  saveDbData(data);
  res.json({ success: true, notes: data.notes });
});

export default router;

