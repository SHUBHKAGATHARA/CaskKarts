"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Copy, Check } from "lucide-react";
import { apiGet } from "@/services/api";
import type { MatchRoom } from "@/types";
import { toast } from "sonner";

export default function MatchRoomPage() {
  const searchParams = useSearchParams();
  const tournamentId = searchParams.get("tournamentId");
  const [room, setRoom] = useState<MatchRoom | null>(null);
  const [loading, setLoading] = useState(!!tournamentId);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!tournamentId) return;
    (async () => {
      try {
        const res = await apiGet<MatchRoom>(`/tournaments/match-room/${tournamentId}`);
        if (res.success && res.data) {
          setRoom(res.data);
          setError(null);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load room";
        toast.error(message);
        setError(message);
      } finally {
        setLoading(false);
      }
    })();
  }, [tournamentId]);

  const copy = (label: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopied(label);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(null), 2000);
  };

  if (!tournamentId) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-white">Match Room</h1>
        <p className="text-muted-foreground">Select a tournament from My Tournaments to view room details.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-white">Match Room</h1>
        <p className="text-muted-foreground">
          {error ?? "Room details are not available yet. They unlock when tournament is full or admin releases the room."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Match Room</h1>
        <p className="mt-1 text-muted-foreground">{room.tournament.title} – {room.tournament.gameName}</p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="glass-card">
          <p className="text-sm text-muted-foreground">Room ID</p>
          <div className="mt-2 flex items-center gap-2">
            <p className="font-mono text-xl font-semibold text-indigo-400">{room.roomId}</p>
            <button
              type="button"
              onClick={() => copy("roomId", room.roomId)}
              className="rounded-lg p-2 hover:bg-white/10"
            >
              {copied === "roomId" ? <Check className="h-5 w-5 text-emerald-400" /> : <Copy className="h-5 w-5" />}
            </button>
          </div>
        </div>
        <div className="glass-card">
          <p className="text-sm text-muted-foreground">Room Password</p>
          <div className="mt-2 flex items-center gap-2">
            <p className="font-mono text-xl font-semibold text-indigo-400">{room.roomPassword}</p>
            <button
              type="button"
              onClick={() => copy("password", room.roomPassword)}
              className="rounded-lg p-2 hover:bg-white/10"
            >
              {copied === "password" ? <Check className="h-5 w-5 text-emerald-400" /> : <Copy className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>
      <div className="glass-card">
        <p className="text-sm text-muted-foreground">Match time</p>
        <p className="mt-1 text-white">
          {room.tournament.startTime ? new Date(room.tournament.startTime).toLocaleString() : "—"}
        </p>
      </div>
    </div>
  );
}
