"use client";

import { useRouter } from "next/navigation";
import { Menu, LogOut, Wallet } from "lucide-react";
import { useAuthStore } from "@/context/auth-store";
import { cn } from "@/utils/cn";

export default function Navbar({
  onMenuClick,
}: {
  onMenuClick?: () => void;
}) {
  const router = useRouter();
  const { profile, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-30 glass border-b border-white/10">
      <div className="flex h-16 items-center justify-between px-4 lg:px-8">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-muted-foreground hover:bg-white/10 hover:text-white lg:hidden"
        >
          <Menu className="h-6 w-6" />
        </button>
        <div className="flex flex-1 items-center justify-end gap-4">
          {profile && (
            <div className="hidden items-center gap-2 rounded-lg bg-white/5 px-3 py-1.5 sm:flex">
              <Wallet className="h-4 w-4 text-emerald-400" />
              <span className="text-sm font-medium">{profile.walletBalance ?? 0} coins</span>
            </div>
          )}
          <span className="text-sm text-muted-foreground">{profile?.email ?? profile?.username}</span>
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
              "text-muted-foreground transition hover:bg-red-500/20 hover:text-red-400"
            )}
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
