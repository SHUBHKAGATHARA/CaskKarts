"use client";

import { Clock3, Users, Coins, Trophy } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export interface ShowcaseTournament {
  id: string;
  gameImage: string;
  name: string;
  gameName?: string;
  entryFee: number;
  prizePool: number;
  playerCount: number;
  maxPlayers: number;
  startTime: string;
}

export default function TournamentCard({
  tournament,
  onRegister,
  registerDisabled,
}: {
  tournament: ShowcaseTournament;
  onRegister?: (tournament: ShowcaseTournament) => void;
  registerDisabled?: boolean;
}) {
  const progress = Math.min(100, Math.round((tournament.playerCount / tournament.maxPlayers) * 100));

  return (
    <motion.div whileHover={{ y: -8 }} transition={{ type: "spring", stiffness: 260, damping: 20 }}>
      <Card className="overflow-hidden rounded-2xl border-white/10 bg-[#111827]/80">
        <div className="relative h-36 w-full">
          <div
            role="img"
            aria-label={tournament.name}
            className="h-full w-full bg-cover bg-center"
            style={{ backgroundImage: `url(${tournament.gameImage})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111827] to-transparent" />
          <div className="absolute left-3 top-3 rounded-full border border-cyan-400/30 bg-cyan-500/20 px-3 py-1 text-xs font-semibold text-cyan-200">
            Featured
          </div>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex items-start justify-between">
            <h3 className="text-lg font-semibold text-white">{tournament.name}</h3>
            <Trophy className="h-5 w-5 text-[#22D3EE]" />
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-slate-300">
              <p className="text-xs text-slate-400">Entry</p>
              <p className="mt-1 inline-flex items-center gap-1 font-semibold text-white">
                <Coins className="h-3.5 w-3.5 text-amber-300" />
                {tournament.entryFee} coins
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-slate-300">
              <p className="text-xs text-slate-400">Prize Pool</p>
              <p className="mt-1 font-semibold text-emerald-300">{tournament.prizePool} coins</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                Players: {tournament.playerCount}/{tournament.maxPlayers}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock3 className="h-3.5 w-3.5" />
                Starts: {tournament.startTime}
              </span>
            </div>
            <motion.div initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 0.8 }}>
              <Progress value={progress} />
            </motion.div>
          </div>

          <Button className="w-full" onClick={() => onRegister?.(tournament)} disabled={registerDisabled}>
            Register
          </Button>
        </div>
      </Card>
    </motion.div>
  );
}
