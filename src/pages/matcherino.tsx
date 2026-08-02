import React, { useState, useCallback, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import {
  Trophy, Activity, AlertCircle, RefreshCw,
  Calendar, ArrowRight, Sparkles, Users, DollarSign,
  ChevronLeft, ChevronRight, CheckCircle2, Zap, Database, Loader2, ExternalLink, Crown, Award, Medal
} from "lucide-react";

import { useToast } from "@/hooks/use-toast";

// ── EU Test List ──────────────────────────────────────────────────────────────

interface EuTournament {
  id: number;
  title: string;
  region: string;
  gameRegionId: number;
  bracketStatus: string;
  startAt: string | null;
  prizePool: string;
  teamsRegistered: number;
  matcherinoLink: string;
  importUrl: string;
  inDatabase?: boolean;
  dbId?: number | null;
  dbMatchCount?: number;
  dbStatus?: string | null;
}

interface LeaderboardPlayer {
  playerName: string;
  wins: number;
  teams: string[];
  latestTournament: string | null;
  tournamentsCount: number;
}

const REGION_FLAGS: Record<string, string> = {
  "EU/Ireland": "🇮🇪",
  "EU/Italy": "🇮🇹",
  "EU/Germany-1": "🇩🇪",
  "EU/Germany-2": "🇩🇪",
  "EU/Finland": "🇫🇮",
};

function BracketBadge({ status }: { status: string }) {
  if (status === "completed")
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Completed
      </span>
    );
  if (status === "in-progress")
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-primary/15 text-primary border border-primary/25">
        <Activity className="w-2.5 h-2.5 animate-pulse" /> In Progress
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-white/5 text-muted-foreground border border-white/10">
      {status}
    </span>
  );
}

const EU_CACHE_KEY = "eu_test_list_cache";
const PAGE_SIZE = 10;

interface EuCache {
  tournaments: EuTournament[];
  fetchedAt: string; // ISO string
}

