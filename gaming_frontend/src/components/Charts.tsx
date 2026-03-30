"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Charts({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="rounded-3xl border-white/10 bg-[#111827]/80">
      <CardHeader>
        <CardTitle className="text-white">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
