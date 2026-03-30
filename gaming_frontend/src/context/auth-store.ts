"use client";

import { create } from "zustand";
import { auth, googleProvider } from "@/services/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import type { UserProfile } from "@/types";
import { apiPost } from "@/services/api";

async function resolveAdminRole(): Promise<boolean> {
  const email = auth.currentUser?.email?.toLowerCase();
  return email === "kagatharashubham9@gmail.com";
}

type RawProfile = {
  userId?: string;
  username?: string;
  email?: string;
  coins?: number;
  createdAt?: string;
  phone?: string;
  upiId?: string;
  status?: string;
  role?: UserProfile["role"];
};

function mapProfile(raw: RawProfile, isAdmin: boolean): UserProfile {
  const userId = raw.userId ?? auth.currentUser?.uid ?? "";
  return {
    id: userId,
    userId,
    username: raw.username ?? "Player",
    email: raw.email ?? auth.currentUser?.email ?? "",
    role: isAdmin ? "ADMIN" : (raw.role ?? "USER"),
    walletBalance: Number(raw.coins ?? 0),
    coins: Number(raw.coins ?? 0),
    createdAt: raw.createdAt ?? new Date().toISOString(),
    phone: raw.phone,
    upiId: raw.upiId,
    status: raw.status ?? "active",
  };
}

interface AuthState {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  setUser: (u: FirebaseUser | null) => void;
  setProfile: (p: UserProfile | null) => void;
  setLoading: (l: boolean) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, username?: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  subscribe: () => () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  firebaseUser: null,
  profile: null,
  loading: true,
  isAdmin: false,

  setUser: (u) => set({ firebaseUser: u }),
  setProfile: (p) => set({ profile: p }),
  setLoading: (l) => set({ loading: l }),

  login: async (email, password) => {
    const uc = await signInWithEmailAndPassword(auth, email, password);
    set({ firebaseUser: uc.user });
    const admin = await resolveAdminRole();
    set({ isAdmin: admin });
    try {
      const res = await apiPost<RawProfile>("/auth/login", { email });
      if (res.success && res.data) set({ profile: mapProfile(res.data, admin) });
    } catch {
      // Non-fatal: profile will be fetched by refreshProfile on next auth state change
    }
  },

  register: async (email, password, username) => {
    const uc = await createUserWithEmailAndPassword(auth, email, password);
    if (username?.trim()) {
      await updateProfile(uc.user, { displayName: username.trim() });
    }
    const admin = await resolveAdminRole();
    set({ isAdmin: admin });
    try {
      const res = await apiPost<RawProfile>("/auth/register", { email, username });
      if (res.success && res.data) set({ profile: mapProfile(res.data, admin) });
    } catch {
      // Non-fatal: profile will be fetched by refreshProfile on next auth state change
    }
  },

  loginWithGoogle: async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const admin = await resolveAdminRole();
    set({ firebaseUser: result.user, isAdmin: admin });
    try {
      const res = await apiPost<RawProfile>("/auth/login", { email: result.user.email });
      if (res.success && res.data) set({ profile: mapProfile(res.data, admin) });
    } catch {
      // Non-fatal: profile will be fetched by refreshProfile on next auth state change
    }
  },

  logout: async () => {
    await firebaseSignOut(auth);
    set({ firebaseUser: null, profile: null, isAdmin: false });
  },

  refreshProfile: async () => {
    const user = auth.currentUser;
    if (!user) {
      set({ profile: null, isAdmin: false });
      return;
    }

    try {
      const admin = await resolveAdminRole();
      set({ isAdmin: admin });
      const res = await apiPost<RawProfile>("/auth/login", { email: user.email });
      if (res.success && res.data) {
        set({ profile: mapProfile(res.data, admin) });
      }
    } catch {
      // Silently ignore — network blip or token timing issue; will retry on next trigger
    }
  },

  subscribe: () => {
    return onAuthStateChanged(auth, (user) => {
      if (!user) {
        set({ firebaseUser: null, profile: null, isAdmin: false, loading: false });
        return;
      }

      // Set user + clear loading; AuthProvider's useEffect handles refreshProfile
      set({ firebaseUser: user, loading: false });
    });
  },
}));
