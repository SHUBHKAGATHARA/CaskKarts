"use client";

import { useState, useEffect } from "react";
import { Clock3, CheckCircle2, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useAuthStore } from "@/context/auth-store";
import { apiPost } from "@/services/api";
import { apiGet } from "@/services/api";
import type { WithdrawRequest } from "@/types";

export default function WithdrawPage() {
  const { profile } = useAuthStore();
  const [amount, setAmount] = useState("");
  const [upiId, setUpiId] = useState(profile?.upiId || "");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<WithdrawRequest[]>([]);

  useEffect(() => {
    if (!profile?.id) return;
    (async () => {
      try {
        const res = await apiGet<WithdrawRequest[]>("/withdraw-request");
        if (res.success && Array.isArray(res.data)) setHistory(res.data);
      } catch {
        setHistory([]);
      }
    })();
  }, [profile?.id]);

  const handleWithdraw = async () => {
    if (!profile?.id) {
      toast.error("Please login again");
      return;
    }

    const parsedAmount = Number(amount);
    if (!parsedAmount || parsedAmount < 100) {
      toast.error("Minimum withdraw is 100 coins");
      return;
    }
    if (parsedAmount > (profile.walletBalance ?? 0)) {
      toast.error("Insufficient wallet balance");
      return;
    }
    if (!upiId.trim()) {
      toast.error("Enter UPI ID");
      return;
    }

    setLoading(true);
    try {
      const res = await apiPost<{ withdrawId: string }>("/withdraw-request", {
        coins: parsedAmount,
        upiId: upiId.trim(),
      });
      if (!res.success) throw new Error(res.message);

      toast.success("Withdraw request submitted");
      setAmount("");
      try {
        const refreshed = await apiGet<WithdrawRequest[]>("/withdraw-request");
        if (refreshed.success && Array.isArray(refreshed.data)) setHistory(refreshed.data);
      } catch {
        // ignore
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit withdrawal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Withdraw</h1>
          <p className="mt-1 text-slate-300">Withdraw your winnings securely to your UPI account.</p>
        </div>

        <Card className="rounded-3xl border-white/10 bg-[#111827]/85">
          <CardHeader>
            <CardTitle className="text-white">Withdraw Request</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/10 p-3 text-sm text-cyan-100">
              Available balance: {profile?.walletBalance ?? 0} coins
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-400">Enter amount</label>
              <Input type="number" placeholder="Minimum 100 coins" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-400">UPI ID</label>
              <Input placeholder="player@upi" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
            </div>

            <div className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-sm text-amber-200">
              <p>Minimum withdraw: 100 coins</p>
              <p>Processing time: 24 hours</p>
            </div>

            <Button className="w-full" onClick={handleWithdraw} disabled={loading}>
              {loading ? "Submitting..." : "Withdraw"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit rounded-3xl border-white/10 bg-[#111827]/80">
        <CardHeader>
          <CardTitle className="text-white">Withdraw History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {history.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-400">No withdrawal requests yet.</p>
          )}
          {history.map((item) => {
            const status = item.status === "approved" ? "Completed" : item.status === "rejected" ? "Failed" : "Pending";
            const ts = item.createdAt
              ? new Date((item.createdAt as unknown as { seconds: number }).seconds * 1000).toLocaleDateString()
              : "—";
            return (
              <div key={item.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
                <div>
                  <p className="text-sm font-medium text-white">{item.amount} coins</p>
                  <p className="text-xs text-slate-400">{ts}</p>
                </div>
                <div className="flex items-center gap-2">
                  {status === "Completed" ? <CheckCircle2 className="h-4 w-4 text-emerald-300" /> : null}
                  {status === "Pending" ? <Clock3 className="h-4 w-4 text-amber-300" /> : null}
                  {status === "Failed" ? <XCircle className="h-4 w-4 text-rose-300" /> : null}
                  <Badge
                    variant={
                      status === "Completed" ? "success" : status === "Pending" ? "warning" : "danger"
                    }
                  >
                    {status}
                  </Badge>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
