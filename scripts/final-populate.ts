import fs from "fs";
import zlib from "zlib";

const CORESTATS_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Referer: "https://corestats.pro/tournaments",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Origin: "https://corestats.pro",
};

const EMEA_COUNTRIES = new Set([
  "DE","FR","ES","IT","TR","UK","GB","PL","SE","FI","RU","SA","AE","QA","EG",
  "UA","NL","BE","CH","AT","NO","DK","IE","PT","GR","HU","CZ","RO","BG","HR",
  "RS","IL","MA","DZ","TN","ZA","KZ"
]);
const NA_COUNTRIES = new Set(["US","CA","MX","PR"]);
const SA_COUNTRIES = new Set(["BR","AR","CL","PE","CO","UY","PY","EC"]);
const EA_COUNTRIES = new Set(["JP","KR","TW","HK","MO","CN","PH","SG","TH","MY","ID","VN","AU","NZ"]);

const KNOWN_TEAM_REGIONS: Record<string, string> = {
  "2012": "EMEA", "HMB": "EMEA", "TTM": "EMEA", "NOVO": "EMEA", "MZP": "EMEA",
  "FUT2": "EMEA", "SK": "EMEA", "MAD": "EMEA", "KBP": "EMEA", "SXS": "EMEA",
  "TLF": "EMEA", "FUT": "EMEA", "WW": "EMEA", "NAVI": "EMEA", "BIG": "EMEA",
  "ZEN": "EMEA", "TH": "EMEA", "AQL": "EMEA", "BC": "EMEA", "BIZZA": "EMEA",
  "CGO": "EMEA", "IDI": "EMEA", "TGRB": "EMEA", "FNRS": "EMEA", "GLB": "EMEA",
  "K13": "EMEA", "KUMA": "EMEA", "PWD": "EMEA", "REV": "EMEA", "SLC": "EMEA",
  "TLB": "EMEA", "TLB2": "EMEA", "TLF2": "EMEA", "FUT_ACADEMY": "EMEA", "SK_GAMING": "EMEA"
};

function detectScrimRegion(s: any): string {
  const t1wt = s.teams?.[0]?.worlds_teams?.[0];
  const t2wt = s.teams?.[1]?.worlds_teams?.[0];

  const c1 = t1wt?.team_code?.toUpperCase();
  const c2 = t2wt?.team_code?.toUpperCase();

  if (c1 && KNOWN_TEAM_REGIONS[c1]) return KNOWN_TEAM_REGIONS[c1];
  if (c2 && KNOWN_TEAM_REGIONS[c2]) return KNOWN_TEAM_REGIONS[c2];

  const allPlayers = [
    ...(t1wt?.players || s.teams?.[0]?.other_players || []),
    ...(t2wt?.players || s.teams?.[1]?.other_players || [])
  ];

  for (const p of allPlayers) {
    if (p.name && p.name.includes("|")) {
      const code = p.name.split("|")[0].trim().toUpperCase();
      if (KNOWN_TEAM_REGIONS[code]) return KNOWN_TEAM_REGIONS[code];
    }
  }

  for (const p of allPlayers) {
    if (p.country) {
      const country = p.country.toUpperCase();
      if (EMEA_COUNTRIES.has(country)) return "EMEA";
      if (NA_COUNTRIES.has(country)) return "NA";
      if (SA_COUNTRIES.has(country)) return "SA";
      if (EA_COUNTRIES.has(country)) return "EA";
    }
  }

  return "EMEA";
}

async function fetchAll122Tournaments() {
  const EU_REGION_IDS = new Set([14, 15, 17, 18, 25]);
  const REGION_NAMES: Record<number, string> = {
    14: "EU/Ireland", 15: "EU/Italy", 17: "EU/Germany-2", 18: "EU/Finland", 25: "EU/Germany-1"
  };

  const all: any[] = [];
  let page = 1;
  while (true) {
    const res = await fetch(`https://corestats.pro/api/tournaments?page=${page}&pageSize=100`, { headers: CORESTATS_HEADERS });
    if (!res.ok) break;
    const json: any = await res.json();
    const contents = json?.body?.contents ?? [];
    if (contents.length === 0) break;
    all.push(...contents);
    if (contents.length < 100) break;
    page++;
  }

  const june1 = new Date("2026-06-01T00:00:00Z");
  const now = new Date();

  return all
    .filter((t) => {
      const isEU = EU_REGION_IDS.has(t.gameRegionId);
      const startAtDate = t.startAt ? new Date(t.startAt) : null;
      const isFromJune1 = startAtDate && startAtDate >= june1 && startAtDate <= now;
      const isNotUpcoming = !["preparing", "ready", "check-in"].includes(t.bracketStatus);
      return isEU && isFromJune1 && isNotUpcoming;
    })
    .map((t, i) => ({
      id: i + 1,
      slug: `id_${t.id}`,
      externalId: String(t.id),
      name: t.title,
      url: `https://matcherino.com/tournaments/${t.id}`,
      status: "completed",
      matchCount: 0,
      source: "emea_auto",
      eventDate: t.startAt ? new Date(t.startAt).toISOString() : null,
      region: REGION_NAMES[t.gameRegionId] || `Region-${t.gameRegionId}`,
      prizePool: t.totalBalance ? (t.totalBalance / 100).toFixed(2) : "0.00",
      teamsRegistered: t.teamSignups || 0,
    }));
}

