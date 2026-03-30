"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { apiPost } from "@/services/api";
import { toast } from "sonner";

interface WithdrawFormProps {
  maxCoins: number;
  defaultUpiId?: string;
  onSuccess?: () => void;
}

export default function WithdrawForm({ maxCoins, defaultUpiId = "", onSuccess }: WithdrawFormProps) {
  const [coins, setCoins] = useState("");
  const [upiId, setUpiId] = useState(defaultUpiId);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(coins, 10);
    if (!num || num < 1) {
      toast.error("Enter a valid amount (min 1)");
      return;
    }
    if (num > maxCoins) {
      toast.error("Insufficient balance");
      return;
    }
    if (!upiId.trim()) {
      toast.error("Enter your UPI ID");
      return;
    }
    setLoading(true);
    try {
      const res = await apiPost<{ withdrawId: string }>("/withdraw-request", { coins: num, upiId: upiId.trim() });
      if (res.success) {
        toast.success("Withdrawal request submitted. We will process it shortly.");
        setCoins("");
        onSuccess?.();
      } else throw new Error(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-card">
      <p className="mb-4 text-sm text-muted-foreground">Available: {maxCoins} coins (1 coin = ₹1)</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-muted-foreground">Amount (coins)</label>
          <input
            type="number"
            min={1}
            max={maxCoins}
            value={coins}
            onChange={(e) => setCoins(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder:text-muted-foreground focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="Enter coins to withdraw"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-muted-foreground">UPI ID</label>
          <input
            type="text"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder:text-muted-foreground focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="yourname@upi"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-gradient-glow py-3 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Submit withdrawal request"}
        </button>
      </form>
    </div>
  );
}
