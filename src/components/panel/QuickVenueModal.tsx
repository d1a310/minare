"use client";

import React, { useState } from "react";
import { KeyRound, Sparkles, X } from "lucide-react";
import { createVenueQuick } from "@/lib/store";
import { VENUE_THEMES } from "@/lib/themes";
import type { Venue, VenueConcept, VenueThemeId } from "@/lib/types";
import { ModalSheet } from "../ModalSheet";

interface QuickVenueModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (venue: Venue) => void;
}

const CONCEPTS: { id: VenueConcept; title: string; desc: string }[] = [
  {
    id: "restaurant",
    title: "Restoran / Ocakbaşı",
    desc: "Koyu Mermer teması · Kebap, meze ve tatlı şablonu",
  },
  {
    id: "cafe",
    title: "Kahveci / Patisserie",
    desc: "Sıcak Kağıt teması · Espresso, demleme ve fırın şablonu",
  },
  {
    id: "bistro",
    title: "Burger / Modern Bistro",
    desc: "Modern İsviçre teması · Smash burger ve çıtır eşlikçiler",
  },
];

export function QuickVenueModal({
  open,
  onClose,
  onCreated,
}: QuickVenueModalProps) {
  const [name, setName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [concept, setConcept] = useState<VenueConcept>("restaurant");
  const [selectedTheme, setSelectedTheme] = useState<VenueThemeId>("atelier");
  const [tableCount, setTableCount] = useState(20);
  const [ownerPin, setOwnerPin] = useState("1453");
  const [withStarterMenu, setWithStarterMenu] = useState(true);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || creating) return;
    setCreating(true);
    setErrorMsg(null);
    try {
      const bundle = await createVenueQuick({
        name,
        subtitle,
        concept,
        theme: selectedTheme,
        table_count: tableCount,
        owner_pin: ownerPin,
        withStarterMenu,
      });
      setName("");
      setSubtitle("");
      setOwnerPin(String(Math.floor(1000 + Math.random() * 9000)));
      onCreated(bundle.venue);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Mekan oluşturulurken bir hata oluştu. Lütfen bağlantıyı kontrol edin."
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <ModalSheet open={open} onClose={onClose} ariaLabel="30 Saniyede Yeni Mekan Kur">
      <form
        onSubmit={handleSubmit}
        className="max-h-[90dvh] overflow-y-auto rounded-t-[28px] border border-[#141210]/15 bg-[#FBF9F4] p-5 text-[#141210] sm:rounded-[28px] sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9D7035]">
              <Sparkles className="h-3 w-3" />
              Saha Satış Modu
            </p>
            <h1 className="font-serif-editorial mt-1 text-2xl font-semibold">
              30 Saniyede Yeni Mekan Kur
            </h1>
            <p className="mt-1 text-xs text-[#686056]">
              Ziyaret ettiğiniz işletmenin adını ve giriş PIN&apos;ini belirleyin;
              menüsü, QR kartı ve özel işletme paneli anında hazır olsun.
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

        <div className="mt-4 space-y-3.5 text-xs">
          <div>
            <label className="mb-1 block font-semibold">İşletme Adı *</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ör. Galata Lokantası veya Vefa Kahve"
              className="w-full rounded-xl border border-[#141210]/20 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#141210]"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold">
              Kısa Slogan (opsiyonel)
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="ör. 1998'den Beri Taş Fırın & Izgara"
              className="w-full rounded-xl border border-[#141210]/15 bg-white px-3.5 py-2.5 outline-none focus:border-[#141210]"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold">Mekan Konsepti</label>
            <div className="space-y-2">
              {CONCEPTS.map((c) => {
                const active = concept === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setConcept(c.id);
                      setSelectedTheme(
                        c.id === "cafe"
                          ? "roastery"
                          : c.id === "bistro"
                            ? "bistro"
                            : "atelier"
                      );
                    }}
                    className={`w-full rounded-2xl border p-3 text-left transition ${
                      active
                        ? "border-[#141210] bg-[#141210] text-[#F5F1E8]"
                        : "border-[#141210]/12 bg-white text-[#141210]"
                    }`}
                  >
                    <p className="text-xs font-bold">{c.title}</p>
                    <p
                      className={`mt-0.5 text-[11px] ${
                        active ? "text-[#C8BFA9]" : "text-[#686056]"
                      }`}
                    >
                      {c.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-semibold">
              Başlangıç Teması (6 Koleksiyon)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(VENUE_THEMES) as VenueThemeId[]).map((tid) => {
                const t = VENUE_THEMES[tid];
                const active = selectedTheme === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setSelectedTheme(tid)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
                      active
                        ? "border-[#141210] bg-[#141210] text-white"
                        : "border-[#141210]/15 bg-white text-[#141210]"
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full ring-1 ring-white/30"
                      style={{ backgroundColor: t.accent }}
                    />
                    {t.nameTr.split("·")[0].trim()}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#141210]/10 bg-white p-3">
              <label className="flex items-center gap-1 font-semibold text-[#141210]">
                <KeyRound className="h-3 w-3 text-[#9D7035]" />
                İşletme PIN&apos;i
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={ownerPin}
                onChange={(e) =>
                  setOwnerPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className="mt-1.5 w-full rounded-lg border border-[#141210]/15 px-2.5 py-1.5 font-mono text-sm font-bold tracking-[0.22em] outline-none"
              />
            </div>

            <div className="rounded-2xl border border-[#141210]/10 bg-white p-3">
              <label className="block font-semibold text-[#141210]">
                Masa Sayısı
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={tableCount}
                onChange={(e) => setTableCount(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#141210]/15 px-2.5 py-1.5 font-mono text-sm font-bold outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 rounded-2xl border border-[#141210]/10 bg-white px-3.5 py-2.5 font-medium">
            <input
              type="checkbox"
              checked={withStarterMenu}
              onChange={(e) => setWithStarterMenu(e.target.checked)}
              className="h-4 w-4 accent-[#141210]"
            />
            Hazır örnek menü ürünleriyle başlat
          </label>

          {errorMsg && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={creating}
            className="btn-luxury-dark mt-2 w-full rounded-full py-3.5 text-sm font-bold disabled:opacity-60"
          >
            {creating
              ? "Mekan Oluşturuluyor..."
              : "Mekanı Oluştur & Teslimat Bilgilerini Hazırla →"}
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}
