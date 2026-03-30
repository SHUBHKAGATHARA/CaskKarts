"use client";

import { useState, useCallback } from "react";
import {
  Wallet,
  CheckCircle2,
  XCircle,
  Loader2,
  ShieldCheck,
  Zap,
  ArrowRight,
  IndianRupee,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useAuthStore } from "@/context/auth-store";
import { auth } from "@/services/firebase";

// ─── Types ───────────────────────────────────────────────────────────────────

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  image?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: { color: string };
  handler: (response: RazorpaySuccessResponse) => void | Promise<void>;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open(): void;
}

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

type PaymentState = "idle" | "loading" | "success" | "failed" | "cancelled";

// ─── Quick amount presets ─────────────────────────────────────────────────────

const PRESETS = [100, 250, 500, 1000, 2500, 5000];

// ─── Load Razorpay script dynamically ────────────────────────────────────────

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function DepositPage() {
  const { profile, refreshProfile } = useAuthStore();
  const [amount, setAmount] = useState("");
  const [paymentState, setPaymentState] = useState<PaymentState>("idle");

  const handleDeposit = useCallback(async () => {
    const parsedAmount = Number(amount);
    if (!parsedAmount || parsedAmount < 1) {
      toast.error("Enter a valid amount (minimum ₹1)");
      return;
    }
    if (parsedAmount > 10_000_000) {
      toast.error("Amount too large");
      return;
    }

    if (!auth.currentUser) {
      toast.error("Please login again");
      return;
    }

    setPaymentState("loading");

    // 1. Load Razorpay SDK
    const sdkLoaded = await loadRazorpayScript();
    if (!sdkLoaded) {
      toast.error("Failed to load payment gateway. Please try again.");
      setPaymentState("failed");
      return;
    }

    try {
      // 2. Refresh token to ensure it's valid
      const token = await auth.currentUser.getIdToken(true);

      // 3. Create order on backend
      const orderRes = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount: parsedAmount, userId: auth.currentUser.uid }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.success) {
        throw new Error(orderData?.message ?? "Could not create payment order");
      }

      const { orderId, amount: razorpayAmount, currency } = orderData.data as {
        orderId: string;
        amount: number;
        currency: string;
      };

      // 4. Open Razorpay checkout
      await new Promise<void>((resolve, reject) => {
        const options: RazorpayOptions = {
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY ?? "",
          amount: razorpayAmount,
          currency,
          order_id: orderId,
          name: "Gaming Platform",
          description: "Wallet Top-up",
          prefill: {
            name: profile?.username ?? "",
            email: profile?.email ?? auth.currentUser?.email ?? "",
          },
          theme: { color: "#22D3EE" },
          handler: async (response: RazorpaySuccessResponse) => {
            try {
              // 5. Verify payment on backend
              const verifyRes = await fetch("/api/payment/verify", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  userId: auth.currentUser?.uid,
                  amount: parsedAmount,
                }),
              });
              const verifyData = await verifyRes.json();
              if (!verifyRes.ok || !verifyData.success) {
                throw new Error(verifyData?.message ?? "Payment verification failed");
              }

              await refreshProfile();
              setPaymentState("success");
              resolve();
            } catch (err) {
              reject(err);
            }
          },
          modal: {
            ondismiss: () => {
              setPaymentState("cancelled");
              resolve();
            },
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Payment failed";
      toast.error(msg);
      setPaymentState("failed");
    }
  }, [amount, profile, refreshProfile]);

  const reset = () => {
    setPaymentState("idle");
    setAmount("");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold text-white">Add Money</h1>
        <p className="text-slate-400">
          Instant wallet top-up via Razorpay — secure &amp; verified.
        </p>
      </div>

      {/* Trust badges */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: ShieldCheck, label: "Bank-grade Security" },
          { icon: Zap, label: "Instant Credit" },
          { icon: ShieldCheck, label: "Verified by Razorpay" },
        ].map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 py-3 px-2 text-center"
          >
            <Icon className="h-5 w-5 text-cyan-400" />
            <p className="text-xs text-slate-400">{label}</p>
          </div>
        ))}
      </div>

      {/* Main card */}
      <Card className="rounded-3xl border-white/10 bg-[#111827]/80 shadow-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Wallet className="h-5 w-5 text-cyan-400" />
            Wallet Top-up
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <AnimatePresence mode="wait">
            {/* ── Idle / Input State ── */}
            {paymentState === "idle" && (
              <motion.div
                key="idle"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-5"
              >
                {/* Current Balance */}
                {profile && (
                  <div className="flex items-center justify-between rounded-2xl border border-cyan-400/20 bg-cyan-500/5 px-5 py-3">
                    <span className="text-sm text-slate-400">Current Balance</span>
                    <span className="font-semibold text-cyan-300">
                      {profile.walletBalance?.toLocaleString() ?? 0} coins
                    </span>
                  </div>
                )}

                {/* Quick presets */}
                <div>
                  <p className="mb-2 text-xs text-slate-500 uppercase tracking-widest">
                    Quick Top-up
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        id={`preset-${preset}`}
                        onClick={() => setAmount(String(preset))}
                        className={`rounded-xl border py-2.5 text-sm font-semibold transition-all ${
                          amount === String(preset)
                            ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200 shadow-lg shadow-cyan-900/30"
                            : "border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10"
                        }`}
                      >
                        <span className="inline-flex items-center gap-0.5">
                          <IndianRupee className="h-3 w-3" />
                          {preset.toLocaleString()}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom amount */}
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                    <IndianRupee className="h-4 w-4" />
                  </span>
                  <Input
                    id="deposit-amount"
                    type="number"
                    placeholder="Or enter custom amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pl-9"
                    min={1}
                  />
                </div>

                {/* CTA */}
                <Button
                  id="pay-now-btn"
                  onClick={handleDeposit}
                  disabled={!amount || Number(amount) < 1}
                  className="w-full gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50"
                >
                  Pay ₹{Number(amount) > 0 ? Number(amount).toLocaleString() : "0"} via Razorpay
                  <ArrowRight className="h-4 w-4" />
                </Button>

                <p className="text-center text-xs text-slate-600">
                  Secured by Razorpay · No hidden charges · Test Mode
                </p>
              </motion.div>
            )}

            {/* ── Loading State ── */}
            {paymentState === "loading" && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-4 py-12"
              >
                <Loader2 className="h-12 w-12 animate-spin text-cyan-400" />
                <p className="text-slate-300">Opening payment gateway…</p>
              </motion.div>
            )}

            {/* ── Success State ── */}
            {paymentState === "success" && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-5 py-10 text-center"
              >
                <div className="rounded-full bg-emerald-500/20 p-5">
                  <CheckCircle2 className="h-14 w-14 text-emerald-400" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-white">Payment Successful!</h3>
                  <p className="text-slate-400">
                    ₹{Number(amount).toLocaleString()} has been added to your wallet.
                  </p>
                </div>
                {profile && (
                  <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-6 py-3">
                    <p className="text-sm text-slate-400">New Balance</p>
                    <p className="text-2xl font-bold text-emerald-300">
                      {profile.walletBalance?.toLocaleString()} coins
                    </p>
                  </div>
                )}
                <Button id="deposit-again-btn" onClick={reset} className="mt-2 gap-2">
                  <Wallet className="h-4 w-4" />
                  Add More
                </Button>
              </motion.div>
            )}

            {/* ── Failed State ── */}
            {paymentState === "failed" && (
              <motion.div
                key="failed"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-5 py-10 text-center"
              >
                <div className="rounded-full bg-red-500/20 p-5">
                  <XCircle className="h-14 w-14 text-red-400" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-white">Payment Failed</h3>
                  <p className="text-slate-400">
                    Something went wrong. Please try again.
                  </p>
                </div>
                <Button
                  id="retry-payment-btn"
                  variant="outline"
                  onClick={reset}
                  className="mt-2 gap-2"
                >
                  Try Again
                </Button>
              </motion.div>
            )}

            {/* ── Cancelled State ── */}
            {paymentState === "cancelled" && (
              <motion.div
                key="cancelled"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-5 py-10 text-center"
              >
                <div className="rounded-full bg-amber-500/20 p-5">
                  <XCircle className="h-14 w-14 text-amber-400" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-white">Payment Cancelled</h3>
                  <p className="text-slate-400">
                    You closed the payment window. Your wallet was not charged.
                  </p>
                </div>
                <Button
                  id="resume-payment-btn"
                  variant="outline"
                  onClick={reset}
                  className="mt-2 gap-2"
                >
                  Try Again
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </div>
  );
}
