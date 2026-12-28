"use client";

import React, { useState } from "react";
import { BellRing, Minus, Plus, Trash2, Users, X } from "lucide-react";
import type { ThemeTokens } from "@/lib/themes";
import type { MenuItem, MenuLang, Venue } from "@/lib/types";
import { ModalSheet } from "../ModalSheet";

interface TableTrayModalProps {
  open: boolean;
  onClose: () => void;
  venue: Venue;
  items: MenuItem[];
  trayQuantities: Record<string, number>;
  theme: ThemeTokens;
  lang: MenuLang;
  onChangeQty: (itemId: string, delta: number) => void;
  onClearTray: () => void;
  onCallWaiterWithSummary: (summaryNote: string) => void;
}

export function TableTrayModal({
  open,
  onClose,
  venue,
  items,
  trayQuantities,
  theme,
  lang,
  onChangeQty,
  onClearTray,
  onCallWaiterWithSummary,
}: TableTrayModalProps) {
  const [splitCount, setSplitCount] = useState(1);

  const selectedRows = items
    .filter((i) => (trayQuantities[i.id] || 0) > 0)
    .map((item) => ({
      item,
      qty: trayQuantities[item.id] || 0,
      subtotal: item.price * (trayQuantities[item.id] || 0),
    }));

  const totalAmount = selectedRows.reduce((sum, r) => sum + r.subtotal, 0);
  const perPerson = splitCount > 1 ? Math.ceil(totalAmount / splitCount) : totalAmount;

  const formatPrice = (price: number) =>
    `${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(price)} ${venue.currency}`;

  const handleCallWaiter = () => {
    const lineSummary = selectedRows
      .map((r) => `${r.qty}× ${r.item.name_tr}`)
      .join(", ");
    const note = `Seçimlerimiz: ${lineSummary} (Tahmini: ${formatPrice(totalAmount)})`;
    onClose();
    onCallWaiterWithSummary(note);
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      ariaLabel="Seçtiklerim ve Hesap Tahmini"
    >
      <div
        className="overflow-hidden rounded-t-[30px] border p-5 shadow-2xl sm:rounded-[30px] sm:p-6"
        style={{
          backgroundColor: theme.surface,
          color: theme.ink,
          borderColor: theme.border,
        }}
      >
        <div
          className="mx-auto mb-4 h-1 w-10 rounded-full opacity-25 sm:hidden"
          style={{ backgroundColor: theme.ink }}
        />

        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: theme.accent }}
            >
              {lang === "tr" ? "Masa Not Defteri" : "Table Selection"}
            </p>
            <h1 className={`${theme.displayFontClass} mt-0.5 text-2xl font-semibold`}>
              {lang === "tr"
                ? "Seçtiklerim & Hesap Tahmini"
                : "My Picks & Split Estimate"}
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition active:scale-92"
            style={{ borderColor: theme.border }}
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {selectedRows.length === 0 ? (
          <div className="py-10 text-center text-xs" style={{ color: theme.inkMuted }}>
            {lang === "tr"
              ? "Henüz ürün seçmediniz. Beğendiğiniz tabaklardaki + tuşuna basarak burada toplayabilirsiniz."
              : "No dishes selected yet. Tap + on any dish to build your table list."}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Selected Dishes List */}
            <div className="max-h-[34dvh] space-y-2.5 overflow-y-auto pr-1">
              {selectedRows.map(({ item, qty, subtotal }) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border p-2.5"
                  style={{
                    borderColor: theme.border,
                    backgroundColor: theme.surfaceElevated,
                  }}
                >
                  <img
                    src={item.image_url || venue.hero_image}
                    alt={item.name_tr}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold">
                      {lang === "tr" ? item.name_tr : item.name_en || item.name_tr}
                    </p>
                    <p
                      className="tabular-price mt-0.5 font-mono text-xs font-semibold"
                      style={{ color: theme.accent }}
                    >
                      {formatPrice(subtotal)}
                    </p>
                  </div>
                  <div
                    className="flex items-center gap-1 rounded-full border p-1"
                    style={{
                      borderColor: theme.border,
                      backgroundColor: theme.surface,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onChangeQty(item.id, -1)}
                      className="flex h-6 w-6 items-center justify-center rounded-full transition active:scale-90"
                      aria-label="Azalt"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center font-mono text-xs font-bold">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeQty(item.id, 1)}
                      className="flex h-6 w-6 items-center justify-center rounded-full transition active:scale-90"
                      aria-label="Artır"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Split Bill Calculator */}
            <div
              className="rounded-2xl border p-3.5"
              style={{
                borderColor: theme.border,
                backgroundColor: theme.surfaceElevated,
              }}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Users className="h-3.5 w-3.5" style={{ color: theme.accent }} />
                  {lang === "tr" ? "Kişi Başı Hesap Böl" : "Split Between"}
                </span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5, 6].map((n) => {
                    const active = splitCount === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setSplitCount(n)}
                        className="flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-bold transition active:scale-90"
                        style={{
                          backgroundColor: active ? theme.ink : "transparent",
                          color: active ? theme.bg : theme.ink,
                        }}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className="mt-3 flex items-baseline justify-between border-t pt-3"
                style={{ borderColor: theme.border }}
              >
                <div>
                  <p className="text-[11px]" style={{ color: theme.inkMuted }}>
                    {lang === "tr" ? "Tahmini Toplam" : "Estimated Total"}
                  </p>
                  <p className="tabular-price font-mono text-xl font-bold">
                    {formatPrice(totalAmount)}
                  </p>
                </div>

                {splitCount > 1 && (
                  <div className="text-right">
                    <p className="text-[11px]" style={{ color: theme.inkMuted }}>
                      {splitCount} {lang === "tr" ? "Kişi · Kişi Başı" : "Guests · Each"}
                    </p>
                    <p
                      className="tabular-price font-mono text-xl font-bold"
                      style={{ color: theme.accent }}
                    >
                      {formatPrice(perPerson)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleCallWaiter}
                className="flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold shadow-lg transition hover:brightness-105 active:scale-[0.97]"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentInk,
                }}
              >
                <BellRing className="h-4 w-4" />
                {lang === "tr"
                  ? "Bu Seçimle Garson Çağır"
                  : "Call Waiter With Selection"}
              </button>
              <button
                type="button"
                onClick={onClearTray}
                className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold opacity-65 transition hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {lang === "tr" ? "Listeyi Temizle" : "Clear List"}
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalSheet>
  );
}
