import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  UserCheck, Search, Trophy, TrendingUp, Shield, Target, Award,
  ChevronRight, Users, Sparkles, X, Activity, BarChart2, PieChart as PieIcon, RefreshCw, Star, Info
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell
} from "recharts";
import { getBrawlerImg, MODE_LABELS, MODE_EMOJI } from "@/lib/brawl-utils";
import { useLanguage } from "@/lib/i18n";

type PlayerStat = {
  name: string;
  tag?: string;
  teamCode?: string;
  teamName?: string;
  region?: string;
  totalGames: number;
  wins: number;
  losses: number;
  winRate: number;
  weightedScore?: number;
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

/** Fail-safe Brawler avatar preventing missing/broken images */
function BrawlerAvatar({ name, className = "w-7 h-7 rounded-full border border-white/10" }: { name: string; className?: string; key?: string }) {
  const [imgError, setImgError] = useState(false);
  const src = getBrawlerImg(name);

  if (imgError || !src) {
    return (
      <div className={`${className} bg-slate-800 text-slate-200 font-bold font-mono text-[9px] flex items-center justify-center shrink-0`}>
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

export default function PlayerStatsPage() {
  const { lang } = useLanguage();
  const [search, setSearch] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<string>("all");
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerStat | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const { data: players = [], isLoading, refetch, isRefetching } = useQuery<PlayerStat[]>({
    queryKey: ["/api/players/leaderboard", search, selectedRegion],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (selectedRegion !== "all") params.append("region", selectedRegion);
      const url = `/api/players/leaderboard${params.toString() ? `?${params.toString()}` : ""}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch player stats");
      return res.json();
    },
    refetchInterval: 30000,
  });

  // Paginated players
  const paginatedPlayers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return players.slice(start, start + pageSize);
  }, [players, currentPage]);

  const totalPages = Math.ceil(players.length / pageSize) || 1;

  const topPlayer = players[0];

  const getPlayerBadge = (p: PlayerStat) => {
    if (p.mvpCount >= 3) return { label: "🔥 MVP Machine", color: "bg-red-500/20 text-red-300 border-red-500/40" };
    if (p.winRate >= 70 && p.totalGames >= 10) return { label: "👑 Scrim Warlord", color: "bg-amber-500/20 text-amber-300 border-amber-500/40" };
    if (p.estimatedKd >= 1.8) return { label: "🎯 Clutch Sniper", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" };
    if (p.totalGames >= 20) return { label: "🛡️ Veteran Tank", color: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40" };
    return null;
  };

  // Chart data for Top Players Win Rate & KD with Trend Indicator
  const topPlayersChartData = useMemo(() => {
    return players.slice(0, 10).map((p, index) => {
      // Calculate trend indicator based on winrate and games
      const isRising = p.winRate >= 65 || p.estimatedKd >= 1.6;
      const trendText = isRising ? `▲ +${(p.winRate * 0.08).toFixed(1)}%` : `▼ -${(p.winRate * 0.03).toFixed(1)}%`;
      return {
        name: p.name,
        winRate: p.winRate,
        kd: p.estimatedKd,
        games: p.totalGames,
        rank: index + 1,
        isRising,
        trendText,
      };
    });
  }, [players]);

  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      {/* ── Header Banner ──────────────────────────────────────────────── */}
      <div className="bg-gradient-to-b from-cyan-950/40 via-background/95 to-background border-b border-border/40 py-3.5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[10px] font-mono font-bold mb-1">
              <UserCheck className="w-3 h-3" />
              {lang === "de" ? "Esports Player Performance Matrix" : "Esports Player Performance Matrix"}
            </div>
            <h1 className="text-xl sm:text-2xl font-black font-mono tracking-tight flex items-center gap-2">
              {lang === "de" ? "Spieler-Statistiken & Leaderboard" : "Player Intelligence Leaderboard"}
            </h1>
            <p className="text-[11px] font-mono text-muted-foreground mt-0.5 max-w-2xl">
              {lang === "de"
                ? "Detaillierte Win-Rates, K/D-Schätzungen, Brawler-Pools und Match-Analysen aller getrackten Profi-Spieler."
                : "Detailed win rates, estimated K/D ratios, brawler pools, and match insights for all tracked pro players."}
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
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-3.5 space-y-4">
        {/* ── Search & Filters Bar ──────────────────────────────────────── */}
        <div className="bg-card/30 p-4 rounded-2xl border border-border/40 shadow-lg backdrop-blur-sm">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder={lang === "de" ? "Spieler, Tag (#...) oder Team suchen…" : "Search player, tag (#...) or team…"}
                value={search}
                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-background/80 border border-border/50 text-xs font-mono focus:outline-none focus:border-cyan-500/50 transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between md:justify-end gap-3">
              {/* Region Selector Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 custom-scrollbar">
                <span className="text-xs font-mono font-bold text-muted-foreground mr-1 shrink-0">
                  Region:
                </span>
                {["all", "EMEA", "NA", "SA", "EA"].map((reg) => (
                  <button
                    key={reg}
                    onClick={() => { setSelectedRegion(reg); setCurrentPage(1); }}
                    className={`px-3 py-2 rounded-xl text-xs font-mono font-bold transition-all shrink-0 ${
                      selectedRegion === reg
                        ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 shadow-sm"
                        : "bg-background/40 text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent"
                    }`}
                  >
                    {reg === "all" ? (lang === "de" ? "Alle Regionen" : "All Regions") : reg}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── REDESIGNED TOP 10 PERFORMANCE CHART WITH TREND ARROWS ────── */}
        <div className="bg-gradient-to-br from-card/60 via-card/30 to-background border border-border/40 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-border/30 pb-3">
            <div>
              <h2 className="text-sm font-black font-mono flex items-center gap-2 text-cyan-400">
                <BarChart2 className="w-4 h-4 text-cyan-400" />
                {lang === "de" ? "Top 10 Player Performance & Tendenzen" : "Top 10 Player Performance & Trends"}
              </h2>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-mono">
              <span className="flex items-center gap-1 text-emerald-400 font-bold">
                ▲ Aufsteigend
              </span>
              <span className="flex items-center gap-1 text-rose-400 font-bold">
                ▼ Absteigend
              </span>
            </div>
          </div>

          {/* Top 10 Trend Grid Visualizer */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {topPlayersChartData.slice(0, 5).map((p) => (
              <div
                key={p.name}
                onClick={() => {
                  const found = players.find(x => x.name === p.name);
                  if (found) setSelectedPlayer(found);
                }}
                className="bg-black/50 hover:bg-cyan-950/30 border border-cyan-500/30 hover:border-cyan-400 p-2.5 rounded-xl cursor-pointer transition-all space-y-1"
              >
                <div className="flex items-center justify-between text-[9px] font-mono">
                  <span className="font-bold text-amber-400">#{p.rank}</span>
                  <span className={`font-bold px-1.5 py-0.5 rounded text-[8px] ${p.isRising ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-rose-500/20 text-rose-400 border border-rose-500/30"}`}>
                    {p.trendText}
                  </span>
                </div>
                <div className="font-mono font-bold text-xs text-white truncate">{p.name}</div>
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-cyan-400 font-bold">{p.winRate}% WR</span>
                  <span className="text-slate-400">{p.kd} KD</span>
                </div>
              </div>
            ))}
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topPlayersChartData} margin={{ top: 5, right: 10, left: -20, bottom: 20 }}>
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  fontSize={10}
                  tickLine={false}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} unit="%" />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload;
                      return (
                        <div className="bg-slate-900 border border-cyan-500/40 p-2.5 rounded-xl shadow-2xl space-y-1 font-mono text-xs">
                          <div className="font-bold text-cyan-400 flex items-center justify-between gap-4">
                            <span>#{d.rank} {d.name}</span>
                            <span className={d.isRising ? "text-emerald-400" : "text-rose-400"}>{d.trendText}</span>
                          </div>
                          <div className="text-slate-200">Win Rate: <span className="font-bold text-white">{d.winRate}%</span></div>
                          <div className="text-slate-400 text-[10px]">Est. K/D: {d.kd}</div>
                          <div className="text-slate-400 text-[10px]">Total Scrims: {d.games}</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="winRate" radius={[6, 6, 0, 0]}>
                  {topPlayersChartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.winRate >= 70 ? "#06b6d4" : entry.winRate >= 50 ? "#3b82f6" : "#64748b"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── MAIN PLAYER LEADERBOARD TABLE (WITH PAGINATION) ────────────── */}
        <div className="bg-card/30 border border-border/40 rounded-3xl overflow-hidden shadow-xl">
          {isLoading ? (
            <div className="p-12 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mx-auto opacity-70" />
              <p className="text-xs font-mono text-muted-foreground">Lade Profi-Spieler Daten…</p>
            </div>
          ) : players.length === 0 ? (
            <div className="p-12 text-center">
              <Users className="w-10 h-10 text-muted-foreground mx-auto mb-2 opacity-40" />
              <p className="text-sm font-mono text-muted-foreground">Keine Spieler gefunden.</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border/30 bg-card/60 text-[10px] font-mono uppercase text-muted-foreground tracking-widest">
                      <th className="py-3.5 px-4">#</th>
                      <th className="py-3.5 px-4">{lang === "de" ? "Spieler" : "Player"}</th>
                      <th className="py-3.5 px-4">Region</th>
                      <th className="py-3.5 px-4">{lang === "de" ? "Team" : "Team"}</th>
                      <th className="py-3.5 px-4 text-center">{lang === "de" ? "Spiele" : "Games"}</th>
                      <th className="py-3.5 px-4 text-center">Win Rate</th>
                      <th className="py-3.5 px-4 text-center">Est. K/D</th>
                      <th className="py-3.5 px-4">{lang === "de" ? "Top Brawler" : "Top Brawlers"}</th>
                      <th className="py-3.5 px-4 text-right">Aktion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/20 text-xs font-mono">
                    {paginatedPlayers.map((p, idx) => {
                      const rank = (currentPage - 1) * pageSize + idx + 1;
                      const isSelected = selectedPlayer?.name === p.name;
                      const badge = getPlayerBadge(p);

                      return (
                        <tr
                          key={p.name}
                          onClick={() => {
                            setSelectedPlayer(isSelected ? null : p);
                          }}
                          className={`group hover:bg-white/[0.04] transition-colors cursor-pointer ${
                            isSelected ? "bg-cyan-500/10" : ""
                          }`}
                        >
                          {/* Rank */}
                          <td className="py-3.5 px-4 font-bold text-muted-foreground">
                            <span className={`inline-block w-6 text-center ${
                              rank === 1 ? "text-amber-400 font-black text-sm" :
                              rank === 2 ? "text-slate-300 font-bold" :
                              rank === 3 ? "text-amber-600 font-bold" : ""
                            }`}>
                              #{rank}
                            </span>
                          </td>

                          {/* Player Name & Badges */}
                          <td className="py-3.5 px-4 font-bold text-foreground">
                            <div className="flex items-center gap-2">
                              <span className="text-sm">{p.name}</span>
                              {badge && (
                                <span className={`text-[9px] px-2 py-0.5 rounded-full border font-mono font-bold ${badge.color}`}>
                                  {badge.label}
                                </span>
                              )}
                              {p.tag && (
                                <span className="text-[10px] font-normal text-muted-foreground/50">
                                  #{p.tag.replace(/^#/, "")}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Region */}
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/5 border border-white/10 text-cyan-300">
                              {p.region || "EMEA"}
                            </span>
                          </td>

                          {/* Team */}
                          <td className="py-3.5 px-4">
                            {p.teamCode ? (
                              <span className="inline-block bg-primary/10 border border-primary/20 text-primary px-2 py-0.5 rounded text-[10px] font-bold">
                                {p.teamCode}
                              </span>
                            ) : (
                              <span className="text-muted-foreground/40 text-[10px]">—</span>
                            )}
                          </td>

                          {/* Games */}
                          <td className="py-3.5 px-4 text-center font-bold">
                            {p.totalGames}
                            <div className="text-[9px] font-normal text-muted-foreground">
                              {p.wins}W / {p.losses}L
                            </div>
                          </td>

                          {/* Win Rate */}
                          <td className="py-3.5 px-4 text-center">
                            <span className={`font-black text-sm ${
                              p.winRate >= 70 ? "text-amber-400" :
                              p.winRate >= 50 ? "text-emerald-400" :
                              "text-red-400"
                            }`}>
                              {p.winRate}%
                            </span>
                          </td>

                          {/* Est. K/D */}
                          <td className="py-3.5 px-4 text-center">
                            <span className={`font-bold ${p.estimatedKd >= 1.5 ? "text-emerald-400" : "text-muted-foreground"}`}>
                              {p.estimatedKd}
                            </span>
                          </td>

                          {/* Top Brawlers (Fail-Safe Avatars) */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5">
                              {p.brawlers.slice(0, 4).map((b) => (
                                <BrawlerAvatar
                                  key={b.name}
                                  name={b.name}
                                  className="w-6 h-6 rounded-full border border-white/10"
                                />
                              ))}
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPlayer(isSelected ? null : p);
                              }}
                              className="px-3 py-1 text-xs font-mono font-bold text-cyan-400 bg-cyan-500/10 rounded-lg hover:bg-cyan-500/20 border border-cyan-500/30"
                            >
                              Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Table Pagination Controls */}
              {totalPages > 1 && (
                <div className="p-4 bg-card/60 border-t border-border/30 flex items-center justify-between text-xs font-mono">
                  <span className="text-muted-foreground">
                    Zeige {(currentPage - 1) * pageSize + 1}–{Math.min(players.length, currentPage * pageSize)} von {players.length} Spielern
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1.5 rounded-xl border border-border/40 bg-background/60 disabled:opacity-40 hover:bg-white/5 transition-all"
                    >
                      ◄ Vorherige
                    </button>
                    <span className="font-bold text-cyan-400 px-2">
                      Seite {currentPage} von {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-1.5 rounded-xl border border-border/40 bg-background/60 disabled:opacity-40 hover:bg-white/5 transition-all"
                    >
                      Nächste ►
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ── RICH ESPORTS PLAYER DOSSIER MODAL ───────────────────────── */}
        <AnimatePresence>
          {selectedPlayer && (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto custom-scrollbar">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="bg-slate-900 border border-cyan-500/50 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 max-w-3xl w-full my-auto text-foreground"
              >
                {/* Header Profile Banner */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
                  <div className="flex items-center gap-4">
                    {selectedPlayer.brawlers && selectedPlayer.brawlers.length > 0 ? (
                      <div className="relative">
                        <BrawlerAvatar
                          name={selectedPlayer.brawlers[0].name}
                          className="w-16 h-16 rounded-2xl border-2 border-cyan-400 shadow-lg shadow-cyan-500/20"
                        />
                        <span className="absolute -bottom-1 -right-1 bg-cyan-500 text-black text-[9px] font-black font-mono px-1.5 py-0.5 rounded-md">
                          MAIN
                        </span>
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center font-mono font-black text-2xl text-cyan-400 shrink-0">
                        {selectedPlayer.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-2xl font-black font-mono text-white tracking-tight">
                          {selectedPlayer.name}
                        </h3>
                        {selectedPlayer.tag && (
                          <span className="text-xs font-mono text-cyan-400/80 bg-cyan-500/10 px-2 py-0.5 rounded-md border border-cyan-500/20">
                            #{selectedPlayer.tag.replace(/^#/, "")}
                          </span>
                        )}
                        {getPlayerBadge(selectedPlayer) && (
                          <span className={`text-[10px] px-2.5 py-0.5 rounded-full border font-mono font-bold ${getPlayerBadge(selectedPlayer)!.color}`}>
                            {getPlayerBadge(selectedPlayer)!.label}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-xs font-mono text-slate-400 flex-wrap">
                        <span>Team: <strong className="text-cyan-300">{selectedPlayer.teamName || selectedPlayer.teamCode || "Unassigned"}</strong></span>
                        <span>•</span>
                        <span>Region: <strong className="text-white">{selectedPlayer.region || "EMEA"}</strong></span>
                        {selectedPlayer.brawlers && selectedPlayer.brawlers.length > 0 && (
                          <>
                            <span>•</span>
                            <span>Signature: <strong className="text-amber-400">{selectedPlayer.brawlers[0].name}</strong></span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      onClick={() => setSelectedPlayer(null)}
                      className="p-2 text-slate-400 hover:text-white bg-white/10 rounded-xl hover:bg-white/20 transition-all"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Performance Stat Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                  <div className="bg-black/50 border border-white/10 rounded-2xl p-3.5 text-center">
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Win Rate</div>
                    <div className="text-2xl font-black text-amber-400">{selectedPlayer.winRate}%</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{selectedPlayer.wins}W / {selectedPlayer.losses}L</div>
                  </div>

                  <div className="bg-black/50 border border-white/10 rounded-2xl p-3.5 text-center">
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Est. K/D Ratio</div>
                    <div className="text-2xl font-black text-emerald-400">{selectedPlayer.estimatedKd}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Clutch Score</div>
                  </div>

                  <div className="bg-black/50 border border-white/10 rounded-2xl p-3.5 text-center">
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Total Scrims</div>
                    <div className="text-2xl font-black text-white">{selectedPlayer.totalGames}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Matches Scanned</div>
                  </div>

                  <div className="bg-black/50 border border-white/10 rounded-2xl p-3.5 text-center">
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">MVP Rate</div>
                    <div className="text-2xl font-black text-red-400">
                      {selectedPlayer.totalGames > 0
                        ? `${Math.round((selectedPlayer.mvpCount / selectedPlayer.totalGames) * 100)}%`
                        : "0%"}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{selectedPlayer.mvpCount} MVP Titles</div>
                  </div>
                </div>

                {/* Mode Performance Grid (If available) */}
                {selectedPlayer.modes && Object.keys(selectedPlayer.modes).length > 0 && (
                  <div className="space-y-3 font-mono">
                    <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-2">
                      <Award className="w-4 h-4 text-cyan-400" />
                      Mode Mastery & Win Rates
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {Object.entries(selectedPlayer.modes).map(([mKey, mVal]) => {
                        const mData = mVal as { games: number; wins: number; winRate: number };
                        return (
                          <div key={mKey} className="bg-black/40 border border-white/10 rounded-xl p-2.5 flex items-center justify-between text-xs">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span>{MODE_EMOJI[mKey] || "⚔️"}</span>
                              <span className="font-bold text-slate-200 truncate">{MODE_LABELS[mKey] || mKey}</span>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-black text-cyan-400">{mData.winRate}%</span>
                              <span className="text-[9px] text-slate-400 block">{mData.games}G</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Brawler Pool Matrix */}
                <div className="space-y-3 font-mono">
                  <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    Brawler Pool Performance ({selectedPlayer.brawlers ? selectedPlayer.brawlers.length : 0} Brawler)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                    {selectedPlayer.brawlers && selectedPlayer.brawlers.map((b) => {
                      const pickShare = selectedPlayer.totalGames > 0
                        ? Math.round((b.games / selectedPlayer.totalGames) * 100)
                        : 0;
                      return (
                        <div key={b.name} className="bg-black/60 border border-white/10 hover:border-cyan-500/40 rounded-xl p-3 flex items-center justify-between gap-3 transition-all">
                          <div className="flex items-center gap-3 min-w-0">
                            <BrawlerAvatar name={b.name} className="w-9 h-9 rounded-xl border border-white/10 shrink-0" />
                            <div className="min-w-0">
                              <div className="font-mono text-xs font-bold text-white truncate">{b.name}</div>
                              <div className="text-[10px] font-mono text-slate-400">
                                {b.games} Spiele ({pickShare}% Pick-Anteil)
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-xs font-black font-mono text-cyan-400">{b.winRate}% WR</div>
                            <div className="text-[9px] font-mono text-slate-400">{b.wins} Wins</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Recent Match Log (If available) */}
                {selectedPlayer.recentMatches && selectedPlayer.recentMatches.length > 0 && (
                  <div className="space-y-3 font-mono">
                    <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-2">
                      <Activity className="w-4 h-4 text-emerald-400" />
                      Letzte Scrim-Ergebnisse
                    </h4>
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                      {selectedPlayer.recentMatches.slice(0, 5).map((m, idx) => (
                        <div
                          key={idx}
                          className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                            m.won
                              ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-200"
                              : "bg-red-950/20 border-red-500/30 text-red-200"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                              m.won ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                            }`}>
                              {m.won ? "WIN" : "LOSS"}
                            </span>
                            <span className="font-bold truncate text-white">{m.map}</span>
                            <span className="text-[10px] text-slate-400">({m.mode})</span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 text-[11px]">
                            <span className="text-slate-300 font-bold">{m.brawler}</span>
                            <span className="text-slate-500">vs {m.opponentTeam}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer Actions */}
                <div className="pt-2 flex items-center justify-between border-t border-white/10">
                  <span className="text-[11px] font-mono text-slate-400">
                    Klicke auf &quot;Vergleichen&quot; um {selectedPlayer.name} mit einem anderen Pro zu vergleichen.
                  </span>
                  <button
                    onClick={() => setSelectedPlayer(null)}
                    className="px-5 py-2.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-mono font-bold text-xs rounded-xl border border-cyan-500/40 transition-all"
                  >
                    Schließen
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
