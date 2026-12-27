"use client";

import React, { useEffect, useState } from "react";
import {
  BellRing,
  Check,
  Clock,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { createWaiterCall, resolveWaiterCall } from "@/lib/store";
import { WAITER_REQUEST_LABELS } from "@/lib/themes";
import { playWaiterChime, unlockAudioContext } from "@/lib/audio";
import type { Venue, WaiterCall } from "@/lib/types";

interface WaiterCallsTabProps {
  venue: Venue;
  calls: WaiterCall[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRefresh: () => Promise<void>;
}

function formatAgo(iso: string, nowTs: number): string {
  const diffSec = Math.max(
    0,
    Math.floor((nowTs - new Date(iso).getTime()) / 1000)
  );
  if (diffSec < 15) return "az önce";
  if (diffSec < 60) return `${diffSec} sn önce`;
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min} dk önce`;
  const hr = Math.floor(min / 60);
  return `${hr} sa önce`;
}

export function WaiterCallsTab({
  venue,
  calls,
  soundEnabled,
  onToggleSound,
  onRefresh,
}: WaiterCallsTabProps) {
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [optimisticResolvedIds, setOptimisticResolvedIds] = useState<string[]>([]);
  const [sendingTest, setSendingTest] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 10_000);
    return () => clearInterval(id);
  }, []);

  // Clear optimistic markers once backend confirms resolved
  useEffect(() => {
    setOptimisticResolvedIds((prev) =>
      prev.filter((id) =>
        calls.some((c) => c.id === id && c.status === "pending")
      )
    );
  }, [calls]);

  const effectiveCalls = calls.map((c) =>
    optimisticResolvedIds.includes(c.id)
      ? { ...c, status: "resolved" as const, resolved_at: new Date().toISOString() }
      : c
  );

  const pending = effectiveCalls.filter((c) => c.status === "pending");
  const resolved = effectiveCalls
    .filter((c) => c.status === "resolved")
    .slice(0, 8);

  const handleResolve = async (callId: string) => {
    unlockAudioContext();
    setResolvingId(callId);
    setOptimisticResolvedIds((prev) =>
      prev.includes(callId) ? prev : [...prev, callId]
    );
    try {
      await resolveWaiterCall(venue.id, callId);
      await onRefresh();
    } finally {
      setResolvingId(null);
    }
  };

  const handleTestCall = async () => {
    // Unlock & ring synchronously inside user tap so iOS Safari / Android Chrome always plays audio
    unlockAudioContext();
    if (soundEnabled) playWaiterChime();

    setSendingTest(true);
    try {
      const randomTable = String(
        Math.floor(1 + Math.random() * venue.table_count)
      ).padStart(2, "0");
      const types = ["order", "bill", "water", "general"] as const;
      const pick = types[Math.floor(Math.random() * types.length)];
      await createWaiterCall({
        venueId: venue.id,
        venueSlug: venue.slug,
        tableLabel: `Masa ${randomTable}`,
        requestType: pick,
        note: pick === "bill" ? "Kredi kartı ile ödeme" : "",
      });
      await onRefresh();
    } finally {
      setSendingTest(false);
    }
  };

  const handleToggleSoundClick = () => {
    unlockAudioContext();
    if (!soundEnabled) {
      playWaiterChime();
    }
    onToggleSound();
  };

  const handleTestBellOnly = () => {
    unlockAudioContext();
    playWaiterChime();
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col justify-between gap-3 rounded-3xl border border-[#141210]/12 bg-[#FBF9F4] p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9D7035]">
            Canlı Masa Servisi
          </p>
          <h2 className="font-serif-editorial mt-1 text-2xl font-semibold">
            Aktif Garson Çağrıları ({pending.length})
          </h2>
          <p className="mt-0.5 text-xs text-[#686056]">
            Misafir QR menüden &ldquo;Garson Çağır&rdquo; butonuna bastığında
            anında buraya düşer. Telefonda zil sesini aktif etmek için bir kez
            &ldquo;Sesi Test Et&rdquo;e dokunun.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSoundClick}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
              soundEnabled
                ? "border-[#141210] bg-[#141210] text-[#F5F1E8]"
                : "border-[#141210]/20 bg-white text-[#686056]"
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#C89B54]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            {soundEnabled ? "Ses Açık" : "Ses Kapalı"}
          </button>

          <button
            type="button"
            onClick={handleTestBellOnly}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#141210]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#141210] transition hover:border-[#141210]"
          >
            <BellRing className="h-3.5 w-3.5 text-[#9D7035]" />
            Sesi Test Et
          </button>

          <button
            type="button"
            onClick={handleTestCall}
            disabled={sendingTest}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#B08448]/50 bg-[#B08448]/10 px-3.5 py-2 text-xs font-semibold text-[#7A5422] transition hover:bg-[#B08448]/20 disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {sendingTest ? "Gönderiliyor..." : "Test Çağrısı"}
          </button>
        </div>
      </div>

      {/* Pending Queue */}
      {pending.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#141210]/20 bg-[#FBF9F4] p-10 text-center">
          <BellRing className="mx-auto h-7 w-7 text-[#9D7035] opacity-70" />
          <h3 className="font-serif-editorial mt-3 text-2xl font-semibold">
            Şu an bekleyen çağrı yok
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-[#686056]">
            Müşteri telefonundan veya yukarıdaki &ldquo;Test Çağrısı&rdquo;
            butonundan yeni bir çağrı geldiğinde burada canlı olarak belirir.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {pending.map((call) => {
            const meta =
              WAITER_REQUEST_LABELS[call.request_type] ||
              WAITER_REQUEST_LABELS.general;
            return (
              <div
                key={call.id}
                className="relative overflow-hidden rounded-3xl border-2 border-[#B08448] bg-white p-5 shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#141210] font-mono text-sm font-bold text-[#F5F1E8]">
                      {call.table_label.replace(/masa\s*/i, "M")}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-[#141210]">
                          {call.table_label}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-amber-600" />
                          Bekliyor
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm font-semibold text-[#9D7035]">
                        {meta.tr}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#686056]">
                    <Clock className="h-3 w-3" />
                    {formatAgo(call.created_at, nowTs)}
                  </span>
                </div>

                {call.note && (
                  <p className="mt-3 rounded-xl bg-[#F5F1E8] px-3 py-2 text-xs text-[#141210]">
                    Not: <strong>{call.note}</strong>
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => handleResolve(call.id)}
                  disabled={resolvingId === call.id}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#141210] py-2.5 text-xs font-bold text-[#F5F1E8] transition hover:bg-emerald-800 active:scale-[0.98]"
                >
                  <Check className="h-4 w-4" />
                  {resolvingId === call.id
                    ? "Tamamlanıyor..."
                    : "İlgilenildi · Tamamla"}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Recently Resolved */}
      {resolved.length > 0 && (
        <div className="rounded-3xl border border-[#141210]/10 bg-[#FBF9F4] p-5">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#686056]">
            Son Tamamlanan Çağrılar
          </p>
          <div className="divide-y divide-[#141210]/10">
            {resolved.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between py-2.5 text-xs text-[#686056]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-semibold text-[#141210]">
                    {c.table_label}
                  </span>
                  <span>·</span>
                  <span>
                    {WAITER_REQUEST_LABELS[c.request_type]?.tr || "Genel Çağrı"}
                  </span>
                </div>
                <span className="text-[11px] text-emerald-700">
                  Tamamlandı · {formatAgo(c.resolved_at || c.created_at, nowTs)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
