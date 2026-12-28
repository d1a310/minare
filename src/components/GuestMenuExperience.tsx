"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BellRing,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Globe,
  Leaf,
  MapPin,
  Navigation,
  Phone,
  Search,
  Share2,
  Sparkles,
  Star,
  UtensilsCrossed,
  Wifi,
  X,
} from "lucide-react";
import {
  createWaiterCall,
  getVenueBundleBySlug,
  subscribeVenueRealtime,
  trackVenueView,
} from "@/lib/store";
import {
  TAG_LABELS,
  VENUE_THEMES,
  WAITER_REQUEST_LABELS,
} from "@/lib/themes";
import type {
  MenuItem,
  MenuLang,
  MenuTag,
  VenueBundle,
  VenueThemeId,
  WaiterRequestType,
} from "@/lib/types";
import { ModalSheet } from "./ModalSheet";
import { MinareLogo } from "./MinareLogo";

interface GuestMenuExperienceProps {
  slug: string;
  initialBundle?: VenueBundle | null;
  tableParam?: string;
  themeOverride?: VenueThemeId;
  embedded?: boolean;
}

const FILTER_TAGS: MenuTag[] = ["chef", "popular", "vegan", "gluten_free", "spicy"];

export function GuestMenuExperience({
  slug,
  initialBundle = null,
  tableParam,
  themeOverride,
  embedded = false,
}: GuestMenuExperienceProps) {
  const [bundle, setBundle] = useState<VenueBundle | null>(initialBundle);
  const [loading, setLoading] = useState(!initialBundle);
  const [lang, setLang] = useState<MenuLang>("tr");
  const [activeCategoryId, setActiveCategoryId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTag, setActiveTag] = useState<MenuTag | "all">("all");
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

  // Waiter Call Sheet
  const [waiterOpen, setWaiterOpen] = useState(false);
  const [tableLabel, setTableLabel] = useState(() => {
    if (!tableParam) return "Masa 07";
    const trimmed = tableParam.trim();
    if (trimmed.toLowerCase().includes("masa")) return trimmed;
    if (/^\d+$/.test(trimmed)) return `Masa ${trimmed.padStart(2, "0")}`;
    return `Masa ${trimmed}`;
  });
  const trackedVenueIdRef = useRef<string | null>(null);
  const [requestType, setRequestType] = useState<WaiterRequestType>("order");
  const [waiterNote, setWaiterNote] = useState("");
  const [callingWaiter, setCallingWaiter] = useState(false);
  const [callSuccess, setCallSuccess] = useState<string | null>(null);
  const [callError, setCallError] = useState<string | null>(null);

  // Wi-Fi popover & Share state
  const [wifiOpen, setWifiOpen] = useState(false);
  const [wifiCopied, setWifiCopied] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);

  const loadBundle = useCallback(async () => {
    const data = await getVenueBundleBySlug(slug);
    setBundle(data);
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    void loadBundle();
  }, [loadBundle]);

  // Track view once per browser session (decoupled from realtime channel)
  useEffect(() => {
    const venueId = bundle?.venue.id;
    if (!venueId || embedded || trackedVenueIdRef.current === venueId) return;
    trackedVenueIdRef.current = venueId;
    if (typeof window !== "undefined") {
      const seenKey = `minare_viewed_${venueId}`;
      if (!window.sessionStorage.getItem(seenKey)) {
        window.sessionStorage.setItem(seenKey, "1");
        void trackVenueView(venueId, bundle.venue.view_count);
      }
    }
  }, [bundle?.venue.id, bundle?.venue.view_count, embedded]);

  // Stable Realtime subscription (only reconnects when venue id changes)
  useEffect(() => {
    const venueId = bundle?.venue.id;
    if (!venueId) return;
    return subscribeVenueRealtime(venueId, () => {
      void loadBundle();
    });
  }, [bundle?.venue.id, loadBundle]);

  const theme = useMemo(() => {
    const themeKey = themeOverride || bundle?.venue.theme || "atelier";
    const base = VENUE_THEMES[themeKey] || VENUE_THEMES.atelier;
    if (bundle?.venue.accent_color && !themeOverride) {
      return { ...base, accent: bundle.venue.accent_color };
    }
    return base;
  }, [bundle?.venue.theme, bundle?.venue.accent_color, themeOverride]);

  const featuredItems = useMemo(() => {
    if (!bundle) return [];
    return bundle.items.filter((i) => i.is_featured && i.is_available);
  }, [bundle]);

  const filteredItems = useMemo(() => {
    if (!bundle) return [];
    const q = searchQuery.trim().toLowerCase();
    return bundle.items.filter((item) => {
      if (activeCategoryId !== "all" && item.category_id !== activeCategoryId) {
        return false;
      }
      if (activeTag !== "all" && !item.tags.includes(activeTag)) {
        return false;
      }
      if (q) {
        const hay = `${item.name_tr} ${item.name_en} ${item.description_tr} ${item.description_en}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [bundle, activeCategoryId, activeTag, searchQuery]);

  const groupedCategories = useMemo(() => {
    if (!bundle) return [];
    return bundle.categories
      .map((cat) => ({
        category: cat,
        items: filteredItems.filter((it) => it.category_id === cat.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [bundle, filteredItems]);

  const pairedItem = useMemo(() => {
    if (!selectedItem?.pairing_item_id || !bundle) return null;
    return bundle.items.find((i) => i.id === selectedItem.pairing_item_id) || null;
  }, [selectedItem, bundle]);

  const handleCopyWifi = async () => {
    if (!bundle?.venue.wifi_password) return;
    try {
      await navigator.clipboard.writeText(bundle.venue.wifi_password);
      setWifiCopied(true);
      setTimeout(() => setWifiCopied(false), 2000);
    } catch {
      setWifiCopied(true);
    }
  };

  const handleShareMenu = async () => {
    if (!bundle || typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/m/${bundle.venue.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${bundle.venue.name} · Dijital Menü`,
          text: bundle.venue.subtitle,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setSharedCopied(true);
      setTimeout(() => setSharedCopied(false), 2000);
    } catch {
      setSharedCopied(true);
    }
  };

  const handleSendWaiterCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundle || callingWaiter) return;
    setCallingWaiter(true);
    setCallError(null);
    try {
      await createWaiterCall({
        venueId: bundle.venue.id,
        venueSlug: bundle.venue.slug,
        tableLabel,
        requestType,
        note: waiterNote,
      });
      setCallSuccess(
        lang === "tr"
          ? `${tableLabel} için talebiniz ekibimize iletildi. Birazdan masanızda olacağız.`
          : `Request sent for ${tableLabel}. Our team will be right with you.`
      );
      setWaiterNote("");
    } catch (err) {
      setCallError(
        err instanceof Error
          ? err.message
          : lang === "tr"
            ? "Çağrı iletilirken bir sorun oluştu, lütfen tekrar deneyin."
            : "Could not send request, please try again."
      );
    } finally {
      setCallingWaiter(false);
    }
  };

  if (loading) {
    return (
      <div
        className="flex min-h-[70dvh] items-center justify-center p-8"
        style={{ backgroundColor: theme.bg, color: theme.ink }}
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <div
            className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent"
            style={{ borderColor: theme.accent, borderTopColor: "transparent" }}
          />
          <p className="text-xs uppercase tracking-[0.22em]" style={{ color: theme.inkMuted }}>
            MİNARE · Menü Hazırlanıyor
          </p>
        </div>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 bg-[#F5F1E8] p-8 text-center text-[#141210]">
        <MinareLogo />
        <h1 className="font-serif-editorial text-3xl font-semibold">
          Mekan bulunamadı
        </h1>
        <p className="max-w-sm text-sm text-[#686056]">
          Bu QR koda ait menü henüz yayında değil veya adres değişmiş olabilir.
        </p>
      </div>
    );
  }

  const { venue } = bundle;
  const formatPrice = (price: number) =>
    `${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(price)} ${venue.currency}`;

  return (
    <div
      className="relative min-h-full pb-28 transition-colors duration-300"
      style={{
        backgroundColor: theme.bg,
        color: theme.ink,
      }}
    >
      {/* ================================================================
          1. FULL-BLEED EDITORIAL HERO HEADER
         ================================================================ */}
      <header className="relative overflow-hidden">
        <div className={`relative w-full ${embedded ? "h-60" : "h-80 sm:h-88"}`}>
          {venue.hero_image ? (
            <img
              src={venue.hero_image}
              alt={venue.name}
              className="h-full w-full object-cover"
              fetchPriority="high"
            />
          ) : (
            <div className="h-full w-full" style={{ backgroundColor: theme.surfaceElevated }} />
          )}
          <div
            className="absolute inset-0"
            style={{
              background: theme.isDark
                ? "linear-gradient(180deg, rgba(11,11,12,0.5) 0%, rgba(11,11,12,0.18) 38%, rgba(11,11,12,0.75) 75%, #0B0B0C 100%)"
                : `linear-gradient(180deg, rgba(15,15,17,0.42) 0%, rgba(15,15,17,0.12) 38%, rgba(15,15,17,0.48) 72%, ${theme.bg} 100%)`,
            }}
          />

          {/* Top Bar Controls */}
          <div
            className={`absolute inset-x-0 top-0 flex items-center justify-between px-4 ${
              embedded ? "pt-9" : "pt-4"
            }`}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-white shadow-lg backdrop-blur-xl">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              {tableLabel}
            </span>

            <div className="flex items-center gap-2">
              {venue.wifi_name && (
                <button
                  type="button"
                  onClick={() => setWifiOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-lg backdrop-blur-xl transition hover:bg-black/65 active:scale-95"
                  aria-label="Wi-Fi Bilgileri"
                >
                  <Wifi className="h-3.5 w-3.5" />
                  Wi-Fi
                </button>
              )}
              <button
                type="button"
                onClick={() => setLang((prev) => (prev === "tr" ? "en" : "tr"))}
                className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/45 px-3.5 py-1.5 text-[11px] font-bold tracking-wider text-white shadow-lg backdrop-blur-xl transition hover:bg-black/65 active:scale-95"
                aria-label="Dil Değiştir"
              >
                <Globe className="h-3.5 w-3.5" />
                {lang === "tr" ? "EN" : "TR"}
              </button>
            </div>
          </div>

          {/* Inline Wi-Fi Quick Card */}
          {wifiOpen && (
            <div
              className="absolute right-4 top-14 z-20 w-64 rounded-2xl border p-3.5 shadow-2xl backdrop-blur-xl"
              style={{
                backgroundColor: theme.isDark
                  ? "rgba(22,20,18,0.95)"
                  : "rgba(255,255,255,0.96)",
                borderColor: theme.border,
                color: theme.ink,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: theme.inkMuted }}>
                  Misafir Wi-Fi
                </span>
                <button
                  type="button"
                  onClick={() => setWifiOpen(false)}
                  className="rounded-full p-1 opacity-70 hover:opacity-100"
                  aria-label="Kapat"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1.5 text-sm font-semibold">{venue.wifi_name}</p>
              <div className="mt-2 flex items-center justify-between rounded-xl border px-3 py-2" style={{ borderColor: theme.border }}>
                <code className="font-mono text-xs">{venue.wifi_password}</code>
                <button
                  type="button"
                  onClick={handleCopyWifi}
                  className="text-xs font-semibold"
                  style={{ color: theme.accent }}
                >
                  {wifiCopied ? "Kopyalandı ✓" : "Kopyala"}
                </button>
              </div>
            </div>
          )}

          {/* Venue Title Block */}
          <div className="absolute inset-x-0 bottom-0 px-5 pb-4">
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.26em]"
              style={{ color: theme.accent }}
            >
              {venue.hours} · {lang === "tr" ? "Açık" : "Open Now"}
            </p>
            <h1
              className={`${theme.displayFontClass} mt-1 text-3xl font-semibold leading-[1.04] tracking-tight sm:text-4xl`}
              style={{ color: theme.ink }}
            >
              {venue.name}
            </h1>
            <p className="mt-1 text-xs sm:text-sm" style={{ color: theme.inkMuted }}>
              {venue.subtitle}
            </p>
          </div>
        </div>
      </header>

      {/* ================================================================
          2. SIGNATURE HIGHLIGHTS HORIZONTAL CAROUSEL ("ŞEFİN İMZASI")
         ================================================================ */}
      {featuredItems.length > 0 && !searchQuery && activeCategoryId === "all" && activeTag === "all" && (
        <section className="mt-4" aria-label={lang === "tr" ? "Şefin İmzası" : "Chef's Highlights"}>
          <div className="mb-2.5 flex items-baseline justify-between px-5">
            <h2 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: theme.inkMuted }}>
              <Sparkles className="h-3.5 w-3.5" style={{ color: theme.accent }} />
              {lang === "tr" ? "Şefin İmzası & Öne Çıkanlar" : "Chef's Signature Selection"}
            </h2>
            <span className="text-[11px]" style={{ color: theme.inkMuted }}>
              {featuredItems.length} {lang === "tr" ? "seçki" : "picks"}
            </span>
          </div>

          <div className="no-scrollbar flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pb-3">
            {featuredItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedItem(item)}
                className="group relative w-[78%] max-w-[290px] shrink-0 snap-start overflow-hidden border text-left shadow-[0_14px_34px_-18px_rgba(0,0,0,0.45)] transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98]"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderRadius: theme.radiusCard,
                }}
              >
                <div className="relative h-40 w-full overflow-hidden">
                  <img
                    src={item.image_url || venue.hero_image}
                    alt={lang === "tr" ? item.name_tr : item.name_en || item.name_tr}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <span
                    className="absolute left-3 top-3 rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md"
                    style={{
                      backgroundColor: "rgba(13,12,11,0.62)",
                      color: "#F4EFE6",
                    }}
                  >
                    {lang === "tr" ? "İmza Tabak" : "Signature"}
                  </span>
                  <span
                    className="tabular-price absolute bottom-3 right-3 rounded-full px-3 py-1 font-mono text-xs font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_16px_rgba(0,0,0,0.35)]"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.accentInk,
                    }}
                  >
                    {formatPrice(item.price)}
                  </span>
                </div>
                <div className="p-3.5">
                  <h3 className={`${theme.displayFontClass} line-clamp-1 text-[19px] font-semibold leading-snug`}>
                    {lang === "tr" ? item.name_tr : item.name_en || item.name_tr}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed" style={{ color: theme.inkMuted }}>
                    {lang === "tr" ? item.description_tr : item.description_en || item.description_tr}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ================================================================
          3. STICKY SEARCH + APPLE GLASS CATEGORY SCROLLER + DIETARY FILTERS
         ================================================================ */}
      <div
        className="sticky top-0 z-10 mt-3 border-y py-3 backdrop-blur-2xl backdrop-saturate-180"
        style={{
          backgroundColor: theme.isDark
            ? `${theme.bg}DD`
            : `${theme.bg}E6`,
          borderColor: theme.border,
        }}
      >
        {/* Search bar */}
        <div className="px-5">
          <div
            className="flex items-center gap-2.5 border px-4 py-2.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)] transition-all focus-within:ring-2"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: theme.radiusPill,
              // @ts-expect-error CSS custom ring color
              "--tw-ring-color": `${theme.accent}44`,
            }}
          >
            <Search className="h-4 w-4 shrink-0" style={{ color: theme.inkMuted }} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === "tr"
                  ? "Yemek, kahve veya malzeme ara..."
                  : "Search dishes, coffee, ingredients..."
              }
              className="w-full bg-transparent text-xs outline-none placeholder:opacity-60 sm:text-sm"
              style={{ color: theme.ink }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="rounded-full p-0.5 opacity-70 transition hover:opacity-100 active:scale-90"
                aria-label="Aramayı temizle"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category pills */}
        <nav
          aria-label="Menü Kategorileri"
          className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto px-5"
        >
          <button
            type="button"
            onClick={() => setActiveCategoryId("all")}
            className="shrink-0 border px-4 py-2 text-xs font-semibold transition-all duration-200 active:scale-95"
            style={{
              borderRadius: theme.radiusPill,
              backgroundColor: activeCategoryId === "all" ? theme.ink : theme.surface,
              color: activeCategoryId === "all" ? theme.bg : theme.ink,
              borderColor: activeCategoryId === "all" ? theme.ink : theme.border,
              boxShadow:
                activeCategoryId === "all"
                  ? "0 6px 16px -6px rgba(0,0,0,0.35)"
                  : "0 1px 2px rgba(0,0,0,0.04)",
            }}
          >
            {lang === "tr" ? "Tümü" : "All"}
          </button>
          {bundle.categories.map((cat) => {
            const active = activeCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryId(cat.id)}
                className="shrink-0 border px-4 py-2 text-xs font-semibold transition-all duration-200 active:scale-95"
                style={{
                  borderRadius: theme.radiusPill,
                  backgroundColor: active ? theme.ink : theme.surface,
                  color: active ? theme.bg : theme.ink,
                  borderColor: active ? theme.ink : theme.border,
                  boxShadow: active
                    ? "0 6px 16px -6px rgba(0,0,0,0.35)"
                    : "0 1px 2px rgba(0,0,0,0.04)",
                }}
              >
                {lang === "tr" ? cat.name_tr : cat.name_en || cat.name_tr}
              </button>
            );
          })}
        </nav>

        {/* Micro dietary chips */}
        <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto px-5">
          {FILTER_TAGS.map((tag) => {
            const active = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(active ? "all" : tag)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all duration-150 active:scale-94"
                style={{
                  backgroundColor: active ? theme.accent : theme.badgeBg,
                  color: active ? theme.accentInk : theme.ink,
                  boxShadow: active
                    ? `0 6px 16px -6px ${theme.accent}99`
                    : "none",
                }}
              >
                {tag === "vegan" && <Leaf className="h-3 w-3" />}
                {tag === "spicy" && <Flame className="h-3 w-3" />}
                {TAG_LABELS[tag][lang]}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================
          4. EDITORIAL MENU SECTIONS
         ================================================================ */}
      <main className="space-y-8 px-5 pt-6">
        {groupedCategories.length === 0 ? (
          <div
            className="rounded-2xl border p-8 text-center"
            style={{ borderColor: theme.border, backgroundColor: theme.surface }}
          >
            <UtensilsCrossed className="mx-auto h-6 w-6 opacity-50" />
            <p className="mt-2 text-sm font-medium">
              {lang === "tr"
                ? "Aradığınız kritere uygun ürün bulunamadı."
                : "No dishes match your filter."}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveCategoryId("all");
                setActiveTag("all");
              }}
              className="mt-3 text-xs font-semibold underline"
              style={{ color: theme.accent }}
            >
              {lang === "tr" ? "Filtreleri Temizle" : "Reset Filters"}
            </button>
          </div>
        ) : (
          groupedCategories.map(({ category, items }) => (
            <section key={category.id}>
              <div className="mb-3.5 flex items-baseline justify-between border-b pb-2" style={{ borderColor: theme.border }}>
                <h2 className={`${theme.displayFontClass} text-2xl font-semibold tracking-tight`}>
                  {lang === "tr" ? category.name_tr : category.name_en || category.name_tr}
                </h2>
                <span className="font-mono text-[11px]" style={{ color: theme.inkMuted }}>
                  {String(items.length).padStart(2, "0")}
                </span>
              </div>

              <div className="space-y-3">
                {items.map((item) => {
                  const soldOut = !item.is_available;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className={`group flex w-full items-stretch gap-3.5 border p-3.5 text-left shadow-[0_6px_22px_-14px_rgba(0,0,0,0.28)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.985] ${
                        soldOut ? "opacity-55" : ""
                      }`}
                      style={{
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        borderRadius: theme.radiusCard,
                      }}
                    >
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {soldOut && (
                              <span className="rounded-full bg-rose-600/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-500">
                                {lang === "tr" ? "Tükendi" : "Sold Out"}
                              </span>
                            )}
                            {!soldOut &&
                              item.tags.slice(0, 2).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                  style={{
                                    backgroundColor: theme.badgeBg,
                                    color: theme.accent,
                                  }}
                                >
                                  {TAG_LABELS[tag]?.[lang] || tag}
                                </span>
                              ))}
                          </div>

                          <h3 className="mt-1.5 text-[15px] font-semibold leading-snug">
                            {lang === "tr" ? item.name_tr : item.name_en || item.name_tr}
                          </h3>
                          <p
                            className="mt-1 line-clamp-2 text-xs leading-relaxed"
                            style={{ color: theme.inkMuted }}
                          >
                            {lang === "tr"
                              ? item.description_tr
                              : item.description_en || item.description_tr}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span
                            className="tabular-price font-mono text-sm font-semibold"
                            style={{ color: soldOut ? theme.inkMuted : theme.ink }}
                          >
                            {formatPrice(item.price)}
                          </span>
                          <span
                            className="inline-flex items-center gap-1 text-[11px]"
                            style={{ color: theme.inkMuted }}
                          >
                            <Clock className="h-3 w-3" />
                            {item.prep_minutes} dk
                          </span>
                        </div>
                      </div>

                      {item.image_url && (
                        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl ring-1 ring-inset ring-black/10 sm:h-28 sm:w-28">
                          <img
                            src={item.image_url}
                            alt={item.name_tr}
                            loading="lazy"
                            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                              soldOut ? "grayscale" : ""
                            }`}
                          />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </main>

      {/* ================================================================
          5. VENUE FOOTER & MINARE SIGNATURE
         ================================================================ */}
      <footer
        className="mx-5 mt-10 border-t pt-6 pb-4 text-xs"
        style={{ borderColor: theme.border, color: theme.inkMuted }}
      >
        {venue.address && (
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} />
            {venue.address}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {venue.wifi_name && (
            <button
              type="button"
              onClick={handleCopyWifi}
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-semibold transition active:scale-95"
              style={{
                borderColor: theme.border,
                backgroundColor: theme.surface,
                color: theme.ink,
              }}
            >
              <Wifi className="h-3.5 w-3.5" style={{ color: theme.accent }} />
              {wifiCopied
                ? lang === "tr"
                  ? "Wi-Fi Kopyalandı ✓"
                  : "Wi-Fi Copied ✓"
                : `Wi-Fi: ${venue.wifi_name}`}
            </button>
          )}
          {venue.phone && (
            <a
              href={`tel:${venue.phone.replace(/\s+/g, "")}`}
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-semibold transition active:scale-95"
              style={{
                borderColor: theme.border,
                backgroundColor: theme.surface,
                color: theme.ink,
              }}
            >
              <Phone className="h-3.5 w-3.5" style={{ color: theme.accent }} />
              {lang === "tr" ? "Rezervasyon / Ara" : "Call Venue"}
            </a>
          )}
          {venue.address && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${venue.name} ${venue.address}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-semibold transition active:scale-95"
              style={{
                borderColor: theme.border,
                backgroundColor: theme.surface,
                color: theme.ink,
              }}
            >
              <Navigation className="h-3.5 w-3.5" style={{ color: theme.accent }} />
              {lang === "tr" ? "Yol Tarifi" : "Directions"}
            </a>
          )}
          {venue.google_review_url && (
            <a
              href={venue.google_review_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-semibold transition active:scale-95"
              style={{
                borderColor: theme.border,
                backgroundColor: theme.surface,
                color: theme.ink,
              }}
            >
              <Star className="h-3.5 w-3.5" style={{ color: theme.accent }} />
              {lang === "tr" ? "Puanla" : "Rate Us"}
            </a>
          )}
          <button
            type="button"
            onClick={handleShareMenu}
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-semibold transition active:scale-95"
            style={{
              borderColor: theme.border,
              backgroundColor: theme.surface,
              color: theme.ink,
            }}
          >
            <Share2 className="h-3.5 w-3.5" style={{ color: theme.accent }} />
            {sharedCopied
              ? lang === "tr"
                ? "Link Kopyalandı ✓"
                : "Link Copied ✓"
              : lang === "tr"
                ? "Menüyü Paylaş"
                : "Share Menu"}
          </button>
        </div>

        <div className="mt-6 flex items-center justify-between opacity-75">
          <span>
            {lang === "tr"
              ? "Fiyatlarımıza KDV dahildir."
              : "All prices include VAT."}
          </span>
          <span className="inline-flex items-center gap-1 font-serif-editorial text-xs font-semibold tracking-[0.18em]">
            MİNARE
          </span>
        </div>
      </footer>

      {/* ================================================================
          6. FLOATING APPLE LIQUID-GLASS "GARSON ÇAĞIR" CONCIERGE DOCK
         ================================================================ */}
      <div
        className={`${
          embedded ? "sticky bottom-4" : "fixed bottom-5"
        } inset-x-0 z-20 mx-auto flex max-w-[460px] justify-center px-4 pointer-events-none`}
      >
        <button
          type="button"
          onClick={() => {
            setCallSuccess(null);
            setCallError(null);
            setWaiterOpen(true);
          }}
          className="pointer-events-auto flex w-full items-center justify-between gap-3 rounded-full px-3 py-2.5 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
          style={{
            backgroundColor: theme.isDark
              ? "rgba(24, 24, 27, 0.86)"
              : "rgba(17, 17, 19, 0.9)",
            backdropFilter: "blur(26px) saturate(190%)",
            WebkitBackdropFilter: "blur(26px) saturate(190%)",
            color: "#FAFAFA",
            border: "0.5px solid rgba(255,255,255,0.18)",
            boxShadow:
              "inset 0 0.5px 0 rgba(255,255,255,0.24), 0 20px 44px -12px rgba(0,0,0,0.55), 0 4px 12px rgba(0,0,0,0.25)",
          }}
        >
          <span className="flex items-center gap-3">
            <span
              className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-md"
              style={{
                backgroundColor: theme.accent,
                color: theme.accentInk,
              }}
            >
              <span
                className="animate-soft-ring absolute inset-0 rounded-full border-2"
                style={{ borderColor: theme.accent }}
                aria-hidden="true"
              />
              <BellRing className="h-4.5 w-4.5" />
            </span>
            <span className="text-left leading-tight">
              <span className="block text-[14.5px] font-semibold tracking-tight text-white">
                {lang === "tr" ? "Garson Çağır" : "Call Waiter"}
              </span>
              <span className="block text-[11px] text-white/65">
                {lang === "tr"
                  ? "Sipariş, hesap veya servis talebi"
                  : "Order, bill, or table assistance"}
              </span>
            </span>
          </span>
          <span className="shrink-0 whitespace-nowrap rounded-full border border-white/12 bg-white/10 px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-wide text-white">
            {tableLabel}
          </span>
        </button>
      </div>

      {/* ================================================================
          7. DISH DETAIL BOTTOM SHEET (Native <dialog> per Modern Web Guidance)
         ================================================================ */}
      <ModalSheet
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        ariaLabel={selectedItem?.name_tr || "Ürün Detayı"}
      >
        {selectedItem && (
          <div
            className="overflow-hidden rounded-t-[30px] border shadow-2xl sm:rounded-[30px]"
            style={{
              backgroundColor: theme.surface,
              color: theme.ink,
              borderColor: theme.border,
            }}
          >
            <div className="relative h-64 w-full sm:h-68">
              {/* Mobile drag handle indicator */}
              <div className="pointer-events-none absolute left-1/2 top-2.5 z-10 h-1 w-10 -translate-x-1/2 rounded-full bg-white/55 sm:hidden" />
              <img
                src={selectedItem.image_url || venue.hero_image}
                alt={selectedItem.name_tr}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/25" />
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                autoFocus
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition hover:bg-black/75"
                aria-label="Kapat"
              >
                <X className="h-4 w-4" />
              </button>
              <span
                className="tabular-price absolute bottom-4 right-4 rounded-full px-3.5 py-1.5 font-mono text-sm font-bold shadow-lg"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentInk,
                }}
              >
                {formatPrice(selectedItem.price)}
              </span>
            </div>

            <div className="max-h-[52dvh] overflow-y-auto p-5 sm:p-6">
              <div className="flex flex-wrap gap-1.5">
                {!selectedItem.is_available && (
                  <span className="rounded-full bg-rose-600/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-500">
                    {lang === "tr" ? "Şu An Tükendi" : "Currently Sold Out"}
                  </span>
                )}
                {selectedItem.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: theme.badgeBg,
                      color: theme.accent,
                    }}
                  >
                    {TAG_LABELS[tag]?.[lang] || tag}
                  </span>
                ))}
              </div>

              <h1 className={`${theme.displayFontClass} mt-2 text-2xl font-semibold sm:text-3xl`}>
                {lang === "tr"
                  ? selectedItem.name_tr
                  : selectedItem.name_en || selectedItem.name_tr}
              </h1>

              <p className="mt-2 text-sm leading-relaxed" style={{ color: theme.inkMuted }}>
                {lang === "tr"
                  ? selectedItem.description_tr
                  : selectedItem.description_en || selectedItem.description_tr}
              </p>

              {/* Nutrition & Prep Meta */}
              <div
                className="mt-4 flex flex-wrap gap-3 border-y py-3 text-xs"
                style={{ borderColor: theme.border, color: theme.inkMuted }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" style={{ color: theme.accent }} />
                  {lang === "tr"
                    ? `Hazırlama: ~${selectedItem.prep_minutes} dk`
                    : `Prep: ~${selectedItem.prep_minutes} min`}
                </span>
                {selectedItem.calories ? (
                  <span>· {selectedItem.calories} kcal</span>
                ) : null}
                {selectedItem.allergens.length > 0 && (
                  <span>
                    · {lang === "tr" ? "Alerjen:" : "Allergens:"}{" "}
                    <strong style={{ color: theme.ink }}>
                      {selectedItem.allergens.join(", ")}
                    </strong>
                  </span>
                )}
              </div>

              {/* Cross-sell Pairing Recommendation */}
              {pairedItem && pairedItem.is_available && (
                <div className="mt-4">
                  <p
                    className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]"
                    style={{ color: theme.inkMuted }}
                  >
                    {lang === "tr" ? "Yanına Çok Yakışır" : "Pairs Beautifully With"}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(pairedItem)}
                    className="flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition hover:opacity-90"
                    style={{
                      borderColor: theme.border,
                      backgroundColor: theme.surfaceElevated,
                    }}
                  >
                    <img
                      src={pairedItem.image_url || venue.hero_image}
                      alt={pairedItem.name_tr}
                      className="h-12 w-12 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">
                        {lang === "tr"
                          ? pairedItem.name_tr
                          : pairedItem.name_en || pairedItem.name_tr}
                      </p>
                      <p className="font-mono text-xs" style={{ color: theme.accent }}>
                        {formatPrice(pairedItem.price)}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 opacity-60" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  const dishName = selectedItem.name_tr;
                  setSelectedItem(null);
                  setRequestType("order");
                  setWaiterNote(`${dishName} hakkında / sipariş`);
                  setCallSuccess(null);
                  setCallError(null);
                  setWaiterOpen(true);
                }}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold transition-all duration-200 hover:brightness-105 active:scale-[0.97]"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentInk,
                  boxShadow: `inset 0 0.5px 0 rgba(255,255,255,0.4), 0 12px 26px -8px ${theme.accent}88`,
                }}
              >
                <BellRing className="h-4 w-4" />
                {lang === "tr"
                  ? "Sipariş İçin Garson Çağır"
                  : "Call Waiter to Order"}
              </button>
            </div>
          </div>
        )}
      </ModalSheet>

      {/* ================================================================
          8. WAITER CALL BOTTOM SHEET
         ================================================================ */}
      <ModalSheet
        open={waiterOpen}
        onClose={() => setWaiterOpen(false)}
        ariaLabel="Garson Çağır"
      >
        <div
          className="overflow-hidden rounded-t-[30px] border p-5 shadow-2xl sm:rounded-[30px] sm:p-6"
          style={{
            backgroundColor: theme.surface,
            color: theme.ink,
            borderColor: theme.border,
          }}
        >
          {/* Mobile drag handle indicator */}
          <div className="mx-auto mb-4 h-1 w-10 rounded-full opacity-25 sm:hidden" style={{ backgroundColor: theme.ink }} />
          <div className="flex items-center justify-between">
            <div>
              <p
                className="text-[10px] font-semibold uppercase tracking-[0.22em]"
                style={{ color: theme.accent }}
              >
                {venue.name}
              </p>
              <h1 className={`${theme.displayFontClass} text-2xl font-semibold`}>
                {lang === "tr" ? "Garson Çağır" : "Call Waiter"}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setWaiterOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full border"
              style={{ borderColor: theme.border }}
              aria-label="Kapat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {callSuccess ? (
            <div className="py-8 text-center">
              <div
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-full"
                style={{ backgroundColor: theme.badgeBg, color: theme.accent }}
              >
                <Check className="h-7 w-7" />
              </div>
              <h2 className={`${theme.displayFontClass} mt-4 text-2xl font-semibold`}>
                {lang === "tr" ? "Çağrınız İletildi" : "Waiter Notified"}
              </h2>
              <p className="mx-auto mt-2 max-w-xs text-sm" style={{ color: theme.inkMuted }}>
                {callSuccess}
              </p>
              <button
                type="button"
                onClick={() => setWaiterOpen(false)}
                className="mt-6 rounded-full px-6 py-2.5 text-xs font-bold"
                style={{
                  backgroundColor: theme.ink,
                  color: theme.bg,
                }}
              >
                {lang === "tr" ? "Menüye Dön" : "Back to Menu"}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSendWaiterCall} className="mt-4 space-y-4">
              {/* Table Picker */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold" style={{ color: theme.inkMuted }}>
                  {lang === "tr" ? "Masanız" : "Your Table"}
                </label>
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {Array.from({ length: Math.min(venue.table_count, 20) }, (_, idx) => {
                    const label = `Masa ${String(idx + 1).padStart(2, "0")}`;
                    const selected = tableLabel === label;
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setTableLabel(label)}
                        className="shrink-0 rounded-full border px-3 py-1.5 font-mono text-xs font-semibold transition"
                        style={{
                          backgroundColor: selected ? theme.ink : "transparent",
                          color: selected ? theme.bg : theme.ink,
                          borderColor: selected ? theme.ink : theme.border,
                        }}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Request Types — Apple Checkout Radio Cards */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(["order", "bill", "water", "general"] as WaiterRequestType[]).map(
                  (type) => {
                    const active = requestType === type;
                    const meta = WAITER_REQUEST_LABELS[type];
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setRequestType(type)}
                        className="relative rounded-2xl border p-3.5 text-left transition-all duration-150 active:scale-[0.97]"
                        style={{
                          borderColor: active ? theme.accent : theme.border,
                          backgroundColor: active
                            ? theme.badgeBg
                            : theme.surfaceElevated,
                          boxShadow: active
                            ? `0 0 0 1px ${theme.accent}`
                            : "none",
                        }}
                      >
                        <span
                          className="absolute right-3 top-3 flex h-4.5 w-4.5 items-center justify-center rounded-full border transition-all"
                          style={{
                            borderColor: active ? theme.accent : theme.border,
                            backgroundColor: active ? theme.accent : "transparent",
                            color: theme.accentInk,
                          }}
                        >
                          {active && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                        <p className="pr-6 text-xs font-bold">{meta[lang]}</p>
                        <p className="mt-0.5 text-[11px] leading-snug" style={{ color: theme.inkMuted }}>
                          {lang === "tr" ? meta.descTr : meta.descEn}
                        </p>
                      </button>
                    );
                  }
                )}
              </div>

              {/* Optional Note */}
              <div>
                <input
                  type="text"
                  value={waiterNote}
                  onChange={(e) => setWaiterNote(e.target.value)}
                  placeholder={
                    lang === "tr"
                      ? "Kısa not (opsiyonel — ör. POS cihazı lütfen)"
                      : "Optional note (e.g. card machine please)"
                  }
                  className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-xs outline-none"
                  style={{ borderColor: theme.border, color: theme.ink }}
                />
              </div>

              {callError && (
                <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-500">
                  {callError}
                </p>
              )}

              <button
                type="submit"
                disabled={callingWaiter}
                className="flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold transition-all duration-200 hover:brightness-105 active:scale-[0.97] disabled:opacity-60"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentInk,
                  boxShadow: `inset 0 0.5px 0 rgba(255,255,255,0.4), 0 12px 26px -8px ${theme.accent}88`,
                }}
              >
                <BellRing className="h-4 w-4" />
                {callingWaiter
                  ? lang === "tr"
                    ? "İletiliyor..."
                    : "Sending..."
                  : lang === "tr"
                    ? `${tableLabel} · Garsonu Çağır`
                    : `${tableLabel} · Send Request`}
              </button>
            </form>
          )}
        </div>
      </ModalSheet>
    </div>
  );
}
