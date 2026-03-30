"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { Upload, Loader2 } from "lucide-react";
import type { DepositInstructions } from "@/types";
import { getApiBaseUrl } from "@/services/api";
import { toast } from "sonner";

interface DepositFormProps {
  instructions: DepositInstructions;
  onSuccess?: () => void;
}

export default function DepositForm({ instructions, onSuccess }: DepositFormProps) {
  const [amount, setAmount] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(amount, 10);
    if (!num || num < 1) {
      toast.error("Enter a valid amount (min 1)");
      return;
    }
    if (!file) {
      toast.error("Please upload your payment screenshot");
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("amount", String(num));
      formData.append("screenshot", file);
      const { auth } = await import("@/services/firebase");
      const token = await auth.currentUser?.getIdToken();
      const base = getApiBaseUrl();
      const res = await fetch(`${base}/deposit-request`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message ?? "Request failed");
      if (data.success) {
        toast.success("Deposit request submitted. We will verify and credit your account.");
        setAmount("");
        setFile(null);
        onSuccess?.();
      } else throw new Error(data.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-card">
      <div className="mb-6 rounded-xl bg-white/5 p-4">
        <p className="text-sm text-muted-foreground">Pay to this UPI ID and upload screenshot</p>
        <p className="mt-1 font-mono text-lg font-semibold text-indigo-400">{instructions.upiId}</p>
        <p className="text-sm text-muted-foreground">{instructions.beneficiaryName}</p>
        {instructions.qrCodeUrl && (
          <div className="relative mt-3 aspect-square max-w-[200px] overflow-hidden rounded-lg border border-white/10">
            <Image src={instructions.qrCodeUrl} alt="QR Code" fill className="object-contain" />
          </div>
        )}
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-muted-foreground">Amount (₹)</label>
          <input
            type="number"
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder:text-muted-foreground focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="Enter amount"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-muted-foreground">Payment screenshot</label>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-white/5 py-6 text-muted-foreground transition hover:border-indigo-500/50 hover:bg-white/10"
          >
            <Upload className="h-5 w-5" />
            {file ? file.name : "Choose image (JPEG, PNG, WebP, max 5MB)"}
          </button>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-gradient-glow py-3 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Submit deposit request"}
        </button>
      </form>
    </div>
  );
}
