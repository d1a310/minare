"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, Globe, Layers, Palette, Printer } from "lucide-react";
import { QrCodeCanvas } from "../QrCodeCanvas";
import { getVenueBaseUrl } from "@/lib/store";
import { CURATED_ACCENT_SWATCHES } from "@/lib/themes";
import type { Venue } from "@/lib/types";

interface QrStudioTabProps {
  venue: Venue;
}

type CardFinish =
  | "obsidian"
  | "travertine"
  | "ivory"
  | "emerald"
  | "aegean"
  | "burgundy";

const FINISHES: Record<
  CardFinish,
  {
    label: string;
    subtitle: string;
    bg: string;
    ink: string;
    muted: string;
    accent: string;
    qrBg: string;
    qrFg: string;
    border: string;
  }
> = {
  obsidian: {
    label: "Koyu Mermer",
    subtitle: "Pirinç çerçeve",
    bg: "#0F0F11",
    ink: "#F5F3EF",
    muted: "#9E9B94",
    accent: "#CFA566",
    qrBg: "#FFFFFF",
    qrFg: "#0F0F11",
    border: "rgba(207, 165, 102, 0.4)",
  },
  travertine: {
    label: "Sıcak Traverten",
    subtitle: "Keten & bronz",
    bg: "#F5F1E8",
    ink: "#141210",
    muted: "#6E685F",
    accent: "#9E7B47",
    qrBg: "#FFFFFF",
    qrFg: "#141210",
    border: "rgba(20, 18, 16, 0.16)",
  },
  ivory: {
    label: "Apple Saf Beyaz",
    subtitle: "Minimalist galeri",
    bg: "#FFFFFF",
    ink: "#111111",
    muted: "#6E6D6A",
    accent: "#111111",
    qrBg: "#FFFFFF",
    qrFg: "#111111",
    border: "rgba(17, 17, 17, 0.14)",
  },
  emerald: {
    label: "Zümrüt Gece",
    subtitle: "Bahçe & fine bar",
    bg: "#0D1B16",
    ink: "#F3F1EA",
    muted: "#95ADA3",
    accent: "#D4B475",
    qrBg: "#FFFFFF",
    qrFg: "#0D1B16",
    border: "rgba(212, 180, 117, 0.42)",
  },
  aegean: {
    label: "Ege Lacivert",
    subtitle: "Sahil & balık",
    bg: "#0F2544",
    ink: "#F4F7FB",
    muted: "#A4B8D4",
    accent: "#7BB2F2",
    qrBg: "#FFFFFF",
    qrFg: "#0F2544",
    border: "rgba(123, 178, 242, 0.4)",
  },
  burgundy: {
    label: "Bordo Kadife",
    subtitle: "Şarap & steak",
    bg: "#261015",
    ink: "#FAF4F2",
    muted: "#C4A7AE",
    accent: "#E0B97C",
    qrBg: "#FFFFFF",
    qrFg: "#261015",
    border: "rgba(224, 185, 124, 0.42)",
  },
};

function defaultFinishForTheme(theme: Venue["theme"]): CardFinish {
  if (theme === "atelier") return "obsidian";
  if (theme === "roastery") return "travertine";
  if (theme === "aegean") return "aegean";
  if (theme === "botanical") return "emerald";
  if (theme === "patisserie") return "burgundy";
  return "ivory";
}

