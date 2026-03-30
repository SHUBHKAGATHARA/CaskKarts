"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, Clock3, ExternalLink } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { DepositRequestRecord } from "@/types";
import { apiGet, apiPost } from "@/services/api";

export default function AdminDepositsPage() {
  const [requests, setRequests] = useState<DepositRequestRecord[]>([]);
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<Array<DepositRequestRecord & { screenshotUrl?: string }>>("/admin/deposits?limit=200");
        if (res.success && Array.isArray(res.data)) {
          setRequests(
            res.data.map((r) => ({
              ...r,
              proofUrl: (r as unknown as { screenshotUrl?: string }).screenshotUrl ?? r.proofUrl,
            }))
          );
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load deposits");
      }
    })();
  }, []);

  const act = async (id: string, status: "approved" | "rejected") => {
    setLoading((prev) => ({ ...prev, [id]: true }));
    try {
      const endpoint = status === "approved" ? `/admin/deposits/${id}/approve` : `/admin/deposits/${id}/reject`;
      const res = await apiPost<null>(endpoint);
      if (!res.success) throw new Error(res.message);
      toast.success(status === "approved" ? "Deposit approved — wallet credited" : "Deposit rejected");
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
        <h1 className="text-3xl font-bold text-white">Approve Deposits</h1>
        <p className="mt-1 text-muted-foreground">Review and approve user deposit requests. Wallet is credited automatically on approval.</p>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">
          Pending <Badge variant="warning" className="ml-2">{pending.length}</Badge>
        </h2>
        {pending.length === 0 && (
          <p className="rounded-2xl border border-white/10 bg-white/5 py-10 text-center text-slate-400">No pending deposits.</p>
        )}
        {pending.map((req) => (
          <Card key={req.id} className="rounded-2xl border-white/10 bg-[#111827]/85">
            <CardContent className="flex flex-wrap items-center gap-4 p-5">
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-sm text-slate-400 truncate">ID: <span className="font-mono text-slate-300">{req.id}</span></p>
                <p className="text-sm text-slate-400">User: <span className="text-white font-medium">{req.userId}</span></p>
                <div className="flex items-center gap-3">
                  <span className="text-xl font-bold text-cyan-300">{req.amount} coins</span>
                  <Badge variant="warning"><Clock3 className="mr-1 h-3 w-3" />Pending</Badge>
                </div>
                <p className="text-xs text-slate-500">{new Date(req.createdAt).toLocaleString()}</p>
              </div>
              {req.proofUrl && (
                <a
                  href={req.proofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-cyan-300 hover:bg-white/10"
                >
                  <ExternalLink className="h-4 w-4" /> View Screenshot
                </a>
              )}
              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                  onClick={() => act(req.id, "approved")}
                  disabled={loading[req.id]}
                >
                  <CheckCircle2 className="mr-1.5 h-4 w-4" /> Approve
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  className="bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"
                  onClick={() => act(req.id, "rejected")}
                  disabled={loading[req.id]}
                >
                  <XCircle className="mr-1.5 h-4 w-4" /> Reject
                </Button>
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
                  <th className="px-4 py-3 text-left font-medium">Date</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {done.map((req) => (
                  <tr key={req.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="px-4 py-3 text-slate-300 truncate max-w-[180px]">{req.userId}</td>
                    <td className="px-4 py-3 text-white font-medium">{req.amount} coins</td>
                    <td className="px-4 py-3 text-slate-400">{new Date(req.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <Badge variant={req.status === "approved" ? "success" : "danger"}>
                        {req.status === "approved" ? "Approved" : "Rejected"}
                      </Badge>
                    </td>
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

