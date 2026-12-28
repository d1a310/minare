"use client";

import React, { useMemo, useState } from "react";
import { Check, ClipboardPaste, Loader2, Sparkles, X } from "lucide-react";
import { bulkImportMenu, parseBulkMenuText } from "@/lib/store";
import type { Category, Venue } from "@/lib/types";
import { ModalSheet } from "../ModalSheet";

interface BulkImportMenuModalProps {
  open: boolean;
  onClose: () => void;
  venue: Venue;
  existingCategories: Category[];
  onImported: () => Promise<void>;
}

const SAMPLE_PASTE = `# Izgaralar
Adana Kebap - 440 TL | Zırh kıyması, sumaklı soğan ve taş fırın lavaş
Urfa Kebap - 440 TL
Kuzu Çöp Şiş - 520 TL | Közlenmiş biber ve domates eşliğinde
Tavuk Şiş - 360 TL

# Sıcak İçecekler
Türk Kahvesi - 95 TL | Çifte kavrulmuş lokum ile
Demleme Çay - 45 TL
Salep - 140 TL`;

export function BulkImportMenuModal({
  open,
  onClose,
  venue,
  existingCategories,
  onImported,
}: BulkImportMenuModalProps) {
  const [rawText, setRawText] = useState("");
  const [importing, setImporting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const parsed = useMemo(() => parseBulkMenuText(rawText), [rawText]);

  const handleImport = async () => {
    if (parsed.totalItems === 0 || importing) return;
    setImporting(true);
    try {
      const res = await bulkImportMenu(
        venue,
        existingCategories,
        parsed.categories
      );
      setResultMsg(
        `${res.addedCategories > 0 ? `${res.addedCategories} yeni kategori ve ` : ""}${res.addedItems} ürün menüye eklendi!`
      );
      await onImported();
      setTimeout(() => {
        setRawText("");
        setResultMsg(null);
        onClose();
      }, 1100);
    } finally {
      setImporting(false);
    }
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      ariaLabel="Akıllı Toplu Menü Yapıştırıcı"
    >
      <div className="max-h-[90dvh] overflow-y-auto rounded-t-[28px] border border-black/10 bg-[#FBF9F4] p-5 text-[#111111] sm:rounded-[28px] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9E7B47]">
              <ClipboardPaste className="h-3.5 w-3.5" />
              Saniyeler İçinde Kurulum
            </p>
            <h1 className="font-serif-editorial mt-1 text-2xl font-semibold">
              Akıllı Toplu Menü Yapıştırıcı
            </h1>
            <p className="mt-1 text-xs text-[#6E6D6A]">
              WhatsApp, PDF veya notlardaki menü listesini yapıştırın; sistem
              kategori, ürün adı, fiyat ve açıklamayı otomatik ayrıştırsın.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/12"
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#111111]">
              Menü Metni (Kategori için # veya düz başlık)
            </span>
            <button
              type="button"
              onClick={() => setRawText(SAMPLE_PASTE)}
              className="inline-flex items-center gap-1 rounded-full bg-[#9E7B47]/14 px-3 py-1 text-[11px] font-bold text-[#876430] transition hover:bg-[#9E7B47]/22"
            >
              <Sparkles className="h-3 w-3" />
              Örnek Menü Doldur
            </button>
          </div>

          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={`# Ana Yemekler\nAdana Kebap - 420 TL | Lavaş ve köz domates ile\nKuzu Şiş 540\n\n# Tatlılar\nKatmer - 320`}
            className="w-full rounded-2xl border border-black/12 bg-white p-3.5 font-mono text-xs leading-relaxed outline-none focus:border-[#111111]"
          />

          {/* Live Parsed Preview */}
          <div className="rounded-2xl border border-black/[0.08] bg-white p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E6D6A]">
                Canlı Ayrıştırma Önizlemesi
              </span>
              <span className="rounded-full bg-[#111111] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                {parsed.categories.length} kategori · {parsed.totalItems} ürün
              </span>
            </div>

            {parsed.totalItems === 0 ? (
              <p className="mt-2.5 text-[11px] text-[#6E6D6A]">
                Her satıra <code>Ürün Adı - Fiyat</code> yazmanız yeterli
                (ör. <code>Flat White - 165</code>). Açıklama için{" "}
                <code>|</code> ekleyebilirsiniz.
              </p>
            ) : (
              <div className="mt-3 max-h-44 space-y-3 overflow-y-auto pr-1">
                {parsed.categories.map((cat) => (
                  <div key={cat.name}>
                    <p className="text-[11px] font-bold text-[#9E7B47]">
                      {cat.name} ({cat.items.length})
                    </p>
                    <div className="mt-1 space-y-1">
                      {cat.items.map((it, idx) => (
                        <div
                          key={`${it.name}-${idx}`}
                          className="flex items-baseline justify-between gap-2 rounded-lg bg-[#F8F7F4] px-2.5 py-1.5"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-[#111111]">
                              {it.name}
                            </span>
                            {it.description && (
                              <span className="ml-1.5 text-[10px] text-[#6E6D6A]">
                                · {it.description}
                              </span>
                            )}
                          </div>
                          <span className="tabular-price shrink-0 font-mono text-xs font-bold text-[#111111]">
                            {it.price} {venue.currency}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {resultMsg && (
            <div className="flex items-center gap-2 rounded-2xl bg-emerald-600/12 px-4 py-3 text-xs font-bold text-emerald-800">
              <Check className="h-4 w-4" />
              {resultMsg}
            </div>
          )}

          <button
            type="button"
            disabled={parsed.totalItems === 0 || importing}
            onClick={handleImport}
            className="btn-luxury-dark flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold disabled:opacity-45"
          >
            {importing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Ekleniyor...
              </>
            ) : (
              <>
                <ClipboardPaste className="h-4 w-4 text-[#CFA566]" />
                {parsed.totalItems > 0
                  ? `${parsed.totalItems} Ürünü Menüye Ekle`
                  : "Önce Menü Metni Yapıştırın"}
              </>
            )}
          </button>
        </div>
      </div>
    </ModalSheet>
  );
}
