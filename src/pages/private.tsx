import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock, Unlock, Key, ShieldCheck, RefreshCw, LogOut, Sparkles,
  Users, Swords, Trophy, Shield, Flame, Star, Filter, Plus, Trash2,
  Award, BarChart3, Radio, Info, ChevronRight, Notebook, BookOpen,
  Edit3, Copy, Check, FileText, Search, AlertTriangle
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";

const SECRET_CODE = "Beni1234";
const STORAGE_KEY = "private_access_granted";

type TrackedPlayerItem = {
  tag: string;
  name: string;
  addedAt: string;
};

type MatchItem = {
  id: string;
  battleTime: string;
  mode: string;
  map: string;
  gameCategory: "friendly" | "ranked" | "tournament" | "trophy";
  rawType: string;
  result: "victory" | "defeat" | "draw";
  duration: number;
  trophyChange: number;
  starPlayer: { tag?: string; name?: string; brawler?: any } | null;
  isMvp: boolean;
  teams: Array<Array<{ tag?: string; name?: string; brawler?: { name?: string; power?: number; trophies?: number } }>>;
};

type NoteItem = {
  id: string;
  title: string;
  content: string;
  category: string;
  updatedAt: string;
};

export default function PrivatePage() {
  const { lang } = useLanguage();
  const isDe = lang === "de";

  const [code, setCode] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Tabs: "tracker" | "notes"
  const [activeTab, setActiveTab] = useState<"tracker" | "notes">("tracker");

  // Tracker state
  const [trackedPlayers, setTrackedPlayers] = useState<TrackedPlayerItem[]>([
    { tag: "PGG8QQJ8Y", name: "BC* | Greg (#PGG8QQJ8Y)", addedAt: new Date().toISOString() },
  ]);
  const [selectedTag, setSelectedTag] = useState<string>("PGG8QQJ8Y");
  const [newTagInput, setNewTagInput] = useState<string>("");
  const [trackerLoading, setTrackerLoading] = useState<boolean>(false);
  const [trackerData, setTrackerData] = useState<{
    player: any;
    matches: MatchItem[];
    isLiveApi: boolean;
    apiError: string | null;
    allowedIp: string;
  } | null>(null);

  // Category Filter for matches
  const [gameFilter, setGameFilter] = useState<"all" | "friendly" | "ranked" | "tournament">("all");

  // Notebook State
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [noteSearch, setNoteSearch] = useState("");
  const [selectedNoteCategory, setSelectedNoteCategory] = useState<string>("all");
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [isNoteFormOpen, setIsNoteFormOpen] = useState(false);
  const [noteTitleInput, setNoteTitleInput] = useState("");
  const [noteContentInput, setNoteContentInput] = useState("");
  const [noteCategoryInput, setNoteCategoryInput] = useState("Tactics");
  const [copiedNoteId, setCopiedNoteId] = useState<string | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved === SECRET_CODE) {
      setIsUnlocked(true);
      fetchTrackedPlayers();
      fetchNotes();
    }
  }, []);

  useEffect(() => {
    if (isUnlocked && selectedTag) {
      fetchPlayerData(selectedTag);
    }
  }, [isUnlocked, selectedTag]);

  const fetchTrackedPlayers = async () => {
    try {
      const res = await fetch("/api/private/tracker/players");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setTrackedPlayers(data);
        }
      }
    } catch {
      // ignore
    }
  };

  const fetchPlayerData = async (tag: string) => {
    setTrackerLoading(true);
    const clean = tag.replace(/^#/, "").trim().toUpperCase();
    try {
      const res = await fetch(`/api/private/tracker/player/${clean}`);
      if (res.ok) {
        const data = await res.json();
        setTrackerData(data);
      }
    } catch {
      // ignore
    } finally {
      setTrackerLoading(false);
    }
  };

  const fetchNotes = async () => {
    setNotesLoading(true);
    try {
      const res = await fetch("/api/private/notes");
      if (res.ok) {
        const data = await res.json();
        setNotes(data);
      }
    } catch {
      // ignore
    } finally {
      setNotesLoading(false);
    }
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    const tag = newTagInput.trim().replace(/^#/, "").toUpperCase();
    if (!tag) return;

    try {
      const res = await fetch("/api/private/tracker/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: SECRET_CODE,
          tag,
          name: `#${tag}`,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.trackedPlayers) {
          setTrackedPlayers(data.trackedPlayers);
        }
        setSelectedTag(tag);
        setNewTagInput("");
      }
    } catch {
      // ignore
    }
  };

  const handleDeletePlayer = async (tagToDelete: string) => {
    try {
      const clean = tagToDelete.replace(/^#/, "").trim().toUpperCase();
      const res = await fetch(`/api/private/tracker/players/${clean}?code=${SECRET_CODE}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const data = await res.json();
        const updated = data.trackedPlayers || [];
        setTrackedPlayers(updated);
        if (selectedTag === clean) {
          if (updated.length > 0) {
            setSelectedTag(updated[0].tag);
          } else {
            setSelectedTag("PGG8QQJ8Y");
          }
        }
      }
    } catch {
      // ignore
    }
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitleInput.trim()) return;

    const notePayload = {
      id: editingNote ? editingNote.id : `note_${Date.now()}`,
      title: noteTitleInput.trim(),
      content: noteContentInput.trim(),
      category: noteCategoryInput || "Allgemein",
    };

    try {
      const res = await fetch("/api/private/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: SECRET_CODE,
          note: notePayload,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.notes) {
          setNotes(data.notes);
        }
        setIsNoteFormOpen(false);
        setEditingNote(null);
        setNoteTitleInput("");
        setNoteContentInput("");
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteNote = async (id: string) => {
    try {
      const res = await fetch(`/api/private/notes/${id}?code=${SECRET_CODE}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.notes) {
          setNotes(data.notes);
        }
      }
    } catch {
      // ignore
    }
  };

  const openNewNoteForm = () => {
    setEditingNote(null);
    setNoteTitleInput("");
    setNoteContentInput("");
    setNoteCategoryInput("Tactics");
    setIsNoteFormOpen(true);
  };

  const openEditNoteForm = (n: NoteItem) => {
    setEditingNote(n);
    setNoteTitleInput(n.title);
    setNoteContentInput(n.content);
    setNoteCategoryInput(n.category);
    setIsNoteFormOpen(true);
  };

  const handleCopyNote = (n: NoteItem) => {
    navigator.clipboard.writeText(`${n.title}\n\n${n.content}`);
    setCopiedNoteId(n.id);
    setTimeout(() => setCopiedNoteId(null), 2000);
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (code === SECRET_CODE) {
      setIsUnlocked(true);
      sessionStorage.setItem(STORAGE_KEY, SECRET_CODE);
      fetchTrackedPlayers();
      fetchNotes();
    } else {
      setError(isDe ? "Ungültiger Zugangscode!" : "Invalid access code!");
    }
    setLoading(false);
  };

  const handleLock = () => {
    setIsUnlocked(false);
    sessionStorage.removeItem(STORAGE_KEY);
    setCode("");
  };

  // Lock Screen view
  if (!isUnlocked) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md bg-card/60 border border-amber-500/30 rounded-2xl p-8 shadow-2xl backdrop-blur-xl relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500" />
          
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full">
                Restricted Access
              </span>
              <h1 className="text-xl font-mono font-black text-foreground">
                Private Hub Unlock
              </h1>
              <p className="text-xs text-muted-foreground font-mono">
                {isDe
                  ? "Gib deinen persönlichen Zugangscode ein:"
                  : "Enter your personal access code:"}
              </p>
            </div>

            <form onSubmit={handleUnlock} className="w-full space-y-4 pt-2">
              <div className="space-y-2">
                <div className="relative">
                  <Key className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="password"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Code eingeben..."
                    className="w-full bg-black/50 border border-border/40 focus:border-amber-500/60 rounded-xl pl-10 pr-4 py-3 text-sm font-mono text-foreground placeholder:text-muted-foreground/40 focus:outline-none transition-all"
                    autoFocus
                  />
                </div>
                {error && (
                  <p className="text-xs font-mono text-red-400 text-left pl-1">
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || !code}
                className="w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 text-black font-mono font-bold text-xs py-3 rounded-xl hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 disabled:opacity-50"
              >
                <Unlock className="w-4 h-4" />
                <span>{isDe ? "Zugang Freischalten" : "Unlock Access"}</span>
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    );
  }

  // Filter matches based on category
  const allMatches = trackerData?.matches || [];
  const filteredMatches = allMatches.filter((m) => {
    if (gameFilter === "all") return true;
    return m.gameCategory === gameFilter;
  });

  const totalFilteredGames = filteredMatches.length;
  const winsCount = filteredMatches.filter((m) => m.result === "victory").length;
  const winRate = totalFilteredGames > 0 ? ((winsCount / totalFilteredGames) * 100).toFixed(1) : "0.0";
  const mvpCount = filteredMatches.filter((m) => m.isMvp).length;

  // Filter notes
  const filteredNotes = notes.filter((n) => {
    const matchesCat = selectedNoteCategory === "all" || n.category === selectedNoteCategory;
    const matchesSearch = !noteSearch || n.title.toLowerCase().includes(noteSearch.toLowerCase()) || n.content.toLowerCase().includes(noteSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const noteCategories = Array.from(new Set(notes.map((n) => n.category)));

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card/40 border border-amber-500/30 rounded-2xl p-6 backdrop-blur-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500" />
        
        <div className="space-y-1 relative z-10">
          <div className="flex items-center gap-2">
            <span className="bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> Private Hub
            </span>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
              Code: Beni1234
            </span>
          </div>
          <h1 className="text-2xl font-mono font-black text-foreground flex items-center gap-2">
            Private Dashboard & Notizbuch <Sparkles className="w-5 h-5 text-amber-400" />
          </h1>
          <p className="text-xs font-mono text-muted-foreground">
            {isDe
              ? "Automatische Dauer-Erfassung für Spieler-IDs & persönliches Notizbuch."
              : "Permanent automatic battle tracking for player IDs & private notebook."}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleLock}
            className="flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 font-mono text-xs px-4 py-2 rounded-xl transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{isDe ? "Sperren" : "Lock Area"}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border/30 pb-2">
        <button
          onClick={() => setActiveTab("tracker")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-xs font-bold transition-all ${
            activeTab === "tracker"
              ? "bg-amber-500/20 border border-amber-500/40 text-amber-300 shadow-lg shadow-amber-500/10"
              : "bg-card/20 border border-border/20 text-muted-foreground hover:text-foreground hover:bg-card/40"
          }`}
        >
          <Radio className="w-4 h-4 text-amber-400" />
          <span>{isDe ? "Spieler Live-Tracker (#PGG8QQJ8Y)" : "Player Live Tracker (#PGG8QQJ8Y)"}</span>
        </button>

        <button
          onClick={() => setActiveTab("notes")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-mono text-xs font-bold transition-all ${
            activeTab === "notes"
              ? "bg-amber-500/20 border border-amber-500/40 text-amber-300 shadow-lg shadow-amber-500/10"
              : "bg-card/20 border border-border/20 text-muted-foreground hover:text-foreground hover:bg-card/40"
          }`}
        >
          <Notebook className="w-4 h-4 text-amber-400" />
          <span>{isDe ? "Privates Notizbuch" : "Private Notebook"}</span>
        </button>
      </div>

      {/* TAB 1: PLAYER LIVE TRACKER */}
      {activeTab === "tracker" && (
        <div className="space-y-6">
          {/* Continuous Tracking Notice Banner */}
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center justify-between text-xs font-mono text-emerald-300">
            <div className="flex items-center gap-2.5">
              <Radio className="w-4 h-4 text-emerald-400 animate-pulse shrink-0" />
              <span>
                <strong>Dauerhafte Hintergrund-Erfassung aktiv:</strong> Sobald eine Spieler-ID eingetragen ist, werden alle 3 Minuten automatisch alle neuen Spiele erfasst und dauerhaft gespeichert!
              </span>
            </div>
            <span className="text-[10px] bg-emerald-500/20 px-2.5 py-1 rounded-lg border border-emerald-500/30 text-emerald-300 shrink-0">
              Permanent Sync
            </span>
          </div>

          {/* Tracked Players Header Switcher & Add Form */}
          <div className="bg-card/30 border border-border/30 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" />
                <h2 className="text-sm font-mono font-bold text-foreground">
                  {isDe ? "Getrackte Spieler-IDs" : "Tracked Player IDs"}
                </h2>
              </div>

              {/* Add New Tag Input */}
              <form onSubmit={handleAddPlayer} className="flex items-center gap-2">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-muted-foreground">#</span>
                  <input
                    type="text"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value.toUpperCase())}
                    placeholder="TAG (z.B. PGG8QQJ8Y)"
                    className="bg-black/50 border border-border/40 focus:border-amber-500/60 rounded-xl pl-7 pr-3 py-1.5 text-xs font-mono text-foreground uppercase placeholder:text-muted-foreground/40 focus:outline-none w-44"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!newTagInput.trim()}
                  className="bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1 disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isDe ? "Hinzufügen" : "Add"}</span>
                </button>
              </form>
            </div>

            {/* Chips List of Tracked Players */}
            <div className="flex flex-wrap items-center gap-2">
              {trackedPlayers.map((p) => {
                const isSelected = selectedTag === p.tag;
                return (
                  <div
                    key={p.tag}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-mono transition-all ${
                      isSelected
                        ? "bg-amber-500/20 border-amber-500/50 text-amber-300 font-bold shadow-md shadow-amber-500/10"
                        : "bg-black/40 border-border/30 text-muted-foreground hover:text-foreground hover:border-border/60"
                    }`}
                  >
                    <button
                      onClick={() => setSelectedTag(p.tag)}
                      className="flex items-center gap-1.5"
                    >
                      <Radio className={`w-3 h-3 ${isSelected ? "text-amber-400 animate-pulse" : "text-muted-foreground/50"}`} />
                      <span>{p.name || `#${p.tag}`}</span>
                    </button>
                    {trackedPlayers.length > 1 && (
                      <button
                        onClick={() => handleDeletePlayer(p.tag)}
                        className="text-muted-foreground/50 hover:text-red-400 transition-colors ml-1"
                        title="Remove tag"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Profile Card & Stats Header */}
          {trackerLoading ? (
            <div className="bg-card/20 border border-border/20 rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-muted-foreground font-mono text-xs">
              <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
              <span>{isDe ? "Spieler-Daten & Matchlog laden..." : "Loading player profile & battle log..."}</span>
            </div>
          ) : trackerData ? (
            <div className="space-y-6">
              {/* Main Player Profile Banner */}
              <div className="bg-card/40 border border-amber-500/30 rounded-2xl p-6 backdrop-blur-md relative overflow-hidden space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  {/* Left: Player Avatar & Name */}
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border-2 border-amber-500/40 flex items-center justify-center text-amber-400 font-mono font-black text-xl shadow-lg shadow-amber-500/10 shrink-0">
                      👑
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-2xl font-mono font-black text-foreground">
                          {trackerData.player.name || "BC* | Greg"}
                        </h2>
                        <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                          {trackerData.player.tag}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-muted-foreground mt-1">
                        {trackerData.player.supercellId && (
                          <span className="text-amber-300 font-semibold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                            Supercell ID: {trackerData.player.supercellId}
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                          <Shield className="w-3.5 h-3.5" /> Club: {trackerData.player.club?.name || "2.0 #1"} ({trackerData.player.club?.role || "Mitglied"})
                        </span>
                        <span>•</span>
                        <span>EXP Level: {trackerData.player.expLevel || 280}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Refresh button & status */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => fetchPlayerData(selectedTag)}
                      className="flex items-center gap-1.5 bg-black/40 hover:bg-black/60 border border-border/30 text-muted-foreground hover:text-foreground font-mono text-xs px-3.5 py-2 rounded-xl transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{isDe ? "Aktualisieren" : "Refresh"}</span>
                    </button>
                  </div>
                </div>

                {/* Trophies & Victories Stats Grid (matching screenshot) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-border/20">
                  <div className="bg-black/40 border border-amber-500/20 rounded-xl p-3">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">Trophäen Total</div>
                    <div className="text-lg font-mono font-black text-amber-400 flex items-center gap-1 mt-0.5">
                      <Trophy className="w-4 h-4 shrink-0" />
                      <span>{(trackerData.player.trophies || 76190).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="bg-black/40 border border-border/20 rounded-xl p-3">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">3v3 Siege</div>
                    <div className="text-lg font-mono font-black text-emerald-400 flex items-center gap-1 mt-0.5">
                      <Swords className="w-4 h-4 shrink-0" />
                      <span>{(trackerData.player["3v3Victories"] || 47193).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="bg-black/40 border border-border/20 rounded-xl p-3">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">Showdown Siege</div>
                    <div className="text-lg font-mono font-black text-cyan-400 flex items-center gap-1 mt-0.5">
                      <Flame className="w-4 h-4 shrink-0" />
                      <span>{((trackerData.player.soloVictories || 2122) + (trackerData.player.duoVictories || 2122)).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="bg-black/40 border border-amber-500/20 rounded-xl p-3">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">Rangliste (Masters)</div>
                    <div className="text-lg font-mono font-black text-purple-300 flex items-center gap-1 mt-0.5">
                      <Award className="w-4 h-4 text-purple-400 shrink-0" />
                      <span>{trackerData.player.rankedCurrent || 8647}</span>
                      <span className="text-[10px] text-muted-foreground font-normal ml-1">
                        (Best: {trackerData.player.rankedPeak || 11299})
                      </span>
                    </div>
                  </div>
                </div>

                {/* Extra Stats Badges */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <span className="bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-mono font-bold px-3 py-1 rounded-xl flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-red-400" /> Max. Siegesserie: {trackerData.player.winStreak || 107}
                  </span>
                  <span className="bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold px-3 py-1 rounded-xl flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-400" /> Championship Qualified: Ja
                  </span>
                </div>
              </div>

              {/* Game Category Filter Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-4 bg-card/30 border border-border/30 rounded-2xl p-4">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-mono font-bold text-foreground">
                    {isDe ? "Spiele-Kategorie Filter:" : "Game Category Filter:"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setGameFilter("all")}
                    className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all ${
                      gameFilter === "all"
                        ? "bg-amber-500/20 border border-amber-500/40 text-amber-300"
                        : "bg-black/40 border border-border/20 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Alle Games ({allMatches.length})
                  </button>

                  <button
                    onClick={() => setGameFilter("friendly")}
                    className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all ${
                      gameFilter === "friendly"
                        ? "bg-purple-500/20 border border-purple-500/40 text-purple-300"
                        : "bg-black/40 border border-border/20 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Friendly / Custom ({allMatches.filter((m) => m.gameCategory === "friendly").length})
                  </button>

                  <button
                    onClick={() => setGameFilter("ranked")}
                    className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all ${
                      gameFilter === "ranked"
                        ? "bg-blue-500/20 border border-blue-500/40 text-blue-300"
                        : "bg-black/40 border border-border/20 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Ranked Competitive ({allMatches.filter((m) => m.gameCategory === "ranked").length})
                  </button>

                  <button
                    onClick={() => setGameFilter("tournament")}
                    className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all ${
                      gameFilter === "tournament"
                        ? "bg-amber-500/20 border border-amber-500/40 text-amber-300"
                        : "bg-black/40 border border-border/20 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Turnier / Championship ({allMatches.filter((m) => m.gameCategory === "tournament").length})
                  </button>
                </div>
              </div>

              {/* Filtered Match Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-black/40 border border-border/20 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">Getrackte Matches</div>
                    <div className="text-xl font-mono font-black text-foreground mt-0.5">{totalFilteredGames}</div>
                  </div>
                  <BarChart3 className="w-6 h-6 text-amber-400/50" />
                </div>

                <div className="bg-black/40 border border-border/20 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">Win Rate %</div>
                    <div className="text-xl font-mono font-black text-emerald-400 mt-0.5">{winRate}%</div>
                  </div>
                  <Trophy className="w-6 h-6 text-emerald-400/50" />
                </div>

                <div className="bg-black/40 border border-border/20 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">Wins / Losses</div>
                    <div className="text-xl font-mono font-black text-foreground mt-0.5">
                      <span className="text-emerald-400">{winsCount}W</span> / <span className="text-red-400">{totalFilteredGames - winsCount}L</span>
                    </div>
                  </div>
                  <Swords className="w-6 h-6 text-blue-400/50" />
                </div>

                <div className="bg-black/40 border border-border/20 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">MVP (Star Player)</div>
                    <div className="text-xl font-mono font-black text-amber-400 mt-0.5">{mvpCount} Times</div>
                  </div>
                  <Star className="w-6 h-6 text-amber-400" />
                </div>
              </div>

              {/* Match History List Cards */}
              <div className="space-y-4">
                <h3 className="text-sm font-mono font-bold text-foreground flex items-center gap-2">
                  <Swords className="w-4 h-4 text-amber-400" />
                  {isDe ? "Spiele-Verlauf & Detailed Battle Log" : "Detailed Battle Log & Game Breakdown"}
                </h3>

                {filteredMatches.length === 0 ? (
                  <div className="bg-card/20 border border-border/20 rounded-2xl p-8 text-center font-mono text-xs text-muted-foreground">
                    Keine Spiele in dieser Kategorie gefunden.
                  </div>
                ) : (
                  filteredMatches.map((m) => {
                    const isWin = m.result === "victory";
                    const isDraw = m.result === "draw";

                    let categoryBadge = "bg-blue-500/10 border-blue-500/30 text-blue-400";
                    let categoryText = "Ranked";
                    if (m.gameCategory === "friendly") {
                      categoryBadge = "bg-purple-500/10 border-purple-500/30 text-purple-400";
                      categoryText = "Friendly / Custom";
                    } else if (m.gameCategory === "tournament") {
                      categoryBadge = "bg-amber-500/10 border-amber-500/30 text-amber-400";
                      categoryText = "Tournament / Cup";
                    }

                    return (
                      <div
                        key={m.id}
                        className={`bg-card/40 border rounded-2xl p-5 space-y-4 transition-all ${
                          isWin
                            ? "border-emerald-500/30 shadow-lg shadow-emerald-500/5"
                            : isDraw
                            ? "border-amber-500/30"
                            : "border-red-500/30 shadow-lg shadow-red-500/5"
                        }`}
                      >
                        {/* Top Match Info Line */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/20">
                          <div className="flex items-center gap-3">
                            <span
                              className={`px-3 py-1 rounded-xl font-mono text-xs font-black uppercase tracking-wider ${
                                isWin
                                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                                  : isDraw
                                  ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                                  : "bg-red-500/20 text-red-400 border border-red-500/40"
                              }`}
                            >
                              {isWin ? "Victory" : isDraw ? "Draw" : "Defeat"}
                            </span>

                            <span className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${categoryBadge}`}>
                              {categoryText}
                            </span>

                            {m.isMvp && (
                              <span className="flex items-center gap-1 bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> STAR PLAYER (MVP)
                              </span>
                            )}
                          </div>

                          <div className="text-xs font-mono text-muted-foreground flex items-center gap-2">
                            <span>{m.mode.toUpperCase()}</span>
                            <span>•</span>
                            <span className="text-foreground font-semibold">{m.map}</span>
                            <span>•</span>
                            <span>{new Date(m.battleTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                          </div>
                        </div>

                        {/* Teams Grid Breakdown */}
                        {m.teams && m.teams.length >= 2 && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* My Team */}
                            <div className="bg-black/40 border border-border/20 rounded-xl p-3 space-y-2">
                              <div className="text-[10px] font-mono font-bold text-muted-foreground uppercase flex items-center justify-between">
                                <span>Team 1 (Blue)</span>
                                {m.teams[0]?.some((p) => p.tag?.replace(/^#/, "").toUpperCase() === trackerData.player.tag.replace(/^#/, "")) && (
                                  <span className="text-emerald-400 text-[9px] font-mono">My Team</span>
                                )}
                              </div>

                              <div className="space-y-1.5">
                                {m.teams[0]?.map((p, idx) => {
                                  const isMe = p.tag?.replace(/^#/, "").toUpperCase() === trackerData.player.tag.replace(/^#/, "") || p.name === trackerData.player.name;
                                  return (
                                    <div
                                      key={idx}
                                      className={`flex items-center justify-between p-2 rounded-lg text-xs font-mono ${
                                        isMe ? "bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold" : "bg-card/30 text-foreground/90"
                                      }`}
                                    >
                                      <div className="flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                                        <span>{p.name || "Player"}</span>
                                        {isMe && <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 rounded">(YOU)</span>}
                                      </div>
                                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                        <span className="text-foreground font-semibold">{p.brawler?.name || "BRAWLER"}</span>
                                        <span>Pwr {p.brawler?.power || 11}</span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Opponent Team */}
                            <div className="bg-black/40 border border-border/20 rounded-xl p-3 space-y-2">
                              <div className="text-[10px] font-mono font-bold text-muted-foreground uppercase">
                                Team 2 (Red)
                              </div>

                              <div className="space-y-1.5">
                                {m.teams[1]?.map((p, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-center justify-between p-2 rounded-lg text-xs font-mono bg-card/30 text-foreground/90"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                                      <span>{p.name || "Opponent"}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                      <span className="text-foreground font-semibold">{p.brawler?.name || "BRAWLER"}</span>
                                      <span>Pwr {p.brawler?.power || 11}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* TAB 2: PRIVATE NOTEBOOK / NOTIZBUCH */}
      {activeTab === "notes" && (
        <div className="space-y-6">
          {/* Notebook Header Controls */}
          <div className="bg-card/30 border border-border/30 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Notebook className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-mono font-bold text-foreground">
                  {isDe ? "Persönliches Notizbuch & Scrim Notes" : "Personal Notebook & Scrim Notes"}
                </h2>
              </div>

              <button
                onClick={openNewNoteForm}
                className="bg-gradient-to-r from-amber-500 to-orange-500 text-black font-mono font-bold text-xs px-4 py-2.5 rounded-xl hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10"
              >
                <Plus className="w-4 h-4" />
                <span>{isDe ? "Neue Notiz Erstellen" : "New Note"}</span>
              </button>
            </div>

            {/* Search & Category Filter */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={noteSearch}
                  onChange={(e) => setNoteSearch(e.target.value)}
                  placeholder="Notizen durchsuchen..."
                  className="w-full bg-black/50 border border-border/40 focus:border-amber-500/60 rounded-xl pl-10 pr-4 py-2 text-xs font-mono text-foreground focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  onClick={() => setSelectedNoteCategory("all")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border shrink-0 transition-colors ${
                    selectedNoteCategory === "all"
                      ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
                      : "bg-black/40 border-border/20 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Alle ({notes.length})
                </button>
                {noteCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedNoteCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border shrink-0 transition-colors ${
                      selectedNoteCategory === cat
                        ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
                        : "bg-black/40 border-border/20 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cat} ({notes.filter((n) => n.category === cat).length})
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* New / Edit Note Form Modal/Box */}
          <AnimatePresence>
            {isNoteFormOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-card/50 border border-amber-500/40 rounded-2xl p-6 space-y-4 shadow-xl backdrop-blur-md"
              >
                <div className="flex items-center justify-between pb-2 border-b border-border/20">
                  <h3 className="text-sm font-mono font-bold text-amber-300 flex items-center gap-2">
                    <Edit3 className="w-4 h-4" />
                    {editingNote ? "Notiz bearbeiten" : "Neue Notiz hinzufügen"}
                  </h3>
                  <button
                    onClick={() => setIsNoteFormOpen(false)}
                    className="text-muted-foreground hover:text-foreground text-xs font-mono"
                  >
                    Abbrechen
                  </button>
                </div>

                <form onSubmit={handleSaveNote} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-2 space-y-1">
                      <label className="text-[11px] font-mono text-muted-foreground uppercase">Titel</label>
                      <input
                        type="text"
                        value={noteTitleInput}
                        onChange={(e) => setNoteTitleInput(e.target.value)}
                        placeholder="z.B. Scrim vs FUT - Draft Comps & Bans"
                        className="w-full bg-black/60 border border-border/40 focus:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs font-mono text-foreground focus:outline-none"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-mono text-muted-foreground uppercase">Kategorie</label>
                      <input
                        type="text"
                        value={noteCategoryInput}
                        onChange={(e) => setNoteCategoryInput(e.target.value)}
                        placeholder="Tactics / Scrims / Drafts"
                        className="w-full bg-black/60 border border-border/40 focus:border-amber-500/60 rounded-xl px-3.5 py-2 text-xs font-mono text-foreground focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-muted-foreground uppercase">Inhalt & Strategie-Notizen</label>
                    <textarea
                      value={noteContentInput}
                      onChange={(e) => setNoteContentInput(e.target.value)}
                      placeholder="Schreibe hier deine Gedanken, Picks, Counter, Turnier-Tipps..."
                      rows={6}
                      className="w-full bg-black/60 border border-border/40 focus:border-amber-500/60 rounded-xl p-3.5 text-xs font-mono text-foreground focus:outline-none resize-y leading-relaxed"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsNoteFormOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-mono text-muted-foreground hover:text-foreground bg-black/30 border border-border/20"
                    >
                      Abbrechen
                    </button>
                    <button
                      type="submit"
                      className="bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold px-5 py-2 rounded-xl transition-colors flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>{editingNote ? "Speichern" : "Notiz Speichern"}</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Notes Grid Display */}
          {notesLoading ? (
            <div className="bg-card/20 border border-border/20 rounded-2xl p-12 flex items-center justify-center gap-2 text-xs font-mono text-muted-foreground">
              <RefreshCw className="w-5 h-5 animate-spin text-amber-400" />
              <span>Notizen werden geladen...</span>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="bg-card/20 border border-border/20 rounded-2xl p-12 text-center font-mono text-xs text-muted-foreground space-y-3">
              <FileText className="w-8 h-8 mx-auto opacity-30 text-amber-400" />
              <p>Keine Notizen gefunden.</p>
              <button
                onClick={openNewNoteForm}
                className="bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs px-4 py-2 rounded-xl font-mono font-bold hover:bg-amber-500/30 transition-colors inline-block"
              >
                Erste Notiz erstellen
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredNotes.map((n) => (
                <div
                  key={n.id}
                  className="bg-card/40 border border-border/30 hover:border-amber-500/40 rounded-2xl p-5 space-y-3 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full uppercase">
                          {n.category}
                        </span>
                        <h4 className="text-base font-mono font-bold text-foreground">
                          {n.title}
                        </h4>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleCopyNote(n)}
                          className="p-1.5 rounded-lg bg-black/40 hover:bg-black/60 border border-border/20 text-muted-foreground hover:text-amber-400 transition-colors"
                          title="Copy content"
                        >
                          {copiedNoteId === n.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => openEditNoteForm(n)}
                          className="p-1.5 rounded-lg bg-black/40 hover:bg-black/60 border border-border/20 text-muted-foreground hover:text-amber-400 transition-colors"
                          title="Edit note"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteNote(n.id)}
                          className="p-1.5 rounded-lg bg-black/40 hover:bg-black/60 border border-border/20 text-muted-foreground hover:text-red-400 transition-colors"
                          title="Delete note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs font-mono text-foreground/80 whitespace-pre-wrap leading-relaxed pt-1">
                      {n.content}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-border/20 flex items-center justify-between text-[10px] font-mono text-muted-foreground/60">
                    <span>Zuletzt geändert:</span>
                    <span>{new Date(n.updatedAt).toLocaleDateString()} {new Date(n.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
