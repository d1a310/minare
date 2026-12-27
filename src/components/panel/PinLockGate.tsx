"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Delete, Lock, ShieldCheck } from "lucide-react";
import { MinareLogo } from "../MinareLogo";
import { unlockAudioContext } from "@/lib/audio";
import type { Venue } from "@/lib/types";

interface PinLockGateProps {
  venue: Venue;
  onUnlock: () => void;
}

export function PinLockGate({ venue, onUnlock }: PinLockGateProps) {
  const expectedPin = (venue.owner_pin || "1234").trim();
  const pinLength = Math.max(4, expectedPin.length);
  const [digits, setDigits] = useState("");
  const [error, setError] = useState(false);

  const verify = useCallback(
    (next: string) => {
      if (next.length < pinLength) return;
      if (next === expectedPin) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => {
          setDigits("");
          setError(false);
        }, 550);
      }
    },
    [expectedPin, onUnlock, pinLength]
  );

  const pressDigit = useCallback(
    (d: string) => {
      unlockAudioContext();
      if (error) return;
      setDigits((prev) => {
        if (prev.length >= pinLength) return prev;
        const next = prev + d;
        if (next.length === pinLength) {
          setTimeout(() => verify(next), 90);
        }
        return next;
      });
    },
    [error, pinLength, verify]
  );

  const backspace = useCallback(() => {
    setDigits((prev) => prev.slice(0, -1));
  }, []);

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
    <div className="minare-grain flex min-h-dvh flex-col items-center justify-center bg-[#141210] px-5 py-10 text-[#F5F1E8]">
      <div className="w-full max-w-[390px] overflow-hidden rounded-[32px] border border-white/12 bg-[#1B1917] shadow-2xl">
        {/* Venue Cover Strip */}
        <div className="relative h-32 w-full overflow-hidden">
          <img
            src={venue.hero_image || "/images/sira-hero.jpg"}
            alt={venue.name}
            className="h-full w-full object-cover opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1B1917] via-[#1B1917]/55 to-black/30" />
          <div className="absolute left-5 top-4">
            <MinareLogo tone="light" compact />
          </div>
          <div className="absolute inset-x-5 bottom-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C89B54]">
              İşletme Özel Yönetim Paneli
            </p>
            <h1 className="font-serif-editorial text-2xl font-semibold leading-tight text-[#F5F1E8]">
              {venue.name}
            </h1>
          </div>
        </div>

        {/* PIN Area */}
        <div className="px-6 pb-7 pt-5 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-[#B8AFA0]">
            <Lock className="h-3 w-3 text-[#C89B54]" />
            Devam etmek için {pinLength} haneli PIN kodunuzu girin
          </div>

          {/* PIN Dots */}
          <div
            className={`mt-5 flex items-center justify-center gap-3.5 transition-transform ${
              error ? "translate-x-1 text-rose-400" : ""
            }`}
            aria-label="PIN giriş göstergesi"
          >
            {Array.from({ length: pinLength }).map((_, i) => {
              const filled = i < digits.length;
              return (
                <span
                  key={i}
                  className={`h-3.5 w-3.5 rounded-full border transition-all duration-150 ${
                    error
                      ? "border-rose-500 bg-rose-500"
                      : filled
                        ? "scale-110 border-[#C89B54] bg-[#C89B54]"
                        : "border-white/25 bg-transparent"
                  }`}
                />
              );
            })}
          </div>

          <p className="mt-2.5 h-4 text-[11px] font-medium text-rose-400">
            {error ? "PIN hatalı, tekrar deneyin." : ""}
          </p>

          {/* Tactile Keypad */}
          <div className="mx-auto mt-3 grid max-w-[260px] grid-cols-3 gap-3">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => pressDigit(num)}
                className="flex h-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] font-mono text-xl font-semibold text-[#F5F1E8] transition hover:border-[#C89B54]/60 hover:bg-white/[0.09] active:scale-95"
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setDigits("")}
              className="flex h-14 items-center justify-center rounded-2xl text-xs font-semibold text-[#A59B8C] transition hover:text-white"
            >
              Temizle
            </button>

            <button
              type="button"
              onClick={() => pressDigit("0")}
              className="flex h-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] font-mono text-xl font-semibold text-[#F5F1E8] transition hover:border-[#C89B54]/60 hover:bg-white/[0.09] active:scale-95"
            >
              0
            </button>

            <button
              type="button"
              onClick={backspace}
              aria-label="Sil"
              className="flex h-14 items-center justify-center rounded-2xl text-[#A59B8C] transition hover:text-white active:scale-95"
            >
              <Delete className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-[11px] text-[#8E8578]">
            <Link
              href={`/m/${venue.slug}`}
              className="inline-flex items-center gap-1 transition hover:text-[#F5F1E8]"
            >
              <ArrowLeft className="h-3 w-3" />
              Menüye Dön
            </Link>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C89B54]" />
              MİNARE Güvenli Giriş
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
