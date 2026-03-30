"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiPost } from "@/services/api";

export default function AddTournamentPage() {
  const [form, setForm] = useState({
    gameName: "",
    title: "",
    entryFee: "",
    prizePool: "",
    maxPlayers: "",
    startDate: "",
    bannerImage: "",
  });
  const [loading, setLoading] = useState(false);

  const update = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const entryFee = Number(form.entryFee);
    const prizePool = Number(form.prizePool);
    const maxPlayers = Number(form.maxPlayers);

    if (!form.gameName || !form.title || !form.startDate || !form.bannerImage) {
      toast.error("Please fill all fields");
      return;
    }

    if (!entryFee || !prizePool || !maxPlayers) {
      toast.error("Entry fee, prize pool and max players must be valid numbers");
      return;
    }

    setLoading(true);
    try {
      await apiPost<null>("/admin/tournaments", {
        gameName: form.gameName,
        title: form.title,
        entryFee,
        prizePool,
        maxPlayers,
        startTime: new Date(form.startDate).toISOString(),
        bannerImage: form.bannerImage,
      });

      toast.success("Tournament created successfully");
      setForm({
        gameName: "",
        title: "",
        entryFee: "",
        prizePool: "",
        maxPlayers: "",
        startDate: "",
        bannerImage: "",
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create tournament");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Add Tournament</h1>
        <p className="mt-1 text-slate-300">Create, schedule, and publish new esports tournaments.</p>
      </div>

      <Card className="rounded-3xl border-white/10 bg-[#111827]/80">
        <CardHeader>
          <CardTitle className="text-white">Tournament Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <Input placeholder="Game Name" value={form.gameName} onChange={(e) => update("gameName", e.target.value)} />
            <Input placeholder="Tournament Title" value={form.title} onChange={(e) => update("title", e.target.value)} />
            <Input type="number" placeholder="Entry Fee" value={form.entryFee} onChange={(e) => update("entryFee", e.target.value)} />
            <Input type="number" placeholder="Prize Pool" value={form.prizePool} onChange={(e) => update("prizePool", e.target.value)} />
            <Input type="number" placeholder="Max Players" value={form.maxPlayers} onChange={(e) => update("maxPlayers", e.target.value)} />
            <Input type="datetime-local" value={form.startDate} onChange={(e) => update("startDate", e.target.value)} />
            <Input
              className="md:col-span-2"
              placeholder="Banner Image URL"
              value={form.bannerImage}
              onChange={(e) => update("bannerImage", e.target.value)}
            />
            <div className="md:col-span-2">
              <Button type="submit" disabled={loading}>
                {loading ? "Creating..." : "Create Tournament"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
