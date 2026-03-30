"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Coins, Trophy, Wallet, Percent, Swords, ArrowRight, Users, BarChart3 } from "lucide-react";
import StatCard from "@/components/StatCard";
import { useAuthStore } from "@/context/auth-store";
import { apiGet } from "@/services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { PlatformAnalytics, Tournament, WalletTransaction } from "@/types";

const trendData = [
  { day: "Mon", coins: 980 },
  { day: "Tue", coins: 1220 },
  { day: "Wed", coins: 1160 },
  { day: "Thu", coins: 1410 },
  { day: "Fri", coins: 1680 },
  { day: "Sat", coins: 1890 },
  { day: "Sun", coins: 2120 },
];

export default function DashboardPage() {
  const { profile } = useAuthStore();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const playerName = profile?.username || "Player_X";

  useEffect(() => {
    (async () => {
      try {
        const [tRes, txRes] = await Promise.all([
          apiGet<Tournament[]>("/tournaments"),
          apiGet<WalletTransaction[]>("/wallet/transactions"),
        ]);
        if (tRes.success && Array.isArray(tRes.data)) setTournaments(tRes.data);
        if (txRes.success && Array.isArray(txRes.data)) setTransactions(txRes.data);
      } catch {
        // ignore
      }
    })();
  }, []);

  useEffect(() => {
    if (profile?.role !== "ADMIN") return;
    (async () => {
      try {
        const res = await apiGet<PlatformAnalytics>("/admin/analytics");
        if (res.success && res.data) setAnalytics(res.data);
      } catch {
        setAnalytics(null);
      }
    })();
  }, [profile?.role]);

  const userMetrics = useMemo(() => {
    const joined = transactions.filter((item) => item.type === "tournament_entry").length;
    const wins = transactions.filter((item) => item.type === "tournament_win");
    const winRate = joined > 0 ? `${Math.min(100, Math.round((wins.length / joined) * 100))}%` : "0%";
    return {
      joined,
      wins: wins.length,
      winRate,
    };
  }, [transactions]);

  const isAdmin = profile?.role === "ADMIN";

  return (
    <div className="space-y-8">
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold text-white sm:text-4xl">
          {isAdmin ? "Platform Command Center" : `Welcome back, ${playerName}`}
        </h1>
        <p className="mt-2 text-slate-300">
          {isAdmin
            ? "Monitor growth, tournaments, and transaction performance in real-time."
            : "Ready to dominate? Your stats are looking great today."}
        </p>
      </motion.section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isAdmin ? (
          <>
            <StatCard title="Total Users" value={`${analytics?.totalUsers ?? 0}`} growth="Live from Firestore" icon={<Users className="h-5 w-5" />} />
            <StatCard title="Total Tournaments" value={`${analytics?.totalTournaments ?? tournaments.length}`} growth="Live event count" icon={<Swords className="h-5 w-5" />} />
            <StatCard title="Total Deposits" value={`${analytics?.totalDeposits ?? 0}`} growth="Completed deposits" icon={<Coins className="h-5 w-5" />} />
            <StatCard title="Platform Revenue" value={`${analytics?.totalRevenue ?? 0}`} growth="Entry fee collections" icon={<BarChart3 className="h-5 w-5" />} />
          </>
        ) : (
          <>
            <StatCard title="Wallet Balance" value={`${profile?.walletBalance ?? 0}`} growth="Live wallet balance" icon={<Wallet className="h-5 w-5" />} />
            <StatCard title="Coins Available" value={`${profile?.walletBalance ?? 0}`} growth="Auto updates on transactions" icon={<Coins className="h-5 w-5" />} />
            <StatCard title="Tournaments Joined" value={`${userMetrics.joined}`} growth="Tracked from entry fees" icon={<Swords className="h-5 w-5" />} />
            <StatCard title="Win Rate" value={userMetrics.winRate} growth="Based on transaction history" icon={<Percent className="h-5 w-5" />} />
          </>
        )}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <motion.div whileHover={{ y: -4 }}>
          <Card className="relative overflow-hidden rounded-3xl border-white/10 bg-gradient-to-r from-[#111827] via-[#171d33] to-[#10182e] p-6">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#7C5CFF]/25 blur-3xl" />
            <div className="absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-[#22D3EE]/20 blur-3xl" />
            <div className="relative z-10 grid items-center gap-6 md:grid-cols-[1fr_auto]">
              <div>
                <h2 className="text-2xl font-semibold text-white">Join Tournaments and Win Coins</h2>
                <p className="mt-2 max-w-xl text-slate-300">
                  Compete against the best players, climb the leaderboards and earn massive rewards.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button>Browse Tournaments</Button>
                  <Button variant="outline">{isAdmin ? "View Analytics" : "Deposit Coins"}</Button>
                </div>
              </div>
              <div className="relative mx-auto hidden h-40 w-40 items-center justify-center rounded-full border border-cyan-300/20 bg-cyan-400/10 shadow-[0_0_60px_rgba(34,211,238,0.35)] md:flex">
                <Trophy className="h-16 w-16 text-cyan-300" />
              </div>
            </div>
          </Card>
        </motion.div>

        <Card className="rounded-3xl border-white/10 bg-[#111827]/85">
          <CardHeader>
            <CardTitle className="text-lg text-white">Weekly Performance</CardTitle>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="coinsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C5CFF" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148, 163, 184, 0.2)" strokeDasharray="4 4" />
                <XAxis dataKey="day" stroke="#94a3b8" tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    background: "#0f172a",
                    border: "1px solid rgba(148,163,184,0.2)",
                    borderRadius: "12px",
                  }}
                />
                <Area type="monotone" dataKey="coins" stroke="#22D3EE" fill="url(#coinsGradient)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </section>

      <section>
        <Button variant="ghost" className="group px-0 text-cyan-300 hover:bg-transparent hover:text-cyan-200">
          {isAdmin ? "Open complete platform analytics" : "View full battle analytics"}
          <ArrowRight className="ml-1 h-4 w-4 transition group-hover:translate-x-1" />
        </Button>
      </section>
    </div>
  );
}
