"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import TournamentCard from "@/components/TournamentCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/context/auth-store";
import { apiPost } from "@/services/api";
import { apiGet } from "@/services/api";
import { toast } from "sonner";
import type { Tournament } from "@/types";
import type { ShowcaseTournament } from "@/components/TournamentCard";

export default function TournamentsPage() {
  const { profile } = useAuthStore();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [joinLoading, setJoinLoading] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<Tournament[]>("/tournaments");
        if (res.success && Array.isArray(res.data)) setTournaments(res.data);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load tournaments");
      }
    })();
  }, []);

  const categorized = useMemo(() => {
    const upcoming = tournaments.filter((item) => item.status === "upcoming" || item.status === "open");
    const live = tournaments.filter((item) => item.status === "live");
    const completed = tournaments.filter((item) => item.status === "ended" || item.status === "completed");
    const cancelled = tournaments.filter((item) => item.status === "cancelled");
    return { upcoming, live, completed, cancelled };
  }, [tournaments]);

  const toShowcaseTournament = (tournament: Tournament): ShowcaseTournament => ({
    id: tournament.tournamentId,
    gameImage:
      tournament.bannerImage ||
      "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80",
    name: tournament.title,
    gameName: tournament.gameName,
    entryFee: tournament.entryFee,
    prizePool: tournament.prizePool,
    playerCount: tournament.currentPlayers,
    maxPlayers: tournament.maxPlayers,
    startTime: new Date(tournament.startTime).toLocaleString(),
  });

  const handleJoin = async (tournament: ShowcaseTournament) => {
    if (!profile?.id) {
      toast.error("Please login again");
      return;
    }

    const gameName = (tournament.gameName || tournament.name || "this game").trim();
    const gameAccountName = window.prompt(`Enter your ${gameName} username`, "");
    if (gameAccountName === null) return;

    const trimmedGameAccountName = gameAccountName.trim();
    if (!trimmedGameAccountName) {
      toast.error(`Please enter your ${gameName} username`);
      return;
    }

    try {
      setJoinLoading(tournament.id);
      const res = await apiPost<{ joined: boolean }>("/tournaments/join", {
        tournamentId: tournament.id,
        gameAccountName: trimmedGameAccountName,
      });
      if (res.success) {
        toast.success("Joined tournament successfully");
        setTournaments((prev) =>
          prev.map((t) =>
            t.tournamentId === tournament.id ? { ...t, currentPlayers: t.currentPlayers + 1 } : t
          )
        );
      } else {
        throw new Error(res.message);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to join tournament");
    } finally {
      setJoinLoading(null);
    }
  };

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold text-white">Tournaments</h1>
        <p className="mt-1 text-slate-300">Choose your battleground and lock your slot.</p>
      </motion.div>

      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="live">Live</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>

        {(Object.keys(categorized) as Array<keyof typeof categorized>).map((key) => (
          <TabsContent key={key} value={key}>
            {categorized[key].length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#111827]/70 p-8 text-center text-slate-400">
                No tournaments in this category.
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {categorized[key].map((tournament) => (
                  <TournamentCard
                    key={tournament.tournamentId}
                    tournament={toShowcaseTournament(tournament)}
                    onRegister={handleJoin}
                    registerDisabled={profile?.role === "ADMIN" || joinLoading === tournament.tournamentId}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
