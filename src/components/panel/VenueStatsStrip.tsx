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

  return (
    <div className="no-print mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className="rounded-2xl border border-[#141210]/10 bg-[#FBF9F4] px-4 py-3.5">
        <div className="flex items-center justify-between text-[11px] font-medium text-[#686056]">
          <span>QR Menü Ziyareti</span>
          <Eye className="h-3.5 w-3.5 text-[#9D7035]" />
        </div>
        <p className="tabular-price mt-1 font-serif-editorial text-2xl font-semibold text-[#141210]">
          {new Intl.NumberFormat("tr-TR").format(views)}
        </p>
      </div>

      <div className="rounded-2xl border border-[#141210]/10 bg-[#FBF9F4] px-4 py-3.5">
        <div className="flex items-center justify-between text-[11px] font-medium text-[#686056]">
          <span>Aktif Ürünler</span>
          <UtensilsCrossed className="h-3.5 w-3.5 text-[#9D7035]" />
        </div>
        <p className="tabular-price mt-1 font-serif-editorial text-2xl font-semibold text-[#141210]">
          {availableItems}
          <span className="ml-1.5 font-sans text-xs font-normal text-[#686056]">
            / {totalItems}
            {soldOutItems > 0 ? ` (${soldOutItems} tükendi)` : ""}
          </span>
        </p>
      </div>

      <div className="rounded-2xl border border-[#141210]/10 bg-[#FBF9F4] px-4 py-3.5">
        <div className="flex items-center justify-between text-[11px] font-medium text-[#686056]">
          <span>Bekleyen Çağrı</span>
          <BellRing
            className={`h-3.5 w-3.5 ${
              pendingCalls > 0 ? "text-amber-600" : "text-[#9D7035]"
            }`}
          />
        </div>
        <p className="tabular-price mt-1 font-serif-editorial text-2xl font-semibold text-[#141210]">
          {pendingCalls}
        </p>
      </div>

      <div className="rounded-2xl border border-[#141210]/10 bg-[#FBF9F4] px-4 py-3.5">
        <div className="flex items-center justify-between text-[11px] font-medium text-[#686056]">
          <span>Tanımlı Masa</span>
          <LayoutGrid className="h-3.5 w-3.5 text-[#9D7035]" />
        </div>
        <p className="tabular-price mt-1 font-serif-editorial text-2xl font-semibold text-[#141210]">
          {bundle.venue.table_count}
        </p>
      </div>
    </div>
  );
}
