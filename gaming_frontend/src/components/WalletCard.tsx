"use client";

import Link from "next/link";
import { Wallet, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import { cn } from "@/utils/cn";

interface WalletCardProps {
  balance: number;
  className?: string;
}

export default function WalletCard({ balance, className }: WalletCardProps) {
  return (
    <div className={cn("glass-card", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-500/20 p-3 text-emerald-400">
            <Wallet className="h-8 w-8" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Wallet Balance</p>
            <p className="text-3xl font-bold text-emerald-400">{balance} coins</p>
          </div>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Link
          href="/deposit"
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-sm font-medium transition hover:bg-emerald-500/20 hover:text-emerald-400"
        >
          <ArrowDownCircle className="h-4 w-4" />
          Deposit
        </Link>
        <Link
          href="/withdraw"
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-sm font-medium transition hover:bg-purple-500/20 hover:text-purple-400"
        >
          <ArrowUpCircle className="h-4 w-4" />
          Withdraw
        </Link>
      </div>
    </div>
  );
}
