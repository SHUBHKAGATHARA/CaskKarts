"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: string;
  growth: string;
  icon: React.ReactNode;
}

export default function StatCard({ title, value, growth, icon }: StatCardProps) {
  return (
    <motion.div whileHover={{ y: -6 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>
      <Card className="group overflow-hidden rounded-2xl border-white/10 bg-gradient-to-br from-[#111827] via-[#0f172a] to-[#121a31] p-5">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(124,92,255,0.25),transparent_40%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-slate-400">{title}</p>
            <p className="mt-2 text-3xl font-bold text-white">{value}</p>
            <p className="mt-3 inline-flex items-center gap-1 text-xs text-emerald-300">
              <ArrowUpRight className="h-3.5 w-3.5" />
              {growth}
            </p>
          </div>
          <div className="rounded-2xl border border-[#7C5CFF]/30 bg-[#7C5CFF]/20 p-3 text-[#cdbdff] shadow-[0_0_24px_rgba(124,92,255,0.35)]">
            {icon}
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
