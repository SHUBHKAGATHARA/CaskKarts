"use client";

import { useEffect, useMemo, useState } from "react";
import { Gift, Trophy, Wallet, Megaphone, Bell } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import NotificationList, { type NotificationEntry } from "@/components/NotificationList";
import { useAuthStore } from "@/context/auth-store";
import { apiGet } from "@/services/api";
import type { NotificationRecord } from "@/types";

export default function NotificationsPage() {
  const { profile } = useAuthStore();
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const categories = ["All", "Tournaments", "Wallet", "Achievements", "Promotions"] as const;

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<NotificationRecord[]>("/notifications?limit=100");
        if (res.success && Array.isArray(res.data)) {
          setNotifications(res.data);
        } else {
          setNotifications([]);
        }
      } catch {
        setNotifications([]);
      }
    })();
  }, [profile?.id]);

  const mappedNotifications: NotificationEntry[] = useMemo(
    () =>
      notifications.map((item) => {
        const category =
          item.type === "tournament_joined" ||
          item.type === "tournament_starting" ||
          item.type === "room_details" ||
          item.type === "new_tournament"
            ? "Tournaments"
            : item.type === "deposit_approved" || item.type === "withdrawal_approved"
              ? "Wallet"
              : item.type === "prize_won"
                ? "Achievements"
                : "Promotions";

        const icon =
          item.type === "tournament_joined" ||
          item.type === "tournament_starting" ||
          item.type === "room_details" ||
          item.type === "new_tournament" ? (
            <Trophy className="h-4 w-4" />
          ) : item.type === "deposit_approved" || item.type === "withdrawal_approved" ? (
            <Wallet className="h-4 w-4" />
          ) : item.type === "prize_won" ? (
            <Gift className="h-4 w-4" />
          ) : (
            <Megaphone className="h-4 w-4" />
          );

        return {
          id: item.id ?? item.notificationId ?? `${item.userId}-${item.createdAt}`,
          title: item.title,
          description: item.message,
          timestamp: new Date(item.createdAt).toLocaleString(),
          unread: !item.isRead,
          category,
          icon,
        };
      }),
    [notifications]
  );

  // Mark-as-read can be implemented once backend provides notification persistence.

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Notifications</h1>
        <p className="mt-1 text-slate-300">Stay updated with battles, rewards, and account alerts.</p>
      </div>

      <Tabs defaultValue="All">
        <TabsList>
          {categories.map((category) => (
            <TabsTrigger key={category} value={category}>
              {category}
            </TabsTrigger>
          ))}
        </TabsList>

        {categories.map((category) => {
          const filtered =
            category === "All"
              ? mappedNotifications
              : mappedNotifications.filter((item) => item.category === category);
          return (
            <TabsContent key={category} value={category}>
              {filtered.length ? (
                <NotificationList items={filtered} />
              ) : (
                <div className="rounded-2xl border border-white/10 bg-[#111827]/70 p-8 text-center text-slate-400">
                  <Bell className="mx-auto mb-3 h-6 w-6 text-slate-500" />
                  No notifications in this category.
                </div>
              )}
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
