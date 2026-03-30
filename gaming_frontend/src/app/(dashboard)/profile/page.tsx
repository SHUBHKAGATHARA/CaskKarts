"use client";

import { useState, useEffect } from "react";
import { useAuthStore } from "@/context/auth-store";
import { apiGet } from "@/services/api";
import api from "@/services/api";
import type { UserProfile } from "@/types";
import { toast } from "sonner";

type RawProfile = {
  userId?: string;
  username?: string;
  email?: string;
  coins?: number;
  createdAt?: string;
  phone?: string;
  upiId?: string;
  status?: string;
};

function toProfile(raw: RawProfile): UserProfile {
  const userId = raw.userId ?? "";
  return {
    id: userId,
    userId,
    username: raw.username ?? "Player",
    email: raw.email ?? "",
    role: "USER",
    walletBalance: Number(raw.coins ?? 0),
    coins: Number(raw.coins ?? 0),
    createdAt: raw.createdAt ?? new Date().toISOString(),
    phone: raw.phone,
    upiId: raw.upiId,
    status: raw.status ?? "active",
  };
}

export default function ProfilePage() {
  const { profile, refreshProfile } = useAuthStore();
  const [user, setUser] = useState<UserProfile | null>(profile ?? null);
  const [username, setUsername] = useState(profile?.username ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [upiId, setUpiId] = useState(profile?.upiId ?? "");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<RawProfile>("/users/profile");
      if (res.success && res.data) {
        const mapped = toProfile(res.data);
        setUser(mapped);
        setUsername(mapped.username);
        setPhone(mapped.phone ?? "");
        setUpiId(mapped.upiId ?? "");
      }
    } catch {
      // ignore
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: res } = await api.put<{ success: boolean; message: string; data: RawProfile }>("/users/profile", { username, phone, upiId });
      if (res?.success && res?.data) {
        setUser(toProfile(res.data));
        refreshProfile();
        toast.success("Profile updated");
      } else throw new Error(res?.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="mx-auto max-w-lg space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Profile</h1>
        <p className="mt-1 text-muted-foreground">Manage your account.</p>
      </div>
      <div className="glass-card">
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-muted-foreground">Email</label>
            <input
              type="email"
              value={user?.email ?? ""}
              disabled
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-muted-foreground"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-muted-foreground">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-muted-foreground">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-muted-foreground">UPI ID</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="yourname@upi"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-glow py-3 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Saving…" : "Save changes"}
          </button>
        </form>
      </div>
    </div>
  );
}
