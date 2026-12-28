"use client";

import React, { useEffect, useState } from "react";
import { Camera, Check, KeyRound, Loader2, Palette, Save } from "lucide-react";
import { updateVenueSettings } from "@/lib/store";
import { uploadOptimizedImage } from "@/lib/image-upload";
import { CURATED_ACCENT_SWATCHES, VENUE_THEMES } from "@/lib/themes";
import type { Venue, VenueThemeId } from "@/lib/types";

interface ThemeSettingsTabProps {
  venue: Venue;
  onRefresh: () => Promise<void>;
  isClientPortal?: boolean;
}

export function ThemeSettingsTab({
  venue,
  onRefresh,
  isClientPortal = false,
}: ThemeSettingsTabProps) {
  const [form, setForm] = useState({
    name: venue.name,
    subtitle: venue.subtitle,
    theme: venue.theme,
    hero_image: venue.hero_image,
    hours: venue.hours,
    address: venue.address,
    phone: venue.phone,
    wifi_name: venue.wifi_name,
    wifi_password: venue.wifi_password,
    google_review_url: venue.google_review_url,
    table_count: venue.table_count,
    accent_color: venue.accent_color || "",
    owner_pin: venue.owner_pin || "1234",
  });
  const [saving, setSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [heroMeta, setHeroMeta] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setForm({
      name: venue.name,
      subtitle: venue.subtitle,
      theme: venue.theme,
      hero_image: venue.hero_image,
      hours: venue.hours,
      address: venue.address,
      phone: venue.phone,
      wifi_name: venue.wifi_name,
      wifi_password: venue.wifi_password,
      google_review_url: venue.google_review_url,
      table_count: venue.table_count,
      accent_color: venue.accent_color || "",
      owner_pin: venue.owner_pin || "1234",
    });
  }, [venue]);

  const handleQuickTheme = async (themeId: VenueThemeId) => {
    setForm((f) => ({ ...f, theme: themeId, accent_color: "" }));
    await updateVenueSettings(venue.id, { theme: themeId, accent_color: null });
    await onRefresh();
  };

  const handleHeroUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    setHeroMeta(null);
    try {
      const res = await uploadOptimizedImage(file, venue.slug, "hero");
      setForm((prev) => ({ ...prev, hero_image: res.url }));
      await updateVenueSettings(venue.id, { hero_image: res.url });
      setHeroMeta(
        res.uploadedToCloud
          ? `Kapak güncellendi · ${res.sizeKb} KB · CDN ✓`
          : `Kapak güncellendi · ${res.sizeKb} KB optimize edildi ✓`
      );
      await onRefresh();
    } catch {
      setHeroMeta("Kapak görseli işlenemedi.");
    } finally {
      setUploadingHero(false);
      e.target.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanPin =
        form.owner_pin.replace(/\D/g, "").slice(0, 6) || venue.owner_pin || "1234";
      await updateVenueSettings(venue.id, {
        name: form.name.trim(),
        subtitle: form.subtitle.trim(),
        theme: form.theme,
        hero_image: form.hero_image.trim() || venue.hero_image,
        hours: form.hours.trim(),
        address: form.address.trim(),
        phone: form.phone.trim(),
        wifi_name: form.wifi_name.trim(),
        wifi_password: form.wifi_password.trim(),
        google_review_url: form.google_review_url.trim(),
        table_count: Number(form.table_count) || 20,
        accent_color: form.accent_color.trim() || null,
        owner_pin: cleanPin,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Cover Studio Card */}
      <div className="overflow-hidden rounded-3xl border border-[#141210]/12 bg-[#FBF9F4]">
        <div className="relative h-48 w-full sm:h-56">
          <img
            src={form.hero_image || "/images/sira-hero.jpg"}
            alt={form.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
          <div className="absolute inset-x-5 bottom-4 flex flex-wrap items-end justify-between gap-3 text-white">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C89B54]">
                Menü Kapak Fotoğrafı
              </p>
              <h2 className="font-serif-editorial text-2xl font-semibold sm:text-3xl">
                {form.name}
              </h2>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#141210] shadow-lg transition hover:opacity-95">
              {uploadingHero ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Yükleniyor...
                </>
              ) : (
                <>
                  <Camera className="h-3.5 w-3.5 text-[#9D7035]" />
                  Kapak Fotoğrafını Değiştir
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleHeroUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>
        {heroMeta && (
          <div className="border-t border-[#141210]/10 bg-emerald-600/10 px-5 py-2 text-xs font-semibold text-emerald-800">
            {heroMeta}
          </div>
        )}
      </div>

      {/* 1-Click Theme Switcher — 6 Curated Hospitality Themes */}
      <div className="card-luxury rounded-[26px] p-5 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7B47]">
          Tek Tıkla Görsel Kimlik · 6 Koleksiyon
        </p>
        <h2 className="font-serif-editorial mt-1 text-2xl font-semibold sm:text-3xl">
          Menü Teması Seçin
        </h2>
        <p className="mt-0.5 text-xs text-[#6E6D6A]">
          Ocakbaşından balık restoranına, 3. nesil kahveciden butik pastaneye
          kadar mekanınıza özel editoryal kimliği tek dokunuşla uygulayın.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(VENUE_THEMES) as VenueThemeId[]).map((id) => {
            const t = VENUE_THEMES[id];
            const active = form.theme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleQuickTheme(id)}
                className={`group relative overflow-hidden rounded-[22px] border p-4 text-left transition-all duration-200 active:scale-[0.97] ${
                  active
                    ? "border-[#111111] shadow-lg ring-2 ring-[#9E7B47]/45"
                    : "border-black/10 hover:-translate-y-0.5 hover:shadow-md"
                }`}
                style={{ backgroundColor: t.bg, color: t.ink }}
              >
                {/* Mini Live Card Specimen */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-3.5 w-3.5 rounded-full ring-1 ring-white/25"
                      style={{ backgroundColor: t.accent }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full ring-1 ring-black/15"
                      style={{ backgroundColor: t.surface }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full ring-1 ring-black/15"
                      style={{ backgroundColor: t.ink }}
                    />
                  </div>
                  {active && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-xs"
                      style={{ backgroundColor: t.accent, color: t.accentInk }}
                    >
                      <Check className="h-3 w-3" />
                      Aktif
                    </span>
                  )}
                </div>

                <h3 className={`${t.displayFontClass} mt-3 text-[21px] font-semibold leading-tight`}>
                  {t.nameTr}
                </h3>
                <p
                  className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: t.accent }}
                >
                  {t.layoutBadgeTr}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed opacity-75">
                  {t.taglineTr}
                </p>

                {/* Distinct Architectural Mini-Silhouette per Theme */}
                <div
                  className="mt-3.5 overflow-hidden border p-2.5 text-[10px]"
                  style={{
                    backgroundColor: t.surface,
                    borderColor: t.layout === "swiss" ? t.ink : t.border,
                    borderRadius: t.layout === "swiss" ? "4px" : "14px",
                  }}
                >
                  {t.layout === "magazine" && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="rounded-lg p-1.5" style={{ backgroundColor: t.surfaceElevated }}>
                        <div className="h-5 rounded bg-current opacity-15" />
                        <div className="mt-1 flex justify-between font-mono text-[9px] font-bold">
                          <span>Latte</span>
                          <span style={{ color: t.accent }}>165₺</span>
                        </div>
                      </div>
                      <div className="rounded-lg p-1.5" style={{ backgroundColor: t.surfaceElevated }}>
                        <div className="h-5 rounded bg-current opacity-15" />
                        <div className="mt-1 flex justify-between font-mono text-[9px] font-bold">
                          <span>Kruvasan</span>
                          <span style={{ color: t.accent }}>155₺</span>
                        </div>
                      </div>
                    </div>
                  )}
                  {t.layout === "swiss" && (
                    <div className="space-y-1 font-mono text-[9px] font-bold">
                      <div className="flex items-center justify-between border-b pb-1" style={{ borderColor: t.ink }}>
                        <span>
                          <em className="not-italic" style={{ color: t.accent }}>01</em> SMASH
                        </span>
                        <span className="px-1.5 py-0.5" style={{ backgroundColor: t.ink, color: "#fff" }}>445₺</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>
                          <em className="not-italic" style={{ color: t.accent }}>02</em> FRIES
                        </span>
                        <span className="px-1.5 py-0.5" style={{ backgroundColor: t.ink, color: "#fff" }}>195₺</span>
                      </div>
                    </div>
                  )}
                  {t.layout === "coastal" && (
                    <div className="flex items-center gap-2.5">
                      <div
                        className="h-9 w-8 shrink-0 rounded-t-full rounded-b-md"
                        style={{ backgroundColor: `${t.accent}28` }}
                      />
                      <div className="flex-1">
                        <div className="font-semibold">Kemerli Sahil Kartı</div>
                        <div className="font-mono text-[9px]" style={{ color: t.accent }}>490 ₺</div>
                      </div>
                    </div>
                  )}
                  {t.layout === "botanical" && (
                    <div>
                      <div
                        className="flex h-8 items-end justify-end rounded-lg p-1"
                        style={{ backgroundColor: t.surfaceElevated }}
                      >
                        <span
                          className="rounded-full px-2 py-0.5 font-mono text-[9px] font-bold"
                          style={{ backgroundColor: t.accent, color: t.accentInk }}
                        >
                          540 ₺
                        </span>
                      </div>
                      <div className="mt-1 text-[9px] opacity-80">Tam Genişlik Sinema Kart</div>
                    </div>
                  )}
                  {t.layout === "maison" && (
                    <div className="flex items-center gap-2.5">
                      <div
                        className="h-8 w-8 shrink-0 rounded-full border-2"
                        style={{ borderColor: t.accent, backgroundColor: t.surfaceElevated }}
                      />
                      <div className="flex-1">
                        <div className="font-serif-editorial text-xs italic font-semibold">Parisien Madalyon</div>
                        <div className="font-serif-editorial text-[11px] italic" style={{ color: t.accent }}>275 ₺</div>
                      </div>
                    </div>
                  )}
                  {t.layout === "michelin" && (
                    <div className="text-center">
                      <div className="font-serif-editorial text-xs italic">◆ İmza Tadım Listesi ◆</div>
                      <div className="mt-1 flex items-center justify-between border-t pt-1 font-mono text-[9px]" style={{ borderColor: t.border }}>
                        <span>Dana Lokum</span>
                        <span style={{ color: t.accent }}>890 ₺</span>
                      </div>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Venue Information Form */}
      <form
        onSubmit={handleSave}
        className="card-luxury rounded-[26px] p-5 sm:p-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9D7035]">
              İşletme Bilgileri
            </p>
            <h2 className="font-serif-editorial mt-1 text-2xl font-semibold">
              Marka, Wi-Fi, Masa &amp; Güvenlik PIN&apos;i
            </h2>
          </div>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/15 px-3 py-1 text-xs font-semibold text-emerald-800">
              <Check className="h-3.5 w-3.5" />
              Kaydedildi
            </span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-semibold">İşletme Adı</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-[#141210]/15 bg-white px-3.5 py-2.5 outline-none focus:border-[#141210]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Slogan / Alt Başlık</label>
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              className="w-full rounded-xl border border-[#141210]/15 bg-white px-3.5 py-2.5 outline-none focus:border-[#141210]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Çalışma Saatleri</label>
            <input
              type="text"
              value={form.hours}
              onChange={(e) => setForm({ ...form, hours: e.target.value })}
              className="w-full rounded-xl border border-[#141210]/15 bg-white px-3.5 py-2.5 outline-none focus:border-[#141210]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Masa Sayısı</label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.table_count}
              onChange={(e) =>
                setForm({ ...form, table_count: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-[#141210]/15 bg-white px-3.5 py-2.5 font-mono outline-none focus:border-[#141210]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Misafir Wi-Fi Adı</label>
            <input
              type="text"
              value={form.wifi_name}
              onChange={(e) => setForm({ ...form, wifi_name: e.target.value })}
              className="w-full rounded-xl border border-[#141210]/15 bg-white px-3.5 py-2.5 outline-none focus:border-[#141210]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Misafir Wi-Fi Şifresi</label>
            <input
              type="text"
              value={form.wifi_password}
              onChange={(e) =>
                setForm({ ...form, wifi_password: e.target.value })
              }
              className="w-full rounded-xl border border-[#141210]/15 bg-white px-3.5 py-2.5 font-mono outline-none focus:border-[#141210]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block font-semibold">Adres</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-[#141210]/15 bg-white px-3.5 py-2.5 outline-none focus:border-[#141210]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">
              Google Yorum Linki (opsiyonel)
            </label>
            <input
              type="url"
              value={form.google_review_url}
              onChange={(e) =>
                setForm({ ...form, google_review_url: e.target.value })
              }
              placeholder="https://g.page/r/..."
              className="w-full rounded-xl border border-[#141210]/15 bg-white px-3.5 py-2.5 outline-none focus:border-[#141210]"
            />
          </div>
          <div className="sm:col-span-2">
            <div className="mb-2 flex items-center justify-between">
              <label className="flex items-center gap-1.5 font-semibold">
                <Palette className="h-3.5 w-3.5 text-[#9E7B47]" />
                Özel Marka Vurgu Rengi (opsiyonel)
              </label>
              {form.accent_color && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, accent_color: "" })}
                  className="text-[11px] font-semibold text-[#9E7B47] hover:underline"
                >
                  Tema Rengine Dön
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {CURATED_ACCENT_SWATCHES.map((sw) => {
                const active =
                  form.accent_color.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.name}
                    onClick={() => setForm({ ...form, accent_color: sw.hex })}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border border-black/15 transition-transform active:scale-90 ${
                      active
                        ? "scale-110 ring-2 ring-[#111111] ring-offset-2"
                        : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  >
                    {active && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                  </button>
                );
              })}
              <input
                type="color"
                aria-label="Özel renk seç"
                value={form.accent_color || VENUE_THEMES[form.theme].accent}
                onChange={(e) =>
                  setForm({ ...form, accent_color: e.target.value })
                }
                className="h-8 w-8 cursor-pointer overflow-hidden rounded-full border border-black/15 bg-white p-0.5"
              />
              <input
                type="text"
                value={form.accent_color}
                onChange={(e) =>
                  setForm({ ...form, accent_color: e.target.value })
                }
                placeholder="Tema varsayılanı"
                className="ml-auto w-36 rounded-xl border border-black/12 bg-white px-3 py-2 font-mono text-xs outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[#B08448]/35 bg-white p-4 sm:col-span-2">
            <label className="flex items-center gap-1.5 font-semibold text-[#141210]">
              <KeyRound className="h-3.5 w-3.5 text-[#9D7035]" />
              {isClientPortal
                ? "Panel Giriş PIN Kodu (4-6 Hane)"
                : "İşletmeye Özel Yönetim Paneli PIN Kodu"}
            </label>
            <p className="mt-1 text-[11px] text-[#686056]">
              İşletme sahibi <code className="font-mono">/yonetim/{venue.slug}</code>{" "}
              adresine bu PIN kodu ile güvenle giriş yapar.
            </p>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{4,6}"
              maxLength={6}
              value={form.owner_pin}
              onChange={(e) =>
                setForm({
                  ...form,
                  owner_pin: e.target.value.replace(/\D/g, "").slice(0, 6),
                })
              }
              className="mt-2.5 w-36 rounded-xl border border-[#141210]/20 bg-[#FBF9F4] px-3.5 py-2 text-center font-mono text-base font-bold tracking-[0.3em] outline-none focus:border-[#141210]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-luxury-dark mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold"
        >
          <Save className="h-4 w-4 text-[#D7AD6A]" />
          {saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
        </button>
      </form>
    </div>
  );
}