export function QrStudioTab({ venue }: QrStudioTabProps) {
  const [origin, setOrigin] = useState("https://minare-blond.vercel.app");
  const [selectedTable, setSelectedTable] = useState<string>("01");
  const [finish, setFinish] = useState<CardFinish>(
    defaultFinishForTheme(venue.theme)
  );
  const [customAccent, setCustomAccent] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [printMode, setPrintMode] = useState<"single" | "batch">("single");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const baseUrl = getVenueBaseUrl(venue, origin);
  const menuUrl =
    selectedTable === "all"
      ? `${baseUrl}/${venue.slug}`
      : `${baseUrl}/${venue.slug}?masa=${selectedTable}`;

  const tableDisplay =
    selectedTable === "all" ? "DİJİTAL MENÜ" : `MASA ${selectedTable}`;

  const baseStyle = FINISHES[finish];
  const style = {
    ...baseStyle,
    accent: customAccent || baseStyle.accent,
  };

  const tableNumbers = Array.from(
    { length: Math.min(venue.table_count, 24) },
    (_, idx) => String(idx + 1).padStart(2, "0")
  );

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(menuUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
    }
  };

  const triggerPrint = (mode: "single" | "batch") => {
    setPrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const W = 1200;
      const H = 1680;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = style.bg;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = style.accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(56, 56, W - 112, H - 112);

      ctx.strokeStyle = style.border;
      ctx.lineWidth = 2;
      ctx.strokeRect(76, 76, W - 152, H - 152);

      ctx.fillStyle = style.accent;
      ctx.font = "600 28px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(tableDisplay, W / 2, 175);

      ctx.fillStyle = style.ink;
      ctx.font = "600 72px Georgia, serif";
      ctx.fillText(venue.name.slice(0, 28), W / 2, 275);

      ctx.fillStyle = style.muted;
      ctx.font = "400 30px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(venue.subtitle.slice(0, 48), W / 2, 335);

      const qrSize = 680;
      const qrBox = qrSize + 80;
      const qrX = (W - qrBox) / 2;
      const qrY = 430;

      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(qrX, qrY, qrBox, qrBox, 44);
      ctx.fill();

      const qrDataUrl = await QRCode.toDataURL(menuUrl, {
        width: qrSize,
        margin: 1,
        errorCorrectionLevel: "H",
        color: {
          dark: style.qrFg,
          light: "#FFFFFF",
        },
      });

      const qrImg = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error("QR load failed"));
        qrImg.src = qrDataUrl;
      });
      ctx.drawImage(qrImg, qrX + 40, qrY + 40, qrSize, qrSize);

      ctx.fillStyle = style.ink;
      ctx.font = "600 36px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("Menü ve Garson Çağrısı İçin Okutun", W / 2, 1320);

      ctx.fillStyle = style.muted;
      ctx.font = "400 26px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("Telefon kameranızı QR koda tutmanız yeterli", W / 2, 1375);

      if (venue.wifi_name) {
        ctx.fillStyle = style.accent;
        ctx.font = "500 26px monospace";
        ctx.fillText(
          `Wi-Fi: ${venue.wifi_name}   ·   Şifre: ${venue.wifi_password}`,
          W / 2,
          1470
        );
      }

      ctx.fillStyle = style.muted;
      ctx.font = "600 24px Georgia, serif";
      ctx.fillText("M İ N A R E", W / 2, 1575);

      const link = document.createElement("a");
      link.download = `minare-qr-${venue.slug}-${selectedTable}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="card-luxury no-print space-y-5 rounded-[26px] p-5 sm:p-6 lg:col-span-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7B47]">
              Baskıya Hazır Masa Standı
            </p>
            <h2 className="font-serif-editorial mt-1 text-2xl font-semibold sm:text-3xl">
              Premium QR Stüdyosu
            </h2>
            <p className="mt-1 text-xs text-[#6E6D6A]">
              6 özel kart dokusu ve çerçeve rengiyle pleksi veya ahşap masa
              standına baskılık HD kartlar üretin.
            </p>
          </div>

          {/* Table Picker */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#111111]">
              Masa Seçimi
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedTable("all")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                  selectedTable === "all"
                    ? "btn-luxury-dark"
                    : "btn-luxury-soft"
                }`}
              >
                Genel Menü
              </button>
              {tableNumbers.map((num) => {
                const active = selectedTable === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setSelectedTable(num)}
                    className={`rounded-full px-3 py-1.5 font-mono text-xs font-semibold transition-all active:scale-95 ${
                      active ? "btn-luxury-dark" : "btn-luxury-soft"
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6 Luxury Finish Picker */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#111111]">
              Kart Dokusu &amp; Yüzey (6 Seçenek)
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(Object.keys(FINISHES) as CardFinish[]).map((key) => {
                const f = FINISHES[key];
                const active = finish === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setFinish(key);
                      setCustomAccent("");
                    }}
                    className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-all active:scale-96 ${
                      active
                        ? "border-[#111111] bg-white shadow-sm ring-1 ring-[#111111]/15"
                        : "border-black/[0.08] bg-[#F8F7F4] hover:bg-white"
                    }`}
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-black/15 shadow-inner"
                      style={{ backgroundColor: f.bg }}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: f.accent }}
                      />
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate text-[11px] font-bold text-[#111111]">
                        {f.label}
                      </span>
                      <span className="block truncate text-[10px] text-[#6E6D6A]">
                        {f.subtitle}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Frame Swatches */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111111]">
                <Palette className="h-3.5 w-3.5 text-[#9E7B47]" />
                Çerçeve &amp; Yazı Vurgu Rengi
              </label>
              {customAccent && (
                <button
                  type="button"
                  onClick={() => setCustomAccent("")}
                  className="text-[11px] font-semibold text-[#9E7B47] hover:underline"
                >
                  Varsayılana Dön
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {CURATED_ACCENT_SWATCHES.map((sw) => {
                const active = style.accent.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.name}
                    onClick={() => setCustomAccent(sw.hex)}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border border-black/15 transition-transform active:scale-90 ${
                      active ? "scale-110 ring-2 ring-[#111111] ring-offset-2" : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  >
                    {active && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                  </button>
                );
              })}
              <input
                type="color"
                aria-label="Özel çerçeve rengi"
                value={style.accent}
                onChange={(e) => setCustomAccent(e.target.value)}
                className="h-7 w-7 cursor-pointer overflow-hidden rounded-full border border-black/15 bg-white p-0.5"
              />
            </div>
          </div>

          {/* Direct Link Copy */}
          <div className="rounded-2xl border border-black/[0.08] bg-[#F8F7F4] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6E6D6A]">
                QR Kısa Hedef Adresi
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#9E7B47] shadow-xs">
                <Globe className="h-2.5 w-2.5" />
                {venue.custom_domain ? "Özel Domain" : "Kısa Link"}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <code className="truncate font-mono text-xs text-[#111111]">
                {menuUrl}
              </code>
              <button
                type="button"
                onClick={handleCopyLink}
                className="btn-luxury-soft inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-700" />
                    Kopyalandı
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Kopyala
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Export Actions */}
          <div className="space-y-2.5">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={downloading}
                className="btn-luxury-dark flex flex-1 items-center justify-center gap-2 rounded-full py-3.5 text-xs font-bold"
              >
                <Download className="h-4 w-4 text-[#CFA566]" />
                {downloading ? "Hazırlanıyor..." : "Bu Masayı PNG İndir (HD)"}
              </button>
              <button
                type="button"
                onClick={() => triggerPrint("single")}
                className="btn-luxury-soft flex items-center justify-center gap-2 rounded-full px-5 py-3.5 text-xs font-bold"
              >
                <Printer className="h-4 w-4 text-[#9E7B47]" />
                Tek Kart Yazdır
              </button>
            </div>

            <button
              type="button"
              onClick={() => triggerPrint("batch")}
              className="btn-luxury-brass flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-bold"
            >
              <Layers className="h-4 w-4" />
              Tüm Masaları Toplu PDF / Yazdır (Masa 01 –{" "}
              {tableNumbers[tableNumbers.length - 1]})
            </button>
          </div>
        </div>

        {/* Live Luxury Table Tent Card Preview */}
        <div
          className={`flex justify-center lg:col-span-6 ${
            printMode === "batch" ? "no-print" : ""
          }`}
        >
          <div
            className="print-only-card relative w-full max-w-[386px] overflow-hidden rounded-[30px] p-5 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.38)] transition-colors duration-300"
            style={{ backgroundColor: style.bg, color: style.ink }}
          >
            {/* Subtle specular studio sheen */}
            <div
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                background:
                  "linear-gradient(135deg, rgba(255,255,255,0.14) 0%, transparent 45%, rgba(0,0,0,0.12) 100%)",
              }}
            />
            <div
              className="relative flex flex-col items-center rounded-[22px] border px-6 py-8 text-center"
              style={{ borderColor: style.accent }}
            >
              <span
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.28em]"
                style={{ color: style.accent }}
              >
                {tableDisplay}
              </span>

              <h3 className="font-serif-editorial mt-2 text-3xl font-semibold leading-tight">
                {venue.name}
              </h3>
              <p className="mt-1 text-xs" style={{ color: style.muted }}>
                {venue.subtitle}
              </p>

              <div className="mt-6 rounded-2xl bg-white p-4 shadow-xl">
                <QrCodeCanvas
                  value={menuUrl}
                  size={210}
                  fgColor={style.qrFg}
                  bgColor="#FFFFFF"
                />
              </div>

              <p className="mt-6 text-sm font-semibold">
                Menü &amp; Garson İçin Okutun
              </p>
              <p className="mt-1 text-[11px]" style={{ color: style.muted }}>
                Telefon kameranızı QR koda tutmanız yeterli
              </p>

              {venue.wifi_name && (
                <p
                  className="mt-4 rounded-full border px-3 py-1 font-mono text-[10px]"
                  style={{ borderColor: style.border, color: style.accent }}
                >
                  Wi-Fi: {venue.wifi_name} · {venue.wifi_password}
                </p>
              )}

              <span
                className="mt-6 font-serif-editorial text-xs font-semibold tracking-[0.26em] opacity-70"
                style={{ color: style.muted }}
              >
                MİNARE
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Hidden On-Screen, Crisp 2x2 A4 Grid on Print for Bulk All-Tables Export */}
      {printMode === "batch" && (
        <div className="hidden print:grid print:grid-cols-2 print:gap-6">
          {tableNumbers.map((num) => (
            <div
              key={num}
              className="print-only-card rounded-[20px] border p-4"
              style={{
                backgroundColor: style.bg,
                color: style.ink,
                borderColor: style.accent,
              }}
            >
              <div
                className="flex flex-col items-center rounded-[14px] border px-4 py-5 text-center"
                style={{ borderColor: style.accent }}
              >
                <span
                  className="font-mono text-[10px] font-semibold uppercase tracking-[0.25em]"
                  style={{ color: style.accent }}
                >
                  MASA {num}
                </span>
                <h4 className="font-serif-editorial mt-1 text-xl font-semibold">
                  {venue.name}
                </h4>
                <div className="mt-3 rounded-xl bg-white p-2.5">
                  <QrCodeCanvas
                    value={`${baseUrl}/${venue.slug}?masa=${num}`}
                    size={150}
                    fgColor={style.qrFg}
                    bgColor="#FFFFFF"
                  />
                </div>
                <p className="mt-3 text-xs font-semibold">
                  Menü &amp; Garson İçin Okutun
                </p>
                <span
                  className="mt-2 font-serif-editorial text-[10px] tracking-[0.24em] opacity-70"
                  style={{ color: style.muted }}
                >
                  MİNARE
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
