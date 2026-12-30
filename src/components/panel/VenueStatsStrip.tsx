"use client";

import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BellRing,
  Eye,
  LayoutGrid,
  UtensilsCrossed,
} from "lucide-react";
import type { VenueBundle } from "@/lib/types";

interface VenueStatsStripProps {
  bundle: VenueBundle;
  onOpenAnalytics?: () => void;
  onBackFromAnalytics?: () => void;
  analyticsActive?: boolean;
}

export function VenueStatsStrip({
  bundle,
  onOpenAnalytics,
  onBackFromAnalytics,
  analyticsActive = false,
}: VenueStatsStripProps) {
  const totalItems = bundle.items.length;
  const availableItems = bundle.items.filter((i) => i.is_available).length;
  const soldOutItems = totalItems - availableItems;
  const pendingCalls = bundle.waiterCalls.filter(
    (c) => c.status !== "resolved"
  ).length;
  const views = bundle.venue.view_count ?? 0;

  const stats = [
    {
      label: "QR Görüntülenme",
      value: new Intl.NumberFormat("tr-TR").format(views),
      sub: "toplam okutma",
      icon: Eye,
      highlight: false,
    },
    {
      label: "Aktif Ürün",
      value: String(availableItems),
      sub:
        soldOutItems > 0
          ? `/ ${totalItems} · ${soldOutItems} tükendi`
          : `/ ${totalItems} stokta`,
      icon: UtensilsCrossed,
      highlight: false,
    },
    {
      label: "Bekleyen Çağrı",
      value: String(pendingCalls),
      sub: pendingCalls > 0 ? "ilgi bekliyor" : "tümü yanıtlandı",
      icon: BellRing,
      highlight: pendingCalls > 0,
    },
    {
      label: "Masa Sayısı",
      value: String(bundle.venue.table_count),
      sub: "aktif QR",
      icon: LayoutGrid,
      highlight: false,
    },
  ];

  return (
    <div className="no-print mb-5 space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className={`card-luxury relative overflow-hidden rounded-[22px] p-4 ${
                s.highlight ? "ring-1 ring-[#9E7B47]/55" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium tracking-tight text-[#6E6D6A]">
                  {s.label}
                </span>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full ${
                    s.highlight
                      ? "bg-[#9E7B47]/14 text-[#9E7B47]"
                      : "bg-[#111111]/[0.045] text-[#6E6D6A]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2.5 flex items-baseline gap-1.5">
                <p className="tabular-price text-[28px] font-semibold leading-none tracking-[-0.03em] text-[#111111]">
                  {s.value}
                </p>
                <span className="truncate text-[11px] text-[#858480]">
                  {s.sub}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile 1-Tap Patron Raporu Strip (keeps 5-icon floating dock uncluttered) */}
      {onOpenAnalytics && (
        <button
          type="button"
          onClick={
            analyticsActive && onBackFromAnalytics
              ? onBackFromAnalytics
              : onOpenAnalytics
          }
          className={`flex w-full items-center justify-between gap-3 rounded-[20px] px-4 py-3 text-left transition-all active:scale-[0.98] sm:hidden ${
            analyticsActive ? "btn-luxury-dark" : "card-luxury"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                analyticsActive
                  ? "bg-white/12 text-[#CFA566]"
                  : "bg-[#9E7B47]/14 text-[#9E7B47]"
              }`}
            >
              {analyticsActive ? (
                <ArrowLeft className="h-4 w-4" />
              ) : (
                <BarChart3 className="h-4 w-4" />
              )}
            </span>
            <span className="leading-tight">
              <span
                className={`block text-xs font-bold ${
                  analyticsActive ? "text-white" : "text-[#111111]"
                }`}
              >
                {analyticsActive
                  ? "Canlı Çağrılara Dön"
                  : "Haftalık Patron Raporu"}
              </span>
              <span
                className={`block text-[11px] ${
                  analyticsActive ? "text-white/65" : "text-[#6E6D6A]"
                }`}
              >
                {analyticsActive
                  ? "Aktif garson çağrı ekranına geç"
                  : "En çok incelenen yemekler & garson hızı"}
              </span>
            </span>
          </span>
          {!analyticsActive && (
            <ArrowRight className="h-4 w-4 shrink-0 text-[#9E7B47]" />
          )}
        </button>
      )}
    </div>
  );
}