async function syncAllScrims() {
  console.log("=== SYNCING EMEA SCRIMS ===");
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

        const reg = detectScrimRegion(s);
        if (reg !== "EMEA") continue; // EMEA ONLY

        seenIds.add(s.scrim_id);

        const t1wt = s.teams?.[0]?.worlds_teams?.[0];
        const t2wt = s.teams?.[1]?.worlds_teams?.[0];

        const mapRawPlayers = (players: any[]) =>
          (players ?? []).map((p: any) => ({
            name: p.name ?? "",
            brawler: p.brawler ?? "",
            brawlerId: p.brawler_id ?? 0,
            tag: p.tag ?? "",
            country: p.country ?? "",
            isSubstitute: p.is_substitute ?? false,
          }));

        const t1RawPlayers = t1wt?.players?.length > 0 ? t1wt.players : s.teams?.[0]?.other_players ?? [];
        const t2RawPlayers = t2wt?.players?.length > 0 ? t2wt.players : s.teams?.[1]?.other_players ?? [];

        const inferTeam = (wt: any, players: any[]) => {
          if (wt?.team_code && wt.team_code.trim()) {
            return { code: wt.team_code.trim(), name: wt.team_name?.trim() || wt.team_code.trim() };
          }
          const counts: Record<string, number> = {};
          const names: string[] = [];
          for (const p of players) {
            const raw = p.name || "";
            if (raw.includes("|")) {
              const parts = raw.split("|");
              const prefix = parts[0].trim();
              if (prefix.length >= 2) counts[prefix] = (counts[prefix] || 0) + 1;
              names.push(parts.slice(1).join("|").trim() || raw);
            } else if (raw.trim()) {
              names.push(raw.trim());
            }
          }
          let found = null;
          for (const [k, c] of Object.entries(counts)) {
            if (c >= 2) { found = k; break; }
          }
          if (found) return { code: found, name: found };
          return { code: null, name: names.join(", ") || null };
        };

        const t1Info = inferTeam(t1wt, t1RawPlayers);
        const t2Info = inferTeam(t2wt, t2RawPlayers);

        emeaScrims.push({
          id: emeaScrims.length + 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          scrimId: s.scrim_id,
          time: new Date(s.time.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/, "$1-$2-$3T$4:$5:$6")).toISOString(),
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
    } catch (e: any) {
      console.warn(`Date ${dateStr} failed:`, e.message);
    }
  }

  return emeaScrims;
}

async function main() {
  const tournaments = await fetchAll122Tournaments();
  const scrims = await syncAllScrims();

  // Load existing matches if present
  let existingMatches: any[] = [];
  if (fs.existsSync("data_db.json.gz")) {
    try {
      const gzBuf = fs.readFileSync("data_db.json.gz");
      if (gzBuf.length > 0) {
        const parsed = JSON.parse(zlib.gunzipSync(gzBuf).toString("utf-8"));
        if (Array.isArray(parsed.matches) && parsed.matches.length > 0) {
          existingMatches = parsed.matches;
        }
      }
    } catch (e) {}
  }

  const dbData = {
    tournaments: tournaments,
    matches: existingMatches,
    scrims: scrims
  };

  const jsonStr = JSON.stringify(dbData);
  const compressed = zlib.gzipSync(Buffer.from(jsonStr, "utf-8"));
  fs.writeFileSync("data_db.json.gz", compressed);

  console.log("\n==========================================");
  console.log("DATABASE UPDATED:");
  console.log(`- Matcherino EU Tournaments: ${tournaments.length}`);
  console.log(`- EMEA Scrims: ${scrims.length}`);
  console.log(`- Matches: ${existingMatches.length}`);
  console.log(`- Compressed size: ${(compressed.length / (1024 * 1024)).toFixed(2)} MB`);
  console.log("==========================================");
}

main().catch(console.error);
