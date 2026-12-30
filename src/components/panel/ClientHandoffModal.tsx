"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Copy,
  KeyRound,
  MessageCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { getVenueBaseUrl } from "@/lib/store";
import type { Venue } from "@/lib/types";
import { ModalSheet } from "../ModalSheet";

interface ClientHandoffModalProps {
  venue: Venue | null;
  open: boolean;
  onClose: () => void;
}

export function ClientHandoffModal({
  venue,
  open,
  onClose,
}: ClientHandoffModalProps) {
  const [origin, setOrigin] = useState("https://minare-blond.vercel.app");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  if (!venue) return null;

  const baseUrl = getVenueBaseUrl(venue, origin);
  const menuUrl = `${baseUrl}/${venue.slug}`;
  const ownerPortalUrl = `${baseUrl}/yonetim/${venue.slug}`;
  const pin = venue.owner_pin || "1234";

  const whatsappText = [
    `Merhaba, ${venue.name} için MİNARE dijital QR menünüz hazır!`,
    ``,
    `📱 Misafir QR Menünüz:`,
    menuUrl,
    ``,
    `🔐 İşletme Yönetim Paneliniz (Fiyat, Stok, Toplu Zam & Garson Çağrıları):`,
    ownerPortalUrl,
    `Giriş PIN Kodunuz: ${pin}`,
    ``,
    `İyi çalışmalar dileriz — MİNARE`,
  ].join("\n");

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(key);
    }
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      ariaLabel="Müşteri Teslimat Bilgileri"
    >
      <div className="rounded-t-[28px] border border-[#141210]/15 bg-[#FBF9F4] p-5 text-[#141210] sm:rounded-[28px] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9D7035]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Müşteriye Teslimat Paketi
            </p>
            <h1 className="font-serif-editorial mt-1 text-2xl font-semibold">
              {venue.name}
            </h1>
            <p className="mt-1 text-xs text-[#686056]">
              Restoran sahibine sadece bu özel panel linkini ve PIN kodunu
              gönderin — başka hiçbir mekanı göremez.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#141210]/15"
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3 text-xs">
          {/* Private Owner Portal Link */}
          <div className="rounded-2xl border border-[#B08448]/45 bg-white p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9D7035]">
                İşletme Özel Yönetim Linki
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#141210] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#F5F1E8]">
                <KeyRound className="h-3 w-3 text-[#C89B54]" />
                PIN: {pin}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <code className="truncate font-mono text-xs font-semibold text-[#141210]">
                {ownerPortalUrl}
              </code>
              <button
                type="button"
                onClick={() => copyText("portal", ownerPortalUrl)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F5F1E8] px-3 py-1.5 text-[11px] font-semibold"
              >
                {copiedKey === "portal" ? (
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

          {/* Guest Menu Link */}
          <div className="rounded-2xl border border-[#141210]/12 bg-white p-3.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#686056]">
              Misafir QR Menü Linki
            </span>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <code className="truncate font-mono text-xs text-[#141210]">
                {menuUrl}
              </code>
              <button
                type="button"
                onClick={() => copyText("menu", menuUrl)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F5F1E8] px-3 py-1.5 text-[11px] font-semibold"
              >
                {copiedKey === "menu" ? (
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
        </div>

        {/* One-tap WhatsApp & Preview Actions */}
        <div className="mt-5 flex flex-col gap-2.5">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1C6B43] py-3 text-xs font-bold text-white transition hover:opacity-95"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp&apos;tan Müşteriye Gönder
          </a>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => copyText("all", whatsappText)}
              className="btn-luxury-soft flex items-center justify-center gap-1.5 rounded-full py-3 text-xs font-bold"
            >
              {copiedKey === "all" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  Mesaj Kopyalandı
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Mesajı Kopyala
                </>
              )}
            </button>

            <Link
              href={`/yonetim/${venue.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-luxury-dark flex items-center justify-center gap-1.5 rounded-full py-3 text-xs font-bold"
            >
              Müşteri Panelini Aç
              <ArrowUpRight className="h-3.5 w-3.5 text-[#CFA566]" />
            </Link>
          </div>
        </div>
      </div>
    </ModalSheet>
  );
}
