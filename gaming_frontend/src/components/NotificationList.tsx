"use client";

import { motion } from "framer-motion";
import { BellRing } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export interface NotificationEntry {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  unread?: boolean;
  category: "Tournaments" | "Wallet" | "Achievements" | "Promotions";
  icon: React.ReactNode;
}

export default function NotificationList({ items }: { items: NotificationEntry[] }) {
  return (
    <div className="space-y-3">
      {items.map((item, idx) => (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: idx * 0.05 }}
        >
          <Card className="rounded-2xl border-white/10 bg-[#111827]/80 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-1 rounded-xl border border-[#7C5CFF]/30 bg-[#7C5CFF]/15 p-2 text-[#d2c8ff]">{item.icon}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-white">{item.title}</h4>
                  {item.unread ? <span className="h-2 w-2 rounded-full bg-cyan-300" /> : null}
                </div>
                <p className="mt-1 text-sm text-slate-400">{item.description}</p>
                <div className="mt-3 flex items-center gap-2">
                  <Badge variant="info">{item.category}</Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <BellRing className="h-3 w-3" />
                    {item.timestamp}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
