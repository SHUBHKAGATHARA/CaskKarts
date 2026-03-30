"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, Clock3 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import type { WithdrawRequest } from "@/types";
import { apiGet, apiPost } from "@/services/api";

export default function AdminWithdrawalsPage() {
  const [requests, setRequests] = useState<WithdrawRequest[]>([]);
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<WithdrawRequest[]>("/admin/withdrawals?limit=200");
        if (res.success && Array.isArray(res.data)) setRequests(res.data);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load withdrawals");
      }
    })();
  }, []);

  const act = async (id: string, status: "approved" | "rejected") => {
    setLoading((prev) => ({ ...prev, [id]: true }));
    try {
      const endpoint = status === "approved" ? `/admin/withdrawals/${id}/approve` : `/admin/withdrawals/${id}/reject`;
      const res = await apiPost<null>(endpoint, { adminRemark: remarks[id] || undefined });
      if (!res.success) throw new Error(res.message);
      toast.success(status === "approved" ? "Withdrawal approved — coins deducted" : "Withdrawal rejected");
      setRemarks((prev) => { const n = { ...prev }; delete n[id]; return n; });
      setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  const pending = requests.filter((r) => r.status === "pending");
  const done = requests.filter((r) => r.status !== "pending");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Approve Withdrawals</h1>
        <p className="mt-1 text-muted-foreground">Review withdrawal requests. Coins are deducted automatically on approval.</p>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">
          Pending <Badge variant="warning" className="ml-2">{pending.length}</Badge>
        </h2>
        {pending.length === 0 && (
          <p className="rounded-2xl border border-white/10 bg-white/5 py-10 text-center text-slate-400">No pending withdrawals.</p>
        )}
        {pending.map((req) => (
          <Card key={req.id} className="rounded-2xl border-white/10 bg-[#111827]/85">
            <CardContent className="flex flex-wrap items-start gap-4 p-5">
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-sm text-slate-400 truncate">ID: <span className="font-mono text-slate-300">{req.id}</span></p>
                <p className="text-sm text-slate-400">User: <span className="text-white font-medium">{req.userId}</span></p>
                <p className="text-sm text-slate-400">UPI: <span className="text-white">{req.upiId}</span></p>
                <div className="flex items-center gap-3">
                  <span className="text-xl font-bold text-rose-300">{req.amount} coins</span>
                  <Badge variant="warning"><Clock3 className="mr-1 h-3 w-3" />Pending</Badge>
                </div>
                <p className="text-xs text-slate-500">{new Date(req.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex flex-col gap-2 min-w-[220px]">
                <Input
                  placeholder="Admin remark (optional)"
                  value={remarks[req.id] ?? ""}
                  onChange={(e) => setRemarks((prev) => ({ ...prev, [req.id]: e.target.value }))}
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="flex-1 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                    onClick={() => act(req.id, "approved")}
                    disabled={loading[req.id]}
                  >
                    <CheckCircle2 className="mr-1.5 h-4 w-4" /> Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    className="flex-1 bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"
                    onClick={() => act(req.id, "rejected")}
                    disabled={loading[req.id]}
                  >
                    <XCircle className="mr-1.5 h-4 w-4" /> Reject
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {done.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-400">Processed</h2>
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#111827]/85">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="px-4 py-3 text-left font-medium">User</th>
                  <th className="px-4 py-3 text-left font-medium">Amount</th>
                  <th className="px-4 py-3 text-left font-medium">UPI</th>
                  <th className="px-4 py-3 text-left font-medium">Date</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-left font-medium">Remark</th>
                </tr>
              </thead>
              <tbody>
                {done.map((req) => (
                  <tr key={req.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="px-4 py-3 text-slate-300 truncate max-w-[160px]">{req.userId}</td>
                    <td className="px-4 py-3 text-white font-medium">{req.amount} coins</td>
                    <td className="px-4 py-3 text-slate-300">{req.upiId}</td>
                    <td className="px-4 py-3 text-slate-400">{new Date(req.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <Badge variant={req.status === "approved" ? "success" : "danger"}>
                        {req.status === "approved" ? "Approved" : "Rejected"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{req.adminRemark || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

