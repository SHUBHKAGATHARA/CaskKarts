"use client";

import { ArrowDownCircle, ArrowUpCircle, Swords, Trophy } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type TransactionType = "Deposit" | "Entry Fee" | "Tournament Win" | "Withdraw";
export type TransactionStatus = "Completed" | "Pending";

export interface TransactionItem {
  date: string;
  type: TransactionType;
  amount: string;
  status: TransactionStatus;
}

const typeIcon: Record<TransactionType, React.ReactNode> = {
  Deposit: <ArrowDownCircle className="h-4 w-4 text-emerald-300" />,
  "Entry Fee": <Swords className="h-4 w-4 text-amber-300" />,
  "Tournament Win": <Trophy className="h-4 w-4 text-cyan-300" />,
  Withdraw: <ArrowUpCircle className="h-4 w-4 text-rose-300" />,
};

export default function TransactionTable({ items }: { items: TransactionItem[] }) {
  return (
    <Card className="rounded-2xl border-white/10 bg-[#111827]/80">
      <CardHeader>
        <CardTitle className="text-white">Transaction History</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <motion.tr
                key={`${item.date}-${item.type}-${item.amount}`}
                whileHover={{ backgroundColor: "rgba(255,255,255,0.04)" }}
                className="border-b border-white/10"
              >
                <TableCell>{item.date}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {typeIcon[item.type]}
                    <span>{item.type}</span>
                  </div>
                </TableCell>
                <TableCell>{item.amount}</TableCell>
                <TableCell>
                  <Badge variant={item.status === "Completed" ? "success" : "warning"}>{item.status}</Badge>
                </TableCell>
              </motion.tr>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
