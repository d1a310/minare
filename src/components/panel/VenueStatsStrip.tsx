"use client";

import React from "react";
import { BellRing, Eye, LayoutGrid, UtensilsCrossed } from "lucide-react";
import type { VenueBundle } from "@/lib/types";

interface VenueStatsStripProps {
  bundle: VenueBundle;
}

export function VenueStatsStrip({ bundle }: VenueStatsStripProps) {
  const totalItems = bundle.items.length;
  const availableItems = bundle.items.filter((i) => i.is_available).length;
  const soldOutItems = totalItems - availableItems;
  const pendingCalls = bundle.waiterCalls.filter(
    (c) => c.status === "pending"
  ).length;
  const views = bundle.venue.view_count ?? 0;

  const stats = [
    {
      label: "QR Menü Ziyareti",
      value: new Intl.NumberFormat("tr-TR").format(views),
      sub: "toplam okutma",
      icon: Eye,
      highlight: false,
    },
    {
      label: "Aktif Ürünler",
      value: String(availableItems),
      sub:
        soldOutItems > 0
          ? `/ ${totalItems} · ${soldOutItems} tükendi`
          : `/ ${totalItems} tamamı stokta`,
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
      label: "Tanımlı Masa",
      value: String(bundle.venue.table_count),
      sub: "aktif QR noktası",
      icon: LayoutGrid,
      highlight: false,
    },
  ];

  return (
    <div className="no-print mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((s) => {
        const Icon = s.icon;
        return (
          <div
            key={s.label}
            className={`card-luxury relative overflow-hidden rounded-[22px] p-4 ${
              s.highlight
                ? "ring-1 ring-[#B08448]/60"
                : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wide text-[#686056]">
                {s.label}
              </span>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                  s.highlight
                    ? "border-[#B08448]/40 bg-[#B08448]/15 text-[#9D7035]"
                    : "border-[#141210]/10 bg-white/80 text-[#9D7035]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <p className="tabular-price font-serif-editorial text-3xl font-semibold leading-none text-[#141210]">
                {s.value}
              </p>
              <span className="truncate text-[11px] text-[#7A7065]">
                {s.sub}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
