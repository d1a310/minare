"use client";

import React from "react";
import { Check, Clock, Flame, Footprints, Star, X } from "lucide-react";
import type { ThemeTokens } from "@/lib/themes";
import type { MenuLang, WaiterCall } from "@/lib/types";

interface LiveCallTrackerBannerProps {
  call: WaiterCall;
  theme: ThemeTokens;
  lang: MenuLang;
  embedded?: boolean;
  onDismiss: () => void;
  onOpenReview: () => void;
}

export function LiveCallTrackerBanner({
  call,
  theme,
  lang,
  embedded = false,
  onDismiss,
  onOpenReview,
}: LiveCallTrackerBannerProps) {
  const isSwiss = theme.layout === "swiss";

  const stageMeta = (() => {
    if (call.status === "resolved") {
      return {
        step: 3,
        titleTr: "Talebiniz Tamamlandı",
        titleEn: "Request Completed",
        subTr:
          call.request_type === "bill"
            ? "Bizi tercih ettiğiniz için teşekkürler!"
            : "Afiyet olsun — başka bir arzunuz olursa buradayız.",
        subEn: "Thank you — enjoy your time with us!",
        dotColor: "#34C759",
        icon: Check,
      };
    }
    if (call.status === "preparing") {
      return {
        step: 2,
        titleTr: "Siparişiniz Hazırlanıyor",
        titleEn: "Preparing Your Order",
        subTr: `${call.table_label} · Mutfağımız özenle hazırlıyor`,
        subEn: `${call.table_label} · Our kitchen is preparing your order`,
        dotColor: "#F97316",
        icon: Flame,
      };
    }
    if (call.status === "acknowledged") {
      return {
        step: 2,
        titleTr: "Garsonunuz Masanıza Geliyor",
        titleEn: "Waiter Is On The Way",
        subTr: `${call.table_label} · Talebiniz görüldü, birazdan yanınızdayız`,
        subEn: `${call.table_label} · Request confirmed, arriving shortly`,
        dotColor: "#34C759",
        icon: Footprints,
      };
    }
    return {
      step: 1,
      titleTr: "Talebiniz Ekibimize İletildi",
      titleEn: "Request Sent To Team",
      subTr: `${call.table_label} · Onay bekleniyor...`,
      subEn: `${call.table_label} · Waiting for confirmation...`,
      dotColor: theme.accent,
      icon: Clock,
    };
  })();

  const Icon = stageMeta.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`${
        embedded ? "sticky bottom-22" : "fixed bottom-22"
      } inset-x-0 z-30 mx-auto max-w-[460px] px-4 pointer-events-none`}
    >
      <div
        className="pointer-events-auto overflow-hidden px-4 py-3 text-white shadow-[0_22px_50px_-14px_rgba(0,0,0,0.65)] transition-all duration-300"
        style={{
          borderRadius: isSwiss ? "8px" : "22px",
          backgroundColor: "rgba(16, 16, 18, 0.93)",
          backdropFilter: "blur(24px) saturate(190%)",
          WebkitBackdropFilter: "blur(24px) saturate(190%)",
          border: `1px solid ${stageMeta.dotColor}55`,
        }}
      >
        <div className="flex items-start gap-3">
          <span
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            style={{
              backgroundColor: `${stageMeta.dotColor}24`,
              color: stageMeta.dotColor,
            }}
          >
            <Icon className="h-4 w-4" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-bold tracking-tight text-white">
                {lang === "tr" ? stageMeta.titleTr : stageMeta.titleEn}
              </p>
              <button
                type="button"
                onClick={onDismiss}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
                aria-label="Bildirimi kapat"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-white/70">
              {lang === "tr" ? stageMeta.subTr : stageMeta.subEn}
            </p>

            {/* 3-Step Live Progress Rail */}
            <div className="mt-2.5 flex items-center gap-1.5">
              {[1, 2, 3].map((idx) => {
                const active = idx <= stageMeta.step;
                return (
                  <span
                    key={idx}
                    className="h-1 flex-1 rounded-full transition-all duration-300"
                    style={{
                      backgroundColor: active
                        ? stageMeta.dotColor
                        : "rgba(255,255,255,0.16)",
                    }}
                  />
                );
              })}
            </div>

            {call.status === "resolved" && call.request_type === "bill" && (
              <button
                type="button"
                onClick={() => {
                  onDismiss();
                  onOpenReview();
                }}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition active:scale-95"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentInk,
                }}
              >
                <Star className="h-3 w-3 fill-current" />
                {lang === "tr"
                  ? "Deneyiminizi Puanlayın"
                  : "Rate Your Experience"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
