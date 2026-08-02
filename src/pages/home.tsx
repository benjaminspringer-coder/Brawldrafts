import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Link } from "wouter";
import {
  Swords, Map, Users, Trophy, TrendingUp, ShieldAlert, UserCheck,
  RefreshCw, Award, Zap, Clock, Sparkles, Shield, ExternalLink
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { getBrawlerImg, MODE_EMOJI, MODE_LABELS } from "@/lib/brawl-utils";

type LatestScrim = {
  id: string;
  scrimId: string;
  time: string;
  mode: string;
  map: string;
  scoreline: string;
  winnerTeamCode?: string | null;
  team1Code: string;
  team1Name: string;
  team1Logo?: string | null;
  team2Code: string;
  team2Name: string;
  team2Logo?: string | null;
  setCount?: number;
  region: string;
};

type RecentWinner = {
  id: number;
  name: string;
  eventDate: string | null;
  region?: string;
  winnerTeam: string;
  winnerPlayers?: string[];
  imageUrl?: string | null;
  url?: string | null;
  matchCount?: number;
};

function formatScrimTime(timeStr: string, isDe: boolean): string {
  if (!timeStr) return "";
  try {
    const d = new Date(timeStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 60) {
      return isDe ? `Vor ${Math.max(1, diffMins)} Min.` : `${Math.max(1, diffMins)}m ago`;
    } else if (diffHours < 24) {
      return isDe ? `Vor ${diffHours} Std.` : `${diffHours}h ago`;
    } else {
      return d.toLocaleDateString(isDe ? "de-DE" : "en-US", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  } catch {
    return timeStr;
  }
}

function formatTournamentDate(dateStr: string | null, isDe: boolean): string {
  if (!dateStr) return isDe ? "Kürzlich" : "Recent";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString(isDe ? "de-DE" : "en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export default function Home() {
  const { lang } = useLanguage();
  const isDe = lang === "de";

  // Auto-updating Query for Latest 3 EMEA Scrims (Every 5s)
  const { data: latestScrims = [], isLoading: isScrimsLoading } = useQuery<LatestScrim[]>({
    queryKey: ["/api/scrims/latest-emea"],
    queryFn: async () => {
      const res = await fetch("/api/scrims/latest-emea");
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : data ? [data] : [];
    },
    refetchInterval: 5000,
  });

  // Auto-updating Query for Recent Matcherino Winners (Every 10s)
  const { data: recentWinners = [], isLoading: isWinnersLoading } = useQuery<RecentWinner[]>({
    queryKey: ["/api/tournaments/recent-winners"],
    queryFn: async () => {
      const res = await fetch("/api/tournaments/recent-winners");
      if (!res.ok) return [];
      return res.json();
    },
    refetchInterval: 10000,
  });

  const cards = [
    {
      href: "/scrims",
      icon: Swords,
      label: isDe ? "Scrims" : "Scrims",
      sub: isDe ? "Ergebnisse & Replays" : "Live Scrim Results",
      color: "text-orange-400",
      border: "hover:border-orange-500/40",
      glow: "group-hover:shadow-[0_0_25px_rgba(249,115,22,0.15)]",
      bg: "group-hover:bg-orange-500/10",
      dot: "bg-orange-400",
    },
    {
      href: "/pro-teams",
      icon: Users,
      label: isDe ? "Pro Teams" : "Pro Teams",
      sub: isDe ? "Power Rankings" : "EMEA Rankings",
      color: "text-indigo-400",
      border: "hover:border-indigo-500/40",
      glow: "group-hover:shadow-[0_0_25px_rgba(99,102,241,0.15)]",
      bg: "group-hover:bg-indigo-500/10",
      dot: "bg-indigo-400",
    },
    {
      href: "/maps",
      icon: Map,
      label: isDe ? "Maps & Meta" : "Maps & Meta",
      sub: isDe ? "Pick/Ban-Statistiken" : "Pick & Ban Meta",
      color: "text-emerald-400",
      border: "hover:border-emerald-500/40",
      glow: "group-hover:shadow-[0_0_25px_rgba(16,185,129,0.15)]",
      bg: "group-hover:bg-emerald-500/10",
      dot: "bg-emerald-400",
    },
    {
      href: "/matcherino",
      icon: Trophy,
      label: "Matcherino",
      sub: isDe ? "Turniere Tracken" : "Tournament Tracker",
      color: "text-violet-400",
      border: "hover:border-violet-500/40",
      glow: "group-hover:shadow-[0_0_25px_rgba(139,92,246,0.15)]",
      bg: "group-hover:bg-violet-500/10",
      dot: "bg-violet-400",
    },
    {
      href: "/bans",
      icon: ShieldAlert,
      label: isDe ? "Bans" : "Bans",
      sub: isDe ? "Ban-Intelligence" : "Ban Analytics",
      color: "text-red-400",
      border: "hover:border-red-500/40",
      glow: "group-hover:shadow-[0_0_25px_rgba(239,68,68,0.15)]",
      bg: "group-hover:bg-red-500/10",
      dot: "bg-red-400",
    },
    {
      href: "/player-stats",
      icon: UserCheck,
      label: isDe ? "Spieler" : "Players",
      sub: isDe ? "Winrate & K/D Tracker" : "Win Rate & K/D Tracker",
      color: "text-cyan-400",
      border: "hover:border-cyan-500/40",
      glow: "group-hover:shadow-[0_0_25px_rgba(6,182,212,0.15)]",
      bg: "group-hover:bg-cyan-500/10",
      dot: "bg-cyan-400",
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col text-foreground pb-16">
      {/* ── Modern Hero Section ──────────────────────────────────── */}
      <div className="relative border-b border-border/30 overflow-hidden flex-shrink-0 bg-gradient-to-b from-card/30 to-transparent">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/8 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute top-10 right-10 w-[300px] h-[300px] bg-orange-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-5xl mx-auto px-5 sm:px-8 pt-10 pb-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 mb-4 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 backdrop-blur-md"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-mono font-bold text-primary uppercase tracking-widest">
              BSC EMEA Esports Intelligence Platform
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="text-4xl sm:text-6xl font-black font-mono tracking-tighter mb-3"
          >
            Brawl<span className="text-primary">Analytics</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="text-sm font-mono text-muted-foreground max-w-lg mx-auto"
          >
            {isDe
              ? "Echtzeit-Analyse für EMEA Pro Scrims, Matcherino-Turniere, Pick/Ban Meta und Profi-Spieler."
              : "Real-time analytics for EMEA pro scrims, Matcherino tournaments, pick/ban meta, and pro players."}
          </motion.p>
        </div>
      </div>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 space-y-10">
        {/* ── Quick Navigation Grid ───────────────────────────────── */}
        <section>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {cards.map(({ href, icon: Icon, label, sub, color, border, glow, bg, dot }, i) => (
              <motion.div
                key={href}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.04 }}
              >
                <Link href={href}>
                  <div className={`group relative flex flex-col items-center justify-center p-4 rounded-xl border border-border/30 bg-card/20 cursor-pointer transition-all text-center ${border} ${glow} ${bg}`}>
                    <div className={`w-9 h-9 rounded-lg bg-black/40 border border-white/10 flex items-center justify-center shrink-0 mb-2 transition-transform group-hover:scale-110`}>
                      <Icon className={`w-4 h-4 ${color}`} />
                    </div>
                    <div className={`text-xs font-mono font-bold uppercase tracking-wider ${color}`}>{label}</div>
                    <div className="text-[9px] font-mono text-muted-foreground/60 mt-0.5 truncate max-w-full">{sub}</div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ── 2 NON-CLICKABLE AUTO-UPDATING WIDGETS SECTION ────────────────── */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* ──────────────── WIDGET 1: Letzte 3 EMEA Scrims (NON-CLICKABLE) ──────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="select-none pointer-events-none bg-card/25 border border-orange-500/30 rounded-2xl p-5 shadow-xl relative overflow-hidden backdrop-blur-md flex flex-col justify-between"
          >
            {/* Glow background accent */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Widget Header */}
            <div className="flex items-center justify-between border-b border-border/25 pb-3.5 mb-4 relative z-10">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500" />
                </span>
                <h2 className="text-sm font-mono font-bold tracking-wider text-orange-400 uppercase flex items-center gap-2">
                  <Swords className="w-4 h-4 text-orange-400" />
                  Latest EMEA Scrims
                </h2>
              </div>

              <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground bg-orange-500/10 px-2.5 py-0.5 rounded border border-orange-500/20">
                {isDe ? "Live Feed" : "Live Feed"}
              </div>
            </div>

            {/* Scrim List */}
            {isScrimsLoading && latestScrims.length === 0 ? (
              <div className="space-y-3 relative z-10 py-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 bg-black/30 rounded-xl border border-border/20 animate-pulse" />
                ))}
              </div>
            ) : latestScrims.length === 0 ? (
              <div className="py-12 text-center text-xs font-mono text-muted-foreground">
                {isDe ? "Keine aktuellen EMEA Scrims gefunden" : "No recent EMEA scrims found"}
              </div>
            ) : (
              <div className="space-y-3 relative z-10">
                {latestScrims.slice(0, 3).map((scrim) => (
                  <div
                    key={scrim.id || scrim.scrimId}
                    className="bg-black/40 border border-border/30 rounded-xl p-3 space-y-2 relative overflow-hidden hover:border-orange-500/30 transition-colors"
                  >
                    {/* Top Meta Row */}
                    <div className="flex items-center justify-between text-[11px] font-mono border-b border-white/5 pb-1.5">
                      <div className="flex items-center gap-1.5 text-foreground/90 font-bold truncate">
                        <span className="text-orange-400">EMEA</span>
                        <span className="text-muted-foreground font-normal">•</span>
                        <span className="text-muted-foreground font-normal">
                          {scrim.setCount ? `${scrim.setCount} Sets` : "Matchup"}
                        </span>
                      </div>
                      <span className="text-[10px] text-muted-foreground/70 shrink-0">
                        {formatScrimTime(scrim.time, isDe)}
                      </span>
                    </div>

                    {/* Scoreline & Team Info Row */}
                    <div className="flex items-center justify-between gap-2 py-1">
                      {/* Team 1 (Left) */}
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {scrim.team1Logo ? (
                          <img
                            src={scrim.team1Logo}
                            alt={scrim.team1Name || scrim.team1Code || "T1"}
                            className="w-8 h-8 object-contain shrink-0 drop-shadow-md rounded"
                            onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                          />
                        ) : (
                          <div className="w-8 h-8 rounded bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
                            <Shield className="w-4 h-4 text-orange-400/60" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black text-xs text-orange-300 bg-orange-500/15 border border-orange-500/30 px-1.5 py-0.5 rounded leading-none">
                              {scrim.team1Code || "T1"}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-muted-foreground truncate mt-0.5">
                            {scrim.team1Name || scrim.team1Code}
                          </div>
                        </div>
                      </div>

                      {/* Overall Score (Center) */}
                      <div className="flex flex-col items-center justify-center px-3 py-1 bg-black/60 border border-orange-500/30 rounded-lg shrink-0 shadow-inner">
                        <span className="text-xs text-[9px] font-mono text-muted-foreground/70 uppercase tracking-widest leading-none mb-0.5">
                          Overall
                        </span>
                        <span className="text-sm font-black font-mono text-orange-400 tracking-wider leading-none">
                          {scrim.scoreline || "VS"}
                        </span>
                      </div>

                      {/* Team 2 (Right) */}
                      <div className="flex items-center gap-2.5 min-w-0 flex-1 justify-end text-right">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 justify-end">
                            <span className="font-mono font-black text-xs text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.5 rounded leading-none">
                              {scrim.team2Code || "T2"}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-muted-foreground truncate mt-0.5">
                            {scrim.team2Name || scrim.team2Code}
                          </div>
                        </div>
                        {scrim.team2Logo ? (
                          <img
                            src={scrim.team2Logo}
                            alt={scrim.team2Name || scrim.team2Code || "T2"}
                            className="w-8 h-8 object-contain shrink-0 drop-shadow-md rounded"
                            onError={(e) => { (e.target as HTMLElement).style.display = "none"; }}
                          />
                        ) : (
                          <div className="w-8 h-8 rounded bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                            <Shield className="w-4 h-4 text-indigo-400/60" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* ──────────────── WIDGET 2: Letzte 3 Matcherinos ──────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="bg-card/25 border border-violet-500/30 rounded-2xl p-5 shadow-xl relative overflow-hidden backdrop-blur-md flex flex-col justify-between"
          >
            {/* Glow background accent */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Widget Header */}
            <div className="flex items-center justify-between border-b border-border/25 pb-3.5 mb-4 relative z-10">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-4 h-4 text-violet-400" />
                <h2 className="text-sm font-mono font-bold tracking-wider text-violet-400 uppercase">
                  Latest Matcherinos
                </h2>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground bg-violet-500/10 px-2.5 py-0.5 rounded border border-violet-500/20">
                {isDe ? "Automatisch aktualisiert" : "Auto Live"}
              </span>
            </div>

            {/* Tournament List */}
            {isWinnersLoading && recentWinners.length === 0 ? (
              <div className="space-y-3 relative z-10 py-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 bg-black/30 rounded-xl border border-border/20 animate-pulse" />
                ))}
              </div>
            ) : recentWinners.length === 0 ? (
              <div className="py-12 text-center text-xs font-mono text-muted-foreground">
                {isDe ? "Keine Turniere verfügbar" : "No tournaments available"}
              </div>
            ) : (
              <div className="space-y-3 relative z-10">
                {recentWinners.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => item.url && window.open(item.url, "_blank", "noopener,noreferrer")}
                    className={`bg-black/35 border border-border/25 rounded-xl p-3.5 relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      item.url ? "hover:border-violet-500/50 hover:bg-black/55 cursor-pointer transition-all group" : ""
                    }`}
                  >
                    {/* Left: Title & Subline (Datum & Region) */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-xs font-mono font-bold text-foreground group-hover:text-violet-300 transition-colors truncate">
                        {item.name}
                      </h3>
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground/80">
                        <span>{formatTournamentDate(item.eventDate, isDe)}</span>
                        <span>•</span>
                        <span className="text-violet-400 font-bold">{item.region || "EMEA"}</span>
                      </div>
                    </div>

                    {/* Right: Winner Team Badge, Players & External Link */}
                    <div className="flex items-center gap-3 shrink-0 justify-between sm:justify-end">
                      <div className="flex flex-col items-start sm:items-end justify-center">
                        <div className="text-[9px] font-mono text-muted-foreground uppercase tracking-wider mb-0.5">
                          {isDe ? "Gewinner Team" : "Winner Team"}
                        </div>
                        <div className="flex items-center gap-1.5 bg-amber-500/15 border border-amber-500/35 px-2.5 py-1 rounded-lg">
                          <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="text-xs font-mono font-black text-amber-300">
                            {item.winnerTeam}
                          </span>
                        </div>
                        {item.winnerPlayers && item.winnerPlayers.length > 0 ? (
                          <div className="text-[10px] font-mono text-muted-foreground/80 mt-1 flex items-center gap-1">
                            <Users className="w-3 h-3 text-amber-400/70 shrink-0" />
                            <span className="text-amber-200/90 font-mono font-medium">{item.winnerPlayers.slice(0, 3).join(", ")}</span>
                          </div>
                        ) : (
                          <div className="text-[9px] font-mono text-muted-foreground/50 mt-0.5">
                            {isDe ? "Team Member" : "Team Members"}
                          </div>
                        )}
                      </div>

                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-violet-500/20 group-hover:border-violet-500/30 transition-colors shrink-0"
                          title="Auf Matcherino öffnen"
                        >
                          <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-violet-300 transition-all" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

        </section>
      </main>
    </div>
  );
}
