"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { apiGet } from "@/services/api";

type AdminUser = {
  userId: string;
  username: string;
  email: string;
  coins: number;
  status: string;
};

export default function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<AdminUser[]>("/admin/users?q=");
        if (res.success && Array.isArray(res.data)) setUsers(res.data);
      } catch {
        setUsers([]);
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Users</h1>
        <p className="mt-1 text-slate-300">User list (admin).</p>
      </div>

      <Card className="rounded-3xl border-white/10 bg-[#111827]/80">
        <CardHeader>
          <CardTitle className="text-white">All Registered Users</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Wallet</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.userId}>
                  <TableCell>{user.username}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant={user.status === "active" ? "success" : "danger"}>{user.status}</Badge>
                  </TableCell>
                  <TableCell>{user.coins}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
