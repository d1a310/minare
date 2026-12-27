"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, Layers, Printer } from "lucide-react";
import { QrCodeCanvas } from "../QrCodeCanvas";
import type { Venue } from "@/lib/types";

interface QrStudioTabProps {
  venue: Venue;
}

type CardFinish = "obsidian" | "travertine" | "ivory";

const FINISHES: Record<
  CardFinish,
  {
    label: string;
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
    label: "Koyu Mermer & Pirinç",
    bg: "#11100E",
    ink: "#F4EFE6",
    muted: "#A59B8C",
    accent: "#C89B54",
    qrBg: "#FFFFFF",
    qrFg: "#11100E",
    border: "rgba(200, 155, 84, 0.45)",
  },
  travertine: {
    label: "Sıcak Traverten",
    bg: "#F5F1E8",
    ink: "#141210",
    muted: "#686056",
    accent: "#9D7035",
    qrBg: "#FFFFFF",
    qrFg: "#141210",
    border: "rgba(20, 18, 16, 0.2)",
  },
  ivory: {
    label: "Minimalist Beyaz",
    bg: "#FFFFFF",
    ink: "#111111",
    muted: "#61605B",
    accent: "#D9381E",
    qrBg: "#FFFFFF",
    qrFg: "#111111",
    border: "rgba(17, 17, 17, 0.16)",
  },
};

export function QrStudioTab({ venue }: QrStudioTabProps) {
  const [origin, setOrigin] = useState("https://minare.app");
  const [selectedTable, setSelectedTable] = useState<string>("01");
  const [finish, setFinish] = useState<CardFinish>(
    venue.theme === "atelier"
      ? "obsidian"
      : venue.theme === "roastery"
        ? "travertine"
        : "ivory"
  );
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [printMode, setPrintMode] = useState<"single" | "batch">("single");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const menuUrl =
    selectedTable === "all"
      ? `${origin}/m/${venue.slug}`
      : `${origin}/m/${venue.slug}?masa=${selectedTable}`;

  const tableDisplay =
    selectedTable === "all" ? "DİJİTAL MENÜ" : `MASA ${selectedTable}`;

  const style = FINISHES[finish];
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
        <div className="no-print space-y-5 rounded-3xl border border-[#141210]/12 bg-[#FBF9F4] p-5 sm:p-6 lg:col-span-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9D7035]">
              Baskıya Hazır Masa Standı
            </p>
            <h2 className="font-serif-editorial mt-1 text-2xl font-semibold sm:text-3xl">
              Premium QR Stüdyosu
            </h2>
            <p className="mt-1 text-xs text-[#686056]">
              Her masa için ayrı QR kod üretin veya tüm masaları tek PDF baskı
              sayfası olarak matbaaya hazırlayın.
            </p>
          </div>

          {/* Table Picker */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#141210]">
              Masa Seçimi
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedTable("all")}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedTable === "all"
                    ? "border-[#141210] bg-[#141210] text-[#F5F1E8]"
                    : "border-[#141210]/15 bg-white text-[#141210]"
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
                    className={`rounded-full border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                      active
                        ? "border-[#141210] bg-[#141210] text-[#F5F1E8]"
                        : "border-[#141210]/15 bg-white text-[#141210]"
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Finish Picker */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#141210]">
              Kart Dokusu &amp; Renk
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(Object.keys(FINISHES) as CardFinish[]).map((key) => {
                const f = FINISHES[key];
                const active = finish === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFinish(key)}
                    className={`flex items-center gap-2 rounded-2xl border p-3 text-left text-xs font-semibold transition ${
                      active
                        ? "border-[#141210] bg-white ring-2 ring-[#141210]/15"
                        : "border-[#141210]/12 bg-white/60"
                    }`}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: f.bg }}
                    />
                    <span className="leading-tight">{f.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Direct Link Copy */}
          <div className="rounded-2xl border border-[#141210]/12 bg-white p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#686056]">
              QR Hedef Adresi
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <code className="truncate font-mono text-xs text-[#141210]">
                {menuUrl}
              </code>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F5F1E8] px-3 py-1.5 text-[11px] font-semibold text-[#141210]"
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
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#141210] py-3 text-xs font-bold text-[#F5F1E8] transition hover:bg-[#2A2622]"
              >
                <Download className="h-4 w-4 text-[#C89B54]" />
                {downloading ? "Hazırlanıyor..." : "Bu Masayı PNG İndir (HD)"}
              </button>
              <button
                type="button"
                onClick={() => triggerPrint("single")}
                className="flex items-center justify-center gap-2 rounded-full border border-[#141210]/20 bg-white px-5 py-3 text-xs font-bold text-[#141210] transition hover:border-[#141210]"
              >
                <Printer className="h-4 w-4" />
                Tek Kart Yazdır
              </button>
            </div>

            <button
              type="button"
              onClick={() => triggerPrint("batch")}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[#B08448] bg-[#B08448]/12 py-3 text-xs font-bold text-[#7A5422] transition hover:bg-[#B08448]/22"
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
            className="print-only-card w-full max-w-[380px] rounded-[28px] p-5 shadow-2xl transition-colors duration-300"
            style={{ backgroundColor: style.bg, color: style.ink }}
          >
            <div
              className="flex flex-col items-center rounded-[20px] border px-6 py-8 text-center"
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

              <div className="mt-6 rounded-2xl bg-white p-4 shadow-lg">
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
                    value={`${origin}/m/${venue.slug}?masa=${num}`}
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
