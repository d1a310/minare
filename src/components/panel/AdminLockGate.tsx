"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Delete, Loader2, Lock, ShieldCheck } from "lucide-react";
import { MinareLogo } from "../MinareLogo";
import { unlockAudioContext } from "@/lib/audio";

interface AdminLockGateProps {
  pinLength?: number;
  onUnlock: () => void;
}

export function AdminLockGate({
  pinLength = 4,
  onUnlock,
}: AdminLockGateProps) {
  const safeLen = Math.max(4, Math.min(8, pinLength));
  const [digits, setDigits] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const verify = useCallback(
    async (pin: string) => {
      if (pin.length < safeLen || checking) return;
      setChecking(true);
      setError(null);
      try {
        const res = await fetch("/api/admin-auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin }),
        });
        if (res.ok) {
          onUnlock();
          return;
        }
        setError("Yönetici PIN kodu hatalı, tekrar deneyin.");
        setTimeout(() => {
          setDigits("");
        }, 420);
      } catch {
        setError("Bağlantı hatası, tekrar deneyin.");
        setDigits("");
      } finally {
        setChecking(false);
      }
    },
    [checking, onUnlock, safeLen]
  );

  const pressDigit = useCallback(
    (d: string) => {
      unlockAudioContext();
      if (checking) return;
      setError(null);
      setDigits((prev) => {
        if (prev.length >= safeLen) return prev;
        const next = prev + d;
        if (next.length === safeLen) {
          setTimeout(() => void verify(next), 80);
        }
        return next;
      });
    },
    [checking, safeLen, verify]
  );

  const backspace = useCallback(() => {
    if (checking) return;
    setDigits((prev) => prev.slice(0, -1));
  }, [checking]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        pressDigit(e.key);
      } else if (e.key === "Backspace") {
        backspace();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pressDigit, backspace]);

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center bg-[#0B0B0D] px-5 py-10 text-[#F5F3EF]">
      <div
        className="pointer-events-none fixed inset-0 opacity-65"
        style={{
          background:
            "radial-gradient(640px 440px at 50% 16%, rgba(207, 165, 102, 0.16), transparent 68%)",
        }}
      />

      <div className="relative w-full max-w-[396px] overflow-hidden rounded-[34px] border border-white/14 bg-gradient-to-b from-[#1B1A1D] to-[#121214] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.88)]">
        {/* Top Brand Header */}
        <div className="border-b border-white/10 px-6 pb-5 pt-6 text-center">
          <div className="flex justify-center">
            <MinareLogo tone="light" />
          </div>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#CFA566]">
            Ajans Ana Yönetim Paneli
          </p>
          <h1 className="font-serif-editorial mt-1 text-3xl font-semibold text-white">
            Yönetici Girişi
          </h1>
          <p className="mt-1 text-xs text-white/60">
            Tüm restoranlara ve müşteri teslimat paketlerine erişmek için
            yönetici PIN kodunuzu girin.
          </p>
        </div>

        {/* PIN Area */}
        <div className="px-6 pb-7 pt-5 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-[11px] text-white/75">
            {checking ? (
              <Loader2 className="h-3 w-3 animate-spin text-[#CFA566]" />
            ) : (
              <Lock className="h-3 w-3 text-[#CFA566]" />
            )}
            {checking
              ? "Doğrulanıyor..."
              : `${safeLen} haneli yönetici PIN kodunuzu girin`}
          </div>

          {/* PIN Dots */}
          <div
            className="mt-5 flex items-center justify-center gap-4"
            aria-label="Yönetici PIN göstergesi"
          >
            {Array.from({ length: safeLen }).map((_, i) => {
              const filled = i < digits.length;
              return (
                <span
                  key={i}
                  className={`h-3.5 w-3.5 rounded-full border transition-all duration-150 ${
                    error
                      ? "border-rose-500 bg-rose-500 shadow-[0_0_14px_rgba(244,63,94,0.6)]"
                      : filled
                        ? "scale-115 border-[#CFA566] bg-[#CFA566] shadow-[0_0_14px_rgba(207,165,102,0.55)]"
                        : "border-white/25 bg-white/[0.04]"
                  }`}
                />
              );
            })}
          </div>

          <p className="mt-2.5 h-4 text-[11px] font-medium text-rose-400">
            {error || ""}
          </p>

          {/* Machined Tactile Keypad */}
          <div className="mx-auto mt-3 grid max-w-[268px] grid-cols-3 gap-3">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
              <button
                key={num}
                type="button"
                disabled={checking}
                onClick={() => pressDigit(num)}
                className="flex h-14 items-center justify-center rounded-2xl border border-white/12 bg-gradient-to-b from-white/[0.09] to-white/[0.03] font-mono text-xl font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_6px_14px_-6px_rgba(0,0,0,0.65)] transition hover:border-[#CFA566]/65 hover:from-white/[0.14] active:scale-94 disabled:opacity-50"
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              disabled={checking}
              onClick={() => {
                setDigits("");
                setError(null);
              }}
              className="flex h-14 items-center justify-center rounded-2xl text-xs font-semibold text-white/55 transition hover:text-white active:scale-95"
            >
              Temizle
            </button>

            <button
              type="button"
              disabled={checking}
              onClick={() => pressDigit("0")}
              className="flex h-14 items-center justify-center rounded-2xl border border-white/12 bg-gradient-to-b from-white/[0.09] to-white/[0.03] font-mono text-xl font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_6px_14px_-6px_rgba(0,0,0,0.65)] transition hover:border-[#CFA566]/65 hover:from-white/[0.14] active:scale-94 disabled:opacity-50"
            >
              0
            </button>

            <button
              type="button"
              disabled={checking}
              onClick={backspace}
              aria-label="Sil"
              className="flex h-14 items-center justify-center rounded-2xl text-white/55 transition hover:text-white active:scale-95"
            >
              <Delete className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-[11px] text-white/55">
            <Link
              href="/"
              className="inline-flex items-center gap-1 transition hover:text-white"
            >
              <ArrowLeft className="h-3 w-3" />
              Ana Sayfaya Dön
            </Link>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#CFA566]" />
              Sunucu Korumalı Giriş
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
