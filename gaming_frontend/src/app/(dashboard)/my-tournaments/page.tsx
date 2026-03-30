"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import TournamentCard from "@/components/TournamentCard";
import { apiGet } from "@/services/api";
import type { Tournament } from "@/types";

export default function MyTournamentsPage() {
  const router = useRouter();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<Tournament[]>("/tournaments/my/list");
        if (res.success && Array.isArray(res.data)) setTournaments(res.data);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleViewRoom = (tournamentId: string) => {
    router.push(`/match-room?tournamentId=${encodeURIComponent(tournamentId)}`);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">My Tournaments</h1>
        <p className="mt-1 text-muted-foreground">Tournaments you have joined.</p>
      </div>
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {tournaments.map((t) => (
            <div key={t.tournamentId} className="space-y-3">
              <TournamentCard
                tournament={{
                  id: t.tournamentId,
                  gameImage:
                    t.bannerImage ||
                    "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80",
                  name: t.title,
                  entryFee: t.entryFee,
                  prizePool: t.prizePool,
                  playerCount: t.currentPlayers,
                  maxPlayers: t.maxPlayers,
                  startTime: new Date(t.startTime).toLocaleString(),
                }}
              />
              <button
                type="button"
                onClick={() => handleViewRoom(t.tournamentId)}
                className="w-full rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2.5 text-sm font-semibold text-cyan-200"
              >
                View Match Room
              </button>
            </div>
          ))}
        </div>
      )}
      {!loading && tournaments.length === 0 && (
        <p className="py-12 text-center text-muted-foreground">You haven&apos;t joined any tournaments yet.</p>
      )}
    </div>
  );
}
