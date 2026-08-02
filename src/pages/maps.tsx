import React, { useState, useMemo } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, Shield, Users, Trophy, Flame, Swords, Filter, Zap,
  ChevronRight, ChevronDown, ChevronUp, BarChart2, CheckCircle2, XCircle, ArrowUpRight,
  Layers, MapPin, Sparkles, RefreshCw, Eye, Percent, TrendingUp, Award,
  PieChart as PieChartIcon, Activity, Star, Scale, Target, Compass, Crosshair
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
  ScatterChart, Scatter, ZAxis, ReferenceLine,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from "recharts";
import brawlerIdsRaw from "@/lib/brawler-ids.json";

/* ─── BRAWLER ID MAPPING FOR GUARANTEED IMAGES ─────────────────────── */
const BRAWLER_IDS: Record<string, number> = brawlerIdsRaw as Record<string, number>;

export function getBrawlerImg(brawlerName: string): string {
  if (!brawlerName) return "";
  const key = brawlerName.trim().toUpperCase();
  const id = BRAWLER_IDS[key];
  if (id) {
    return `https://cdn.brawlify.com/brawlers/borderless/${id}.png`;
  }
  const clean = brawlerName.toLowerCase().replace(/[\s'.]/g, "-");
  return `https://cdn.brawlify.com/brawlers/borderless/${clean}.png`;
}

/* ─── BRAWLER ROLES / ARCHETYPES MAPPING ────────────────────────────── */
const BRAWLER_ROLES: Record<string, string> = {
  PIPER: "Marksman", ANGELO: "Marksman", BEA: "Marksman", BROCK: "Marksman", BELLE: "Marksman", NANI: "Marksman", MANDY: "Marksman", MAISIE: "Marksman", JANET: "Marksman", BYRON: "Marksman",
  FRANK: "Tank", BUSTER: "Tank", DRACO: "Tank", MEG: "Tank", EL_PRIMO: "Tank", BULL: "Tank", ROSA: "Tank", DARRYL: "Tank", JACKY: "Tank", BIBI: "Tank", ASH: "Tank", HANK: "Tank",
  MORTIS: "Assassin", CROW: "Assassin", LEON: "Assassin", EDGAR: "Assassin", STU: "Assassin", FANG: "Assassin", SAM: "Assassin", CORDELIUS: "Assassin", CORNELIUS: "Assassin", BUZZ: "Assassin", MICO: "Assassin", MELODIE: "Assassin", LILY: "Assassin", KIT: "Support", KITS: "Support", KENJI: "Assassin", MOE: "Damage Dealer",
  GENE: "Controller", SQUEAK: "Controller", LOU: "Controller", OTIS: "Controller", CHARLIE: "Controller", CLANCY: "Damage Dealer", GALE: "Controller", EMZ: "Controller", BO: "Controller", GRIFF: "Controller", AMBER: "Damage Dealer", PENNY: "Controller", SANDY: "Controller", TARA: "Controller", WILLOW: "Controller",
  DYNAMIKE: "Thrower", BARLEY: "Thrower", TICK: "Thrower", SPROUT: "Thrower", GROM: "Thrower", LARRY: "Thrower", BERRY: "Thrower", JUJU: "Thrower",
  POCO: "Support", PAM: "Support", MAX: "Support", RUFFS: "Support", GUS: "Support", DOUG: "Support",
  SHELLY: "Damage Dealer", NITA: "Damage Dealer", COLT: "Damage Dealer", RICO: "Damage Dealer", CARL: "Damage Dealer", SURGE: "Damage Dealer", COLETTE: "Damage Dealer", LOLA: "Damage Dealer", CHESTER: "Damage Dealer", RT: "Damage Dealer", "R-T": "Damage Dealer", PEARL: "Damage Dealer", SHADE: "Assassin",
};

/* ─── CONSTANTS & HELPERS ────────────────────────────────────────── */
const BSC_MODES = [
  { key: "knockout", name: "Knockout", emoji: "☠️", color: "#ec4899" },
  { key: "gemGrab", name: "Gem Grab", emoji: "💎", color: "#8b5cf6" },
  { key: "brawlBall", name: "Brawl Ball", emoji: "⚽", color: "#3b82f6" },
  { key: "bounty", name: "Bounty", emoji: "🎯", color: "#f59e0b" },
  { key: "heist", name: "Heist", emoji: "💥", color: "#ef4444" },
  { key: "hotZone", name: "Hot Zone", emoji: "🔥", color: "#f97316" },
];

const MODE_LABELS: Record<string, string> = {
  bounty: "Bounty", heist: "Heist", hotZone: "Hot Zone",
  brawlBall: "Brawl Ball", gemGrab: "Gem Grab", knockout: "Knockout",
};
const MODE_COLORS: Record<string, string> = {
  bounty: "#f59e0b", heist: "#ef4444", hotZone: "#f97316",
  brawlBall: "#3b82f6", gemGrab: "#8b5cf6", knockout: "#ec4899",
};

export const BSC_MAP_DETAILS: Array<{
  name: string;
  mode: string;
  emoji: string;
  imageUrl: string;
  description: string;
}> = [
  // Knockout
  { name: "Goldarm Gulch", mode: "Knockout", emoji: "☠️", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/3/3b/Goldarm_Gulch-Map.png/revision/latest", description: "Open mid lanes with tight side choke points." },
  { name: "New Horizons", mode: "Knockout", emoji: "☠️", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/5/5d/New_Horizons-Map.png/revision/latest", description: "Symmetrical bushes requiring long-range precision." },
  { name: "Out in the Open", mode: "Knockout", emoji: "☠️", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/8/8c/Out_in_the_Open-Map.png/revision/latest", description: "Long sightlines dominated by Snipers and Marksmen." },
  
  // Gem Grab
  { name: "Hard Rock Mine", mode: "Gem Grab", emoji: "💎", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/b/bf/Hard_Rock_Mine-Map.png/revision/latest", description: "Classic balanced map with central mine control." },
  { name: "Gem Fort", mode: "Gem Grab", emoji: "💎", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/9/95/Gem_Fort-Map.png/revision/latest", description: "Choke-heavy walls favoring Controllers and Throwers." },
  { name: "Crystal Arcade", mode: "Gem Grab", emoji: "💎", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/0/06/Crystal_Arcade-Map.png/revision/latest", description: "Wide bushes allowing flankers and aggressive plays." },
  
  // Brawl Ball
  { name: "Triple Dribble", mode: "Brawl Ball", emoji: "⚽", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/e/e9/Triple_Dribble-Map.png/revision/latest", description: "Wide open center with high-intensity scoring opportunities." },
  { name: "Pinhole Punt", mode: "Brawl Ball", emoji: "⚽", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/c/ca/Pinhole_Punt-Map.png/revision/latest", description: "Narrow side passages and wall structures." },
  { name: "Pinball Dreams", mode: "Brawl Ball", emoji: "⚽", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/e/e9/Pinball_Dreams-Map.png/revision/latest", description: "Dynamic bounce shots and heavy tank gameplay." },

  // Bounty
  { name: "Dry Season", mode: "Bounty", emoji: "🎯", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/3/3c/Dry_Season-Map.png/revision/latest", description: "Sparse grass demanding pixel-perfect sniper accuracy." },
  { name: "Hideout", mode: "Bounty", emoji: "🎯", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/9/9d/Hideout-Map.png/revision/latest", description: "Bushy flanks allowing stealthy assassin pickoffs." },
  { name: "Layer Cake", mode: "Bounty", emoji: "🎯", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/a/af/Layer_Cake-Map.png/revision/latest", description: "Layered cover structures protecting mid-range brawlers." },

  // Heist
  { name: "Pit Stop", mode: "Heist", emoji: "💥", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/7/74/Pit_Stop-Map.png/revision/latest", description: "Ultra-tight choke walls ideal for high dps tanks." },
  { name: "Safe Zone", mode: "Heist", emoji: "💥", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/a/ab/Safe_Zone-Map.png/revision/latest", description: "Long range safe-race map favoring Colette & Snipers." },
  { name: "Kaboom Canyon", mode: "Heist", emoji: "💥", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/a/a5/Kaboom_Canyon-Map.png/revision/latest", description: "Open lanes with water hazards blocking direct pushes." },

  // Hot Zone
  { name: "Ring of Fire", mode: "Hot Zone", emoji: "🔥", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/7/7a/Ring_of_Fire-Map.png/revision/latest", description: "Single central zone demanding long-range zone control." },
  { name: "Open Business", mode: "Hot Zone", emoji: "🔥", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/2/22/Open_Business-Map.png/revision/latest", description: "Dual zone layout requiring split team coordination." },
  { name: "Dueling Beetles", mode: "Hot Zone", emoji: "🔥", imageUrl: "https://static.wikia.nocookie.net/brawlstars/images/5/51/Dueling_Beetles-Map.png/revision/latest", description: "Central zone surrounded by wall traps." },
];

export const MAP_IMAGES: Record<string, string> = {};
BSC_MAP_DETAILS.forEach((m) => {
  MAP_IMAGES[m.name] = m.imageUrl;
});

function displayName(name: string) {
  if (!name) return "";
  return name.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
}

function wrColor(wr: number) {
  if (wr >= 60) return "text-emerald-400";
  if (wr >= 50) return "text-amber-300";
  if (wr >= 45) return "text-amber-500";
  return "text-rose-400";
}

function wrBadgeBg(wr: number) {
  if (wr >= 60) return "bg-emerald-500/10 border-emerald-500/30 text-emerald-400";
  if (wr >= 50) return "bg-amber-500/10 border-amber-500/30 text-amber-300";
  if (wr >= 45) return "bg-amber-500/10 border-amber-500/30 text-amber-400";
  return "bg-rose-500/10 border-rose-500/30 text-rose-400";
}

/* ─── MAIN COMPONENT ─────────────────────────────────────────────── */
export default function StatsPage() {
  const [source, setSource] = useState<"all" | "matcherino" | "scrims">("all");
  const [activeTab, setActiveTab] = useState<"brawler" | "map">("brawler");

  // Brawler Insights state
  const [selectedBrawler, setSelectedBrawler] = useState<string>("SURGE");
  const [brawlerSearch, setBrawlerSearch] = useState<string>("");

  // Map Insights state: default filter is "ALL" for overall map analysis
  const [selectedMap, setSelectedMap] = useState<string>("Triple Dribble");
  const [mapBrawlerFilter, setMapBrawlerFilter] = useState<string>("ALL");
  const [isMapGridExpanded, setIsMapGridExpanded] = useState<boolean>(false);

  /* Data queries */
  const { data: brawlerOverview, isLoading: loadingOverview, refetch } = useQuery<{
    brawlers: Array<{
      name: string;
      picks: number;
      bans: number;
      wins: number;
      losses: number;
      winRate: number;
      presence: number;
      byMode: Array<{ mode: string; games: number; wins: number; winRate: number }>;
      counters: Array<{ brawler: string; games: number; winsAgainst: number; winRate: number; score: number }>;
      teammates: Array<{ brawler: string; games: number; wins: number; winRate: number }>;
      proTeams: Array<{ team: string; picks: number; wins: number; winRate: number }>;
      timeline: Array<{ date: string; games: number; wins: number; winRate: number }>;
    }>;
    allBrawlers: string[];
    allMaps: string[];
  }>({
    queryKey: ["brawler-overview", source],
    queryFn: async () => {
      const res = await fetch(`/api/brawler-stats?source=${source}`);
      if (!res.ok) throw new Error("Failed to load brawler stats");
      return res.json();
    },
  });

  // Query games history for map + brawler combo (or ALL brawlers on map)
  const { data: mapGamesData, isLoading: loadingMapGames } = useQuery<{ games: any[]; total: number }>({
    queryKey: ["map-games", source, selectedMap, mapBrawlerFilter],
    queryFn: async () => {
      const bParam = mapBrawlerFilter === "ALL" ? "ALL" : mapBrawlerFilter;
      const res = await fetch(
        `/api/brawler-stats/games?source=${source}&map=${encodeURIComponent(selectedMap)}&brawler=${encodeURIComponent(bParam)}`
      );
      if (!res.ok) return { games: [], total: 0 };
      return res.json();
    },
    enabled: activeTab === "map",
  });

  const brawlerList = brawlerOverview?.brawlers ?? [];
  const currentBrawlerData = useMemo(() => {
    return brawlerList.find((b) => b.name === selectedBrawler) ?? brawlerList[0];
  }, [brawlerList, selectedBrawler]);

  const filteredBrawlers = useMemo(() => {
    if (!brawlerSearch.trim()) return brawlerList;
    return brawlerList.filter((b) =>
      b.name.toLowerCase().includes(brawlerSearch.toLowerCase())
    );
  }, [brawlerList, brawlerSearch]);

  // Selected map details
  const selectedMapObj = useMemo(() => {
    return BSC_MAP_DETAILS.find((m) => m.name === selectedMap) ?? BSC_MAP_DETAILS[0];
  }, [selectedMap]);

  // Comprehensive Map Analytics calculations
  const mapData = useMemo(() => {
    const mapBrawlerMap = new Map<
      string,
      { picks: number; wins: number; bans: number; teammates: Map<string, { games: number; wins: number }>; counters: Map<string, { games: number; wins: number }> }
    >();

    // Seed all 108 Brawlers from BRAWLER_IDS so the complete roster is represented
    Object.keys(BRAWLER_IDS).forEach((bk) => {
      mapBrawlerMap.set(bk, { picks: 0, wins: 0, bans: 0, teammates: new Map(), counters: new Map() });
    });

    const duoMap = new Map<string, { b1: string; b2: string; games: number; wins: number }>();
    const roleMap = new Map<string, { picks: number; wins: number }>();

    let totalMapSets = 0;
    const games = mapGamesData?.games ?? [];

    for (const g of games) {
      totalMapSets++;
      const t1Won = g.winner === "team1";
      const t2Won = g.winner === "team2";

      const t1Brawlers = (g.team1Picks ?? []).map((p: any) => p.brawler?.toUpperCase()).filter(Boolean);
      const t2Brawlers = (g.team2Picks ?? []).map((p: any) => p.brawler?.toUpperCase()).filter(Boolean);

      const processSide = (team: string[], opp: string[], won: boolean) => {
        // Track Brawler Stats
        for (const bk of team) {
          if (!mapBrawlerMap.has(bk)) {
            mapBrawlerMap.set(bk, { picks: 0, wins: 0, bans: 0, teammates: new Map(), counters: new Map() });
          }
          const rec = mapBrawlerMap.get(bk)!;
          rec.picks++;
          if (won) rec.wins++;

          // Track Role Performance
          const role = BRAWLER_ROLES[bk] || "Damage Dealer";
          if (!roleMap.has(role)) roleMap.set(role, { picks: 0, wins: 0 });
          const rRec = roleMap.get(role)!;
          rRec.picks++;
          if (won) rRec.wins++;

          for (const tb of team) {
            if (tb !== bk) {
              if (!rec.teammates.has(tb)) rec.teammates.set(tb, { games: 0, wins: 0 });
              const tm = rec.teammates.get(tb)!;
              tm.games++;
              if (won) tm.wins++;
            }
          }
          for (const ob of opp) {
            if (!rec.counters.has(ob)) rec.counters.set(ob, { games: 0, wins: 0 });
            const ct = rec.counters.get(ob)!;
            ct.games++;
            if (!won) ct.wins++;
          }
        }

        // Track Duo Synergies
        for (let i = 0; i < team.length; i++) {
          for (let j = i + 1; j < team.length; j++) {
            const pair = [team[i], team[j]].sort();
            const pairKey = `${pair[0]}|${pair[1]}`;
            if (!duoMap.has(pairKey)) {
              duoMap.set(pairKey, { b1: pair[0], b2: pair[1], games: 0, wins: 0 });
            }
            const dRec = duoMap.get(pairKey)!;
            dRec.games++;
            if (won) dRec.wins++;
          }
        }
      };

      processSide(t1Brawlers, t2Brawlers, t1Won);
      processSide(t2Brawlers, t1Brawlers, t2Won);
    }

    const computeMapScore = (wins: number, games: number) => {
      if (games <= 0) return 0;
      const K = 20;
      const bayesWr = ((wins + 0.5 * K) / (games + K)) * 100;
      const conf = Math.min(1.0, 0.2 + 0.8 * (Math.log10(games + 1) / Math.log10(60)));
      return 50 + (bayesWr - 50) * conf;
    };

    const mapBrawlerList = Array.from(mapBrawlerMap.entries()).map(([name, data]) => {
      const wr = data.picks > 0 ? Math.round((data.wins / data.picks) * 100) : 0;
      const presence = totalMapSets > 0 ? Math.round((data.picks / totalMapSets) * 100) : 0;
      return {
        name,
        picks: data.picks,
        wins: data.wins,
        winRate: wr,
        presence,
        teammates: Array.from(data.teammates.entries())
          .filter(([_, t]) => t.games >= 2)
          .map(([brawler, t]) => ({
            brawler,
            games: t.games,
            wins: t.wins,
            winRate: t.games > 0 ? Math.round((t.wins / t.games) * 100) : 0,
            score: computeMapScore(t.wins, t.games),
          }))
          .sort((a, b) => b.score - a.score),
        counters: Array.from(data.counters.entries())
          .filter(([_, c]) => c.games >= 2)
          .map(([brawler, c]) => ({
            brawler,
            games: c.games,
            winsAgainst: c.wins,
            winRate: c.games > 0 ? Math.round((c.wins / c.games) * 100) : 0,
            score: computeMapScore(c.wins, c.games),
          }))
          .sort((a, b) => b.score - a.score),
      };
    }).sort((a, b) => b.picks - a.picks);

    // Duos list sorted by Bayesian confidence score & games
    const duoList = Array.from(duoMap.values())
      .filter((d) => d.games >= 2)
      .map((d) => ({
        ...d,
        winRate: Math.round((d.wins / d.games) * 100),
        score: computeMapScore(d.wins, d.games),
      }))
      .sort((a, b) => b.score - a.score);

    // Role performance list on this map
    const roleList = Array.from(roleMap.entries())
      .map(([role, r]) => ({
        role,
        picks: r.picks,
        wins: r.wins,
        winRate: r.picks > 0 ? Math.round((r.wins / r.picks) * 100) : 0,
      }))
      .sort((a, b) => b.picks - a.picks);

    // Map Scatter plot data
    const mapScatterData = mapBrawlerList
      .filter((b) => b.picks >= 1)
      .map((b) => ({
        name: b.name,
        displayName: displayName(b.name),
        picks: b.picks,
        winRate: b.winRate,
        presence: b.presence,
      }));

    // Calculate 80% Pick Rate (Sample Size) & 20% Win Rate weighted Meta Score
    const maxPicksOnMap = Math.max(1, ...mapBrawlerList.map((b) => b.picks));
    
    const scoredBrawlerList = mapBrawlerList.map((b) => {
      const normPick = Math.min(100, (b.picks / maxPicksOnMap) * 100);
      let metaScore = (normPick * 0.80) + (b.winRate * 0.20);
      
      // Strict penalty for low sample size (<4 picks cannot reach S-tier)
      if (b.picks < 2) metaScore *= 0.25;
      else if (b.picks < 4) metaScore *= 0.6;

      return {
        ...b,
        metaScore: Math.round(metaScore * 10) / 10,
      };
    }).sort((a, b) => b.metaScore - a.metaScore);

    // Map Tier List grouping using 80/20 Meta Score
    const sTierNames = new Set(scoredBrawlerList.filter((b) => b.metaScore >= 50 && b.picks >= 4).map(b => b.name));
    const aTierNames = new Set(scoredBrawlerList.filter((b) => !sTierNames.has(b.name) && b.metaScore >= 35 && b.picks >= 3).map(b => b.name));
    const bTierNames = new Set(scoredBrawlerList.filter((b) => !sTierNames.has(b.name) && !aTierNames.has(b.name) && b.metaScore >= 20 && b.picks >= 2).map(b => b.name));
    const cTierNames = new Set(scoredBrawlerList.filter((b) => !sTierNames.has(b.name) && !aTierNames.has(b.name) && !bTierNames.has(b.name) && b.metaScore >= 12).map(b => b.name));

    const tierList = {
      S: scoredBrawlerList.filter((b) => sTierNames.has(b.name)),
      A: scoredBrawlerList.filter((b) => aTierNames.has(b.name)),
      B: scoredBrawlerList.filter((b) => bTierNames.has(b.name)),
      C: scoredBrawlerList.filter((b) => cTierNames.has(b.name)),
      D: scoredBrawlerList.filter((b) => !sTierNames.has(b.name) && !aTierNames.has(b.name) && !bTierNames.has(b.name) && !cTierNames.has(b.name)),
    };

    const comboData = mapBrawlerFilter !== "ALL"
      ? mapBrawlerList.find((b) => b.name === mapBrawlerFilter?.toUpperCase())
      : null;

    return {
      totalSets: totalMapSets,
      topBrawlers: scoredBrawlerList,
      duoList,
      roleList,
      mapScatterData,
      tierList,
      comboData,
      recentGames: games.slice(0, 10),
    };
  }, [mapGamesData, mapBrawlerFilter]);

  // Global Scatter Plot data across all matches for Tab 1
  const globalScatterData = useMemo(() => {
    return brawlerList.map((b) => ({
      name: b.name,
      displayName: displayName(b.name),
      winRate: b.winRate,
      presence: b.presence,
      picks: b.picks,
      bans: b.bans,
    }));
  }, [brawlerList]);

  // Radar chart data for selected brawler's BSC mode adaptability
  const brawlerRadarData = useMemo(() => {
    if (!currentBrawlerData) return [];
    return BSC_MODES.map((modeObj) => {
      const found = currentBrawlerData.byMode.find((m) => m.mode === modeObj.key);
      return {
        modeName: modeObj.name,
        winRate: found ? found.winRate : 0,
        games: found ? found.games : 0,
      };
    });
  }, [currentBrawlerData]);

  // Meta Quadrant calculation for current brawler
  const brawlerQuadrant = useMemo(() => {
    if (!currentBrawlerData) return { label: "Standard", color: "text-slate-300", badge: "bg-slate-500/20" };
    const wr = currentBrawlerData.winRate;
    const picks = currentBrawlerData.picks;
    if (wr >= 55 && picks >= 10) return { label: "👑 Meta Leader (High Pick & WR)", color: "text-emerald-400", badge: "bg-emerald-500/20 border-emerald-500/40" };
    if (wr >= 55 && picks < 10) return { label: "🎯 Niche Counter (High WR, Low Pick)", color: "text-amber-300", badge: "bg-amber-500/20 border-amber-500/40" };
    if (wr < 50 && picks >= 10) return { label: "⚠️ Overused Trap (High Pick, Low WR)", color: "text-rose-400", badge: "bg-rose-500/20 border-rose-500/40" };
    return { label: "📉 Off-Meta / Situational", color: "text-slate-400", badge: "bg-slate-800 border-white/10" };
  }, [currentBrawlerData]);

  return (
    <div className="min-h-screen bg-[#07080c] text-slate-100 font-sans selection:bg-indigo-500/30">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-5">
        {/* HEADER & SOURCE SELECTOR */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-pink-500/20 border border-indigo-500/30 shadow-md">
              <Sparkles className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white font-mono">
                  BSC Analytics Studio
                </h1>
                <Badge className="bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border-indigo-500/40 text-indigo-300 text-[9px] font-mono py-0 px-1.5">
                  PRO LEVEL
                </Badge>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Pro Draft Metrics, Map Pool Tier Matrices & Synergy Charts
              </p>
            </div>
          </div>

          {/* FILTER SOURCE TOGGLE */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="bg-black/60 p-1 rounded-xl border border-white/10 flex items-center shadow-lg">
              <button
                onClick={() => setSource("all")}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  source === "all"
                    ? "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-md"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                All Data
              </button>
              <button
                onClick={() => setSource("matcherino")}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  source === "matcherino"
                    ? "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-md"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Matcherino Only
              </button>
              <button
                onClick={() => setSource("scrims")}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  source === "scrims"
                    ? "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-md"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Scrims Only (EMEA)
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="border-white/10 bg-black/60 text-slate-300 hover:text-white hover:bg-white/5 rounded-xl text-xs h-8"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" />
              Refresh Data
            </Button>
          </div>
        </div>

        {/* MAIN VIEW MODE TABS */}
        <div className="flex items-center justify-center border-b border-white/10">
          <div className="flex gap-8">
            <button
              onClick={() => setActiveTab("brawler")}
              className={`pb-4 px-3 text-sm font-black tracking-wide flex items-center gap-2 transition-all relative ${
                activeTab === "brawler"
                  ? "text-indigo-400 border-b-2 border-indigo-500"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Swords className="w-4.5 h-4.5" />
              Brawler Insights & Meta
            </button>
            <button
              onClick={() => setActiveTab("map")}
              className={`pb-4 px-3 text-sm font-black tracking-wide flex items-center gap-2 transition-all relative ${
                activeTab === "map"
                  ? "text-purple-400 border-b-2 border-purple-500"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <MapPin className="w-4.5 h-4.5" />
              Map Pool & Matrices
            </button>
          </div>
        </div>

        {loadingOverview ? (
          <div className="py-24 flex flex-col items-center justify-center gap-4">
            <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin shadow-lg shadow-indigo-500/20" />
            <p className="text-sm font-semibold text-slate-400 animate-pulse font-mono">
              Computing analytical insights from draft database...
            </p>
          </div>
        ) : activeTab === "brawler" ? (
          /* ─── TAB 1: BRAWLER INSIGHTS & META ──────────────────────── */
          <div className="space-y-8">
            {/* BRAWLER SELECTION CAROUSEL / GRID */}
            <div className="bg-gradient-to-b from-white/[0.04] to-transparent border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-black uppercase tracking-wider text-indigo-400 font-mono">
                    Select Brawler:
                  </span>
                  <div className="relative flex-1 sm:w-72">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <Input
                      placeholder="Filter Brawlers..."
                      value={brawlerSearch}
                      onChange={(e) => setBrawlerSearch(e.target.value)}
                      className="pl-9 bg-black/60 border-white/10 text-xs h-9 text-white focus:border-indigo-500 rounded-xl"
                    />
                  </div>
                </div>
                <div className="text-xs text-slate-400 font-mono">
                  Showing {filteredBrawlers.length} Brawlers
                </div>
              </div>

              {/* HORIZONTAL BRAWLER SELECTOR CHIPS */}
              <div className="flex items-center gap-2.5 overflow-x-auto pb-3 scrollbar-thin scrollbar-thumb-white/10">
                {filteredBrawlers.slice(0, 60).map((b) => {
                  const isSelected = selectedBrawler === b.name;
                  return (
                    <button
                      key={b.name}
                      onClick={() => setSelectedBrawler(b.name)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-2xl border transition-all shrink-0 ${
                        isSelected
                          ? "bg-gradient-to-r from-indigo-600/40 via-purple-600/40 to-pink-600/40 border-indigo-400 text-white shadow-xl shadow-indigo-500/25 scale-105"
                          : "bg-black/40 border-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/5"
                      }`}
                    >
                      <img
                        src={getBrawlerImg(b.name)}
                        alt={b.name}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-xl object-cover bg-black/60 border border-white/10"
                        onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                      />
                      <span className="text-xs font-black font-mono">{displayName(b.name)}</span>
                      <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-lg border ${wrBadgeBg(b.winRate)}`}>
                        {b.winRate}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* BRAWLER OVERVIEW HERO CARDS */}
            {currentBrawlerData && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* LEFT HERO METRICS */}
                  <div className="bg-gradient-to-b from-indigo-950/50 via-purple-950/30 to-black/60 border border-indigo-500/40 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between shadow-2xl">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />

                    <div className="flex items-center gap-4 mb-6 z-10">
                      <div className="relative">
                        <img
                          src={getBrawlerImg(currentBrawlerData.name)}
                          alt={currentBrawlerData.name}
                          referrerPolicy="no-referrer"
                          className="w-22 h-22 rounded-2xl object-cover bg-black/80 border-2 border-indigo-400 shadow-2xl"
                        />
                        <Badge className="absolute -bottom-2 -right-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-[10px] font-mono px-2 py-0.5 shadow-lg">
                          Rank #{brawlerList.findIndex((b) => b.name === currentBrawlerData.name) + 1}
                        </Badge>
                      </div>
                      <div className="space-y-1">
                        <h2 className="text-2xl font-black tracking-tight text-white font-mono">
                          {displayName(currentBrawlerData.name)}
                        </h2>
                        <div className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md border inline-block ${brawlerQuadrant.badge} ${brawlerQuadrant.color}`}>
                          {brawlerQuadrant.label}
                        </div>
                        <p className="text-xs text-indigo-300 font-mono flex items-center gap-1.5 pt-1">
                          <Flame className="w-3.5 h-3.5 text-amber-400" />
                          Pick Presence: {currentBrawlerData.presence}%
                        </p>
                      </div>
                    </div>

                    {/* 3D METRIC TILES */}
                    <div className="grid grid-cols-2 gap-3 mb-2 z-10">
                      <div className="bg-black/50 border border-white/10 rounded-2xl p-3.5 shadow-inner">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1 font-mono">
                          Overall Win Rate
                        </span>
                        <div className={`text-2xl font-black font-mono ${wrColor(currentBrawlerData.winRate)}`}>
                          {currentBrawlerData.winRate}%
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                          {currentBrawlerData.wins}W / {currentBrawlerData.losses}L
                        </span>
                      </div>

                      <div className="bg-black/50 border border-white/10 rounded-2xl p-3.5 shadow-inner">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1 font-mono">
                          Draft Picks
                        </span>
                        <div className="text-2xl font-black font-mono text-indigo-400">
                          {currentBrawlerData.picks}
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                          Total Picks
                        </span>
                      </div>

                      <div className="bg-black/50 border border-white/10 rounded-2xl p-3.5 shadow-inner">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1 font-mono">
                          Draft Bans
                        </span>
                        <div className="text-2xl font-black font-mono text-purple-400">
                          {currentBrawlerData.bans}
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                          Target Bans
                        </span>
                      </div>

                      <div className="bg-black/50 border border-white/10 rounded-2xl p-3.5 shadow-inner">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1 font-mono">
                          Meta Score
                        </span>
                        <div className="text-2xl font-black font-mono text-purple-400">
                          {currentBrawlerData.metaScore ?? currentBrawlerData.winRate}
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                          80% Pick / 20% WR
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* HARDEST COUNTERS MATRIX */}
                  <div className="bg-black/50 border border-white/10 rounded-3xl p-6 flex flex-col justify-between shadow-xl">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Shield className="w-5 h-5 text-rose-400" />
                          <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">
                            Hardest Counters Matrix
                          </h3>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                          Matchup Matrix
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {currentBrawlerData.counters.slice(0, 5).map((c, i) => (
                          <div
                            key={c.brawler}
                            className="flex items-center justify-between bg-white/[0.03] border border-white/5 rounded-2xl p-3 hover:bg-white/[0.06] transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-xs font-mono text-slate-500 w-4">#{i + 1}</span>
                              <img
                                src={getBrawlerImg(c.brawler)}
                                alt={c.brawler}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-xl bg-black/60 object-cover border border-white/10"
                                onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                              />
                              <div>
                                <span className="text-xs font-bold text-slate-200 block">
                                  {displayName(c.brawler)}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {c.games} games played
                                </span>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className={`text-xs font-black font-mono ${wrColor(c.winRate)}`}>
                                {c.winRate}% WR
                              </div>
                              <span className="text-[9px] text-slate-500 font-mono block">
                                Score: {Math.round(c.score)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* PRO TEAMS BREAKDOWN MATRIX */}
                  <div className="bg-black/50 border border-white/10 rounded-3xl p-6 flex flex-col justify-between shadow-xl">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Trophy className="w-5 h-5 text-amber-400" />
                          <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">
                            Pro Teams Draft Matrix
                          </h3>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Picks & Win Rate
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {(currentBrawlerData.proTeams ?? []).slice(0, 5).map((pt) => (
                          <div
                            key={pt.team}
                            className="flex items-center justify-between bg-white/[0.03] border border-white/5 rounded-2xl p-3 hover:bg-white/[0.06] transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center font-bold text-xs text-indigo-400 font-mono">
                                {pt.team.substring(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <span className="text-xs font-bold text-slate-200 block truncate max-w-[130px]">
                                  {pt.team}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {pt.picks} picks
                                </span>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className={`text-xs font-black font-mono ${wrColor(pt.winRate)}`}>
                                {pt.winRate}%
                              </div>
                              <span className="text-[9px] text-slate-500 font-mono">
                                {pt.wins} wins
                              </span>
                            </div>
                          </div>
                        ))}
                        {(!currentBrawlerData.proTeams || currentBrawlerData.proTeams.length === 0) && (
                          <div className="text-xs text-slate-500 text-center py-6 font-mono">
                            No pro team picks logged yet
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ─── GLOBAL META SCATTER PLOT DIAGRAM ─── */}
                <div className="bg-black/50 border border-white/10 rounded-3xl p-6 shadow-xl space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2 font-mono">
                        <Crosshair className="w-5 h-5 text-indigo-400" />
                        Global Meta Positioning Matrix (Presence % vs Win Rate %)
                      </h3>
                      <p className="text-xs text-slate-400 font-mono mt-0.5">
                        Interactive Brawler Scatter Plot — Click any dot to select that brawler
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                        👑 Meta Leaders
                      </span>
                      <span className="px-2 py-0.5 rounded border border-amber-500/30 bg-amber-500/10 text-amber-300">
                        🎯 Sleeper Picks
                      </span>
                      <span className="px-2 py-0.5 rounded border border-rose-500/30 bg-rose-500/10 text-rose-300">
                        ⚠️ Overused Traps
                      </span>
                    </div>
                  </div>

                  <div className="h-80 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                        <XAxis
                          type="number"
                          dataKey="presence"
                          name="Presence"
                          unit="%"
                          domain={[0, 'auto']}
                          tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "monospace" }}
                          label={{ value: "Pick Presence (%)", position: "insideBottom", offset: -10, fill: "#64748b", fontSize: 11, fontFamily: "monospace" }}
                        />
                        <YAxis
                          type="number"
                          dataKey="winRate"
                          name="Win Rate"
                          unit="%"
                          domain={[20, 80]}
                          tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "monospace" }}
                          label={{ value: "Win Rate (%)", angle: -90, position: "insideLeft", fill: "#64748b", fontSize: 11, fontFamily: "monospace" }}
                        />
                        <ZAxis type="number" dataKey="picks" range={[60, 400]} name="Picks" />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const d = payload[0].payload;
                            return (
                              <div className="bg-black/95 border border-indigo-500/50 p-3 rounded-2xl text-xs font-mono shadow-2xl flex items-center gap-3">
                                <img
                                  src={getBrawlerImg(d.name)}
                                  alt={d.name}
                                  referrerPolicy="no-referrer"
                                  className="w-10 h-10 rounded-xl object-cover bg-black border border-white/20"
                                />
                                <div>
                                  <p className="text-white font-bold">{displayName(d.name)}</p>
                                  <p className="text-emerald-400">Win Rate: {d.winRate}%</p>
                                  <p className="text-indigo-300">Presence: {d.presence}% ({d.picks} picks)</p>
                                </div>
                              </div>
                            );
                          }}
                        />
                        <ReferenceLine y={50} stroke="#ffffff20" strokeDasharray="3 3" />
                        <ReferenceLine x={12} stroke="#ffffff20" strokeDasharray="3 3" />
                        <Scatter
                          data={globalScatterData}
                          onClick={(data) => {
                            if (data && data.name) setSelectedBrawler(data.name);
                          }}
                          className="cursor-pointer"
                        >
                          {globalScatterData.map((entry, index) => {
                            const isSelected = selectedBrawler === entry.name;
                            let fill = "#6366f1";
                            if (entry.winRate >= 55 && entry.presence >= 10) fill = "#10b981";
                            else if (entry.winRate >= 55 && entry.presence < 10) fill = "#f59e0b";
                            else if (entry.winRate < 50 && entry.presence >= 10) fill = "#f43f5e";
                            if (isSelected) fill = "#ec4899";
                            return (
                              <Cell
                                key={`scatter-${index}`}
                                fill={fill}
                                stroke={isSelected ? "#ffffff" : "#000000"}
                                strokeWidth={isSelected ? 3 : 1}
                              />
                            );
                          })}
                        </Scatter>
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* VISUAL DIAGRAMS SECTION (BSC MODES & RADAR CHART) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* GAME MODE PERFORMANCE BAR CHART */}
                  <div className="bg-black/50 border border-white/10 rounded-3xl p-6 shadow-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2 font-mono">
                        <Zap className="w-4 h-4 text-amber-400" />
                        BSC Game Mode Performance Breakdown
                      </h3>
                      <span className="text-[10px] text-slate-400 font-mono">Win Rate % per Mode</span>
                    </div>

                    <div className="h-60">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={currentBrawlerData.byMode.filter((d) => MODE_LABELS[d.mode])}>
                          <XAxis
                            dataKey="mode"
                            tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "monospace" }}
                            tickFormatter={(m) => MODE_LABELS[m] ?? m}
                          />
                          <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "monospace" }} />
                          <Tooltip
                            content={({ active, payload }) => {
                              if (!active || !payload?.length) return null;
                              const d = payload[0].payload;
                              return (
                                <div className="bg-black/90 border border-white/20 p-3 rounded-xl text-xs font-mono shadow-xl">
                                  <p className="text-indigo-400 font-bold">{MODE_LABELS[d.mode] ?? d.mode}</p>
                                  <p className="text-white">Win Rate: {d.winRate}%</p>
                                  <p className="text-slate-400">Games: {d.games}</p>
                                </div>
                              );
                            }}
                          />
                          <Bar dataKey="winRate" radius={[8, 8, 0, 0]}>
                            {currentBrawlerData.byMode.filter((d) => MODE_LABELS[d.mode]).map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={MODE_COLORS[entry.mode] ?? "#6366f1"}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* MINI MODE METRICS PROGRESS BARS */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-white/5">
                      {currentBrawlerData.byMode.filter((d) => MODE_LABELS[d.mode]).map((m) => (
                        <div key={m.mode} className="bg-white/[0.03] p-2 rounded-xl border border-white/5 font-mono text-[10px]">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-slate-400 font-bold">{MODE_LABELS[m.mode]}</span>
                            <span className={wrColor(m.winRate)}>{m.winRate}%</span>
                          </div>
                          <div className="w-full bg-black/60 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${m.winRate}%`, backgroundColor: MODE_COLORS[m.mode] ?? "#6366f1" }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* RADAR CHART FOR MODE VERSATILITY */}
                  <div className="bg-black/50 border border-white/10 rounded-3xl p-6 shadow-xl flex flex-col justify-between space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2 font-mono">
                        <Compass className="w-4 h-4 text-purple-400" />
                        BSC Mode Versatility Radar
                      </h3>
                      <span className="text-[10px] text-purple-300 font-mono">Adaptability Index</span>
                    </div>

                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart data={brawlerRadarData}>
                          <PolarGrid stroke="#ffffff15" />
                          <PolarAngleAxis dataKey="modeName" tick={{ fill: "#a7f3d0", fontSize: 10, fontFamily: "monospace" }} />
                          <PolarRadiusAxis domain={[0, 100]} axisLine={false} tick={false} />
                          <Radar
                            name={currentBrawlerData.name}
                            dataKey="winRate"
                            stroke="#8b5cf6"
                            fill="#8b5cf6"
                            fillOpacity={0.4}
                          />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* 80% PICK RATE / 20% WIN RATE META SCORE WEIGHTING */}
                    {currentBrawlerData.metaScore !== undefined && (
                      <div className="pt-3 border-t border-white/10 space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <Scale className="w-3.5 h-3.5 text-purple-400" />
                            80/20 Meta Weighting:
                          </span>
                          <span className="font-bold text-white">
                            80% Pick/Presence Rate + 20% Win Rate
                          </span>
                        </div>
                        <div className="w-full bg-black/80 h-2 rounded-full overflow-hidden flex">
                          <div
                            className="bg-purple-500 h-full"
                            style={{ width: `${Math.min(100, (currentBrawlerData.presence ?? 0) * 0.80)}%` }}
                            title={`Pick/Presence (80% Weight): ${currentBrawlerData.presence}%`}
                          />
                          <div
                            className="bg-emerald-500 h-full"
                            style={{ width: `${(currentBrawlerData.winRate ?? 0) * 0.20}%` }}
                            title={`Win Rate (20% Weight): ${currentBrawlerData.winRate}%`}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ─── TAB 2: MAP POOL & MATRICES ──────────────────────── */
          <div className="space-y-8">
            {/* MAP SELECTOR BY GAME MODE WITH COLLAPSIBLE GRID */}
            <div className="bg-gradient-to-b from-white/[0.04] to-transparent border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2 font-mono">
                    <MapPin className="w-5 h-5 text-purple-400" />
                    Official BSC Map Pool ({BSC_MAP_DETAILS.length} Maps)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {isMapGridExpanded 
                      ? "Wähle eine Map aus um die Detail-Analyse unten zu laden:"
                      : `Aktuell ausgewählte Map: ${selectedMapObj.name} (${selectedMapObj.mode})`}
                  </p>
                </div>

                <button
                  onClick={() => setIsMapGridExpanded(!isMapGridExpanded)}
                  className="px-4 py-2 bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 rounded-xl font-mono text-xs font-bold transition-all flex items-center gap-2 shadow-lg shrink-0"
                >
                  {isMapGridExpanded ? (
                    <>
                      <ChevronUp className="w-4 h-4 text-purple-400" />
                      Auswahl einklappen ▴
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4 text-purple-400" />
                      Map wechseln ({selectedMap}) ▾
                    </>
                  )}
                </button>
              </div>

              {/* COMPACT VIEW WHEN COLLAPSED */}
              {!isMapGridExpanded && (
                <div 
                  onClick={() => setIsMapGridExpanded(true)}
                  className="group relative rounded-2xl border border-purple-500/40 bg-purple-950/30 hover:bg-purple-950/50 p-4 transition-all duration-300 cursor-pointer flex items-center justify-between gap-4 shadow-inner"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="h-16 w-20 bg-black/80 rounded-xl border border-purple-400/30 overflow-hidden flex items-center justify-center p-1 shrink-0">
                      <img
                        src={selectedMapObj.imageUrl}
                        alt={selectedMapObj.name}
                        referrerPolicy="no-referrer"
                        className="max-h-full max-w-full object-contain group-hover:scale-110 transition-transform duration-300"
                        onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-purple-300">{selectedMapObj.emoji} {selectedMapObj.mode}</span>
                        <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded font-mono border border-purple-500/30 font-bold">Aktiv</span>
                      </div>
                      <h4 className="text-xl font-black font-mono text-white truncate mt-0.5">{selectedMapObj.name}</h4>
                    </div>
                  </div>

                  <span className="text-xs font-mono text-purple-300 group-hover:text-white flex items-center gap-1 font-bold shrink-0">
                    Andere Map wählen <ChevronDown className="w-4 h-4" />
                  </span>
                </div>
              )}

              {/* FULL MAP CARDS GRID (WHEN EXPANDED) */}
              {isMapGridExpanded && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 pt-2">
                  {BSC_MAP_DETAILS.map((mapObj) => {
                    const isSelected = selectedMap === mapObj.name;
                    return (
                      <button
                        key={mapObj.name}
                        onClick={() => {
                          setSelectedMap(mapObj.name);
                          setIsMapGridExpanded(false);
                        }}
                        className={`group relative rounded-2xl border overflow-hidden flex flex-col text-left transition-all duration-300 ${
                          isSelected
                            ? "border-purple-500 bg-purple-950/40 shadow-2xl shadow-purple-500/30 scale-[1.03] ring-2 ring-purple-500/50"
                            : "border-white/10 bg-black/40 hover:border-white/30 hover:bg-white/[0.04]"
                        }`}
                      >
                        {/* FULL MAP PREVIEW IMAGE */}
                        <div className="h-28 w-full bg-black/80 relative overflow-hidden flex items-center justify-center p-1">
                          <img
                            src={mapObj.imageUrl}
                            alt={mapObj.name}
                            referrerPolicy="no-referrer"
                            className="max-h-full max-w-full object-contain group-hover:scale-110 transition-transform duration-300"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = "none";
                            }}
                          />
                          <div className="absolute top-1.5 left-1.5 bg-black/70 backdrop-blur-md px-1.5 py-0.5 rounded-md border border-white/10 text-[10px] font-mono text-slate-200">
                            {mapObj.emoji}
                          </div>
                        </div>

                        <div className="p-2.5 bg-black/70 border-t border-white/5 space-y-0.5">
                          <div className="text-xs font-black text-white truncate font-mono">
                            {mapObj.name}
                          </div>
                          <div className="text-[10px] text-purple-300 font-mono">
                            {mapObj.mode}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* SELECTED MAP HERO EXPANDED BANNER WITH HIGH-RES MAP PREVIEW */}
            <div className="relative rounded-3xl border border-purple-500/40 overflow-hidden bg-gradient-to-r from-purple-950/60 via-black to-indigo-950/60 p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl">
              <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

              {/* LEFT: FULL MAP IMAGE & METRICS */}
              <div className="flex flex-col sm:flex-row items-center gap-6 z-10">
                <div className="w-36 h-48 rounded-2xl bg-black/80 border-2 border-purple-400/50 overflow-hidden flex items-center justify-center p-2 shadow-2xl shrink-0">
                  <img
                    src={selectedMapObj.imageUrl}
                    alt={selectedMapObj.name}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>

                <div className="space-y-2 text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start gap-2">
                    <Badge className="bg-purple-600/30 border-purple-400/50 text-purple-300 text-xs font-mono">
                      {selectedMapObj.emoji} {selectedMapObj.mode}
                    </Badge>
                    <span className="text-xs text-slate-400 font-mono">
                      {mapData.totalSets} draft sets analyzed
                    </span>
                  </div>
                  <h2 className="text-3xl font-black text-white font-mono tracking-tight">
                    {selectedMapObj.name}
                  </h2>
                  <p className="text-xs text-slate-300 max-w-md font-mono">
                    {selectedMapObj.description}
                  </p>
                </div>
              </div>

              {/* RIGHT: BRAWLER COMBINATION SELECTOR ON THIS MAP */}
              <div className="bg-black/80 border border-purple-500/40 rounded-2xl p-5 z-10 w-full md:w-80 space-y-3 shadow-xl">
                <label className="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-2 font-mono">
                  <Filter className="w-3.5 h-3.5 text-purple-400" />
                  Filter Brawler Combo:
                </label>
                <select
                  value={mapBrawlerFilter}
                  onChange={(e) => setMapBrawlerFilter(e.target.value)}
                  className="w-full bg-black border border-purple-500/50 rounded-xl p-2.5 text-xs font-mono text-white focus:outline-none focus:border-purple-400"
                >
                  <option value="ALL">✨ Alle Brawler (Gesamte Map-Analyse)</option>
                  {brawlerList.map((b) => (
                    <option key={b.name} value={b.name}>
                      {displayName(b.name)} ({b.winRate}% overall)
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-400 block font-mono">
                  {mapBrawlerFilter === "ALL"
                    ? "Standalone map analysis: Scatter matrix, role stats, duos & tier list"
                    : `Deep-dive analysis for ${displayName(mapBrawlerFilter)} on ${selectedMap}`}
                </span>
              </div>
            </div>

            {/* ─── UNCOUPLED STANDALONE MAP DASHBOARD (WHEN mapBrawlerFilter === "ALL") ─── */}
            {mapBrawlerFilter === "ALL" && (
              <div className="space-y-8">
                {/* 1. MAP KPI SUMMARY CARDS */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-black/50 border border-white/10 rounded-2xl p-4 shadow-xl">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block font-mono">
                      Total Analyzed Matches
                    </span>
                    <div className="text-2xl font-black text-purple-400 font-mono mt-1">
                      {mapData.totalSets} Sets
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">Competitive Drafts</span>
                  </div>

                  <div className="bg-black/50 border border-white/10 rounded-2xl p-4 shadow-xl">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block font-mono">
                      S-Tier Dominant Brawler
                    </span>
                    <div className="text-lg font-black text-emerald-400 font-mono mt-1 truncate">
                      {mapData.topBrawlers[0] ? displayName(mapData.topBrawlers[0].name) : "N/A"}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {mapData.topBrawlers[0] ? `${mapData.topBrawlers[0].winRate}% Map WR` : ""}
                    </span>
                  </div>

                  <div className="bg-black/50 border border-white/10 rounded-2xl p-4 shadow-xl">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block font-mono">
                      Top Synergy Duo
                    </span>
                    <div className="text-xs font-black text-amber-300 font-mono mt-1 truncate">
                      {mapData.duoList[0] ? `${displayName(mapData.duoList[0].b1)} + ${displayName(mapData.duoList[0].b2)}` : "N/A"}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {mapData.duoList[0] ? `${mapData.duoList[0].winRate}% Duo WR` : ""}
                    </span>
                  </div>

                  <div className="bg-black/50 border border-white/10 rounded-2xl p-4 shadow-xl">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block font-mono">
                      Top Dominant Class
                    </span>
                    <div className="text-lg font-black text-indigo-400 font-mono mt-1 truncate">
                      {mapData.roleList[0] ? mapData.roleList[0].role : "N/A"}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {mapData.roleList[0] ? `${mapData.roleList[0].winRate}% Class WR` : ""}
                    </span>
                  </div>
                </div>

                {/* 2. MAP META SCATTER PLOT & ROLE BREAKDOWN DIAGRAMS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* MAP SCATTER PLOT (PICK RATE VS WIN RATE ON THIS MAP) */}
                  <div className="bg-black/50 border border-white/10 rounded-3xl p-6 shadow-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2 font-mono">
                        <Crosshair className="w-4 h-4 text-purple-400" />
                        {selectedMap} Meta Positioning Matrix
                      </h3>
                      <span className="text-[10px] text-slate-400 font-mono">Picks vs WR</span>
                    </div>

                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 15, right: 15, bottom: 15, left: -10 }}>
                          <XAxis
                            type="number"
                            dataKey="picks"
                            name="Picks"
                            tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "monospace" }}
                            label={{ value: "Picks on Map", position: "insideBottom", offset: -5, fill: "#64748b", fontSize: 10, fontFamily: "monospace" }}
                          />
                          <YAxis
                            type="number"
                            dataKey="winRate"
                            name="Win Rate"
                            unit="%"
                            domain={[20, 80]}
                            tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "monospace" }}
                          />
                          <Tooltip
                            content={({ active, payload }) => {
                              if (!active || !payload?.length) return null;
                              const d = payload[0].payload;
                              return (
                                <div className="bg-black/95 border border-purple-500/50 p-2.5 rounded-xl text-xs font-mono shadow-xl flex items-center gap-2.5">
                                  <img
                                    src={getBrawlerImg(d.name)}
                                    alt={d.name}
                                    referrerPolicy="no-referrer"
                                    className="w-8 h-8 rounded-lg object-cover bg-black"
                                  />
                                  <div>
                                    <p className="text-white font-bold">{d.displayName}</p>
                                    <p className="text-emerald-400">Map WR: {d.winRate}%</p>
                                    <p className="text-purple-300">Picks: {d.picks}</p>
                                  </div>
                                </div>
                              );
                            }}
                          />
                          <ReferenceLine y={50} stroke="#ffffff20" strokeDasharray="3 3" />
                          <Scatter
                            data={mapData.mapScatterData}
                            onClick={(data) => {
                              if (data && data.name) setMapBrawlerFilter(data.name);
                            }}
                            className="cursor-pointer"
                          >
                            {mapData.mapScatterData.map((entry, index) => (
                              <Cell
                                key={`map-scatter-${index}`}
                                fill={entry.winRate >= 60 ? "#10b981" : entry.winRate >= 50 ? "#8b5cf6" : "#f43f5e"}
                              />
                            ))}
                          </Scatter>
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* BRAWLER ROLE / ARCHETYPE BREAKDOWN ON THIS MAP */}
                  <div className="bg-black/50 border border-white/10 rounded-3xl p-6 shadow-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2 font-mono">
                        <BarChart2 className="w-4 h-4 text-indigo-400" />
                        Archetype & Role Performance on {selectedMap}
                      </h3>
                      <span className="text-[10px] text-slate-400 font-mono">Win Rate % per Class</span>
                    </div>

                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={mapData.roleList}>
                          <XAxis
                            dataKey="role"
                            tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "monospace" }}
                          />
                          <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "monospace" }} />
                          <Tooltip
                            content={({ active, payload }) => {
                              if (!active || !payload?.length) return null;
                              const d = payload[0].payload;
                              return (
                                <div className="bg-black/90 border border-white/20 p-3 rounded-xl text-xs font-mono shadow-xl">
                                  <p className="text-indigo-400 font-bold">{d.role}</p>
                                  <p className="text-white">Win Rate: {d.winRate}%</p>
                                  <p className="text-slate-400">Picks: {d.picks}</p>
                                </div>
                              );
                            }}
                          />
                          <Bar dataKey="winRate" radius={[8, 8, 0, 0]}>
                            {mapData.roleList.map((entry, index) => (
                              <Cell
                                key={`role-cell-${index}`}
                                fill={entry.winRate >= 55 ? "#10b981" : entry.winRate >= 48 ? "#6366f1" : "#f59e0b"}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* BRAWLER COMBINATION DEEP-DIVE CARD (WHEN A SPECIFIC BRAWLER IS SELECTED) */}
            {mapBrawlerFilter !== "ALL" && (
              mapData.comboData ? (
                <div className="bg-gradient-to-b from-purple-950/30 to-black/60 border border-purple-500/40 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
                  <div className="flex flex-col sm:flex-row items-center justify-between border-b border-white/10 pb-4 gap-4">
                    <div className="flex items-center gap-4">
                      <img
                        src={getBrawlerImg(mapData.comboData.name)}
                        alt={mapData.comboData.name}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-2xl border-2 border-purple-400 object-cover shadow-xl"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-black text-white font-mono">
                            {displayName(mapData.comboData.name)} on {selectedMap}
                          </h3>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setMapBrawlerFilter("ALL")}
                            className="text-[10px] text-purple-300 hover:text-white h-7 px-2 font-mono"
                          >
                            Reset to All Brawlers
                          </Button>
                        </div>
                        <p className="text-xs text-slate-400 font-mono">
                          Specific synergy & match metrics for this brawler combination
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="bg-black/60 px-5 py-2.5 rounded-2xl border border-white/10 text-center shadow-inner">
                        <span className="text-[10px] font-black text-slate-400 block uppercase font-mono">
                          Map Win Rate
                        </span>
                        <span className={`text-2xl font-black font-mono ${wrColor(mapData.comboData.winRate)}`}>
                          {mapData.comboData.winRate}%
                        </span>
                      </div>

                      <div className="bg-black/60 px-5 py-2.5 rounded-2xl border border-white/10 text-center shadow-inner">
                        <span className="text-[10px] font-black text-slate-400 block uppercase font-mono">
                          Map Picks
                        </span>
                        <span className="text-2xl font-black font-mono text-purple-400">
                          {mapData.comboData.picks}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* BEST TEAMMATES ON THIS MAP */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2 font-mono">
                        <Users className="w-4 h-4 text-purple-400" />
                        Best Teammates with {displayName(mapData.comboData.name)} on {selectedMap}
                      </h4>
                      <div className="space-y-2">
                        {mapData.comboData.teammates.slice(0, 5).map((t) => (
                          <div
                            key={t.brawler}
                            className="flex items-center justify-between bg-black/40 border border-white/5 rounded-2xl p-3 hover:bg-white/[0.04] transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={getBrawlerImg(t.brawler)}
                                alt={t.brawler}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 rounded-xl object-cover bg-black/60 border border-white/10"
                                onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                              />
                              <span className="text-xs font-bold text-slate-200">
                                {displayName(t.brawler)}
                              </span>
                            </div>
                            <span className={`text-xs font-black font-mono ${wrColor(t.winRate)}`}>
                              {t.winRate}% ({t.games}g)
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* HARD COUNTERS ON THIS MAP */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2 font-mono">
                        <Shield className="w-4 h-4 text-rose-400" />
                        Hardest Counters to {displayName(mapData.comboData.name)} on {selectedMap}
                      </h4>
                      <div className="space-y-2">
                        {mapData.comboData.counters.slice(0, 5).map((c) => (
                          <div
                            key={c.brawler}
                            className="flex items-center justify-between bg-black/40 border border-white/5 rounded-2xl p-3 hover:bg-white/[0.04] transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={getBrawlerImg(c.brawler)}
                                alt={c.brawler}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 rounded-xl object-cover bg-black/60 border border-white/10"
                                onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                              />
                              <span className="text-xs font-bold text-slate-200">
                                {displayName(c.brawler)}
                              </span>
                            </div>
                            <span className={`text-xs font-black font-mono ${wrColor(c.winRate)}`}>
                              {c.winRate}% ({c.games}g)
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-black/50 border border-white/10 rounded-3xl p-8 text-center text-slate-400 text-sm font-mono flex items-center justify-between">
                  <span>No draft records found for {displayName(mapBrawlerFilter)} on {selectedMap}.</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setMapBrawlerFilter("ALL")}
                    className="border-purple-500/40 text-purple-300 hover:bg-purple-950/40"
                  >
                    View All Brawlers
                  </Button>
                </div>
              )
            )}

            {/* MAP TIER LIST MATRIX (S / A / B / C / D TIERS) */}
            <div className="bg-black/50 border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2 font-mono">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    {selectedMap} Brawler Tier List
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                    Aktuelle Meta-Einstufung für {selectedMap} basierend auf kompetitiven Match-Daten.
                  </p>
                </div>

                <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/40 font-mono text-xs">
                  {mapData.topBrawlers.length} Brawlers Ranked
                </Badge>
              </div>

              {/* TIER ROWS */}
              <div className="space-y-3 font-mono">
                {/* S TIER */}
                <div className="flex flex-col sm:flex-row items-stretch border border-amber-500/30 rounded-xl bg-amber-950/20 overflow-hidden shadow-md">
                  <div className="w-full sm:w-28 bg-gradient-to-r from-amber-600 to-amber-500 p-2.5 flex flex-col items-center justify-center text-slate-950 font-black shrink-0">
                    <span className="text-xl">S TIER</span>
                    <span className="text-[8px] uppercase font-bold tracking-widest text-slate-900">TOP META</span>
                  </div>
                  <div className="p-2.5 flex flex-wrap items-center gap-2 flex-1">
                    {mapData.tierList.S.length > 0 ? (
                      mapData.tierList.S.map((b) => (
                        <button
                          key={b.name}
                          onClick={() => setMapBrawlerFilter(b.name)}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 border border-amber-500/40 hover:border-amber-400 transition-all hover:scale-105"
                        >
                          <img
                            src={getBrawlerImg(b.name)}
                            alt={b.name}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded-md object-cover bg-black"
                            onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                          />
                          <span className="text-xs font-bold text-white">{displayName(b.name)}</span>
                          <span className="text-[9px] font-black text-amber-400 bg-amber-500/10 px-1 py-0.5 rounded border border-amber-500/20">
                            {b.picks}P / {b.winRate}%
                          </span>
                        </button>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500 font-mono">Keine S-Tier Brawler</span>
                    )}
                  </div>
                </div>

                {/* A TIER */}
                <div className="flex flex-col sm:flex-row items-stretch border border-purple-500/30 rounded-xl bg-purple-950/20 overflow-hidden shadow-md">
                  <div className="w-full sm:w-28 bg-gradient-to-r from-purple-600 to-indigo-600 p-2.5 flex flex-col items-center justify-center text-white font-black shrink-0">
                    <span className="text-xl">A TIER</span>
                    <span className="text-[8px] uppercase font-bold tracking-widest text-purple-200">STRONG</span>
                  </div>
                  <div className="p-2.5 flex flex-wrap items-center gap-2 flex-1">
                    {mapData.tierList.A.length > 0 ? (
                      mapData.tierList.A.map((b) => (
                        <button
                          key={b.name}
                          onClick={() => setMapBrawlerFilter(b.name)}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 border border-purple-500/40 hover:border-purple-400 transition-all hover:scale-105"
                        >
                          <img
                            src={getBrawlerImg(b.name)}
                            alt={b.name}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded-md object-cover bg-black"
                            onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                          />
                          <span className="text-xs font-bold text-white">{displayName(b.name)}</span>
                          <span className="text-[9px] font-black text-purple-300 bg-purple-500/10 px-1 py-0.5 rounded border border-purple-500/20">
                            {b.picks}P / {b.winRate}%
                          </span>
                        </button>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500 font-mono">Keine A-Tier Brawler</span>
                    )}
                  </div>
                </div>

                {/* B TIER */}
                <div className="flex flex-col sm:flex-row items-stretch border border-blue-500/30 rounded-xl bg-blue-950/20 overflow-hidden shadow-md">
                  <div className="w-full sm:w-28 bg-gradient-to-r from-blue-600 to-cyan-600 p-2.5 flex flex-col items-center justify-center text-white font-black shrink-0">
                    <span className="text-xl">B TIER</span>
                    <span className="text-[8px] uppercase font-bold tracking-widest text-cyan-200">SITUATIONAL</span>
                  </div>
                  <div className="p-2.5 flex flex-wrap items-center gap-2 flex-1">
                    {mapData.tierList.B.length > 0 ? (
                      mapData.tierList.B.map((b) => (
                        <button
                          key={b.name}
                          onClick={() => setMapBrawlerFilter(b.name)}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 border border-blue-500/40 hover:border-blue-400 transition-all hover:scale-105"
                        >
                          <img
                            src={getBrawlerImg(b.name)}
                            alt={b.name}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded-md object-cover bg-black"
                            onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                          />
                          <span className="text-xs font-bold text-white">{displayName(b.name)}</span>
                          <span className="text-[9px] font-black text-blue-300 bg-blue-500/10 px-1 py-0.5 rounded border border-blue-500/20">
                            {b.picks}P / {b.winRate}%
                          </span>
                        </button>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500 font-mono">Keine B-Tier Brawler</span>
                    )}
                  </div>
                </div>

                {/* C & D TIERS COMBINED */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div className="border border-amber-500/20 rounded-xl bg-black/40 p-3 space-y-1.5">
                    <span className="text-[11px] font-bold text-amber-400 block font-mono">C TIER (Moderate Stats)</span>
                    <div className="flex flex-wrap gap-1.5">
                      {mapData.tierList.C.map((b) => (
                        <button
                          key={b.name}
                          onClick={() => setMapBrawlerFilter(b.name)}
                          className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/60 border border-white/5 text-slate-300 hover:text-white text-xs"
                        >
                          <span>{displayName(b.name)}</span>
                          <span className="text-[9px] text-amber-400">{b.picks}P ({b.winRate}%)</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border border-rose-500/20 rounded-xl bg-black/40 p-3 space-y-1.5">
                    <span className="text-[11px] font-bold text-rose-400 block font-mono">D TIER / OFF-META (&lt; 42% WR)</span>
                    <div className="flex flex-wrap gap-1.5">
                      {mapData.tierList.D.map((b) => (
                        <button
                          key={b.name}
                          onClick={() => setMapBrawlerFilter(b.name)}
                          className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/60 border border-white/5 text-slate-400 hover:text-white text-xs"
                        >
                          <span>{displayName(b.name)}</span>
                          <span className="text-[9px] text-rose-400">{b.winRate}%</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* CHARTS & DUO SYNERGIES SECTION */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* MAP TOP BRAWLERS PERFORMANCE CHART */}
              <div className="bg-black/50 border border-white/10 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5 font-mono">
                    <BarChart2 className="w-3.5 h-3.5 text-purple-400" />
                    Top Picked Brawlers on {selectedMap}
                  </h3>
                  <span className="text-[10px] text-slate-400 font-mono">Picks & Win Rate</span>
                </div>

                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={mapData.topBrawlers.slice(0, 8)} margin={{ top: 5, right: 10, left: -25, bottom: 20 }}>
                      <XAxis
                        dataKey="name"
                        tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "monospace" }}
                        tickFormatter={(n) => displayName(n)}
                        interval={0}
                        angle={-20}
                        textAnchor="end"
                      />
                      <YAxis tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "monospace" }} />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0].payload;
                          return (
                            <div className="bg-black/90 border border-white/20 p-2.5 rounded-xl text-xs font-mono shadow-xl">
                              <p className="text-purple-400 font-bold">{displayName(d.name)}</p>
                              <p className="text-white">Draft Picks: {d.picks}</p>
                              <p className="text-emerald-400">Win Rate: {d.winRate}%</p>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="picks" radius={[6, 6, 0, 0]}>
                        {mapData.topBrawlers.slice(0, 8).map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.winRate >= 55 ? "#10b981" : entry.winRate >= 50 ? "#8b5cf6" : "#f59e0b"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* TOP DUO SYNERGIES MATRIX ON THIS MAP */}
              <div className="bg-black/50 border border-white/10 rounded-3xl p-6 shadow-xl space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2 font-mono">
                      <Users className="w-4 h-4 text-pink-400" />
                      Top 2-Brawler Synergy Comps on {selectedMap}
                    </h3>
                    <span className="text-[10px] text-pink-300 font-mono">Duo Pair WR</span>
                  </div>

                  <div className="space-y-2.5">
                    {mapData.duoList.slice(0, 5).map((d, idx) => (
                      <div
                        key={`${d.b1}-${d.b2}`}
                        className="flex items-center justify-between bg-white/[0.03] border border-white/5 rounded-2xl p-3 hover:bg-white/[0.06] transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono text-slate-500 w-4">#{idx + 1}</span>
                          <div className="flex items-center -space-x-2">
                            <img
                              src={getBrawlerImg(d.b1)}
                              alt={d.b1}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-xl bg-black/80 object-cover border border-white/20"
                              onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                            />
                            <img
                              src={getBrawlerImg(d.b2)}
                              alt={d.b2}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-xl bg-black/80 object-cover border border-white/20"
                              onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                            />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-200 block">
                              {displayName(d.b1)} + {displayName(d.b2)}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {d.games} joint sets played
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className={`text-sm font-black font-mono ${wrColor(d.winRate)}`}>
                            {d.winRate}%
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono block">
                            Duo Win Rate
                          </span>
                        </div>
                      </div>
                    ))}
                    {mapData.duoList.length === 0 && (
                      <div className="text-xs text-slate-500 text-center py-8 font-mono">
                        No 2-brawler duo pairs with multiple games recorded yet on this map.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* TOP BRAWLERS LEADERBOARD TABLE ON THIS MAP */}
            <div className="bg-black/50 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
              <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2 font-mono">
                <Trophy className="w-4 h-4 text-amber-400" />
                Overall Top Brawlers Leaderboard on {selectedMap}
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono text-left">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400">
                      <th className="py-2.5 px-3">Rank</th>
                      <th className="py-2.5 px-3">Brawler</th>
                      <th className="py-2.5 px-3 text-right">Picks</th>
                      <th className="py-2.5 px-3 text-right">Win Rate</th>
                      <th className="py-2.5 px-3 text-right">Presence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mapData.topBrawlers.slice(0, 15).map((b, idx) => (
                      <tr
                        key={b.name}
                        onClick={() => setMapBrawlerFilter(b.name)}
                        className="border-b border-white/5 hover:bg-white/[0.04] cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-3 text-slate-500 font-bold">#{idx + 1}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-200 flex items-center gap-2.5">
                          <img
                            src={getBrawlerImg(b.name)}
                            alt={b.name}
                            referrerPolicy="no-referrer"
                            className="w-7 h-7 rounded-xl object-cover bg-black/60 border border-white/10"
                            onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                          />
                          {displayName(b.name)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-300 font-bold">{b.picks}</td>
                        <td className={`py-2.5 px-3 text-right font-black ${wrColor(b.winRate)}`}>
                          {b.winRate}%
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-400">{b.presence}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
