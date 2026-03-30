"use client";

import { Activity } from "lucide-react";
import type { WalletTransaction } from "@/types";
import { cn } from "@/utils/cn";

interface ActivityFeedProps {
  transactions: WalletTransaction[];
  className?: string;
}

export default function ActivityFeed({ transactions, className }: ActivityFeedProps) {
  return (
    <div className={cn("glass-card", className)}>
      <div className="flex items-center gap-2 text-white">
        <Activity className="h-5 w-5" />
        <h3 className="font-semibold">Recent Activity</h3>
      </div>
      <ul className="mt-4 space-y-2">
        {transactions.length === 0 ? (
          <li className="py-4 text-center text-sm text-muted-foreground">No transactions yet</li>
        ) : (
          transactions.slice(0, 8).map((tx) => (
            <li
              key={tx.transactionId}
              className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm"
            >
              <span className="capitalize text-muted-foreground">{tx.type.replace(/_/g, " ")}</span>
              <span
                className={cn(
                  "font-medium",
                  tx.type === "deposit" || tx.type === "tournament_win" || tx.type === "admin_add"
                    ? "text-emerald-400"
                    : "text-red-400"
                )}
              >
                {tx.type === "withdraw" || tx.type === "tournament_entry" ? "-" : "+"}
                {tx.amount} coins
              </span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
