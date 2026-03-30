"use client";

import { cn } from "@/utils/cn";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  className?: string;
}

export default function StatsCard({ title, value, icon, trend, className }: StatsCardProps) {
  return (
    <div
      className={cn(
        "glass-card group transition-all duration-300 hover:shadow-glow-lg hover:border-indigo-500/30",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
          {trend && <p className="mt-1 text-xs text-emerald-400">{trend}</p>}
        </div>
        <div className="rounded-xl bg-white/10 p-3 text-indigo-400 transition group-hover:bg-indigo-500/20">
          {icon}
        </div>
      </div>
    </div>
  );
}
