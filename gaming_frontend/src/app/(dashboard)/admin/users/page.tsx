"use client";

import { Fragment, useEffect, useState } from "react";
import { Coins, ShieldBan, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { apiGet, apiPost, apiPatch } from "@/services/api";

type AdminUser = {
  userId: string;
  username: string;
  email: string;
  coins: number;
  status: string;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [adjustAmounts, setAdjustAmounts] = useState<Record<string, string>>({});
  const [adjustReasons, setAdjustReasons] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        // Prefer admin search endpoint; list-all isn't available on backend yet.
        const res = await apiGet<AdminUser[]>("/admin/users?q=");
        if (res.success && Array.isArray(res.data)) setUsers(res.data);
      } catch {
        setUsers([]);
      }
    })();
  }, []);

  const filtered = users.filter(
    (u) =>
      !search ||
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  const adjustCoins = async (user: AdminUser) => {
    const amount = parseInt(adjustAmounts[user.userId] ?? "", 10);
    const reason = adjustReasons[user.userId]?.trim();
    if (Number.isNaN(amount)) { toast.error("Enter valid amount"); return; }
    if (amount <= 0) { toast.error("Amount must be greater than 0"); return; }
    if (!reason) { toast.error("Reason required"); return; }
    setLoadingId(user.userId);
    try {
      const res = await apiPost<unknown>("/admin/users/adjust-coins", {
        userId: user.userId,
        amount,
        reason,
      });
      if (res.success) {
        toast.success(`Coins adjusted for ${user.username}`);
        setAdjustAmounts((p) => { const n = { ...p }; delete n[user.userId]; return n; });
        setAdjustReasons((p) => { const n = { ...p }; delete n[user.userId]; return n; });
        setExpandedId(null);
      } else throw new Error(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoadingId(null);
    }
  };

  const ban = async (user: AdminUser) => {
    if (!confirm(`Ban user ${user.username}?`)) return;
    setLoadingId(user.userId);
    try {
      const res = await apiPatch<null>(`/admin/users/${user.userId}/ban`);
      if (res.success) toast.success("User banned");
      else throw new Error(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Manage Users</h1>
          <p className="mt-1 text-muted-foreground">Adjust coins, ban accounts, and view player stats.</p>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            className="pl-9"
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#111827]/85">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10 text-slate-400">
              <th className="px-4 py-3 text-left font-medium">User</th>
              <th className="px-4 py-3 text-left font-medium">Email</th>
              <th className="px-4 py-3 text-left font-medium">Balance</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400">No users found.</td>
              </tr>
            )}
            {filtered.map((user) => {
              const isExpanded = expandedId === user.userId;
              const isLoading = loadingId === user.userId;
              return (
                <Fragment key={user.userId}>
                  <tr key={user.userId} className="border-b border-white/5 hover:bg-white/5">
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{user.username}</p>
                      <p className="text-xs text-slate-500 font-mono">{user.userId.slice(0, 12)}...</p>
                    </td>
                    <td className="px-4 py-3 text-slate-300 max-w-[200px] truncate">{user.email}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-cyan-300">{user.coins} <span className="text-xs text-slate-400">coins</span></span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={user.status === "active" ? "success" : "danger"}>{user.status ?? "active"}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setExpandedId(isExpanded ? null : user.userId)}
                        >
                          <Coins className="mr-1.5 h-3.5 w-3.5" />
                          Coins
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => ban(user)}
                          disabled={isLoading}
                        >
                          <ShieldBan className="mr-1.5 h-3.5 w-3.5" />
                          Ban
                        </Button>
                      </div>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr key={`${user.userId}-expand`} className="border-b border-white/5">
                      <td colSpan={5} className="px-4 py-3">
                        <div className="flex flex-wrap items-end gap-3">
                          <div>
                            <p className="mb-1 text-xs text-slate-400">Amount (+ or -)</p>
                            <Input
                              type="number"
                              placeholder="e.g. 500"
                              className="w-36"
                              value={adjustAmounts[user.userId] ?? ""}
                              onChange={(e) => setAdjustAmounts((p) => ({ ...p, [user.userId]: e.target.value }))}
                            />
                          </div>
                          <div>
                            <p className="mb-1 text-xs text-slate-400">Reason</p>
                            <Input
                              placeholder="Manual adjustment"
                              className="w-52"
                              value={adjustReasons[user.userId] ?? ""}
                              onChange={(e) => setAdjustReasons((p) => ({ ...p, [user.userId]: e.target.value }))}
                            />
                          </div>
                          <Button size="sm" onClick={() => adjustCoins(user)} disabled={isLoading}>
                            {isLoading ? "Saving..." : "Apply"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
