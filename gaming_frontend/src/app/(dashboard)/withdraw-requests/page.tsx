"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiGet, apiPost } from "@/services/api";
import type { WithdrawRequest } from "@/types";

export default function WithdrawRequestsPage() {
  const [requests, setRequests] = useState<WithdrawRequest[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<WithdrawRequest[]>("/admin/withdrawals?status=all&limit=100");
        if (res.success && Array.isArray(res.data)) setRequests(res.data);
      } catch {
        setRequests([]);
      }
    })();
  }, []);

  const updateStatus = async (id: string, status: "approved" | "rejected") => {
    setLoadingId(`${id}-${status}`);
    try {
      await apiPost<null>(`/admin/withdrawals/${id}/${status === "approved" ? "approve" : "reject"}`);
      toast.success(`Withdrawal ${status}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update request");
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Withdraw Requests</h1>
        <p className="mt-1 text-slate-300">Approve or reject payout requests in real-time.</p>
      </div>

      <Card className="rounded-3xl border-white/10 bg-[#111827]/80">
        <CardHeader>
          <CardTitle className="text-white">Pending and Processed Requests</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User ID</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>UPI ID</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell>{request.userId}</TableCell>
                  <TableCell>{request.amount}</TableCell>
                  <TableCell>{request.upiId}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        request.status === "approved"
                          ? "success"
                          : request.status === "rejected"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {request.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={request.status !== "pending" || loadingId === `${request.id}-approved`}
                        onClick={() => updateStatus(request.id, "approved")}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={request.status !== "pending" || loadingId === `${request.id}-rejected`}
                        onClick={() => updateStatus(request.id, "rejected")}
                      >
                        Reject
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
