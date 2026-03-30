"use client";

import { useEffect, useMemo, useState } from "react";
import { KeyRound, XCircle, Trophy, Users, Coins, PlusCircle, Save, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { apiDelete, apiGet, apiPost, apiPut, getApiBaseUrl } from "@/services/api";
import type { Tournament } from "@/types";

const statusVariant: Record<string, "success" | "warning" | "info" | "danger" | "default"> = {
  upcoming: "warning",
  live: "success",
  completed: "info",
  cancelled: "danger",
};

export default function AdminTournamentsPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<Record<string, { roomId: string; roomPassword: string }>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({
    title: "",
    gameName: "",
    entryFee: "",
    prizePool: "",
    maxPlayers: "",
    startTime: "",
    bannerImage: "",
  });
  const [editForm, setEditForm] = useState<Record<string, Partial<typeof createForm>>>({});
  const [winnerUserIds, setWinnerUserIds] = useState<Record<string, string>>({});
  const [winnerPrizes, setWinnerPrizes] = useState<Record<string, string>>({});
  const [imageUploading, setImageUploading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<Tournament[]>("/tournaments");
        if (res.success && Array.isArray(res.data)) setTournaments(res.data);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load tournaments");
      }
    })();
  }, []);

  const setCredential = (id: string, key: "roomId" | "roomPassword", value: string) => {
    setCredentials((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? { roomId: "", roomPassword: "" }), [key]: value },
    }));
  };

  const saveRoom = async (t: Tournament) => {
    const creds = credentials[t.tournamentId];
    if (!creds?.roomId.trim() || !creds?.roomPassword.trim()) {
      toast.error("Enter both Room ID and Password");
      return;
    }
    setLoadingId(t.tournamentId);
    try {
      const res = await apiPut<Tournament>(`/admin/tournaments/${t.tournamentId}/room`, {
        roomId: creds.roomId.trim(),
        roomPassword: creds.roomPassword.trim(),
      });
      if (!res.success) throw new Error(res.message);
      toast.success(`Room credentials set for ${t.title}`);
      setExpandedId(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to set room credentials");
    } finally {
      setLoadingId(null);
    }
  };

  const cancel = async (t: Tournament) => {
    if (!confirm(`Cancel tournament "${t.title}"?`)) return;
    setLoadingId(t.tournamentId);
    try {
      const res = await apiPost<Tournament>(`/admin/tournaments/${t.tournamentId}/cancel`);
      if (!res.success) throw new Error(res.message);
      setTournaments((prev) => prev.map((x) => (x.tournamentId === t.tournamentId ? { ...x, status: "cancelled" } : x)));
      toast.success("Tournament cancelled");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoadingId(null);
    }
  };

  const del = async (t: Tournament) => {
    if (!confirm(`Delete tournament "${t.title}"? This is only allowed if no participants joined.`)) return;
    setLoadingId(t.tournamentId);
    try {
      const res = await apiDelete<null>(`/admin/tournaments/${t.tournamentId}`);
      if (!res.success) throw new Error(res.message);
      setTournaments((prev) => prev.filter((x) => x.tournamentId !== t.tournamentId));
      toast.success("Tournament deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setLoadingId(null);
    }
  };

  const createTournament = async () => {
    const payload = {
      title: createForm.title.trim(),
      gameName: createForm.gameName.trim(),
      entryFee: Number(createForm.entryFee),
      prizePool: Number(createForm.prizePool),
      maxPlayers: Number(createForm.maxPlayers),
      startTime: createForm.startTime,
      bannerImage: createForm.bannerImage || undefined,
    };
    if (!payload.title || !payload.gameName || !payload.startTime) {
      toast.error("Title, Game Name, and Start Time are required");
      return;
    }
    setLoadingId("create");
    try {
      const res = await apiPost<Tournament>("/admin/tournaments", payload);
      if (!res.success || !res.data) throw new Error(res.message);
      toast.success("Tournament created");
      setTournaments((prev) => [res.data!, ...prev]);
      setCreateForm({ title: "", gameName: "", entryFee: "", prizePool: "", maxPlayers: "", startTime: "", bannerImage: "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Create failed");
    } finally {
      setLoadingId(null);
    }
  };

  const saveEdit = async (t: Tournament) => {
    const f = editForm[t.tournamentId] ?? {};
    const payload: Record<string, unknown> = {};
    if (f.title?.trim()) payload.title = f.title.trim();
    if (f.gameName?.trim()) payload.gameName = f.gameName.trim();
    if (f.entryFee) payload.entryFee = Number(f.entryFee);
    if (f.prizePool) payload.prizePool = Number(f.prizePool);
    if (f.maxPlayers) payload.maxPlayers = Number(f.maxPlayers);
    if (f.startTime) payload.startTime = f.startTime;
    if (f.bannerImage !== undefined) payload.bannerImage = f.bannerImage;
    if (Object.keys(payload).length === 0) return toast.error("Nothing to update");

    setLoadingId(t.tournamentId);
    try {
      const res = await apiPut<Tournament>(`/admin/tournaments/${t.tournamentId}`, payload);
      if (!res.success || !res.data) throw new Error(res.message);
      setTournaments((prev) => prev.map((x) => (x.tournamentId === t.tournamentId ? res.data! : x)));
      toast.success("Tournament updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setLoadingId(null);
    }
  };

  const uploadTournamentImage = async (file: File) => {
    setImageUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const { auth } = await import("@/services/firebase");
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch(`${getApiBaseUrl()}/admin/tournaments/upload-image`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const json = await response.json();
      if (!response.ok || !json?.success || !json?.data?.imageUrl) {
        throw new Error(json?.message ?? "Image upload failed");
      }
      setCreateForm((prev) => ({ ...prev, bannerImage: json.data.imageUrl }));
      toast.success("Tournament image uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setImageUploading(false);
    }
  };

  const releaseRoom = async (t: Tournament) => {
    setLoadingId(t.tournamentId);
    try {
      const res = await apiPost<Tournament>(`/admin/tournaments/${t.tournamentId}/release-room`);
      if (!res.success || !res.data) throw new Error(res.message);
      setTournaments((prev) => prev.map((x) => (x.tournamentId === t.tournamentId ? res.data! : x)));
      toast.success("Room details released");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to release room");
    } finally {
      setLoadingId(null);
    }
  };

  const payoutWinners = async (t: Tournament) => {
    const recipients = (winnerUserIds[t.tournamentId] ?? "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    const prizes = (winnerPrizes[t.tournamentId] ?? "")
      .split(",")
      .map((x) => Number(x.trim()))
      .filter((x) => Number.isFinite(x) && x > 0);

    if (recipients.length === 0 || prizes.length === 0 || recipients.length !== prizes.length) {
      toast.error("Enter equal usernames/user IDs and prize amounts (comma-separated)");
      return;
    }

    setLoadingId(t.tournamentId);
    try {
      const winners = recipients.map((recipient, index) => ({
        userId: recipient,
        prizeAmount: prizes[index],
        rank: index + 1,
      }));
      const res = await apiPost<{ paidWinners: number }>(`/admin/tournaments/${t.tournamentId}/winners`, {
        winners,
      });
      if (!res.success) throw new Error(res.message);
      toast.success("Winner prizes distributed");
      setWinnerUserIds((prev) => ({ ...prev, [t.tournamentId]: "" }));
      setWinnerPrizes((prev) => ({ ...prev, [t.tournamentId]: "" }));
      setTournaments((prev) =>
        prev.map((x) => (x.tournamentId === t.tournamentId ? { ...x, status: "completed" } : x))
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to distribute prizes");
    } finally {
      setLoadingId(null);
    }
  };

  const sortedTournaments = useMemo(
    () => [...tournaments].sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()),
    [tournaments]
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Manage Tournaments</h1>
        <p className="mt-1 text-muted-foreground">Set room credentials, cancel tournaments, and monitor all matches live.</p>
      </div>

      <Card className="rounded-3xl border-white/10 bg-[#111827]/85">
        <CardHeader className="pb-3">
          <CardTitle className="text-white">Create Tournament</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <Input placeholder="Title" value={createForm.title} onChange={(e) => setCreateForm((p) => ({ ...p, title: e.target.value }))} />
          <Input placeholder="Game Name" value={createForm.gameName} onChange={(e) => setCreateForm((p) => ({ ...p, gameName: e.target.value }))} />
          <Input type="number" placeholder="Entry Fee" value={createForm.entryFee} onChange={(e) => setCreateForm((p) => ({ ...p, entryFee: e.target.value }))} />
          <Input type="number" placeholder="Prize Pool" value={createForm.prizePool} onChange={(e) => setCreateForm((p) => ({ ...p, prizePool: e.target.value }))} />
          <Input type="number" placeholder="Max Players" value={createForm.maxPlayers} onChange={(e) => setCreateForm((p) => ({ ...p, maxPlayers: e.target.value }))} />
          <Input type="datetime-local" placeholder="Start Time" value={createForm.startTime} onChange={(e) => setCreateForm((p) => ({ ...p, startTime: e.target.value }))} />
          <div className="md:col-span-2 space-y-2">
            <Input
              placeholder="Tournament image URL (optional)"
              value={createForm.bannerImage}
              onChange={(e) => setCreateForm((p) => ({ ...p, bannerImage: e.target.value }))}
            />
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void uploadTournamentImage(file);
              }}
            />
            {imageUploading && <p className="text-xs text-slate-400">Uploading image...</p>}
          </div>
          <div className="md:col-span-2">
            <Button className="w-full" onClick={createTournament} disabled={loadingId === "create"}>
              <PlusCircle className="mr-2 h-4 w-4" />
              {loadingId === "create" ? "Creating..." : "Create"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {tournaments.length === 0 && (
        <p className="rounded-2xl border border-white/10 bg-white/5 py-12 text-center text-slate-400">
          No tournaments yet. Create one from the Add Tournament page.
        </p>
      )}

      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {sortedTournaments.map((t) => {
          const isExpanded = expandedId === t.tournamentId;
          const isLoading = loadingId === t.tournamentId;
          const ef = editForm[t.tournamentId] ?? {};

          return (
            <Card key={t.tournamentId} className="rounded-3xl border-white/10 bg-[#111827]/85 flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base text-white">{t.title}</CardTitle>
                    <p className="mt-0.5 text-xs text-slate-400">{t.gameName}</p>
                  </div>
                  <Badge variant={statusVariant[t.status] ?? "default"} className="shrink-0 capitalize">
                    {t.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-white/5 px-2 py-2">
                    <Coins className="mx-auto mb-0.5 h-3.5 w-3.5 text-cyan-300" />
                    <p className="text-xs text-slate-400">Entry</p>
                    <p className="text-sm font-bold text-white">{t.entryFee}</p>
                  </div>
                  <div className="rounded-xl bg-white/5 px-2 py-2">
                    <Trophy className="mx-auto mb-0.5 h-3.5 w-3.5 text-amber-300" />
                    <p className="text-xs text-slate-400">Prize</p>
                    <p className="text-sm font-bold text-white">{t.prizePool}</p>
                  </div>
                  <div className="rounded-xl bg-white/5 px-2 py-2">
                    <Users className="mx-auto mb-0.5 h-3.5 w-3.5 text-purple-300" />
                    <p className="text-xs text-slate-400">Players</p>
                    <p className="text-sm font-bold text-white">{t.currentPlayers}/{t.maxPlayers}</p>
                  </div>
                </div>

                {isExpanded && t.status !== "cancelled" && (
                  <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-xs font-semibold text-cyan-300">Set Room Credentials</p>
                    <Input
                      placeholder="Room ID"
                      value={credentials[t.tournamentId]?.roomId ?? ""}
                      onChange={(e) => setCredential(t.tournamentId, "roomId", e.target.value)}
                    />
                    <Input
                      placeholder="Room Password"
                      value={credentials[t.tournamentId]?.roomPassword ?? ""}
                      onChange={(e) => setCredential(t.tournamentId, "roomPassword", e.target.value)}
                    />
                    <Button
                      className="w-full"
                      size="sm"
                      onClick={() => saveRoom(t)}
                      disabled={isLoading}
                    >
                      {isLoading ? "Saving…" : "Save & Set Live"}
                    </Button>
                  </div>
                )}

                <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="text-xs font-semibold text-purple-300">Edit Tournament</p>
                  <Input
                    placeholder="Title"
                    value={ef.title ?? ""}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        [t.tournamentId]: { ...(prev[t.tournamentId] ?? {}), title: e.target.value },
                      }))
                    }
                  />
                  <Input
                    placeholder="Game Name"
                    value={ef.gameName ?? ""}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        [t.tournamentId]: { ...(prev[t.tournamentId] ?? {}), gameName: e.target.value },
                      }))
                    }
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      type="number"
                      placeholder="Entry"
                      value={ef.entryFee ?? ""}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          [t.tournamentId]: { ...(prev[t.tournamentId] ?? {}), entryFee: e.target.value },
                        }))
                      }
                    />
                    <Input
                      type="number"
                      placeholder="Prize"
                      value={ef.prizePool ?? ""}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          [t.tournamentId]: { ...(prev[t.tournamentId] ?? {}), prizePool: e.target.value },
                        }))
                      }
                    />
                    <Input
                      type="number"
                      placeholder="Max"
                      value={ef.maxPlayers ?? ""}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          [t.tournamentId]: { ...(prev[t.tournamentId] ?? {}), maxPlayers: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <Input
                    type="datetime-local"
                    value={ef.startTime ?? ""}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        [t.tournamentId]: { ...(prev[t.tournamentId] ?? {}), startTime: e.target.value },
                      }))
                    }
                  />
                  <Input
                    placeholder="Tournament image URL"
                    value={ef.bannerImage ?? ""}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        [t.tournamentId]: { ...(prev[t.tournamentId] ?? {}), bannerImage: e.target.value },
                      }))
                    }
                  />
                  <Button size="sm" className="w-full" onClick={() => saveEdit(t)} disabled={isLoading}>
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    {isLoading ? "Saving..." : "Save Changes"}
                  </Button>
                </div>

                <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="text-xs font-semibold text-amber-300">Winner Rewards</p>
                  <Input
                    placeholder="Winner Usernames or User IDs (comma-separated)"
                    value={winnerUserIds[t.tournamentId] ?? ""}
                    onChange={(e) =>
                      setWinnerUserIds((prev) => ({ ...prev, [t.tournamentId]: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="Prize Amounts (comma-separated)"
                    value={winnerPrizes[t.tournamentId] ?? ""}
                    onChange={(e) =>
                      setWinnerPrizes((prev) => ({ ...prev, [t.tournamentId]: e.target.value }))
                    }
                  />
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => payoutWinners(t)}
                    disabled={isLoading}
                  >
                    Distribute Prize Coins
                  </Button>
                </div>

                <div className="flex gap-2 pt-1">
                  {t.status !== "cancelled" && t.status !== "completed" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setExpandedId(isExpanded ? null : t.tournamentId)}
                    >
                      <KeyRound className="mr-1.5 h-3.5 w-3.5" />
                      {isExpanded ? "Cancel" : "Set Room"}
                    </Button>
                  )}
                  {t.status !== "cancelled" && t.status !== "completed" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => releaseRoom(t)}
                      disabled={isLoading}
                    >
                      Release Room
                    </Button>
                  )}
                  {t.status !== "cancelled" && t.status !== "completed" && (
                    <Button
                      size="sm"
                      variant="danger"
                      className="flex-1"
                      onClick={() => cancel(t)}
                      disabled={isLoading}
                    >
                      <XCircle className="mr-1.5 h-3.5 w-3.5" />
                      Cancel
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="danger"
                    className="flex-1"
                    onClick={() => del(t)}
                    disabled={isLoading}
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Delete
                  </Button>
                  {(t.status === "cancelled" || t.status === "completed") && (
                    <p className="w-full text-center text-xs text-slate-500 py-1">No actions available</p>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

