"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Coins, Menu, Search, Trophy, Users, Receipt } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/context/auth-store";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Tournament } from "@/types";
import { apiGet } from "@/services/api";

interface TopNavbarProps {
  onMenuClick?: () => void;
}

type SearchResponse = {
  isAdmin: boolean;
  tournaments: Tournament[];
  matches: Array<{
    matchId: string;
    tournamentId: string;
    title: string;
    gameName: string;
    status: string;
    startTime: string;
  }>;
  users: Array<{ userId: string; username: string; email: string; coins: number; status: string }>;
  transactions: Array<{
    transactionId: string;
    userId: string;
    type: string;
    amount: number;
    status: string;
    referenceId?: string;
    createdAt: string;
  }>;
};

export default function TopNavbar({ onMenuClick }: TopNavbarProps) {
  const router = useRouter();
  const { profile } = useAuthStore();
  const isAdmin = profile?.role === "ADMIN";

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [searching, setSearching] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2) {
      setResults(null);
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await apiGet<SearchResponse>(`/search?q=${encodeURIComponent(q)}&limit=6`);
        if (res.success && res.data) setResults(res.data);
        else setResults(null);
      } catch {
        setResults(null);
      } finally {
        setSearching(false);
      }
    }, 200);
    return () => clearTimeout(t);
  }, [open, query]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const tournaments = results?.tournaments ?? [];
  const matches = results?.matches ?? [];
  const users = results?.users ?? [];
  const transactions = results?.transactions ?? [];
  const hasResults =
    tournaments.length > 0 || matches.length > 0 || users.length > 0 || transactions.length > 0;

  const navigate = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  const initials = (profile?.username || "PX")
    .split(" ")
    .map((token) => token[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b1120]/70 backdrop-blur-2xl">
      <div className="flex h-20 items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenuClick} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </Button>

        <div ref={searchRef} className="relative hidden w-full max-w-xl md:block">
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              className="pl-10"
              placeholder={isAdmin ? "Search tournaments, users, transactions…" : "Search tournaments, games…"}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
            />
          </motion.div>

          <AnimatePresence>
            {open && query && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="absolute top-full mt-2 w-full rounded-2xl border border-white/10 bg-[#111827]/95 backdrop-blur-2xl shadow-2xl overflow-hidden"
              >
                {query.trim().length < 2 ? (
                  <div className="px-4 py-5 text-center text-sm text-slate-400">
                    Type at least 2 characters…
                  </div>
                ) : searching ? (
                  <div className="px-4 py-5 text-center text-sm text-slate-400">
                    Searching…
                  </div>
                ) : !hasResults ? (
                  <div className="px-4 py-6 text-center text-sm text-slate-400">
                    No results for &ldquo;{query}&rdquo;
                  </div>
                ) : null}

                {tournaments.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-400 border-b border-white/5">
                      <Trophy className="h-3 w-3" /> Tournaments
                    </div>
                    {tournaments.slice(0, 6).map((t) => (
                      <button
                        key={t.tournamentId}
                        type="button"
                        onClick={() => navigate(`/tournaments`)}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-white/5 transition-colors"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/20">
                          <Trophy className="h-4 w-4 text-purple-300" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{t.title}</p>
                          <p className="text-xs text-slate-400">{t.gameName} · {t.entryFee} coins entry</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {matches.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-400 border-b border-white/5">
                      <Trophy className="h-3 w-3" /> Matches
                    </div>
                    {matches.slice(0, 6).map((match) => (
                      <button
                        key={match.matchId}
                        type="button"
                        onClick={() => navigate(`/match-room?tournamentId=${encodeURIComponent(match.tournamentId)}`)}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-white/5 transition-colors"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/20">
                          <Trophy className="h-4 w-4 text-cyan-300" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{match.title}</p>
                          <p className="text-xs text-slate-400">{match.gameName}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {users.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-400 border-b border-white/5">
                      <Users className="h-3 w-3" /> Users
                    </div>
                    {users.slice(0, 6).map((u) => (
                      <button
                        key={u.userId}
                        type="button"
                        onClick={() => navigate(`/admin/users`)}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-white/5 transition-colors"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-cyan-500/20 text-xs font-bold text-cyan-300">
                          {u.username.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{u.username}</p>
                          <p className="text-xs text-slate-400">{u.email} · {u.coins} coins</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {isAdmin && transactions.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-400 border-b border-white/5">
                      <Receipt className="h-3 w-3" /> Wallet Transactions (by User ID)
                    </div>
                    {transactions.slice(0, 6).map((tx) => (
                      <button
                        key={tx.transactionId}
                        type="button"
                        onClick={() => navigate(`/admin/wallet-manager`)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-white/5 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{tx.type}</p>
                          <p className="text-xs text-slate-400 truncate">User: {tx.userId} · Ref: {tx.referenceId ?? "—"}</p>
                        </div>
                        <span className="text-sm font-semibold text-slate-200">{tx.amount}c</span>
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="ml-auto flex items-center gap-3">
          <motion.div whileHover={{ y: -2 }} className="hidden items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-4 py-2 sm:flex">
            <Coins className="h-4 w-4 text-cyan-300" />
            <span className="text-sm font-semibold text-cyan-200">{profile?.walletBalance ?? 0} coins</span>
          </motion.div>

          <Button variant="secondary" size="icon" className="rounded-full border border-white/15" onClick={() => router.push("/notifications")}>
            <Bell className="h-4 w-4" />
          </Button>

          <div className="flex items-center gap-3 rounded-full border border-white/15 bg-white/5 px-2 py-1.5">
            <Avatar className="h-8 w-8">
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="hidden pr-2 sm:block">
              <p className="text-sm font-semibold text-white">{profile?.username ?? "Player_X"}</p>
              <p className="text-xs text-cyan-300">{isAdmin ? "Admin" : "Pro Gamer"}</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