function LeaderboardPanel() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalProcessed, setTotalProcessed] = useState<number>(0);

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/matcherino/leaderboard");
      if (!res.ok) throw new Error("Failed to fetch");
      const json = await res.json();
      setLeaderboard(json.top15 ?? []);
      setTotalProcessed(json.totalTournamentsProcessed ?? 0);
    } catch {
      // Fallback state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  return (
    <div className="bg-card/40 border border-border/40 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-border/30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
            <Crown className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
              Top 15 Champions
            </h3>
            <p className="text-[10px] font-mono text-muted-foreground">
              Meiste Matcherino Turniersiege ({totalProcessed || 122} Events)
            </p>
          </div>
        </div>

        <button
          onClick={fetchLeaderboard}
          disabled={loading}
          className="p-1.5 rounded-lg bg-card/60 border border-border/40 hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
          title="Leaderboard aktualisieren"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-amber-400" : ""}`} />
        </button>
      </div>

      {loading && leaderboard.length === 0 && (
        <div className="space-y-2 py-2">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-10 rounded-xl bg-amber-500/5 border border-amber-500/10 animate-pulse" />
          ))}
        </div>
      )}

      {!loading && leaderboard.length === 0 && (
        <div className="py-8 text-center text-xs font-mono text-muted-foreground">
          Keine Leaderboard-Daten verfügbar
        </div>
      )}

      {leaderboard.length > 0 && (
        <div className="space-y-1.5">
          {leaderboard.map((player, idx) => {
            const rank = idx + 1;
            const isTop3 = rank <= 3;
            const rankBadgeClass =
              rank === 1
                ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                : rank === 2
                ? "bg-slate-300/20 text-slate-200 border-slate-300/40"
                : rank === 3
                ? "bg-amber-700/20 text-amber-400 border-amber-700/40"
                : "bg-white/5 text-muted-foreground border-white/10";

            return (
              <motion.div
                key={player.playerName}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.02, duration: 0.15 }}
                className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border transition-colors ${
                  rank === 1
                    ? "bg-amber-500/10 border-amber-500/25 hover:bg-amber-500/15"
                    : "bg-card/40 border-border/30 hover:bg-violet-500/5 hover:border-violet-500/25"
                }`}
              >
                {/* Left: Rank & Player info */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-6 h-6 shrink-0 rounded-lg flex items-center justify-center text-xs font-mono font-bold border ${rankBadgeClass}`}>
                    {rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`}
                  </span>

                  <div className="min-w-0">
                    <div className="text-xs font-bold font-mono text-foreground truncate">
                      {player.playerName}
                    </div>
                    {player.teams.length > 0 && (
                      <div className="flex items-center gap-1 text-[10px] font-mono text-muted-foreground truncate">
                        {player.teams.slice(0, 2).map((t, tidx) => (
                          <span key={tidx} className="bg-white/5 px-1.5 py-0.2 rounded text-[9px] border border-white/5 text-violet-300/90">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Wins badge */}
                <div className="shrink-0 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    <Trophy className="w-3 h-3 text-amber-400" />
                    {player.wins} {player.wins === 1 ? "Sieg" : "Siege"}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function EuTestList() {
  const [tournaments, setTournaments] = useState<EuTournament[]>(() => {
    try {
      const raw = sessionStorage.getItem(EU_CACHE_KEY);
      if (!raw) return [];
      const cache: EuCache = JSON.parse(raw);
      return cache.tournaments ?? [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [lastFetched, setLastFetched] = useState<Date | null>(() => {
    try {
      const raw = sessionStorage.getItem(EU_CACHE_KEY);
      if (!raw) return null;
      const cache: EuCache = JSON.parse(raw);
      return cache.fetchedAt ? new Date(cache.fetchedAt) : null;
    } catch {
      return null;
    }
  });
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const fetchEuTournaments = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/corestats/eu-scan");
      const json = await res.json();
      if (!json.ok) throw new Error(json.error ?? "Unknown error");
      const fetched = json.tournaments ?? [];
      const now = new Date();
      setTournaments(fetched);
      setLastFetched(now);
      try {
        const cache: EuCache = { tournaments: fetched, fetchedAt: now.toISOString() };
        sessionStorage.setItem(EU_CACHE_KEY, JSON.stringify(cache));
      } catch { /* quota exceeded — ignore */ }
    } catch (err: any) {
      setError(err.message ?? "Failed to fetch");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Initial auto fetch if empty
  useEffect(() => {
    if (tournaments.length === 0) {
      fetchEuTournaments();
    }
  }, [tournaments.length, fetchEuTournaments]);

  const handleCardClick = useCallback(async (t: EuTournament) => {
    if (t.inDatabase && t.dbId) {
      navigate(`/tournaments/${t.dbId}`);
      return;
    }

    setImportingId(t.id);
    try {
      const res = await fetch("/api/tournaments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: t.importUrl }),
      });

      const data = await res.json();
      if ((res.ok || res.status === 409 || res.status === 201) && data && data.id) {
        setTournaments((prev) =>
          prev.map((item) =>
            item.id === t.id
              ? { ...item, inDatabase: true, dbId: data.id, dbMatchCount: data.matchCount }
              : item
          )
        );
        navigate(`/tournaments/${data.id}`);
        return;
      }
      navigate(`/tournaments/${t.id}`);
    } catch {
      navigate(`/tournaments/${t.id}`);
    } finally {
      setImportingId(null);
    }
  }, [navigate]);

  // Pagination calculation
  const totalEvents = tournaments.length;
  const totalPages = Math.max(1, Math.ceil(totalEvents / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const endIdx = Math.min(startIdx + PAGE_SIZE, totalEvents);
  const currentEvents = useMemo(
    () => tournaments.slice(startIdx, endIdx),
    [tournaments, startIdx, endIdx]
  );

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Matcherino Tournaments List */}
        <div className="lg:col-span-7 space-y-4">
          {/* Header bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-card/40 border border-border/40 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center">
                <Trophy className="w-5 h-5 text-violet-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold uppercase tracking-widest text-foreground">
                    Matcherino EU Tournaments
                  </span>
                  {!loading && totalEvents > 0 && (
                    <span className="text-[10px] font-mono font-semibold bg-violet-500/20 text-violet-300 border border-violet-500/30 px-2 py-0.5 rounded-full">
                      {totalEvents} Turniere
                    </span>
                  )}
                </div>
                {lastFetched && (
                  <div className="text-[11px] font-mono text-muted-foreground/80 mt-0.5">
                    Stand: {lastFetched.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2.5 px-4 py-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-mono text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Fehler beim Laden der Turniere</div>
                <div className="text-[11px] opacity-80 mt-0.5">{error}</div>
              </div>
            </div>
          )}

          {/* Empty / initial state */}
          {!loading && totalEvents === 0 && !error && (
            <div className="rounded-2xl border border-dashed border-violet-500/20 bg-violet-500/5 px-5 py-12 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-3">
                <Sparkles className="w-6 h-6 text-violet-400" />
              </div>
              <p className="text-sm font-mono font-bold text-violet-300 mb-1">Keine Turniere gefunden</p>
              <p className="text-xs font-mono text-muted-foreground/60 max-w-[280px]">
                Drücke "Aktualisieren", um alle EU-Turniere von Matcherino und Corestats abzurufen.
              </p>
            </div>
          )}

          {/* Loading skeletons */}
          {loading && (
            <div className="space-y-2.5">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-18 rounded-xl bg-violet-500/5 border border-violet-500/10 animate-pulse" />
              ))}
            </div>
          )}

          {/* Top Pagination Control */}
          {!loading && totalEvents > 0 && (
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-mono text-muted-foreground">
                Zeige Event <span className="font-bold text-foreground">{startIdx + 1}–{endIdx}</span> von{" "}
                <span className="font-bold text-foreground">{totalEvents}</span>
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono font-bold rounded-lg border bg-card hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Zurück
                </button>
                <span className="text-xs font-mono px-2 py-1 bg-card/60 border rounded-lg">
                  Seite <strong className="text-foreground">{currentPage}</strong> / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono font-bold rounded-lg border bg-card hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Weiter
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Tournament list */}
          {!loading && totalEvents > 0 && (
            <AnimatePresence mode="wait">
              <motion.div
                key={`page-${currentPage}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-2.5"
              >
                {currentEvents.map((t, idx) => {
                  const hasDraftsInDb = t.inDatabase && (t.dbMatchCount ?? 0) > 0;

                  return (
                    <motion.div
                      key={t.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.03, 0.4), duration: 0.2 }}
                      onClick={() => window.open(t.matcherinoLink, "_blank", "noopener,noreferrer")}
                      className={`group rounded-xl border transition-all duration-200 px-4 py-3 cursor-pointer select-none ${
                        hasDraftsInDb || t.inDatabase
                          ? "border-emerald-500/25 bg-emerald-500/5 hover:border-emerald-500/45 hover:bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.06)]"
                          : "border-border/50 bg-card/40 hover:border-violet-500/40 hover:bg-violet-500/5"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        {/* Left: Info */}
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="shrink-0">
                            <BracketBadge status={t.bracketStatus} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-xs sm:text-sm font-bold font-mono text-foreground group-hover:text-violet-300 transition-colors truncate">
                                {t.title}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono text-muted-foreground">
                              <span className="text-foreground/80 font-semibold">{REGION_FLAGS[t.region] ?? "🌍"} {t.region}</span>
                              {t.startAt && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3 text-violet-400/80" />
                                  {new Date(t.startAt).toLocaleDateString("de-DE", {
                                    day: "2-digit", month: "short", year: "numeric",
                                  })}
                                </span>
                              )}
                              {parseFloat(t.prizePool) > 0 && (
                                <span className="flex items-center gap-1 text-emerald-400/90 font-semibold">
                                  <DollarSign className="w-3 h-3" />
                                  {t.prizePool}
                                </span>
                              )}
                              {t.teamsRegistered > 0 && (
                                <span className="flex items-center gap-1">
                                  <Users className="w-3 h-3 text-amber-400/80" />
                                  {t.teamsRegistered} Teams
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right side: External Link */}
                        <div className="shrink-0 flex items-center gap-2">
                          <a
                            href={t.matcherinoLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-violet-500/20 group-hover:border-violet-500/30 transition-colors"
                            title="Auf Matcherino öffnen"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-muted-foreground group-hover:text-violet-300 transition-all" />
                          </a>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          )}

          {/* Bottom Pagination Control */}
          {!loading && totalPages > 1 && (
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-border/30">
              <span className="text-xs font-mono text-muted-foreground">
                Seite <strong className="text-foreground">{currentPage}</strong> von {totalPages}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono font-bold rounded-lg border bg-card hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Zurück
                </button>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono font-bold rounded-lg border bg-card hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Weiter
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Top 15 Leaderboard */}
        <div className="lg:col-span-5">
          <LeaderboardPanel />
        </div>
      </div>
    </section>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function MatcherinoPage() {
  return (
    <div className="min-h-[100dvh] bg-background">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden border-b border-border/25">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(139,92,246,0.12),transparent)] pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-6">
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center shadow-[0_0_16px_rgba(139,92,246,0.2)]">
              <Trophy className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <div className="text-[9px] font-mono font-bold text-violet-400/60 uppercase tracking-[0.35em] leading-none mb-1">Tournament Tracker</div>
              <h1 className="text-2xl font-black font-mono tracking-tight leading-none">Matcherino & Leaderboard</h1>
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── Tournaments & Leaderboard ────────────────────────────────────────── */}
      <EuTestList />
    </div>
  );
}
