import fs from "fs";
import path from "path";
import zlib from "zlib";

interface DraftEntry {
  team: string;
  value: string;
  imageUrl: string | null;
  type: string;
  playerName: string | null;
}

interface ParsedMapDraft {
  mapName: string;
  gameMode: string | null;
  winner: string | null;
  team1Score: number | null;
  team2Score: number | null;
  picks: DraftEntry[];
  bans: DraftEntry[];
}

interface MatchRecord {
  id: number;
  tournamentId?: number;
  tournament_id?: number;
  externalMatchId?: string;
  external_match_id?: string;
  team1Name?: string;
  team1_name?: string;
  team2Name?: string;
  team2_name?: string;
  winnerName?: string;
  winner_name?: string;
  score?: string;
  roundName?: string;
  round_name?: string;
  maps?: ParsedMapDraft[] | string;
}

interface TournamentRecord {
  id: number;
  slug: string;
  name: string;
  url: string;
  eventDate?: string;
  event_date?: string;
  externalId?: string;
  external_id?: string;
}

export interface FinalWinnerResult {
  tournamentId: number;
  tournamentName: string;
  matcherinoUrl: string;
  eventDate: string | null;
  finalMatchId: string;
  score: string | null;
  winnerTeam: string;
  runnerUpTeam: string;
  winnerPlayers: string[];
}

const DB_GZ_PATH = path.join(process.cwd(), "data_db.json.gz");

async function fetchMatcherinoMembersFallback(externalId?: string): Promise<string[]> {
  if (!externalId || isNaN(Number(externalId))) return [];
  try {
    const res = await fetch(`https://matcherino.com/__api/brackets?bountyId=${externalId}`);
    if (!res.ok) return [];
    const brackets = await res.json() as any[];
    if (!Array.isArray(brackets)) return [];

    const players: string[] = [];
    for (const bracket of brackets) {
      for (const entrant of bracket.entrants ?? []) {
        for (const member of entrant.team?.members ?? []) {
          if (member.displayName) {
            players.push(member.displayName);
          }
        }
      }
    }
    return Array.from(new Set(players));
  } catch {
    return [];
  }
}

async function run() {
  console.log("Loading database from", DB_GZ_PATH);

  if (!fs.existsSync(DB_GZ_PATH)) {
    console.error("Database file data_db.json.gz not found!");
    process.exit(1);
  }

  const gzBuffer = fs.readFileSync(DB_GZ_PATH);
  const decompressed = zlib.gunzipSync(gzBuffer).toString("utf-8");
  const dbData = JSON.parse(decompressed);

  const tournaments: TournamentRecord[] = dbData.tournaments || [];
  const matches: MatchRecord[] = dbData.matches || [];

  console.log(`Loaded ${tournaments.length} tournaments and ${matches.length} matches.`);

  const tournamentMap = new Map<number, TournamentRecord>();
  for (const t of tournaments) {
    tournamentMap.set(t.id, t);
  }

  // Group matches by tournament ID
  const matchesByTournament = new Map<number, MatchRecord[]>();
  for (const m of matches) {
    const tId = m.tournamentId ?? m.tournament_id;
    if (tId !== undefined) {
      if (!matchesByTournament.has(tId)) {
        matchesByTournament.set(tId, []);
      }
      matchesByTournament.get(tId)!.push(m);
    }
  }

  const results: FinalWinnerResult[] = [];

  for (const [tId, tMatches] of matchesByTournament.entries()) {
    const tournament = tournamentMap.get(tId);
    const tName = tournament?.name || `Tournament #${tId}`;
    const url = tournament?.url || `https://matcherino.com/tournaments/${tId}`;
    const date = tournament?.eventDate || tournament?.event_date || null;

    // Filter for Final matches
    const finalMatches = tMatches.filter((m) => {
      const r = (m.roundName || m.round_name || "").trim().toLowerCase();
      return r === "final" || r === "finals" || r === "grand final" || r === "f";
    });

    if (finalMatches.length === 0) {
      // If no match is named "Final", fallback to last match
      continue;
    }

    const finalMatch = finalMatches[finalMatches.length - 1];
    const team1 = finalMatch.team1Name || finalMatch.team1_name || "Team 1";
    const team2 = finalMatch.team2Name || finalMatch.team2_name || "Team 2";
    const winner = finalMatch.winnerName || finalMatch.winner_name || null;

    if (!winner) {
      continue;
    }

    const runnerUp = winner === team1 ? team2 : team1;

    // Parse maps & picks to extract winner players
    let mapsArr: ParsedMapDraft[] = [];
    if (typeof finalMatch.maps === "string") {
      try {
        mapsArr = JSON.parse(finalMatch.maps);
      } catch {
        mapsArr = [];
      }
    } else if (Array.isArray(finalMatch.maps)) {
      mapsArr = finalMatch.maps;
    }

    const winnerPlayersSet = new Set<string>();

    for (const map of mapsArr) {
      for (const pick of map.picks || []) {
        if (pick.team === winner && pick.playerName && pick.playerName.trim()) {
          winnerPlayersSet.add(pick.playerName.trim());
        }
      }
    }

    let winnerPlayers = Array.from(winnerPlayersSet);

    // If player names were not populated in picks, try fetching from Matcherino API as fallback
    if (winnerPlayers.length === 0 && tournament?.externalId) {
      const apiPlayers = await fetchMatcherinoMembersFallback(tournament.externalId || tournament.external_id);
      if (apiPlayers.length > 0) {
        winnerPlayers = apiPlayers;
      }
    }

    results.push({
      tournamentId: tId,
      tournamentName: tName,
      matcherinoUrl: url,
      eventDate: date,
      finalMatchId: finalMatch.externalMatchId || finalMatch.external_match_id || String(finalMatch.id),
      score: finalMatch.score || null,
      winnerTeam: winner,
      runnerUpTeam: runnerUp,
      winnerPlayers,
    });
  }

  console.log(`\nSuccessfully processed ${results.length} Matcherino finals!`);
  
  // Save to JSON output
  const outputPath = path.join(process.cwd(), "matcherino_finals_winners.json");
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2), "utf-8");
  console.log(`Results saved to ${outputPath}`);

  // Display top preview sample
  console.log("\nSample Winners extracted:");
  console.log(JSON.stringify(results.slice(0, 5), null, 2));
}

run().catch((err) => {
  console.error("Error running extract script:", err);
  process.exit(1);
});
