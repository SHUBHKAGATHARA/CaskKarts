"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Trophy,
  Wallet,
  ArrowDownCircle,
  ArrowUpCircle,
  Bell,
  LogOut,
  Swords,
  Users,
  ShieldCheck,
  Swords as MatchIcon,
  User,
  ListChecks,
  Banknote,
} from "lucide-react";
import { motion } from "framer-motion";
import { useAuthStore } from "@/context/auth-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

const userNavItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tournaments", label: "Tournaments", icon: Trophy },
  { href: "/my-tournaments", label: "My Tournaments", icon: ListChecks },
  { href: "/wallet", label: "Wallet", icon: Wallet },
  { href: "/deposit", label: "Deposit", icon: ArrowDownCircle },
  { href: "/withdraw", label: "Withdraw", icon: ArrowUpCircle },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "Profile", icon: User },
];

const adminNavItems = [
  { href: "/admin/dashboard", label: "Admin Dashboard", icon: LayoutDashboard },
  { href: "/admin/tournaments", label: "Manage Tournaments", icon: MatchIcon },
  { href: "/admin/users", label: "Manage Users", icon: Users },
  { href: "/admin/wallet-manager", label: "Wallet Manager", icon: Wallet },
  { href: "/admin/withdrawals", label: "Withdrawal Requests", icon: ShieldCheck },
  { href: "/admin/deposits", label: "Approve Deposits", icon: Banknote },
];

export default function Sidebar({
  mobile = false,
  onNavigate,
}: {
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, isAdmin } = useAuthStore();
  const navItems = isAdmin ? adminNavItems : userNavItems;

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <aside
      className={cn(
        "flex h-full w-[260px] flex-col border-r border-white/10 bg-gradient-to-b from-[#0b1120]/95 via-[#121a35]/90 to-[#0b1120]/95 backdrop-blur-2xl",
        mobile ? "w-full max-w-[320px]" : ""
      )}
    >
      <div className="flex h-20 items-center gap-3 px-6">
        <div className="rounded-2xl bg-gradient-to-br from-[#7C5CFF] to-[#22D3EE] p-2.5 text-white shadow-[0_0_30px_rgba(124,92,255,0.45)]">
          <Swords className="h-5 w-5" />
        </div>
        <div>
          <p className="text-lg font-bold text-white">GameVault</p>
          <p className="text-xs text-cyan-300">Esports Command</p>
        </div>
      </div>

      <nav className="flex-1 space-y-2 px-4 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <motion.div key={item.href} whileHover={{ x: 4 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
              <Link
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "group flex items-center gap-3 rounded-full px-4 py-3 text-sm font-medium transition-all duration-300",
                  active
                    ? "bg-gradient-to-r from-[#7C5CFF]/95 to-[#22D3EE]/90 text-white shadow-[0_0_28px_rgba(124,92,255,0.45)]"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className={cn("h-4 w-4", !active && "group-hover:text-cyan-300")} />
                <span>{item.label}</span>
              </Link>
            </motion.div>
          );
        })}
      </nav>

      <div className="p-4">
        <Button variant="secondary" className="w-full justify-start rounded-full" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </Button>
      </div>
    </aside>
  );
}
