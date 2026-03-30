"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import StatCard from "@/components/StatCard";
import type { PlatformAnalytics } from "@/types";
import { Coins, Trophy, Users, Wallet, BarChart3 } from "lucide-react";
import { apiGet } from "@/services/api";

interface AnalyticsSeries {
  dailyTransactions: Array<{ day: string; count: number }>;
  totalDepositsChart: Array<{ day: string; amount: number }>;
  totalWithdrawalsChart: Array<{ day: string; amount: number }>;
  tournamentParticipation: Array<{ name: string; players: number }>;
  activeUsers: Array<{ label: string; users: number }>;
}

const fallbackSeries: AnalyticsSeries = {
  dailyTransactions: [],
  totalDepositsChart: [],
  totalWithdrawalsChart: [],
  tournamentParticipation: [],
  activeUsers: [],
};

export default function AnalyticsPage() {
  const [stats, setStats] = useState<PlatformAnalytics | null>(null);
  const [series, setSeries] = useState<AnalyticsSeries>(fallbackSeries);

  useEffect(() => {
    (async () => {
      try {
        // Optional: wire this up once backend analytics is implemented.
        await apiGet<unknown>("/users/profile");
        setStats(null);
        setSeries(fallbackSeries);
      } catch {
        setStats(null);
        setSeries(fallbackSeries);
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Analytics</h1>
        <p className="mt-1 text-slate-300">Analytics (backend endpoint pending).</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard title="Total Deposited Coins" value={`${stats?.totalDeposits ?? 0}`} growth="Completed credits" icon={<Coins className="h-5 w-5" />} />
        <StatCard title="Total Withdrawn Coins" value={`${stats?.totalWithdrawals ?? 0}`} growth="Approved withdrawals" icon={<Wallet className="h-5 w-5" />} />
        <StatCard title="Total Registered Users" value={`${stats?.totalUsers ?? 0}`} growth="Active players" icon={<Users className="h-5 w-5" />} />
        <StatCard title="Total Tournaments" value={`${stats?.totalTournaments ?? 0}`} growth="Published events" icon={<Trophy className="h-5 w-5" />} />
        <StatCard title="Total Platform Revenue" value={`${stats?.totalRevenue ?? 0}`} growth="Entry fee revenue" icon={<BarChart3 className="h-5 w-5" />} />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card className="rounded-3xl border-white/10 bg-[#111827]/80">
          <CardHeader>
            <CardTitle className="text-white">Total Deposits Chart</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series.totalDepositsChart}>
                <CartesianGrid stroke="rgba(148, 163, 184, 0.2)" strokeDasharray="4 4" />
                <XAxis dataKey="day" stroke="#94a3b8" tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid rgba(148,163,184,0.2)", borderRadius: "12px" }} />
                <Bar dataKey="amount" fill="#22D3EE" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-white/10 bg-[#111827]/80">
          <CardHeader>
            <CardTitle className="text-white">Total Withdrawals Chart</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series.totalWithdrawalsChart}>
                <CartesianGrid stroke="rgba(148, 163, 184, 0.2)" strokeDasharray="4 4" />
                <XAxis dataKey="day" stroke="#94a3b8" tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid rgba(148,163,184,0.2)", borderRadius: "12px" }} />
                <Bar dataKey="amount" fill="#7C5CFF" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card className="rounded-3xl border-white/10 bg-[#111827]/80">
          <CardHeader>
            <CardTitle className="text-white">Daily Transactions Chart</CardTitle>
          </CardHeader>
          <CardContent className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series.dailyTransactions}>
                <CartesianGrid stroke="rgba(148, 163, 184, 0.2)" strokeDasharray="4 4" />
                <XAxis dataKey="day" stroke="#94a3b8" tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid rgba(148,163,184,0.2)", borderRadius: "12px" }} />
                <Line type="monotone" dataKey="count" stroke="#22D3EE" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-white/10 bg-[#111827]/80">
          <CardHeader>
            <CardTitle className="text-white">Tournament Participation Chart</CardTitle>
          </CardHeader>
          <CardContent className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series.tournamentParticipation}>
                <CartesianGrid stroke="rgba(148, 163, 184, 0.2)" strokeDasharray="4 4" />
                <XAxis dataKey="name" stroke="#94a3b8" tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid rgba(148,163,184,0.2)", borderRadius: "12px" }} />
                <Bar dataKey="players" fill="#7C5CFF" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card className="rounded-3xl border-white/10 bg-[#111827]/80">
          <CardHeader>
            <CardTitle className="text-white">Active Users Chart</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid rgba(148,163,184,0.2)", borderRadius: "12px" }} />
                <Pie data={series.activeUsers} dataKey="users" nameKey="label" outerRadius={100} fill="#22D3EE" />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-white/10 bg-[#111827]/80">
          <CardHeader>
            <CardTitle className="text-white">Financial Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid rgba(148,163,184,0.2)", borderRadius: "12px" }} />
                <Pie
                  data={[
                    { label: "Deposits", users: stats?.totalDeposits ?? 0 },
                    { label: "Withdrawals", users: stats?.totalWithdrawals ?? 0 },
                    { label: "Revenue", users: stats?.totalRevenue ?? 0 },
                  ]}
                  dataKey="users"
                  nameKey="label"
                  outerRadius={100}
                  fill="#7C5CFF"
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
