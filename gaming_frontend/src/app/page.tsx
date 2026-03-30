"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/context/auth-store";

export default function Home() {
  const router = useRouter();
  const { firebaseUser, loading } = useAuthStore();

  useEffect(() => {
    if (loading) return;
    if (firebaseUser) router.replace("/dashboard");
    else router.replace("/login");
  }, [firebaseUser, loading, router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
    </div>
  );
}
