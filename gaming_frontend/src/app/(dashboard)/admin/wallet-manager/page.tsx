"use client";

import { useEffect, useState } from "react";
import { Search, PlusCircle } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiPost } from "@/services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type UserLite = {
  userId: string;
  username: string;
  email: string;
  coins: number;
  status: string;
};

export default function AdminWalletManagerPage() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<UserLite[]>([]);
  const [selected, setSelected] = useState<UserLite | null>(null);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);

  const search = async (query: string) => {
    try {
      const res = await apiGet<UserLite[]>(`/admin/users?q=${encodeURIComponent(query)}&limit=20`);
      if (res.success && Array.isArray(res.data)) setResults(res.data);
      else setResults([]);
    } catch (err) {
      setResults([]);
      toast.error(err instanceof Error ? err.message : "Search failed");
    }
  };

  useEffect(() => {
    const t = setTimeout(() => search(q), 250);
    return () => clearTimeout(t);
  }, [q]);

  const addCoins = async () => {
    if (!selected) return toast.error("Select a user");
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return toast.error("Enter a valid amount > 0");
    setLoading(true);
    try {
      const res = await apiPost<UserLite>("/admin/users/adjust-coins", {
        userId: selected.userId,
        amount: num,
        reason: "Admin wallet add",
      });
      if (res.success) {
        toast.success("Coins added successfully");
        setAmount("");
        // refresh selected
        await search(q);
      } else throw new Error(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add coins");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <Card className="rounded-3xl border-white/10 bg-[#111827]/85">
        <CardHeader>
          <CardTitle className="text-white">Admin Wallet Manager</CardTitle>
          <p className="text-sm text-slate-300">Search users and add coins (backend transaction).</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by username prefix"
              className="pl-9"
            />
          </div>
          <div className="max-h-[420px] space-y-2 overflow-auto pr-1">
            {results.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-400">
                No users found.
              </div>
            ) : (
              results.map((u) => {
                const active = selected?.userId === u.userId;
                return (
                  <button
                    key={u.userId}
                    type="button"
                    onClick={() => setSelected(u)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      active ? "border-cyan-400/40 bg-cyan-500/10" : "border-white/10 bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <p className="font-semibold text-white">{u.username}</p>
                    <p className="text-xs text-slate-400">{u.email}</p>
                    <p className="mt-2 text-sm text-emerald-300">{u.coins} coins</p>
                  </button>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border-white/10 bg-[#111827]/80">
        <CardHeader>
          <CardTitle className="text-white">Add Coins</CardTitle>
          <p className="text-sm text-slate-300">Selected user will receive coins via backend API.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {!selected ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center text-slate-400">
              Select a user from the search panel.
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-sm text-slate-400">User</p>
                <p className="text-lg font-semibold text-white">{selected.username}</p>
                <p className="text-xs text-slate-400">{selected.email}</p>
              </div>
              <div className="space-y-2">
                <label className="text-sm text-slate-400">Amount (coins)</label>
                <Input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <Button className="w-full" onClick={addCoins} disabled={loading}>
                <PlusCircle className="mr-2 h-4 w-4" />
                {loading ? "Adding..." : "Add Coins"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

