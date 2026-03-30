"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownCircle, ArrowUpCircle, WalletCards, TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import TransactionTable, { type TransactionItem } from "@/components/TransactionTable";
import { useAuthStore } from "@/context/auth-store";
import { apiGet } from "@/services/api";
import type { WalletData, WalletTransaction } from "@/types";

export default function WalletPage() {
  const { profile } = useAuthStore();
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [summary, setSummary] = useState<WalletData | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [walletRes, txRes] = await Promise.all([
          apiGet<WalletData>("/wallet"),
          apiGet<WalletTransaction[]>("/wallet/transactions?limit=200"),
        ]);
        if (walletRes.success && walletRes.data) setSummary(walletRes.data);
        if (txRes.success && Array.isArray(txRes.data)) setTransactions(txRes.data);
      } catch {
        setSummary(null);
        setTransactions([]);
      }
    })();
  }, [profile?.id]);

  const formattedTransactions: TransactionItem[] = useMemo(
    () =>
      transactions.map((item) => ({
        date: new Date(item.createdAt).toLocaleDateString(),
        type:
          item.type === "tournament_entry"
            ? "Entry Fee"
            : item.type === "deposit"
              ? "Deposit"
              : item.type === "withdraw"
                ? "Withdraw"
                : item.type === "admin_add"
                  ? "Deposit"
                  : "Tournament Win",
        amount: `${item.type === "deposit" || item.type === "tournament_win" || item.type === "admin_add" ? "+" : "-"}${item.amount}`,
        status: item.status === "completed" ? "Completed" : "Pending",
      })),
    [transactions]
  );

  const totals = useMemo(() => {
    if (summary) {
      return {
        totalDeposited: Number(summary.totalDeposited ?? 0),
        totalWithdrawn: Number(summary.totalWithdrawn ?? 0),
      };
    }

    const totalDeposited = transactions
      .filter((item) => item.type === "deposit" && item.status === "completed")
      .reduce((sum, item) => sum + item.amount, 0);

    const totalWithdrawn = transactions
      .filter((item) => item.type === "withdraw" && item.status !== "failed")
      .reduce((sum, item) => sum + item.amount, 0);

    return { totalDeposited, totalWithdrawn };
  }, [summary, transactions]);

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-white">Wallet</h1>
          <p className="text-slate-300">Manage coins, deposits, and withdrawals.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild className="gap-2">
            <Link href="/deposit">
              <ArrowDownCircle className="h-4 w-4" />
              Deposit
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link href="/withdraw">
              <ArrowUpCircle className="h-4 w-4" />
              Withdraw
            </Link>
          </Button>
        </div>

      </motion.div>

      <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="rounded-3xl border-white/10 bg-gradient-to-r from-[#111827] to-[#18213d]">
          <CardHeader>
            <CardTitle className="text-white">Total Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-3">
              <WalletCards className="h-7 w-7 text-cyan-300" />
              <p className="text-4xl font-bold text-white">{profile?.walletBalance ?? 0} coins</p>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
          <Card className="rounded-2xl border-white/10 bg-[#111827]/85">
            <CardContent className="pt-6">
              <p className="text-sm text-slate-400">Total Deposited</p>
              <p className="mt-2 inline-flex items-center gap-2 text-2xl font-bold text-emerald-300">
                <TrendingUp className="h-5 w-5" />
                {totals.totalDeposited}
              </p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl border-white/10 bg-[#111827]/85">
            <CardContent className="pt-6">
              <p className="text-sm text-slate-400">Total Withdrawn</p>
              <p className="mt-2 inline-flex items-center gap-2 text-2xl font-bold text-rose-300">
                <TrendingDown className="h-5 w-5" />
                {totals.totalWithdrawn}
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <TransactionTable items={formattedTransactions} />
    </div>
  );
}
