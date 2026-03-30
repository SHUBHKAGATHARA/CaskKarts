"use client";

import { useEffect, useState } from "react";
import { Users, Trophy, Banknote, ArrowUpCircle, Coins, TrendingUp } from "lucide-react";
import StatsCard from "@/components/StatsCard";
import type { PlatformAnalytics } from "@/types";
import { apiGet } from "@/services/api";

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<PlatformAnalytics>("/admin/analytics");
        if (res.success && res.data) {
          setAnalytics(res.data);
        } else {
          setAnalytics(null);
        }
      } catch {
        setAnalytics(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
        <p className="mt-1 text-muted-foreground">Platform overview and quick actions.</p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatsCard
          title="Total Users"
          value={loading ? "…" : String(analytics?.totalUsers ?? 0)}
          icon={<Users className="h-6 w-6" />}
        />
        <StatsCard
          title="Total Tournaments"
          value={loading ? "…" : String(analytics?.totalTournaments ?? 0)}
          icon={<Trophy className="h-6 w-6" />}
        />
        <StatsCard
          title="Active Tournaments"
          value={loading ? "…" : String(analytics?.activeTournaments ?? 0)}
          icon={<TrendingUp className="h-6 w-6" />}
        />
        <StatsCard
          title="Pending Deposits"
          value={loading ? "…" : String(analytics?.pendingDeposits ?? 0)}
          icon={<Banknote className="h-6 w-6" />}
        />
        <StatsCard
          title="Pending Withdrawals"
          value={loading ? "…" : String(analytics?.pendingWithdrawals ?? 0)}
          icon={<ArrowUpCircle className="h-6 w-6" />}
        />
        <StatsCard
          title="Total Revenue"
          value={loading ? "…" : `₹${analytics?.totalRevenue ?? 0}`}
          icon={<Coins className="h-6 w-6" />}
        />
      </div>
    </div>
  );
}
