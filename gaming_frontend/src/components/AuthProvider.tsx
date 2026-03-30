"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/context/auth-store";

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const subscribe = useAuthStore((s) => s.subscribe);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const firebaseUser = useAuthStore((s) => s.firebaseUser);

  useEffect(() => {
    const unsub = subscribe();
    return unsub;
  }, [subscribe]);

  useEffect(() => {
    if (firebaseUser) refreshProfile();
  }, [firebaseUser, refreshProfile]);

  return <>{children}</>;
}
