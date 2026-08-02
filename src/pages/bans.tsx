import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldAlert, Flame, Search, Layers, Zap, MapPin, X,
  BarChart2, Sparkles, RefreshCw, Crosshair, Swords, Target,
  AlertTriangle, ChevronRight, Info, CheckCircle2
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell
} from "recharts";
import { getBrawlerImg, MODE_LABELS, MODE_COLOR, MODE_EMOJI, ALL_BRAWLER_NAMES } from "@/lib/brawl-utils";
import { useLanguage } from "@/lib/i18n";
import { BSC_MAP_DETAILS, MAP_IMAGES } from "@/pages/maps";

type BanBrawlerStat = {
  name: string;
  totalBans: number;
  banRate: number;
  weightedBanRate?: number;
  weightedThreatScore?: number;
  byMode: Record<string, number>;
  byMap: Record<string, number>;
};

type BanDuoStat = {
  pair: string;
  count: number;
};

type MapBanStat = {
  mapName: string;
  totalDrafts: number;
  topBans: { brawler: string; count: number; banRate: number }[];
};

type BanStatsResponse = {
  totalDraftsScanned: number;
  brawlers: BanBrawlerStat[];
  topDuos: BanDuoStat[];
  availableMaps?: MapBanStat[];
};

/** Fail-safe avatar component preventing broken image placeholders */
function BrawlerAvatar({ name, className = "w-8 h-8 rounded-full border border-white/10" }: { name: string; className?: string; key?: React.Key }) {
  const [imgError, setImgError] = useState(false);
  const src = getBrawlerImg(name);

  if (imgError || !src) {
    return (
      <div className={`${className} bg-slate-800 text-slate-200 font-bold font-mono text-[10px] flex items-center justify-center shrink-0`}>
        {name ? name.slice(0, 2).toUpperCase() : "?"}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${className} object-cover shrink-0`}
    />
  );
}

// Brawler Counter Reason Mapping for contextual ban intelligence
const KNOWN_COUNTER_PATTERNS: Record<string, { counters: string[]; reason: string }> = {
  piper: { counters: ["Nani", "Angelo", "Leon", "Gene", "Mico", "Mortis"], reason: "Gefährdet Piper durch höhere Reichweite, Stealth-Ambush oder Pulls." },
  nani: { counters: ["Piper", "Angelo", "Leon", "Tick", "Sprout"], reason: "Verursacht enormen Fernkampf-Burst & drängt Nani zurück." },
  angelo: { counters: ["Nani", "Piper", "Leon", "Gale", "Gene"], reason: "Kontert Angelos Mobilität und hohen Charge-Schaden." },
  frank: { counters: ["Gale", "Colette", "Surge", "Clancy", "Lou", "Shelly"], reason: "Hard Counter! Nutzen Franks riesige HP für Hyper-Damage & Stuns." },
  draco: { counters: ["Colette", "Gale", "Surge", "Lou", "Crow"], reason: "Reduzieren Dracos Heilung und schmelzen seine Ulti-Form." },
  "el primo": { counters: ["Gale", "Colette", "Surge", "Shelly", "Emz"], reason: "Stoppen Nahkampf-Sprünge mit Knockbacks & Stuns." },
  mortis: { counters: ["Gale", "Surge", "Shelly", "Clancy", "Bull"], reason: "Blocken Mortis-Dashes mit Nahkampf-Burst & Stuns." },
  leon: { counters: ["Gene", "Tara", "Gale", "Crow", "Vision"], reason: "Enthüllen Leons Unsichtbarkeit und stoppen Surprise-Kills." },
  tick: { counters: ["Mico", "Mortis", "Edgar", "Gray", "Lily"], reason: "Springen über Wände und schalten Tick im Nahkampf aus." },
  dynamike: { counters: ["Mortis", "Mico", "Edgar", "Gray", "Stu"], reason: "Weichen Dynamikes Bomben aus und finashen ihn rasch." },
};

export default function BansPage() {
  const { lang } = useLanguage();
  const [search, setSearch] = useState("");
  const [selectedMode, setSelectedMode] = useState<string>("all");
  const [selectedMap, setSelectedMap] = useState<string>("all");
  const [myPick, setMyPick] = useState<string>("all");
  const [enemyPick, setEnemyPick] = useState<string>("all");
  const [showAllBrawlers, setShowAllBrawlers] = useState(false);

  const { data, isLoading, refetch, isRefetching } = useQuery<BanStatsResponse>({
    queryKey: ["/api/bans/stats", selectedMode, selectedMap, myPick, enemyPick],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedMode !== "all") params.append("mode", selectedMode);
      if (selectedMap !== "all") params.append("map", selectedMap);
      const url = `/api/bans/stats${params.toString() ? `?${params.toString()}` : ""}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch ban stats");
      return res.json();
    },
    refetchInterval: 30000,
  });

  const brawlers = data?.brawlers || [];
  const topDuos = data?.topDuos || [];
  const availableMaps = data?.availableMaps || [];
  const totalDraftsScanned = data?.totalDraftsScanned || 0;

  // Complete list of all brawlers for selection dropdowns
  const brawlerOptions = useMemo(() => {
    const set = new Set<string>();
    ALL_BRAWLER_NAMES.forEach((b) => set.add(b));
    brawlers.forEach((b) => set.add(b.name));
    return Array.from(set).sort();
  }, [brawlers]);

  // Filter brawlers by search
  const filteredBrawlers = useMemo(() => {
    return brawlers.filter((b) => {
      return b.name.toLowerCase().includes(search.toLowerCase().trim());
    });
  }, [brawlers, search]);

  // ── ADVANCED BAN RECOMMENDATIONS ENGINE ────────────────────────────────
  // Calculates best bans based on user's target pick ("myPick") & enemy pick ("enemyPick")
  // powered by 80/20 (80% Ban Rate + 20% Volume Ratio) weighted threat scoring
  const recommendedBans = useMemo(() => {
    if (myPick === "all" && enemyPick === "all" && selectedMap === "all") {
      // Default top 5 bans overall sorted by 80/20 Weighted Threat Score
      return [...brawlers]
        .sort((a, b) => (b.weightedThreatScore ?? b.banRate) - (a.weightedThreatScore ?? a.banRate))
        .slice(0, 5)
        .map((b) => ({
          name: b.name,
          banRate: b.banRate,
          weightedBanRate: b.weightedBanRate ?? b.banRate,
          totalBans: b.totalBans,
          threatLevel: (b.weightedBanRate ?? b.banRate) >= 20 ? "MUST BAN" : "HIGH PRIORITY",
          reason: "Höchste 80/20 gewichtete Frequenz & Ban-Volumen im Meta.",
        }));
    }

    const myKey = myPick.toLowerCase();
    const enemyKey = enemyPick.toLowerCase();
    const pattern = KNOWN_COUNTER_PATTERNS[myKey];

    const maxBans = Math.max(1, ...brawlers.map((b) => b.totalBans));

    return brawlers
      .filter((b) => b.name.toLowerCase() !== myKey && b.name.toLowerCase() !== enemyKey)
      .map((b) => {
        const bNameLower = b.name.toLowerCase();
        const baseW = b.weightedBanRate ?? b.banRate;
        let threatScore = (b.totalBans / maxBans) * 60 + baseW * 0.4;
        let reason = `Starker 80/20 gewichteter Meta-Ban auf ${selectedMap !== "all" ? selectedMap : "allen Maps"}.`;
        let threatLevel: "CRITICAL BAN" | "HARD COUNTER" | "HIGH THREAT" | "SITUATIONAL" = "HIGH THREAT";

        // Check explicit counter pattern against my pick
        if (pattern && pattern.counters.map((c) => c.toLowerCase()).includes(bNameLower)) {
          threatScore += 45;
          threatLevel = "CRITICAL BAN";
          reason = pattern.reason;
        } else if (enemyKey !== "all" && bNameLower === enemyKey) {
          threatScore += 35;
          threatLevel = "HARD COUNTER";
          reason = `Hauptgefahr durch gegnerischen Pick (${enemyPick}).`;
        } else if (baseW >= 25) {
          threatLevel = "CRITICAL BAN";
          reason = "Übermächtige 80/20 gewichtete Ban-Frequenz (>25%).";
        }

        return {
          name: b.name,
          banRate: b.banRate,
          weightedBanRate: baseW,
          totalBans: b.totalBans,
          score: Math.round(threatScore * 10) / 10,
          threatLevel,
          reason,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [brawlers, myPick, enemyPick, selectedMap]);

  const topBanned = brawlers[0];

  // Helper for map image
  const getMapImg = (mapName: string) => {
    if (MAP_IMAGES[mapName]) return MAP_IMAGES[mapName];
    const found = BSC_MAP_DETAILS.find((m) => m.name.toLowerCase() === mapName.toLowerCase());
    return found ? found.imageUrl : "";
  };

  // Prepare chart data for Recharts Bar Chart (Top Ban Priority)
  const chartBarData = useMemo(() => {
    return brawlers.slice(0, 10).map((b) => ({
      name: b.name,
      banRate: b.banRate,
      totalBans: b.totalBans,
    }));
  }, [brawlers]);

  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      {/* ── Header Banner ──────────────────────────────────────────────── */}
      <div className="bg-gradient-to-b from-red-950/40 via-background/95 to-background border-b border-border/40 py-3 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-[10px] font-mono font-bold mb-1">
              <ShieldAlert className="w-3 h-3 animate-pulse" />
              Esports Ban & Draft Assistant
            </div>
            <h1 className="text-xl sm:text-2xl font-black font-mono tracking-tight flex items-center gap-2">
              {lang === "de" ? "Brawler Ban & Counter Intelligence" : "Brawler Ban & Counter Intelligence"}
            </h1>
            <p className="text-[11px] font-mono text-muted-foreground mt-0.5 max-w-2xl">
              {lang === "de"
                ? "Wähle deinen Brawler-Pick und die Map, um sofort die gefährlichsten Counter-Bans & Pflicht-Bans für dein Match zu berechnen."
                : "Select your intended brawler pick and map to generate tactical counter-bans and threat metrics."}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              disabled={isRefetching}
              className="px-3 py-1 bg-card/60 hover:bg-card border border-border/40 rounded-xl text-xs font-mono text-muted-foreground hover:text-foreground transition-all flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3 h-3 ${isRefetching ? "animate-spin" : ""}`} />
              {lang === "de" ? "Aktualisieren" : "Refresh"}
            </button>
          </div>
        </div>

        {/* ── Top Summary Cards Bar ────────────────────────────────────── */}
        <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-2.5">
          <div className="bg-card/40 border border-border/40 rounded-xl p-2.5 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
              <ShieldAlert className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="text-[8px] font-mono text-muted-foreground uppercase tracking-wider">
                {lang === "de" ? "Analysierte Drafts" : "Scanned Drafts"}
              </div>
              <div className="text-base font-black font-mono text-foreground">
                {totalDraftsScanned.toLocaleString()}
              </div>
            </div>
          </div>

          {topBanned && (
            <div className="bg-card/40 border border-border/40 rounded-xl p-2.5 flex items-center gap-2.5">
              <BrawlerAvatar name={topBanned.name} className="w-7 h-7 rounded-lg border border-red-500/50" />
              <div className="min-w-0">
                <div className="text-[8px] font-mono text-muted-foreground uppercase tracking-wider">
                  {lang === "de" ? "Meist gebannt (#1)" : "Top Banned (#1)"}
                </div>
                <div className="text-xs font-black font-mono text-red-400 truncate">
                  {topBanned.name}
                </div>
                <div className="text-[8px] font-mono text-muted-foreground">
                  {topBanned.totalBans} Bans ({topBanned.banRate}%)
                </div>
              </div>
            </div>
          )}

          <div className="bg-card/40 border border-border/40 rounded-xl p-2.5 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-orange-400 shrink-0">
              <Flame className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="text-[8px] font-mono text-muted-foreground uppercase tracking-wider">
                {lang === "de" ? "Höchste Ban-Rate" : "Peak Ban Rate"}
              </div>
              <div className="text-base font-black font-mono text-orange-400">
                {topBanned ? `${topBanned.banRate}%` : "0%"}
              </div>
            </div>
          </div>

          <div className="bg-card/40 border border-border/40 rounded-xl p-2.5 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
              <Layers className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="text-[8px] font-mono text-muted-foreground uppercase tracking-wider">
                {lang === "de" ? "Gebannte Brawler" : "Banned Brawlers"}
              </div>
              <div className="text-base font-black font-mono text-foreground">
                {brawlers.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-3.5 space-y-4">
        {/* ── TACTICAL DRAFT ASSISTANT CONTROLS BAR ────────────────────── */}
        <div className="bg-card/40 border border-red-500/40 p-4 sm:p-5 rounded-2xl space-y-4 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-border/30 pb-3">
            <div>
              <h2 className="text-sm font-black font-mono text-red-400 flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-red-400" />
                {lang === "de" ? "Taktischer Ban-Rechner & Counter-Finder" : "Tactical Ban Calculator & Counter Finder"}
              </h2>
              <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                Stelle dein Match-Setup ein, um gezielte Pflicht-Bans für dein Team zu erhalten.
              </p>
            </div>

            {(myPick !== "all" || enemyPick !== "all" || selectedMap !== "all") && (
              <button
                onClick={() => { setMyPick("all"); setEnemyPick("all"); setSelectedMap("all"); }}
                className="px-2.5 py-1 text-[11px] font-mono text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-lg flex items-center gap-1"
              >
                <X className="w-3 h-3" />
                Reset Filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* My Brawler Pick Selector */}
            <div className="space-y-1">
              <label className="text-[11px] font-mono font-bold text-emerald-400 flex items-center gap-1">
                <Target className="w-3.5 h-3.5 text-emerald-400" />
                1. Mein Brawler Pick (Wunsch-Brawler):
              </label>
              <select
                value={myPick}
                onChange={(e) => setMyPick(e.target.value)}
                className="w-full bg-background/90 border border-emerald-500/40 rounded-xl px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:border-emerald-400 transition-all font-bold"
              >
                <option value="all">✨ Brawler auswählen (z.B. Piper, Frank, Mortis)</option>
                {brawlerOptions.map((bName) => (
                  <option key={bName} value={bName}>
                    {bName}
                  </option>
                ))}
              </select>
            </div>

            {/* Enemy Brawler Pick Selector */}
            <div className="space-y-1">
              <label className="text-[11px] font-mono font-bold text-orange-400 flex items-center gap-1">
                <Swords className="w-3.5 h-3.5 text-orange-400" />
                2. Gegner Brawler Pick (Gegner-Brawler):
              </label>
              <select
                value={enemyPick}
                onChange={(e) => setEnemyPick(e.target.value)}
                className="w-full bg-background/90 border border-orange-500/40 rounded-xl px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:border-orange-400 transition-all font-bold"
              >
                <option value="all">✨ Gegner Pick auswählen (Optional)</option>
                {brawlerOptions.map((bName) => (
                  <option key={bName} value={bName}>
                    {bName}
                  </option>
                ))}
              </select>
            </div>

            {/* Map Selector */}
            <div className="space-y-1">
              <label className="text-[11px] font-mono font-bold text-purple-400 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-purple-400" />
                3. Map Auswahl:
              </label>
              <select
                value={selectedMap}
                onChange={(e) => setSelectedMap(e.target.value)}
                className="w-full bg-background/90 border border-purple-500/40 rounded-xl px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:border-purple-400 transition-all font-bold"
              >
                <option value="all">✨ Alle Maps (Gesamt Esports Meta)</option>
                {BSC_MAP_DETAILS.map((m) => (
                  <option key={m.name} value={m.name}>
                    {m.emoji} {m.name} ({m.mode})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Search bar inside control panel */}
          <div className="pt-2 border-t border-border/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder={lang === "de" ? "Brawler in Tabelle suchen…" : "Search brawler in table…"}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-background/80 border border-border/50 text-xs font-mono focus:outline-none focus:border-red-500/50 transition-all"
              />
            </div>

            {/* Mode Filters */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
              <button
                onClick={() => setSelectedMode("all")}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all shrink-0 ${
                  selectedMode === "all"
                    ? "bg-red-500/20 text-red-400 border border-red-500/40 shadow-sm"
                    : "bg-background/40 text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent"
                }`}
              >
                {lang === "de" ? "Alle Modi" : "All Modes"}
              </button>
              {Object.entries(MODE_LABELS).map(([mKey, label]) => (
                <button
                  key={mKey}
                  onClick={() => setSelectedMode(mKey)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1 shrink-0 ${
                    selectedMode === mKey
                      ? "bg-red-500/20 text-red-400 border border-red-500/40 shadow-sm"
                      : "bg-background/40 text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent"
                  }`}
                >
                  <span>{MODE_EMOJI[mKey]}</span>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* ── RECOMMENDED BAN INTELLIGENCE RESULT CARD ──────────────── */}
          <div className="bg-gradient-to-r from-red-950/60 via-card/80 to-background border border-red-500/50 rounded-xl p-4 shadow-xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-red-500/30 pb-2">
              <div>
                <h3 className="text-sm font-black font-mono text-red-400 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-400" />
                  {myPick !== "all" ? (
                    <span>
                      Empfohlene Pflicht-Bans für <span className="text-white underline">{myPick}</span>
                      {selectedMap !== "all" && <span> auf <span className="text-purple-400">{selectedMap}</span></span>}
                    </span>
                  ) : selectedMap !== "all" ? (
                    <span>Empfohlene Bans für <span className="text-purple-400">{selectedMap}</span></span>
                  ) : (
                    <span>Top Meta Ban-Empfehlungen</span>
                  )}
                </h3>
              </div>

              {myPick !== "all" && (
                <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-md border border-emerald-500/30 self-start sm:self-auto">
                  ✓ Pick Schutz Aktiv
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5 pt-0.5">
              {recommendedBans.map((rb, idx) => {
                const badgeColor =
                  rb.threatLevel === "CRITICAL BAN"
                    ? "bg-red-500/20 text-red-400 border-red-500/40"
                    : rb.threatLevel === "HARD COUNTER"
                    ? "bg-orange-500/20 text-orange-400 border-orange-500/40"
                    : "bg-amber-500/20 text-amber-400 border-amber-500/40";

                return (
                  <div
                    key={rb.name}
                    className="bg-black/70 border border-red-500/30 hover:border-red-400 rounded-xl p-2.5 flex flex-col justify-between space-y-1.5 transition-all shadow-md"
                  >
                    <div className="flex items-center justify-between text-[9px] font-mono">
                      <span className="font-bold text-slate-400">#{idx + 1} BAN</span>
                      <span className={`px-1.5 py-0.5 rounded font-bold border text-[8px] ${badgeColor}`}>
                        {rb.threatLevel}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <BrawlerAvatar name={rb.name} className="w-8 h-8 rounded-lg border border-white/20" />
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold text-white truncate">{rb.name}</div>
                        <div className="text-[9px] font-mono text-red-400 font-bold">
                          {rb.banRate}% Ban-Rate
                        </div>
                      </div>
                    </div>

                    <p className="text-[9px] font-mono text-slate-300 leading-tight bg-white/5 p-1.5 rounded-md border border-white/5 truncate" title={rb.reason}>
                      {rb.reason}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── VISUAL ANALYTICS DIAGRAM (RECHARTS BAR CHART) ─────────────── */}
        <div className="bg-gradient-to-br from-card/60 via-card/30 to-background border border-border/40 rounded-2xl p-4 space-y-3 shadow-xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/30 pb-2">
            <div>
              <h2 className="text-sm font-black font-mono flex items-center gap-2 text-red-400">
                <BarChart2 className="w-4 h-4 text-red-400" />
                {lang === "de" ? "Ban Priority & Frequency Diagramm" : "Ban Priority & Frequency Chart"}
              </h2>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground">Top 10 Ban Rates</span>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartBarData} margin={{ top: 5, right: 10, left: -20, bottom: 20 }}>
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} unit="%" />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload;
                      return (
                        <div className="bg-slate-900 border border-red-500/40 p-3 rounded-xl shadow-2xl space-y-1 font-mono text-xs">
                          <div className="font-bold text-red-400 flex items-center gap-2">
                            <BrawlerAvatar name={d.name} className="w-5 h-5 rounded-full" />
                            {d.name}
                          </div>
                          <div className="text-slate-200">Ban Rate: <span className="font-bold text-white">{d.banRate}%</span></div>
                          <div className="text-slate-400 text-[10px]">Total Bans: {d.totalBans}</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="banRate" radius={[6, 6, 0, 0]}>
                  {chartBarData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index === 0 ? "#ef4444" : index < 3 ? "#f97316" : index < 6 ? "#f59e0b" : "#8b5cf6"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── Selected Map Focus Banner (If map active) ──────────────────── */}
        {selectedMap !== "all" && (
          <div className="bg-gradient-to-r from-red-950/40 via-card/50 to-background border border-red-500/50 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {getMapImg(selectedMap) && (
                  <div className="w-16 h-20 bg-black/80 rounded-xl border border-red-500/40 overflow-hidden flex items-center justify-center p-1 shrink-0">
                    <img
                      src={getMapImg(selectedMap)}
                      alt={selectedMap}
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                )}
                <div>
                  <h3 className="text-xl font-black font-mono text-foreground flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-red-400" />
                    Bans speziell für {selectedMap}
                  </h3>
                  <p className="text-xs font-mono text-muted-foreground mt-0.5">
                    Zeigt alle registrierten Brawler-Bans speziell auf dieser Karte
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedMap("all")}
                className="px-4 py-2 text-xs font-mono font-bold bg-red-500/20 text-red-300 rounded-xl border border-red-500/40 hover:bg-red-500/30"
              >
                Zurück zu allen Maps
              </button>
            </div>
          </div>
        )}

        {/* ── Main Content Grid: Ranking & Duos ─────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column (2 Cols): Brawler Ban Cards */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-mono font-bold flex items-center gap-2">
                <Flame className="w-4 h-4 text-red-400" />
                {lang === "de" ? "Brawler Ban Priority Ranking" : "Brawler Ban Priority Ranking"}
                <span className="text-xs text-muted-foreground font-normal">
                  ({filteredBrawlers.length} Brawler)
                </span>
              </h2>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-20 bg-card/20 border border-border/30 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : filteredBrawlers.length === 0 ? (
              <div className="text-center py-12 bg-card/10 rounded-2xl border border-border/30">
                <ShieldAlert className="w-10 h-10 text-muted-foreground mx-auto mb-2 opacity-40" />
                <p className="text-sm font-mono text-muted-foreground">
                  Keine Brawler für diesen Filter gefunden.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {(showAllBrawlers ? filteredBrawlers : filteredBrawlers.slice(0, 8)).map((b, idx) => {
                  const rank = idx + 1;
                  const maxBans = brawlers[0]?.totalBans || 1;
                  const relativePct = Math.min(100, (b.totalBans / maxBans) * 100);
                  const topMap = (Object.entries(b.byMap || {}) as [string, number][]).sort((a, b) => b[1] - a[1])[0];

                  return (
                    <motion.div
                      key={b.name}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className="group bg-card/30 hover:bg-card/60 border border-border/40 hover:border-red-500/40 p-4 rounded-2xl transition-all duration-200 shadow-md"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          {/* Rank # */}
                          <div className={`w-8 h-8 rounded-xl font-mono text-xs font-black flex items-center justify-center shrink-0 border ${
                            rank === 1 ? "bg-amber-500/20 text-amber-400 border-amber-500/40" :
                            rank === 2 ? "bg-slate-300/20 text-slate-300 border-slate-300/40" :
                            rank === 3 ? "bg-amber-700/20 text-amber-600 border-amber-700/40" :
                            "bg-background/60 text-muted-foreground border-border/40"
                          }`}>
                            #{rank}
                          </div>

                          {/* Brawler Avatar */}
                          <BrawlerAvatar name={b.name} className="w-12 h-12 rounded-xl border border-white/10" />

                          <div className="min-w-0">
                            <h3 className="font-mono font-bold text-base text-foreground truncate group-hover:text-red-400 transition-colors">
                              {b.name}
                            </h3>

                            {topMap && (
                              <button
                                onClick={() => setSelectedMap(topMap[0])}
                                className="text-[11px] font-mono text-red-300 hover:text-white flex items-center gap-1 mt-1"
                              >
                                <MapPin className="w-3 h-3 text-red-400" />
                                Top Map: <span className="underline">{topMap[0]}</span> ({topMap[1]} Bans)
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Ban Count & Rate */}
                        <div className="text-right shrink-0">
                          <div className="text-lg font-black font-mono text-red-400">
                            {b.totalBans} <span className="text-xs text-muted-foreground font-normal">Bans</span>
                          </div>
                          <div className="text-xs font-mono font-bold text-slate-300">
                            {b.banRate}% <span className="text-[10px] text-muted-foreground">Ban-Rate</span>
                          </div>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full h-1.5 bg-background/80 rounded-full overflow-hidden mt-3 border border-border/20">
                        <div
                          className="h-full bg-gradient-to-r from-orange-500 to-red-500 rounded-full transition-all duration-500"
                          style={{ width: `${relativePct}%` }}
                        />
                      </div>
                    </motion.div>
                  );
                })}

                {filteredBrawlers.length > 8 && (
                  <button
                    onClick={() => setShowAllBrawlers(!showAllBrawlers)}
                    className="w-full py-3 bg-card/40 hover:bg-card/70 border border-border/40 hover:border-red-500/40 rounded-2xl text-xs font-mono font-bold text-red-400 hover:text-red-300 transition-all flex items-center justify-center gap-2 mt-2"
                  >
                    {showAllBrawlers
                      ? "Weniger Brawler anzeigen ⬆"
                      : `Mehr Brawler anzeigen (${filteredBrawlers.length - 8} weitere) ⬇`}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Maps Breakdown & Ban Duos */}
          <div className="space-y-6">
            {/* Maps Ban Breakdown */}
            <div className="bg-card/30 border border-border/40 rounded-2xl p-5 space-y-4 shadow-lg">
              <h2 className="text-sm font-mono font-bold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-purple-400" />
                {lang === "de" ? "Bans nach Map Pool" : "Bans per Map"}
              </h2>
              <div className="space-y-2.5">
                {availableMaps.slice(0, 6).map((m) => (
                  <div
                    key={m.mapName}
                    onClick={() => setSelectedMap(m.mapName)}
                    className="p-3 bg-black/40 border border-border/30 rounded-xl cursor-pointer hover:border-purple-500/50 hover:bg-purple-950/20 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {getMapImg(m.mapName) && (
                        <div className="w-9 h-11 bg-black rounded-lg border border-white/10 overflow-hidden shrink-0 flex items-center justify-center p-0.5">
                          <img
                            src={getMapImg(m.mapName)}
                            alt={m.mapName}
                            referrerPolicy="no-referrer"
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold text-foreground truncate">
                          {m.mapName}
                        </div>
                        <div className="text-[10px] font-mono text-muted-foreground">
                          {m.totalDrafts} Drafts
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {m.topBans.slice(0, 3).map((b) => (
                        <BrawlerAvatar
                          key={b.brawler}
                          name={b.brawler}
                          className="w-6 h-6 rounded-full border border-red-500/40"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Ban Duos */}
            <div className="bg-card/30 border border-border/40 rounded-2xl p-5 space-y-4 shadow-lg">
              <h2 className="text-sm font-mono font-bold flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                {lang === "de" ? "Häufigste Ban-Kombos (Duos)" : "Top Ban Duos"}
              </h2>
              <p className="text-xs font-mono text-muted-foreground">
                {lang === "de"
                  ? "Brawler-Paare, die im selben Draft gemeinsam gebannt wurden:"
                  : "Brawler pairs banned together in the same draft:"}
              </p>

              <div className="space-y-2.5">
                {topDuos.slice(0, 8).map((d) => {
                  const [b1, b2] = d.pair.split(" + ");
                  return (
                    <div
                      key={d.pair}
                      className="p-3 bg-black/40 border border-border/30 rounded-xl flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex items-center -space-x-2">
                          <BrawlerAvatar name={b1} className="w-7 h-7 rounded-full border border-amber-500/50" />
                          <BrawlerAvatar name={b2} className="w-7 h-7 rounded-full border border-amber-500/50" />
                        </div>
                        <span className="font-mono text-xs font-bold text-foreground truncate ml-1">
                          {b1} <span className="text-amber-400">+</span> {b2}
                        </span>
                      </div>

                      <div className="text-xs font-mono font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/30 shrink-0">
                        {d.count}x
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
