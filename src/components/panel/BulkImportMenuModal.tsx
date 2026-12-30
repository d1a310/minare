"use client";

import React, { useMemo, useState } from "react";
import {
  Camera,
  Check,
  ClipboardPaste,
  KeyRound,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { bulkImportMenu, parseBulkMenuText } from "@/lib/store";
import type { Category, ParsedBulkCategory, Venue } from "@/lib/types";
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

/**
 * Downscales large phone camera photos to crisp 1600px JPEG for fast, accurate AI OCR.
 */
async function preparePhotoForScan(
  file: File
): Promise<{ base64: string; mimeType: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Fotoğraf okunamadı"));
      el.src = objectUrl;
    });

    const MAX = 1600;
    let { width, height } = img;
    if (width > MAX || height > MAX) {
      const ratio = Math.min(MAX / width, MAX / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas hatası");
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
    return { base64, mimeType: "image/jpeg" };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function BulkImportMenuModal({
  open,
  onClose,
  venue,
  existingCategories,
  onImported,
}: BulkImportMenuModalProps) {
  const [mode, setMode] = useState<"photo" | "text">("photo");
  const [rawText, setRawText] = useState("");
  const [scannedCategories, setScannedCategories] = useState<ParsedBulkCategory[]>([]);
  const [scannedPageCount, setScannedPageCount] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [needsGeminiKey, setNeedsGeminiKey] = useState(false);
  const [importing, setImporting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const parsedText = useMemo(() => parseBulkMenuText(rawText), [rawText]);

  const activeCategories =
    mode === "photo" ? scannedCategories : parsedText.categories;
  const activeTotalItems = useMemo(
    () => activeCategories.reduce((sum, c) => sum + c.items.length, 0),
    [activeCategories]
  );

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    setScanError(null);
    setNeedsGeminiKey(false);
    try {
      const { base64, mimeType } = await preparePhotoForScan(file);
      const res = await fetch("/api/scan-menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        needsKey?: boolean;
        error?: string;
        categories?: ParsedBulkCategory[];
      };

      if (!res.ok || !data.ok) {
        if (data.needsKey) setNeedsGeminiKey(true);
        setScanError(data.error || "Fotoğraf okunamadı, tekrar deneyin.");
        return;
      }

      const incoming = data.categories || [];
      setScannedCategories((prev) => {
        const merged = [...prev];
        for (const cat of incoming) {
          const existing = merged.find(
            (m) => m.name.toLowerCase() === cat.name.toLowerCase()
          );
          if (existing) {
            existing.items = [...existing.items, ...cat.items];
          } else {
            merged.push({ ...cat, items: [...cat.items] });
          }
        }
        return merged;
      });
      setScannedPageCount((n) => n + 1);
    } catch {
      setScanError("Fotoğraf işlenirken bir sorun oluştu. Net bir JPG/PNG deneyin.");
    } finally {
      setScanning(false);
      e.target.value = "";
    }
  };

  const removeScannedItem = (catIndex: number, itemIndex: number) => {
    setScannedCategories((prev) =>
      prev
        .map((cat, cIdx) =>
          cIdx === catIndex
            ? { ...cat, items: cat.items.filter((_, iIdx) => iIdx !== itemIndex) }
            : cat
        )
        .filter((cat) => cat.items.length > 0)
    );
  };

  const handleImport = async () => {
    if (activeTotalItems === 0 || importing) return;
    setImporting(true);
    try {
      const res = await bulkImportMenu(
        venue,
        existingCategories,
        activeCategories
      );
      setResultMsg(
        `${
          res.addedCategories > 0 ? `${res.addedCategories} yeni kategori ve ` : ""
        }${res.addedItems} ürün menüye eklendi!`
      );
      await onImported();
      setTimeout(() => {
        setRawText("");
        setScannedCategories([]);
        setScannedPageCount(0);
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
      ariaLabel="Hızlı Menü Kurulumu"
    >
      <div className="max-h-[90dvh] overflow-y-auto rounded-t-[28px] border border-black/10 bg-[#FBF9F4] p-5 text-[#111111] sm:rounded-[28px] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9E7B47]">
              <Sparkles className="h-3.5 w-3.5" />
              Saniyeler İçinde Dijital Menü
            </p>
            <h1 className="font-serif-editorial mt-1 text-2xl font-semibold">
              Hızlı Menü Kurulumu
            </h1>
            <p className="mt-1 text-xs text-[#6E6D6A]">
              Kâğıt menünün fotoğrafını çekin yapay zekâ otomatik okusun veya
              WhatsApp metnini yapıştırıp 50 ürünü tek tıkla aktarın.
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

        {/* Apple Segmented Mode Switch */}
        <div className="apple-segmented-track mt-4 grid grid-cols-2 gap-1 rounded-full p-1">
          <button
            type="button"
            onClick={() => setMode("photo")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-all ${
              mode === "photo"
                ? "apple-segmented-active"
                : "text-[#6E6D6A] hover:text-[#111111]"
            }`}
          >
            <Camera className="h-3.5 w-3.5 text-[#9E7B47]" />
            Fotoğraftan Tara (AI)
          </button>
          <button
            type="button"
            onClick={() => setMode("text")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-all ${
              mode === "text"
                ? "apple-segmented-active"
                : "text-[#6E6D6A] hover:text-[#111111]"
            }`}
          >
            <ClipboardPaste className="h-3.5 w-3.5 text-[#9E7B47]" />
            Metinden Yapıştır
          </button>
        </div>

        <div className="mt-4 space-y-3.5 text-xs">
          {mode === "photo" ? (
            <>
              {/* AI Camera Dropzone */}
              <label className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#9E7B47]/40 bg-white px-4 py-6 text-center transition hover:border-[#9E7B47] hover:bg-[#FFFDF9]">
                {scanning ? (
                  <>
                    <Loader2 className="h-7 w-7 animate-spin text-[#9E7B47]" />
                    <p className="mt-2.5 text-sm font-bold text-[#111111]">
                      Yapay Zekâ Menüyü Okuyor...
                    </p>
                    <p className="mt-1 text-[11px] text-[#6E6D6A]">
                      Kategoriler, yemek adları, İngilizce çeviri ve fiyatlar
                      ayrıştırılıyor (5–8 sn)
                    </p>
                  </>
                ) : (
                  <>
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#9E7B47]/14 text-[#9E7B47] transition group-hover:scale-105">
                      {scannedPageCount > 0 ? (
                        <Plus className="h-5 w-5" />
                      ) : (
                        <Camera className="h-5 w-5" />
                      )}
                    </span>
                    <p className="mt-2.5 text-sm font-bold text-[#111111]">
                      {scannedPageCount > 0
                        ? `Sayfa ${scannedPageCount + 1} Fotoğrafı Çek / Ekle`
                        : "Kâğıt Menü Fotoğrafı Çek veya Yükle"}
                    </p>
                    <p className="mt-1 max-w-xs text-[11px] text-[#6E6D6A]">
                      Her sayfa taranınca alttaki listeye eklenir. Fotoğrafsız
                      ürünler menüde şık editoryal satır olarak görünür.
                    </p>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={scanning}
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>

              {scanError && (
                <div className="space-y-2 rounded-2xl border border-amber-300/70 bg-amber-50 p-3.5 text-xs text-amber-950">
                  <p className="font-semibold">{scanError}</p>
                  {needsGeminiKey && (
                    <div className="space-y-1 text-[11px] leading-relaxed text-amber-900">
                      <p className="inline-flex items-center gap-1 font-bold">
                        <KeyRound className="h-3 w-3" />
                        Ücretsiz 30 Saniyelik Aktivasyon:
                      </p>
                      <p>
                        1. <strong>aistudio.google.com/apikey</strong> adresinden
                        ücretsiz API anahtarı oluşturun.
                      </p>
                      <p>
                        2. Vercel → Settings → Environment Variables içine{" "}
                        <code className="rounded bg-white px-1 py-0.5 font-mono">
                          GEMINI_API_KEY
                        </code>{" "}
                        olarak ekleyip Redeploy yapın.
                      </p>
                      <button
                        type="button"
                        onClick={() => setMode("text")}
                        className="mt-1 inline-flex items-center gap-1 font-bold text-[#111111] underline"
                      >
                        Şimdilik Metinden Yapıştır ile devam et →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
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
            </>
          )}

          {/* Live Parsed Preview (Shared for AI Photo Scan & Text Paste) */}
          <div className="rounded-2xl border border-black/[0.08] bg-white p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E6D6A]">
                {mode === "photo"
                  ? `Taranan Menü Önizlemesi${scannedPageCount > 0 ? ` (${scannedPageCount} sayfa)` : ""}`
                  : "Canlı Ayrıştırma Önizlemesi"}
              </span>
              <span className="rounded-full bg-[#111111] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                {activeCategories.length} kategori · {activeTotalItems} ürün
              </span>
            </div>

            {activeTotalItems === 0 ? (
              <p className="mt-2.5 text-[11px] text-[#6E6D6A]">
                {mode === "photo"
                  ? "Yukarıdan menü fotoğrafı yüklediğinizde tüm yemekler, İngilizce adları ve fiyatları otomatik listelenir."
                  : "Her satıra Ürün Adı - Fiyat yazmanız yeterli (ör. Flat White - 165). Açıklama için | ekleyebilirsiniz."}
              </p>
            ) : (
              <div className="mt-3 max-h-52 space-y-3 overflow-y-auto pr-1">
                {activeCategories.map((cat, cIdx) => (
                  <div key={`${cat.name}-${cIdx}`}>
                    <p className="text-[11px] font-bold text-[#9E7B47]">
                      {cat.name} ({cat.items.length})
                    </p>
                    <div className="mt-1 space-y-1">
                      {cat.items.map((it, iIdx) => (
                        <div
                          key={`${it.name}-${iIdx}`}
                          className="flex items-center justify-between gap-2 rounded-lg bg-[#F8F7F4] px-2.5 py-1.5"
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
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="tabular-price font-mono text-xs font-bold text-[#111111]">
                              {it.price} {venue.currency}
                            </span>
                            {mode === "photo" && (
                              <button
                                type="button"
                                onClick={() => removeScannedItem(cIdx, iIdx)}
                                className="rounded p-0.5 text-rose-600 hover:bg-rose-50"
                                aria-label="Satırı çıkar"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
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
            disabled={activeTotalItems === 0 || importing}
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
                <Sparkles className="h-4 w-4 text-[#CFA566]" />
                {activeTotalItems > 0
                  ? `${activeTotalItems} Ürünü Menüye Ekle`
                  : mode === "photo"
                    ? "Önce Menü Fotoğrafı Yükleyin"
                    : "Önce Menü Metni Yapıştırın"}
              </>
            )}
          </button>
        </div>
      </div>
    </ModalSheet>
  );
}
