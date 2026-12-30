"use client";

import React, { useEffect, useState } from "react";
import {
  BellRing,
  Check,
  Clock,
  Flame,
  Footprints,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { createWaiterCall, updateWaiterCallStatus } from "@/lib/store";
import { WAITER_REQUEST_LABELS } from "@/lib/themes";
import { playWaiterChime, unlockAudioContext } from "@/lib/audio";
import type { Venue, WaiterCall, WaiterCallStatus } from "@/lib/types";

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
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [optimisticStatuses, setOptimisticStatuses] = useState<
    Record<string, WaiterCallStatus>
  >({});
  const [sendingTest, setSendingTest] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 10_000);
    return () => clearInterval(id);
  }, []);

  // Clear optimistic markers once backend confirms matching status
  useEffect(() => {
    setOptimisticStatuses((prev) => {
      const next: Record<string, WaiterCallStatus> = {};
      for (const [id, status] of Object.entries(prev)) {
        const live = calls.find((c) => c.id === id);
        if (live && live.status !== status) {
          next[id] = status;
        }
      }
      return next;
    });
  }, [calls]);

  const effectiveCalls = calls.map((c) => {
    const opt = optimisticStatuses[c.id];
    if (!opt) return c;
    return {
      ...c,
      status: opt,
      resolved_at: opt === "resolved" ? new Date().toISOString() : c.resolved_at,
    };
  });

  const activeCalls = effectiveCalls.filter((c) => c.status !== "resolved");
  const resolved = effectiveCalls
    .filter((c) => c.status === "resolved")
    .slice(0, 8);

  const handleStatusChange = async (
    callId: string,
    nextStatus: WaiterCallStatus
  ) => {
    unlockAudioContext();
    setUpdatingId(callId);
    setOptimisticStatuses((prev) => ({ ...prev, [callId]: nextStatus }));
    try {
      await updateWaiterCallStatus(venue.id, callId, nextStatus);
      await onRefresh();
    } finally {
      setUpdatingId(null);
    }
  };

  const handleTestCall = async () => {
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
        note:
          pick === "order"
            ? "Seçimlerimiz: 1× İmza Tabak, 1× İçecek"
            : pick === "bill"
              ? "Kredi kartı ile ödeme"
              : "",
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
    playWaiterChime(true);
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="card-luxury flex flex-col justify-between gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9D7035]">
            Canlı Masa Servisi · Anlık Misafir Bildirimi
          </p>
          <h2 className="font-serif-editorial mt-1 text-2xl font-semibold sm:text-3xl">
            Aktif Garson Çağrıları ({activeCalls.length})
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#686056]">
            Yeni bir çağrı geldiğinde garson{" "}
            <strong>&ldquo;Geliyorum&rdquo;</strong>,{" "}
            <strong>&ldquo;Hazırlanıyor&rdquo;</strong> veya{" "}
            <strong>&ldquo;Tamamlandı&rdquo;</strong> tuşuna basana kadar alarm
            tekrarlı çalar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSoundClick}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold ${
              soundEnabled
                ? "btn-luxury-dark"
                : "btn-luxury-soft text-[#686056]"
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#D7AD6A]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            {soundEnabled ? "Ses Açık" : "Ses Kapalı"}
          </button>

          <button
            type="button"
            onClick={handleTestBellOnly}
            className="btn-luxury-soft inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold"
          >
            <BellRing className="h-3.5 w-3.5 text-[#9D7035]" />
            Alarmı Test Et
          </button>

          <button
            type="button"
            onClick={handleTestCall}
            disabled={sendingTest}
            className="btn-luxury-brass inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {sendingTest ? "Gönderiliyor..." : "Test Çağrısı"}
          </button>
        </div>
      </div>

      {/* Active Queue (pending + acknowledged + preparing) */}
      {activeCalls.length === 0 ? (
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
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {activeCalls.map((call) => {
            const meta =
              WAITER_REQUEST_LABELS[call.request_type] ||
              WAITER_REQUEST_LABELS.general;
            const isOrderLike =
              call.request_type === "order" ||
              call.note.toLowerCase().includes("seçim");
            const isUpdating = updatingId === call.id;

            return (
              <div
                key={call.id}
                className={`card-luxury relative overflow-hidden rounded-[26px] p-5 ${
                  call.status === "pending"
                    ? "ring-1 ring-[#9E7B47]/55"
                    : call.status === "preparing"
                      ? "ring-1 ring-orange-500/45"
                      : "ring-1 ring-emerald-500/45"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#141210] font-mono text-sm font-bold text-[#F5F1E8]">
                      {call.table_label.replace(/masa\s*/i, "M")}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#141210]">
                          {call.table_label}
                        </h3>
                        {call.status === "pending" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-amber-600" />
                            Bekliyor
                          </span>
                        )}
                        {call.status === "acknowledged" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/14 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                            <Footprints className="h-2.5 w-2.5" />
                            Garson Yolda
                          </span>
                        )}
                        {call.status === "preparing" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/16 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-800">
                            <Flame className="h-2.5 w-2.5" />
                            Hazırlanıyor
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm font-semibold text-[#9D7035]">
                        {meta.tr}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-[#686056]">
                    <Clock className="h-3 w-3" />
                    {formatAgo(call.created_at, nowTs)}
                  </span>
                </div>

                {call.note && (
                  <p className="mt-3 rounded-xl bg-[#F5F1E8] px-3 py-2 text-xs leading-relaxed text-[#141210]">
                    Not: <strong>{call.note}</strong>
                  </p>
                )}

                {/* Live Guest-Notifying Stage Actions (crisp single-line buttons on every screen) */}
                <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                  {call.status !== "acknowledged" && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleStatusChange(call.id, "acknowledged")}
                      className="btn-luxury-brass inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2.5 text-xs font-bold disabled:opacity-50"
                    >
                      <Footprints className="h-3.5 w-3.5 shrink-0" />
                      {call.status === "preparing"
                        ? "Masaya Geliyor"
                        : "Geliyorum"}
                    </button>
                  )}

                  {isOrderLike && call.status !== "preparing" && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleStatusChange(call.id, "preparing")}
                      className="btn-luxury-soft inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2.5 text-xs font-bold text-orange-800 disabled:opacity-50"
                    >
                      <Flame className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                      Hazırlanıyor
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => handleStatusChange(call.id, "resolved")}
                    className={`btn-luxury-dark inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2.5 text-xs font-bold disabled:opacity-50 ${
                      call.status === "pending" && isOrderLike ? "col-span-2 sm:col-span-1" : ""
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#D7AD6A]" />
                    {isUpdating ? "..." : "Tamamlandı"}
                  </button>
                </div>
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
