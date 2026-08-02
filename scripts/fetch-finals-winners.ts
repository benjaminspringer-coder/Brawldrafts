import fs from "fs";
import path from "path";
import zlib from "zlib";
import { fetchAllEuTournaments } from "../server/routes/corestats-scanner";

interface WinnerInfo {
  tournamentId: string;
  tournamentName: string;
  matcherinoUrl: string;
  eventDate: string | null;
  winnerTeam: string | null;
  runnerUpTeam: string | null;
  score: string | null;
  winnerPlayers: string[];
}

const BASE = "https://matcherino.com/__api";

async function fetchJson(url: string, headers?: Record<string, string>): Promise<any> {
  try {
    const res = await fetch(url, {
      headers: headers || {
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data && typeof data === "object" && "status" in data && "body" in data) {
      return data.body;
    }
    return data;
  } catch {
    return null;
  }
}

async function getFinalWinnerForBounty(bountyId: string, nameFallback: string, eventDate: string | null): Promise<WinnerInfo | null> {
  try {
    const brackets = await fetchJson(`${BASE}/brackets?bountyId=${bountyId}`);
    if (!Array.isArray(brackets) || brackets.length === 0) {
      return null;
    }

    let finalMatch: any = null;
    let mainBracket: any = null;

    for (const bracket of brackets) {
      const matches = bracket.matches || [];
      if (matches.length === 0) continue;

      for (const m of matches) {
        if (m.roundNum && m.totalRounds && m.roundNum === m.totalRounds) {
          finalMatch = m;
          mainBracket = bracket;
          break;
        }
      }
      if (!finalMatch && matches.length > 0) {
        matches.sort((a: any, b: any) => (b.roundNum || 0) - (a.roundNum || 0));
        finalMatch = matches[0];
        mainBracket = bracket;
      }
    }

    if (!finalMatch || !mainBracket) return null;

    const entrantsMap = new Map<number, any>();
    for (const e of mainBracket.entrants || []) {
      entrantsMap.set(e.id, e);
    }

    const winnerId = finalMatch.winner;
    const entrantA = entrantsMap.get(finalMatch.entrantA?.entrantId);
    const entrantB = entrantsMap.get(finalMatch.entrantB?.entrantId);

    const winnerEntrant = entrantsMap.get(winnerId);
    const winnerTeam = winnerEntrant?.name || (winnerId === finalMatch.entrantA?.entrantId ? entrantA?.name : entrantB?.name) || null;

    const runnerUpEntrant = winnerId === finalMatch.entrantA?.entrantId ? entrantB : entrantA;
    const runnerUpTeam = runnerUpEntrant?.name || null;

    const scoreA = finalMatch.entrantA?.score ?? null;
    const scoreB = finalMatch.entrantB?.score ?? null;
    const score = scoreA !== null && scoreB !== null ? `${scoreA}-${scoreB}` : null;

    // Extract players of winning team
    const winnerPlayersSet = new Set<string>();

    if (winnerEntrant?.team?.members) {
      for (const member of winnerEntrant.team.members) {
        if (member.displayName) {
          winnerPlayersSet.add(member.displayName);
        }
      }
    }

    if (finalMatch.populateBrawlerNames) {
      for (const entry of Object.values(finalMatch.populateBrawlerNames) as any[]) {
        if (entry.name && (winnerPlayersSet.size === 0 || winnerEntrant?.team?.members?.some((m: any) => m.displayName === entry.name || m.playerTag === entry.playerTag))) {
          winnerPlayersSet.add(entry.name);
        }
      }
    }

    return {
      tournamentId: bountyId,
      tournamentName: nameFallback,
      matcherinoUrl: `https://matcherino.com/tournaments/${bountyId}/overview`,
      eventDate,
      winnerTeam,
      runnerUpTeam,
      score,
      winnerPlayers: Array.from(winnerPlayersSet),
    };
  } catch {
    return null;
  }
}

async function main() {
  console.log("=== FINALS WINNER EXTRACTOR (EXACT 122 MATCHERINO EU TOURNAMENTS) ===");
  const events = await fetchAllEuTournaments();
  console.log(`Found exact ${events.length} Matcherino EU tournaments to process.`);

  const winnersList: WinnerInfo[] = [];

  const chunkSize = 10;
  for (let i = 0; i < events.length; i += chunkSize) {
    const chunk = events.slice(i, i + chunkSize);
    const results = await Promise.all(
      chunk.map((e) => getFinalWinnerForBounty(String(e.id), e.title, e.startAt))
    );

    for (const r of results) {
      if (r && r.winnerTeam) {
        winnersList.push(r);
      }
    }

    console.log(`Progress: ${Math.min(i + chunkSize, events.length)} / ${events.length} tournaments processed (Extracted ${winnersList.length} final winners)...`);
  }

  console.log(`\nCOMPLETED! Total final winners extracted for ${events.length} events: ${winnersList.length}`);

  const outputPath = path.join(process.cwd(), "matcherino_finals_winners.json");
  fs.writeFileSync(outputPath, JSON.stringify(winnersList, null, 2), "utf-8");
  console.log(`Results saved to ${outputPath}`);

  if (winnersList.length > 0) {
    console.log("\n--- Sample output snippet ---");
    console.log(JSON.stringify(winnersList.slice(0, 5), null, 2));
  }
}

main().catch(console.error);

