"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  Percent,
  Plus,
  QrCode,
  SlidersHorizontal,
  Sparkles,
  Smartphone,
} from "lucide-react";
import { MinareLogo } from "@/components/MinareLogo";
import { GuestMenuExperience } from "@/components/GuestMenuExperience";
import { QrCodeCanvas } from "@/components/QrCodeCanvas";
import { getBackendMode, listVenues } from "@/lib/store";
import { VENUE_THEMES } from "@/lib/themes";
import type { Venue, VenueThemeId } from "@/lib/types";

export default function HomePage() {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>("sira-bistro");
  const [previewTheme, setPreviewTheme] = useState<VenueThemeId | undefined>(
    undefined
  );
  const [origin, setOrigin] = useState<string>("https://minare-blond.vercel.app");
  const [backendMode, setBackendMode] = useState<"supabase" | "demo">("demo");

  useEffect(() => {
    setOrigin(window.location.origin);
    setBackendMode(getBackendMode());
    void listVenues().then((list) => {
      const showcaseSlugs = ["sira-bistro", "nora-roastery", "fume-burger"];
      const showcase = list.filter((v) => showcaseSlugs.includes(v.slug));
      const publicList = showcase.length > 0 ? showcase : list.slice(0, 3);
      setVenues(publicList);
      if (publicList.length > 0) {
        setSelectedSlug((curr) =>
          publicList.some((v) => v.slug === curr) ? curr : publicList[0].slug
        );
      }
    });
  }, []);

  const activeVenue =
    venues.find((v) => v.slug === selectedSlug) || venues[0] || null;
  const activeThemeId: VenueThemeId =
    previewTheme || activeVenue?.theme || "atelier";
  const activeMenuUrl = previewTheme
    ? `${origin}/${selectedSlug}?masa=07&tema=${previewTheme}`
    : `${origin}/${selectedSlug}?masa=07`;

  return (
    <div className="minare-grain min-h-dvh text-[#111111]">
      {/* ====================================================================
          APPLE STUDIO TRANSLUCENT TOP BAR
         ==================================================================== */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-[#F4F2EE]/80 backdrop-blur-2xl backdrop-saturate-180">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" aria-label="MİNARE Ana Sayfa">
            <MinareLogo />
          </Link>

          <nav className="hidden items-center gap-8 text-xs font-medium tracking-wide text-[#5C544B] lg:flex">
            <a href="#konseptler" className="whitespace-nowrap transition hover:text-[#141210]">
              Canlı Konseptler
            </a>
            <a href="#ozellikler" className="whitespace-nowrap transition hover:text-[#141210]">
              İşletme Avantajları
            </a>
            <Link href="/panel" className="whitespace-nowrap transition hover:text-[#141210]">
              İşletme Paneli
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/panel?new=1"
              className="btn-luxury-soft hidden items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5 text-[#9D7035]" />
              30 sn&apos;de Mekan Kur
            </Link>
            <Link
              href="/panel"
              className="btn-luxury-dark inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4.5 py-2 text-xs font-semibold"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#D7AD6A]" />
              İşletme Paneli
            </Link>
          </div>
        </div>
      </header>

      {/* ====================================================================
          HERO — ASYMMETRIC 12-COL EDITORIAL + LIVE INTERACTIVE PHONE STAGE
         ==================================================================== */}
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-10 sm:px-8 lg:pt-14">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-10">
          {/* LEFT COLUMN: Editorial Value Proposition & Live Theme Switcher */}
          <div className="lg:col-span-6 lg:pt-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#141210]/15 bg-[#FBF9F4] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#686056]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B08448]" />
              Dijital Menü &amp; Masa Deneyimi
              {backendMode === "supabase" && (
                <span className="ml-1 rounded-full bg-emerald-600/15 px-2 py-0.5 text-[10px] tracking-normal text-emerald-700">
                  Canlı DB
                </span>
              )}
            </div>

            <h1 className="font-serif-editorial mt-6 text-[clamp(2.85rem,5.8vw,5.1rem)] font-semibold leading-[0.94] tracking-[-0.025em] text-[#141210]">
              Fiyatlar değişir.{" "}
              <span className="italic text-[#9D7035]">Zarafet</span> masada
              kalır.
            </h1>

            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[#5C544B] sm:text-base">
              Sürekli matbaa ve fiyat güncelleme derdine son. MİNARE ile
              misafiriniz masadaki şık QR kodu okuttuğunda mekanınızın ruhuna
              özel tasarlanmış editoryal menünüz açılır; tek dokunuşla garson
              çağırır. Siz ise tüm fiyatları telefonunuzdan 3 saniyede
              güncellersiniz.
            </p>

            {/* Venue Concept Switcher — Apple Segmented Capsule */}
            <div className="mt-8">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6E6D6A]">
                1. Demo Mekan Seç
              </p>
              <div className="apple-segmented-track inline-flex flex-wrap gap-1 rounded-[22px] p-1.5 sm:rounded-full">
                {venues.map((v) => {
                  const active = v.slug === selectedSlug;
                  const t = VENUE_THEMES[v.theme];
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedSlug(v.slug);
                        setPreviewTheme(undefined);
                      }}
                      className={`group flex items-center gap-2 rounded-full px-4 py-2 text-left text-xs font-semibold transition-all duration-200 active:scale-[0.97] ${
                        active
                          ? "apple-segmented-active"
                          : "text-[#6E6D6A] hover:text-[#111111]"
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10"
                        style={{ backgroundColor: t.accent }}
                      />
                      <span>{v.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* 6 Distinct Architecture Live Theme Morph Strip */}
              <p className="mb-2.5 mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6E6D6A]">
                2. 6 Farklı Menü Mimarisini Canlı Dene
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(VENUE_THEMES) as VenueThemeId[]).map((tid) => {
                  const t = VENUE_THEMES[tid];
                  const isSelected = activeThemeId === tid;
                  const shortStyle: Record<VenueThemeId, string> = {
                    atelier: "Michelin",
                    roastery: "Dergi",
                    bistro: "Poster",
                    aegean: "Sahil",
                    botanical: "Sera",
                    patisserie: "Pastane",
                  };
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setPreviewTheme(tid)}
                      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[11px] font-semibold transition-all active:scale-95 ${
                        isSelected ? "btn-luxury-dark" : "btn-luxury-soft"
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full ring-1 ring-white/25"
                        style={{ backgroundColor: t.accent }}
                      />
                      <span>{t.nameTr.split("·")[0].trim()}</span>
                      <span className="opacity-60">· {shortStyle[tid]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Scannable Pitch QR Box */}
            <div className="card-luxury mt-8 flex flex-col gap-5 rounded-[28px] p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="shrink-0 self-start rounded-2xl border border-[#141210]/10 bg-white p-3.5 shadow-[0_10px_28px_-12px_rgba(20,18,16,0.22)] sm:self-center">
                <QrCodeCanvas
                  value={activeMenuUrl}
                  size={128}
                  fgColor="#141210"
                  bgColor="#FFFFFF"
                />
              </div>

              <div className="flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9D7035]">
                  Kendi Telefonunuzla Test Edin
                </p>
                <h2 className="font-serif-editorial mt-1 text-2xl font-semibold">
                  {activeVenue?.name || "Canlı Demo Menü"}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#686056]">
                  Telefon kameranızı bu QR koda tutun;{" "}
                  <strong>Masa 07</strong> olarak menüyü kendi ekranınızda
                  deneyimleyin ve Garson Çağır butonunu test edin.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={
                      previewTheme
                        ? `/m/${selectedSlug}?masa=07&tema=${previewTheme}`
                        : `/m/${selectedSlug}?masa=07`
                    }
                    className="btn-luxury-dark inline-flex items-center gap-1.5 rounded-full px-4.5 py-2.5 text-xs font-semibold"
                  >
                    Menüyü Tam Ekran Aç
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#D7AD6A]" />
                  </Link>
                  <Link
                    href={`/panel?venue=${encodeURIComponent(selectedSlug)}`}
                    className="btn-luxury-soft inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold"
                  >
                    Panelden Fiyat Güncelle
                  </Link>
                </div>
              </div>
            </div>

            {/* Quick Proof Strip */}
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#141210]/12 pt-6">
              <div>
                <p className="font-serif-editorial text-3xl font-semibold">
                  3 sn
                </p>
                <p className="mt-0.5 text-[11px] text-[#686056]">
                  Toplu zam &amp; stok güncelleme
                </p>
              </div>
              <div>
                <p className="font-serif-editorial text-3xl font-semibold">
                  6 Tema
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E6D6A]">
                  Restoran, kafe, balık &amp; pastane
                </p>
              </div>
              <div>
                <p className="font-serif-editorial text-3xl font-semibold">
                  Anlık
                </p>
                <p className="mt-0.5 text-[11px] text-[#686056]">
                  Masadan canlı garson çağrısı
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Tactile Live Interactive Phone Stage */}
          <div className="flex flex-col items-center lg:col-span-6 lg:items-end">
            <div className="relative w-full max-w-[400px]">
              {/* Subtle architectural coordinate label */}
              <div className="mb-3 flex items-center justify-between px-2 text-[11px] font-medium text-[#686056]">
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-[#9D7035]" />
                  Canlı Etkileşimli Önizleme
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest">
                  /m/{selectedSlug}
                </span>
              </div>

              {/* Sculpted Titanium-Obsidian Phone Bezel */}
              <div className="relative">
                {/* Ambient warm floor reflection */}
                <div
                  className="pointer-events-none absolute -inset-4 -z-10 rounded-[56px] opacity-55 blur-2xl"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 60%, rgba(176,132,72,0.34), rgba(20,18,16,0.16) 62%, transparent 80%)",
                  }}
                />
                {/* Machined side buttons */}
                <div className="pointer-events-none absolute -left-[3px] top-28 h-10 w-[3px] rounded-l bg-[#2E2A26]" />
                <div className="pointer-events-none absolute -left-[3px] top-42 h-14 w-[3px] rounded-l bg-[#2E2A26]" />
                <div className="pointer-events-none absolute -right-[3px] top-36 h-16 w-[3px] rounded-r bg-[#2E2A26]" />

                <div className="relative rounded-[48px] border-[9px] border-[#1A1816] bg-[#0D0C0B] ring-1 ring-white/15 shadow-[0_38px_100px_-24px_rgba(20,18,16,0.58),0_0_0_1px_rgba(200,155,84,0.22)]">
                  {/* Dynamic Island pill */}
                  <div className="pointer-events-none absolute left-1/2 top-2.5 z-30 h-5 w-24 -translate-x-1/2 rounded-full bg-black shadow-inner ring-1 ring-white/10" />

                  <div className="no-scrollbar h-[720px] overflow-y-auto rounded-[39px]">
                    <GuestMenuExperience
                      key={`${selectedSlug}-${activeThemeId}`}
                      slug={selectedSlug}
                      tableParam="07"
                      themeOverride={previewTheme}
                      embedded
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          ARCHITECTURAL INDEX — 01 TO 04 KILLER CAPABILITIES
         ==================================================================== */}
      <section
        id="ozellikler"
        className="border-y border-black/[0.06] bg-white py-16 sm:py-22"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#141210]/12 pb-8 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9D7035]">
                Neden MİNARE?
              </p>
              <h2 className="font-serif-editorial mt-2 text-3xl font-semibold leading-tight sm:text-5xl">
                Sıradan PDF menü değil,
                <br />
                masada çalışan dijital ağırlama.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#686056]">
              Her işletmenin karakteri farklıdır. MİNARE, esnaf lokantasından 3.
              nesil kahveciye, ocakbaşından fine dining restorana kadar her
              mekana özel tasarım dili ve sıfır zahmetli yönetim sunar.
            </p>
          </div>

          <div className="divide-y divide-[#141210]/10">
            {[
              {
                num: "01",
                icon: Percent,
                title: "Toplu Zam & Akıllı Yuvarlama Sihirbazı",
                desc: "Tek tek 80 ürünün fiyatını değiştirmek yok. 'Tüm içeceklere +%10 uygula, 5 TL’ye yuvarla' deyin; önizlemeyi görün, tek dokunuşla güncelleyin. İsterseniz tek tıkla geri alın.",
                cta: "Sihirbazı Dene",
                href: "/panel?tab=bulk",
              },
              {
                num: "02",
                icon: BellRing,
                title: "Canlı Garson Çağrı Masası",
                desc: "Misafir el sallamak zorunda kalmaz. Masadaki QR üzerinden 'Sipariş Vermek İstiyorum', 'Hesap' veya 'Su/Servis' seçeneğine dokunduğunda işletme ekranında sesli uyarı düşer.",
                cta: "Canlı Ekranı Aç",
                href: "/panel?tab=calls",
              },
              {
                num: "03",
                icon: Sparkles,
                title: "Şefin Hikâyeleri, Akıllı Öneri & Google 5 Yıldız Kalkanı",
                desc: "Instagram hikâyesi tadında öne çıkan tabaklar, 2 dokunuşta 'Şef Önersin' eşleştiricisi ve mutlu misafirleri Google 5 yıldıza yönlendirip olumsuz notları gizlice patrona ileten akıllı koruma.",
                cta: "Menüyü İncele",
                href: `/${selectedSlug}`,
              },
              {
                num: "04",
                icon: QrCode,
                title: "Baskıya Hazır Premium QR Stüdyosu",
                desc: "Sıradan siyah-beyaz kare kodlar yerine; mekanınızın adıyla, masa numarasıyla ve MİNARE mimari çerçevesiyle pleksi veya ahşap standa direkt basılacak yüksek çözünürlüklü PNG/PDF kartlar.",
                cta: "QR Kartı Oluştur",
                href: "/panel?tab=qr",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.num}
                  className="grid grid-cols-1 items-center gap-4 py-7 md:grid-cols-12"
                >
                  <div className="flex items-center gap-3 md:col-span-2">
                    <span className="font-mono text-xs font-semibold text-[#9D7035]">
                      {feat.num}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#141210]/12 bg-[#F5F1E8]">
                      <Icon className="h-4 w-4 text-[#141210]" />
                    </span>
                  </div>
                  <div className="md:col-span-4">
                    <h3 className="font-serif-editorial text-2xl font-semibold">
                      {feat.title}
                    </h3>
                  </div>
                  <div className="md:col-span-4">
                    <p className="text-sm leading-relaxed text-[#686056]">
                      {feat.desc}
                    </p>
                  </div>
                  <div className="md:col-span-2 md:text-right">
                    <Link
                      href={feat.href}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#141210] underline decoration-[#B08448] underline-offset-4 transition hover:text-[#9D7035]"
                    >
                      {feat.cta}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ====================================================================
          ALL LIVE CONCEPTS GALLERY (INCLUDING NEWLY CREATED VENUES)
         ==================================================================== */}
      <section id="konseptler" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9D7035]">
              Her Mekan İçin Hazır Vitrin
            </p>
            <h2 className="font-serif-editorial mt-2 text-3xl font-semibold sm:text-5xl">
              Aktif Konseptler &amp; Demolar
            </h2>
          </div>
          <Link
            href="/panel?new=1"
            className="btn-luxury-dark inline-flex items-center gap-2 self-start rounded-full px-5 py-3 text-xs font-semibold"
          >
            <Plus className="h-4 w-4 text-[#D7AD6A]" />
            Ziyaret Ettiğiniz Mekanı 30 sn&apos;de Ekleyin
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {venues.map((v) => {
            const theme = VENUE_THEMES[v.theme];
            return (
              <article
                key={v.id}
                className="card-luxury card-luxury-interactive group flex flex-col overflow-hidden rounded-[28px]"
              >
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={v.hero_image || "/images/sira-hero.jpg"}
                    alt={v.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                  <span
                    className="absolute left-4 top-4 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md"
                    style={{
                      backgroundColor: "rgba(13,12,11,0.72)",
                      color: "#F4EFE6",
                    }}
                  >
                    {theme.nameTr}
                  </span>
                  <div className="absolute inset-x-4 bottom-4 text-white">
                    <h3 className="font-serif-editorial text-2xl font-semibold leading-tight">
                      {v.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-white/80">{v.subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div className="space-y-1.5 text-xs text-[#686056]">
                    <p className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#9D7035]" />
                      {theme.suitableForTr}
                    </p>
                    <p className="font-mono text-[11px] opacity-80">
                      /m/{v.slug}
                    </p>
                  </div>

                  <div className="mt-5 flex gap-2">
                    <Link
                      href={`/m/${v.slug}?masa=01`}
                      className="btn-luxury-dark flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold"
                    >
                      Menüyü Aç
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#D7AD6A]" />
                    </Link>
                    <Link
                      href={`/panel?venue=${encodeURIComponent(v.slug)}`}
                      className="btn-luxury-soft flex items-center justify-center rounded-full px-4 py-2.5 text-xs font-semibold"
                    >
                      Yönet
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ====================================================================
          FOOTER
         ==================================================================== */}
      <footer className="border-t border-[#141210]/12 bg-[#141210] py-10 text-[#F5F1E8]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
          <div>
            <MinareLogo tone="light" />
            <p className="mt-2 text-xs text-[#A59B8C]">
              Restoran, kafe ve bistrolar için yeni nesil editoryal QR menü &amp;
              garson çağrı platformu.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <Link
              href="/panel"
              className="rounded-full border border-white/15 px-4 py-2 font-medium transition hover:border-[#C89B54]"
            >
              İşletme Yönetim Paneli
            </Link>
            <Link
              href="/panel?tab=qr"
              className="rounded-full bg-[#C89B54] px-4 py-2 font-semibold text-[#141210] transition hover:opacity-90"
            >
              QR Masa Kartı Üret
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
