"use client";

import { Bell } from "lucide-react";
import { cn } from "@/utils/cn";

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  read?: boolean;
  createdAt?: string;
}

interface NotificationPanelProps {
  items: NotificationItem[];
  className?: string;
}

export default function NotificationPanel({ items, className }: NotificationPanelProps) {
  return (
    <div className={cn("glass-card", className)}>
      <div className="flex items-center gap-2 text-white">
        <Bell className="h-5 w-5" />
        <h3 className="font-semibold">Notifications</h3>
      </div>
      <ul className="mt-4 space-y-2">
        {items.length === 0 ? (
          <li className="py-6 text-center text-sm text-muted-foreground">No notifications</li>
        ) : (
          items.slice(0, 10).map((n) => (
            <li
              key={n.id}
              className={cn(
                "rounded-lg border px-3 py-2.5 text-sm transition",
                n.read ? "border-transparent bg-white/5" : "border-indigo-500/20 bg-indigo-500/5"
              )}
            >
              <p className="font-medium text-white">{n.title}</p>
              <p className="mt-0.5 text-muted-foreground">{n.body}</p>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
