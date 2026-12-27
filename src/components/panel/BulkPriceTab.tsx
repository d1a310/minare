"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight, Check, Percent, RotateCcw } from "lucide-react";
import {
  applyBulkPriceAdjustment,
  restorePrices,
  roundPrice,
} from "@/lib/store";
import type { Category, MenuItem, Venue } from "@/lib/types";

interface BulkPriceTabProps {
  venue: Venue;
  categories: Category[];
  items: MenuItem[];
  onRefresh: () => Promise<void>;
}

const PRESETS = [-15, -10, 5, 10, 15, 20, 25];

export function BulkPriceTab({
  venue,
  categories,
  items,
  onRefresh,
}: BulkPriceTabProps) {
  const [categoryId, setCategoryId] = useState<string>("all");
  const [percent, setPercent] = useState<number>(10);
  const [roundStep, setRoundStep] = useState<1 | 5 | 10>(5);
  const [applying, setApplying] = useState(false);
  const [lastBackup, setLastBackup] = useState<Record<string, number> | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const previewRows = useMemo(() => {
    return items
      .filter((it) => categoryId === "all" || it.category_id === categoryId)
      .map((it) => {
        const nextPrice = roundPrice(it.price * (1 + percent / 100), roundStep);
        return {
          item: it,
          oldPrice: it.price,
          newPrice: nextPrice,
          diff: nextPrice - it.price,
        };
      });
  }, [items, categoryId, percent, roundStep]);

  const handleApply = async () => {
    if (previewRows.length === 0 || applying) return;
    setApplying(true);
    try {
      const result = await applyBulkPriceAdjustment(venue.id, items, {
        categoryId,
        percent,
        roundStep,
      });
      setLastBackup(result.previousPrices);
      setBanner(
        `${result.updatedCount} ürünün fiyatı başarıyla güncellendi ve canlı QR menüye yansıdı.`
      );
      await onRefresh();
    } finally {
      setApplying(false);
    }
  };

  const handleUndo = async () => {
    if (!lastBackup) return;
    setApplying(true);
    try {
      await restorePrices(venue.id, lastBackup);
      setLastBackup(null);
      setBanner("Son toplu fiyat güncellemesi geri alındı.");
      await onRefresh();
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[#141210]/12 bg-[#FBF9F4] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9D7035]">
              3 Saniyede Menü Güncelleme
            </p>
            <h2 className="font-serif-editorial mt-1 text-2xl font-semibold sm:text-3xl">
              Toplu Zam &amp; İndirim Sihirbazı
            </h2>
            <p className="mt-1 text-xs text-[#686056]">
              Kategori veya tüm menü için oran seçin, küsuratları otomatik 5 veya
              10 TL&apos;ye yuvarlayın.
            </p>
          </div>

          {lastBackup && (
            <button
              type="button"
              onClick={handleUndo}
              disabled={applying}
              className="inline-flex items-center gap-1.5 self-start rounded-full border border-[#141210]/25 bg-white px-4 py-2 text-xs font-semibold text-[#141210] transition hover:border-[#141210]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Son İşlemi Geri Al
            </button>
          )}
        </div>

        {banner && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-600/12 px-4 py-3 text-xs font-semibold text-emerald-900">
            <Check className="h-4 w-4 shrink-0" />
            {banner}
          </div>
        )}

        {/* Controls Grid */}
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* 1. Scope */}
          <div className="rounded-2xl border border-[#141210]/10 bg-white p-4">
            <label className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#686056]">
              1. Kapsam
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-2.5 w-full rounded-xl border border-[#141210]/15 bg-[#FBF9F4] px-3 py-2.5 text-sm font-semibold outline-none"
            >
              <option value="all">Tüm Menü ({items.length} ürün)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name_tr}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Percentage */}
          <div className="rounded-2xl border border-[#141210]/10 bg-white p-4">
            <label className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#686056]">
              2. Oran (%)
            </label>
            <div className="mt-2.5 flex items-center gap-2">
              <input
                type="number"
                min={-70}
                max={200}
                value={percent}
                onChange={(e) => setPercent(Number(e.target.value))}
                className="w-24 rounded-xl border border-[#141210]/20 bg-[#FBF9F4] px-3 py-2 font-mono text-base font-bold outline-none"
              />
              <span className="text-xs font-semibold text-[#686056]">
                {percent >= 0 ? "Zam" : "İndirim"}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPercent(p)}
                  className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                    percent === p
                      ? "bg-[#141210] text-[#F5F1E8]"
                      : "bg-[#F5F1E8] text-[#141210] hover:bg-[#E7E0D2]"
                  }`}
                >
                  {p > 0 ? `+${p}%` : `${p}%`}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Rounding */}
          <div className="rounded-2xl border border-[#141210]/10 bg-white p-4">
            <label className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#686056]">
              3. Akıllı Yuvarlama
            </label>
            <div className="mt-2.5 space-y-2">
              {([1, 5, 10] as const).map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => setRoundStep(step)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    roundStep === step
                      ? "border-[#141210] bg-[#141210] text-[#F5F1E8]"
                      : "border-[#141210]/12 bg-[#FBF9F4] text-[#141210]"
                  }`}
                >
                  <span>
                    {step === 1
                      ? "Tam TL (ör. 487 ₺)"
                      : `${step} TL katına yuvarla (ör. ${step === 5 ? "485 ₺" : "490 ₺"})`}
                  </span>
                  {roundStep === step && <Check className="h-3.5 w-3.5 text-[#C89B54]" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Preview Diff Table */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-[#141210]/12 bg-white">
          <div className="flex items-center justify-between border-b border-[#141210]/10 bg-[#F5F1E8]/60 px-4 py-3">
            <span className="text-xs font-bold">
              Canlı Önizleme ({previewRows.length} ürün etkilenecek)
            </span>
            <span className="font-mono text-[11px] text-[#686056]">
              ESKİ → YENİ
            </span>
          </div>
          <div className="max-h-72 divide-y divide-[#141210]/8 overflow-y-auto">
            {previewRows.map(({ item, oldPrice, newPrice, diff }) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
              >
                <span className="truncate font-medium text-[#141210]">
                  {item.name_tr}
                </span>
                <div className="tabular-price flex shrink-0 items-center gap-2 font-mono">
                  <span className="text-[#686056] line-through">
                    {oldPrice} {venue.currency}
                  </span>
                  <ArrowRight className="h-3 w-3 text-[#9D7035]" />
                  <span className="font-bold text-[#141210]">
                    {newPrice} {venue.currency}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      diff >= 0
                        ? "bg-amber-500/15 text-amber-900"
                        : "bg-emerald-500/15 text-emerald-900"
                    }`}
                  >
                    {diff >= 0 ? `+${diff}` : diff}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleApply}
          disabled={applying || previewRows.length === 0}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#141210] py-3.5 text-sm font-bold text-[#F5F1E8] transition hover:bg-[#2B2622] active:scale-[0.99] disabled:opacity-50"
        >
          <Percent className="h-4 w-4 text-[#C89B54]" />
          {applying
            ? "Fiyatlar Güncelleniyor..."
            : `${previewRows.length} Ürüne ${percent >= 0 ? `+${percent}%` : `${percent}%`} Uygula`}
        </button>
      </div>
    </div>
  );
}
