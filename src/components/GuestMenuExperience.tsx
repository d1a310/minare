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
  Megaphone,
  Navigation,
  Phone,
  Plus,
  ReceiptText,
  Search,
  Share2,
  Sparkles,
  Star,
  UtensilsCrossed,
  Wand2,
  Wifi,
  X,
} from "lucide-react";
import {
  createWaiterCall,
  formatCategoryHours,
  getVenueBaseUrl,
  getVenueBundleBySlug,
  getWaiterCallById,
  isCategoryActiveNow,
  subscribeVenueRealtime,
  trackMenuItemView,
  trackVenueView,
} from "@/lib/store";
import { playGuestStatusPing, unlockAudioContext } from "@/lib/audio";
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
  WaiterCall,
  WaiterRequestType,
} from "@/lib/types";
import { ModalSheet } from "./ModalSheet";
import { MinareLogo } from "./MinareLogo";
import { ChefStoriesBar } from "./menu/ChefStoriesBar";
import { ChefMatchmakerModal } from "./menu/ChefMatchmakerModal";
import { LiveCallTrackerBanner } from "./menu/LiveCallTrackerBanner";
import { ReviewShieldModal } from "./menu/ReviewShieldModal";
import { TableTrayModal } from "./menu/TableTrayModal";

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
  const viewedItemIdsRef = useRef<Set<string>>(new Set());
  const [currentHour, setCurrentHour] = useState<number | null>(null);
  const [requestType, setRequestType] = useState<WaiterRequestType>("order");
  const [waiterNote, setWaiterNote] = useState("");
  const [callingWaiter, setCallingWaiter] = useState(false);
  const [callSuccess, setCallSuccess] = useState<string | null>(null);
  const [callError, setCallError] = useState<string | null>(null);
  const [activeCall, setActiveCall] = useState<WaiterCall | null>(null);
  const lastActiveStatusRef = useRef<string | null>(null);

  // Wi-Fi popover, Share, Table Tray, Matchmaker & Review Shield state
  const [wifiOpen, setWifiOpen] = useState(false);
  const [wifiCopied, setWifiCopied] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);
  const [trayQuantities, setTrayQuantities] = useState<Record<string, number>>({});
  const [trayOpen, setTrayOpen] = useState(false);
  const [matchmakerOpen, setMatchmakerOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const loadBundle = useCallback(async () => {
    const data = await getVenueBundleBySlug(slug);
    setBundle(data);
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    void loadBundle();
  }, [loadBundle]);

  useEffect(() => {
    setCurrentHour(new Date().getHours());
  }, []);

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

  // Restore active waiter call tracker across page refresh (if still active)
  useEffect(() => {
    const venueId = bundle?.venue.id;
    if (!venueId || embedded || typeof window === "undefined") return;
    const savedCallId = window.sessionStorage.getItem(`minare_active_call_${venueId}`);
    if (!savedCallId) return;
    void getWaiterCallById(venueId, savedCallId).then((found) => {
      if (!found || found.status === "resolved") {
        window.sessionStorage.removeItem(`minare_active_call_${venueId}`);
        return;
      }
      lastActiveStatusRef.current = found.status;
      setActiveCall(found);
    });
  }, [bundle?.venue.id, embedded]);

  // Live poll + Realtime sync for active guest call status (pending -> acknowledged -> preparing -> resolved)
  useEffect(() => {
    const venueId = bundle?.venue.id;
    const callId = activeCall?.id;
    if (!venueId || !callId || activeCall.status === "resolved") return;

    let cancelled = false;
    const syncCall = async () => {
      const fresh = await getWaiterCallById(venueId, callId);
      if (cancelled || !fresh) return;
      if (
        lastActiveStatusRef.current &&
        fresh.status !== lastActiveStatusRef.current
      ) {
        playGuestStatusPing();
      }
      lastActiveStatusRef.current = fresh.status;
      setActiveCall(fresh);
      if (fresh.status === "resolved" && typeof window !== "undefined") {
        window.sessionStorage.removeItem(`minare_active_call_${venueId}`);
      }
    };

    const pollId = window.setInterval(() => {
      void syncCall();
    }, 3500);

    return () => {
      cancelled = true;
      window.clearInterval(pollId);
    };
  }, [bundle?.venue.id, activeCall?.id, activeCall?.status]);

  // Sync activeCall immediately whenever bundle reloads via Realtime
  useEffect(() => {
    if (!activeCall || !bundle) return;
    const updated = bundle.waiterCalls.find((c) => c.id === activeCall.id);
    if (!updated || updated.status === activeCall.status) return;
    if (
      lastActiveStatusRef.current &&
      updated.status !== lastActiveStatusRef.current
    ) {
      playGuestStatusPing();
    }
    lastActiveStatusRef.current = updated.status;
    setActiveCall(updated);
    if (updated.status === "resolved" && typeof window !== "undefined") {
      window.sessionStorage.removeItem(`minare_active_call_${bundle.venue.id}`);
    }
  }, [bundle, activeCall]);

  // Auto-hide resolved banner gracefully after 12 seconds
  useEffect(() => {
    if (activeCall?.status !== "resolved") return;
    const t = window.setTimeout(() => {
      setActiveCall(null);
      lastActiveStatusRef.current = null;
    }, 12000);
    return () => window.clearTimeout(t);
  }, [activeCall?.status]);

  // Stable Realtime subscription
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
    return bundle.items.filter(
      (i) => i.is_featured && i.is_available && Boolean(i.image_url?.trim())
    );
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
        const hay =
          `${item.name_tr} ${item.name_en} ${item.description_tr} ${item.description_en}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [bundle, activeCategoryId, activeTag, searchQuery]);

  const sortedCategories = useMemo(() => {
    if (!bundle) return [];
    const list = [...bundle.categories];
    if (currentHour === null) {
      return list.sort((a, b) => a.sort_order - b.sort_order);
    }
    return list.sort((a, b) => {
      const activeA = isCategoryActiveNow(a, currentHour);
      const activeB = isCategoryActiveNow(b, currentHour);
      if (activeA !== activeB) return activeA ? -1 : 1;
      return a.sort_order - b.sort_order;
    });
  }, [bundle, currentHour]);

  const groupedCategories = useMemo(() => {
    if (!bundle) return [];
    return sortedCategories
      .map((cat) => ({
        category: cat,
        items: filteredItems.filter((it) => it.category_id === cat.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [bundle, sortedCategories, filteredItems]);

  const handleOpenDish = useCallback(
    (item: MenuItem) => {
      setSelectedItem(item);
      if (
        !embedded &&
        bundle &&
        !viewedItemIdsRef.current.has(item.id)
      ) {
        viewedItemIdsRef.current.add(item.id);
        void trackMenuItemView(bundle.venue.id, item.id, item.view_count);
      }
    },
    [bundle, embedded]
  );

  const handleChangeTrayQty = useCallback((itemId: string, delta: number) => {
    setTrayQuantities((prev) => {
      const nextQty = Math.max(0, (prev[itemId] || 0) + delta);
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: nextQty };
    });
  }, []);

  const handleAddToTray = useCallback(
    (item: MenuItem) => {
      if (!item.is_available) return;
      handleChangeTrayQty(item.id, 1);
    },
    [handleChangeTrayQty]
  );

  const traySummary = useMemo(() => {
    if (!bundle) return { count: 0, total: 0 };
    let count = 0;
    let total = 0;
    for (const item of bundle.items) {
      const qty = trayQuantities[item.id] || 0;
      if (qty > 0) {
        count += qty;
        total += item.price * qty;
      }
    }
    return { count, total };
  }, [bundle, trayQuantities]);

  const openWaiterWithNote = useCallback(
    (note: string, type: WaiterRequestType = "order") => {
      setRequestType(type);
      setWaiterNote(note);
      setCallSuccess(null);
      setCallError(null);
      setWaiterOpen(true);
    },
    []
  );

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
    const baseUrl = getVenueBaseUrl(bundle.venue, window.location.origin);
    const shareUrl = `${baseUrl}/${bundle.venue.slug}`;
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
    unlockAudioContext();
    setCallingWaiter(true);
    setCallError(null);
    try {
      const created = await createWaiterCall({
        venueId: bundle.venue.id,
        venueSlug: bundle.venue.slug,
        tableLabel,
        requestType,
        note: waiterNote,
      });
      lastActiveStatusRef.current = created.status;
      setActiveCall(created);
      if (!embedded && typeof window !== "undefined") {
        window.sessionStorage.setItem(
          `minare_active_call_${bundle.venue.id}`,
          created.id
        );
      }
      setCallSuccess(
        lang === "tr"
          ? `${tableLabel} için talebiniz ekibimize iletildi. Aşağıdaki canlı takip çubuğundan anlık durumu izleyebilirsiniz.`
          : `Request sent for ${tableLabel}. Track live status in the bar below.`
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
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 bg-[#F4F2EE] p-8 text-center text-[#111111]">
        <MinareLogo />
        <h1 className="font-serif-editorial text-3xl font-semibold">
          Mekan bulunamadı
        </h1>
        <p className="max-w-sm text-sm text-[#6E6D6A]">
          Bu QR koda ait menü henüz yayında değil veya adres değişmiş olabilir.
        </p>
      </div>
    );
  }

  const { venue } = bundle;
  const layout = theme.layout;
  const formatPrice = (price: number) =>
    `${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(price)} ${venue.currency}`;

  // Subtle semantic quick-add button rendered as a sibling inside each card container
  const renderQuickAddBtn = (item: MenuItem, positionClass: string) => {
    if (!item.is_available) return null;
    const qty = trayQuantities[item.id] || 0;
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleAddToTray(item);
        }}
        aria-label={`${item.name_tr} listeme ekle`}
        className={`absolute z-10 inline-flex items-center justify-center font-mono text-[11px] font-bold shadow-md backdrop-blur-md transition-all duration-150 active:scale-90 ${
          qty > 0 ? "h-7 gap-0.5 px-2" : "h-7 w-7"
        } ${positionClass}`}
        style={{
          borderRadius: layout === "swiss" ? "4px" : "999px",
          backgroundColor:
            qty > 0
              ? theme.accent
              : theme.isDark
                ? "rgba(18,18,20,0.78)"
                : "rgba(255,255,255,0.92)",
          color: qty > 0 ? theme.accentInk : theme.ink,
          border: `1px solid ${qty > 0 ? theme.accent : theme.border}`,
        }}
      >
        {qty > 0 ? (
          <>
            <Check className="h-3 w-3 stroke-[3]" />
            {qty}
          </>
        ) : (
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
        )}
      </button>
    );
  };

  // Reusable floating top utility strip (adapts cleanly to dark/light header)
  const renderUtilityBar = (overPhoto: boolean) => (
    <div
      className={`flex items-center justify-between px-4 ${
        overPhoto
          ? `absolute inset-x-0 top-0 z-10 ${embedded ? "pt-9" : "pt-4"}`
          : `${embedded ? "pt-9 pb-2" : "pt-4 pb-2"}`
      }`}
    >
      <span
        className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold tracking-wide backdrop-blur-xl"
        style={
          overPhoto
            ? {
                backgroundColor: "rgba(0,0,0,0.45)",
                borderColor: "rgba(255,255,255,0.22)",
                color: "#FFFFFF",
              }
            : {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.ink,
              }
        }
      >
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
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold backdrop-blur-xl transition active:scale-94"
            style={
              overPhoto
                ? {
                    backgroundColor: "rgba(0,0,0,0.45)",
                    borderColor: "rgba(255,255,255,0.22)",
                    color: "#FFFFFF",
                  }
                : {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.ink,
                  }
            }
            aria-label="Wi-Fi Bilgileri"
          >
            <Wifi className="h-3.5 w-3.5" />
            Wi-Fi
          </button>
        )}
        <button
          type="button"
          onClick={() => setLang((prev) => (prev === "tr" ? "en" : "tr"))}
          className="inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-[11px] font-bold tracking-wider backdrop-blur-xl transition active:scale-94"
          style={
            overPhoto
              ? {
                  backgroundColor: "rgba(0,0,0,0.45)",
                  borderColor: "rgba(255,255,255,0.22)",
                  color: "#FFFFFF",
                }
              : {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  color: theme.ink,
                }
          }
          aria-label="Dil Değiştir"
        >
          <Globe className="h-3.5 w-3.5" />
          {lang === "tr" ? "EN" : "TR"}
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="relative min-h-full pb-28 transition-colors duration-300"
      style={{
        backgroundColor: theme.bg,
        color: theme.ink,
      }}
    >
      {/* Inline Wi-Fi Popover (Shared Across All 6 Architectures) */}
      {wifiOpen && (
        <div
          className="fixed right-5 top-16 z-40 w-64 rounded-2xl border p-3.5 shadow-2xl backdrop-blur-2xl"
          style={{
            backgroundColor: theme.isDark
              ? "rgba(20,20,22,0.96)"
              : "rgba(255,255,255,0.97)",
            borderColor: theme.border,
            color: theme.ink,
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.16em]"
              style={{ color: theme.inkMuted }}
            >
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
          <div
            className="mt-2 flex items-center justify-between rounded-xl border px-3 py-2"
            style={{ borderColor: theme.border }}
          >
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

      {/* ================================================================
          1. SIX RADICALLY DISTINCT HERO ARCHITECTURES
         ================================================================ */}
      {layout === "michelin" && (
        /* 1A. ATELIER — Dark Michelin Monolith with Centered Gold Ornament */
        <header className="relative overflow-hidden">
          <div className={`relative w-full ${embedded ? "h-64" : "h-84"}`}>
            <img
              src={venue.hero_image || "/images/sira-hero.jpg"}
              alt={venue.name}
              className="h-full w-full object-cover"
              fetchPriority="high"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(9,9,11,0.52) 0%, rgba(9,9,11,0.28) 38%, rgba(9,9,11,0.86) 78%, #09090B 100%)",
              }}
            />
            {renderUtilityBar(true)}
            <div className="absolute inset-x-0 bottom-0 px-6 pb-5 text-center">
              <p
                className="text-[10px] font-semibold uppercase tracking-[0.34em]"
                style={{ color: theme.accent }}
              >
                ◆ {venue.hours} · {lang === "tr" ? "AÇIK" : "OPEN"} ◆
              </p>
              <h1
                className={`${theme.displayFontClass} mt-1.5 text-4xl font-semibold italic leading-[1.02] tracking-tight`}
              >
                {venue.name}
              </h1>
              <p
                className="mx-auto mt-1.5 max-w-xs text-xs"
                style={{ color: theme.inkMuted }}
              >
                {venue.subtitle}
              </p>
              <div
                className="mx-auto mt-4 h-px w-16"
                style={{ backgroundColor: theme.accent }}
              />
            </div>
          </div>
        </header>
      )}

      {layout === "magazine" && (
        /* 1B. ROASTERY — Framed Kinfolk Editorial Print Magazine Cover */
        <header className="pb-2">
          {renderUtilityBar(false)}
          <div className="px-5 pt-2">
            <div
              className="flex items-center justify-between border-y py-2 text-[10px] font-semibold uppercase tracking-[0.22em]"
              style={{ borderColor: theme.border, color: theme.inkMuted }}
            >
              <span>{lang === "tr" ? "SEÇKİ · GÜNLÜK MENÜ" : "EDITION · DAILY MENU"}</span>
              <span style={{ color: theme.accent }}>{venue.hours}</span>
            </div>
            <h1
              className={`${theme.displayFontClass} mt-3 text-[34px] font-semibold leading-[1.03] tracking-tight`}
            >
              {venue.name}
            </h1>
            <p className="mt-1 text-xs" style={{ color: theme.inkMuted }}>
              {venue.subtitle}
            </p>
            <div
              className="mt-4 overflow-hidden rounded-[26px] border p-1.5 shadow-[0_14px_34px_-18px_rgba(31,24,20,0.28)]"
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
            >
              <div className={`overflow-hidden rounded-[20px] ${embedded ? "h-40" : "h-52"}`}>
                <img
                  src={venue.hero_image || "/images/nora-hero.jpg"}
                  alt={venue.name}
                  className="h-full w-full object-cover"
                  fetchPriority="high"
                />
              </div>
            </div>
          </div>
        </header>
      )}

      {layout === "swiss" && (
        /* 1C. BISTRO — High-Contrast Swiss Poster Typography & Sharp 2px Rules */
        <header className="border-b-2" style={{ borderColor: theme.ink }}>
          {renderUtilityBar(false)}
          <div className="px-5 pb-5 pt-2">
            <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.18em]">
              <span
                className="px-2 py-0.5"
                style={{ backgroundColor: theme.accent, color: theme.accentInk }}
              >
                OPEN // {venue.hours}
              </span>
              <span style={{ color: theme.inkMuted }}>NO. {tableLabel.toUpperCase()}</span>
            </div>
            <h1
              className={`${theme.displayFontClass} mt-3 text-[38px] font-extrabold uppercase leading-[0.94] tracking-[-0.04em]`}
            >
              {venue.name}
            </h1>
            <p
              className="mt-2 border-l-2 pl-3 text-xs font-medium"
              style={{ borderColor: theme.accent, color: theme.inkMuted }}
            >
              {venue.subtitle}
            </p>
            <div
              className={`mt-4 overflow-hidden border-2 ${embedded ? "h-36" : "h-48"}`}
              style={{ borderColor: theme.ink }}
            >
              <img
                src={venue.hero_image || "/images/fume-hero.jpg"}
                alt={venue.name}
                className="h-full w-full object-cover"
                fetchPriority="high"
              />
            </div>
          </div>
        </header>
      )}

      {layout === "coastal" && (
        /* 1D. EGE — Sun-Drenched Whitewashed Mediterranean Archway Portal */
        <header className="pb-3">
          {renderUtilityBar(false)}
          <div className="px-6 pt-3 text-center">
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.28em]"
              style={{ color: theme.accent }}
            >
              {venue.hours} · {lang === "tr" ? "SAHİL SOFRASI" : "COASTAL TABLE"}
            </p>
            <h1
              className={`${theme.displayFontClass} mt-1.5 text-4xl font-semibold leading-[1.02] tracking-tight`}
            >
              {venue.name}
            </h1>
            <p className="mt-1 text-xs" style={{ color: theme.inkMuted }}>
              {venue.subtitle}
            </p>
            {/* Sculpted Mediterranean Archway Frame */}
            <div
              className="mx-auto mt-5 max-w-[310px] overflow-hidden rounded-t-[160px] rounded-b-[20px] border-2 p-2 shadow-[0_20px_44px_-20px_rgba(18,75,148,0.28)]"
              style={{
                borderColor: `${theme.accent}38`,
                backgroundColor: theme.surface,
              }}
            >
              <div
                className={`overflow-hidden rounded-t-[150px] rounded-b-[14px] ${
                  embedded ? "h-44" : "h-56"
                }`}
              >
                <img
                  src={venue.hero_image || "/images/sira-hero.jpg"}
                  alt={venue.name}
                  className="h-full w-full object-cover"
                  fetchPriority="high"
                />
              </div>
            </div>
          </div>
        </header>
      )}

      {layout === "botanical" && (
        /* 1E. BOTANİK — Emerald Conservatory Framed Sanctuary Card */
        <header className="pb-3">
          {renderUtilityBar(false)}
          <div className="px-4 pt-2">
            <div
              className="relative overflow-hidden rounded-[28px] border p-2"
              style={{
                borderColor: theme.border,
                backgroundColor: theme.surface,
              }}
            >
              <div
                className={`relative overflow-hidden rounded-[22px] ${
                  embedded ? "h-52" : "h-64"
                }`}
              >
                <img
                  src={venue.hero_image || "/images/sira-hero.jpg"}
                  alt={venue.name}
                  className="h-full w-full object-cover"
                  fetchPriority="high"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(10,25,20,0.18) 0%, rgba(10,25,20,0.88) 100%)",
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] backdrop-blur-md"
                    style={{
                      borderColor: `${theme.accent}66`,
                      backgroundColor: "rgba(10,25,20,0.55)",
                      color: theme.accent,
                    }}
                  >
                    <Leaf className="h-3 w-3" />
                    {venue.hours}
                  </span>
                  <h1
                    className={`${theme.displayFontClass} mt-2.5 text-3xl font-semibold leading-tight text-[#F2EFE6]`}
                  >
                    {venue.name}
                  </h1>
                  <p className="mt-1 text-xs text-[#C5D5CE]">{venue.subtitle}</p>
                </div>
              </div>
            </div>
          </div>
        </header>
      )}

      {layout === "maison" && (
        /* 1F. MAISON — Parisian Patisserie Silk Medallion Header */
        <header className="pb-3">
          {renderUtilityBar(false)}
          <div className="px-6 pt-3 text-center">
            <div
              className="mx-auto inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.26em]"
              style={{
                borderColor: `${theme.accent}44`,
                color: theme.accent,
                backgroundColor: theme.surface,
              }}
            >
              ✦ MAISON · {venue.hours} ✦
            </div>

            {/* Centered Parisian Oval Medallion Photo */}
            <div
              className="mx-auto mt-4 h-36 w-52 overflow-hidden rounded-full border p-1.5 shadow-[0_18px_40px_-18px_rgba(163,72,94,0.32)]"
              style={{
                borderColor: `${theme.accent}55`,
                backgroundColor: theme.surface,
              }}
            >
              <img
                src={venue.hero_image || "/images/nora-cheesecake.jpg"}
                alt={venue.name}
                className="h-full w-full rounded-full object-cover"
                fetchPriority="high"
              />
            </div>

            <h1
              className={`${theme.displayFontClass} mt-4 text-4xl font-semibold italic leading-none tracking-tight`}
            >
              {venue.name}
            </h1>
            <p className="mt-1.5 text-xs" style={{ color: theme.inkMuted }}>
              {venue.subtitle}
            </p>
          </div>
        </header>
      )}

      {/* ================================================================
          1.5 DAILY ANNOUNCEMENT / SPECIAL OFFER RIBBON
         ================================================================ */}
      {venue.announcement_enabled && venue.announcement_text?.trim() && (
        <div className="mt-3 px-5">
          <div
            className={`flex items-start gap-2.5 px-3.5 py-2.5 text-xs leading-snug ${
              layout === "swiss" ? "border-2" : "border"
            }`}
            style={{
              borderRadius: layout === "swiss" ? "4px" : "18px",
              backgroundColor:
                layout === "swiss" ? theme.ink : theme.badgeBg,
              borderColor:
                layout === "swiss" ? theme.ink : `${theme.accent}44`,
              color: layout === "swiss" ? "#FFFFFF" : theme.ink,
            }}
          >
            <span
              className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: theme.accent,
                color: theme.accentInk,
              }}
            >
              <Megaphone className="h-3 w-3" />
            </span>
            <p className="font-medium leading-relaxed">
              {venue.announcement_text}
            </p>
          </div>
        </div>
      )}

      {/* ================================================================
          1.7 CHEF'S STORIES (INSTAGRAM-STYLE INTERACTIVE STORY RINGS)
         ================================================================ */}
      {!searchQuery && activeCategoryId === "all" && activeTag === "all" && (
        <ChefStoriesBar
          venue={venue}
          items={bundle.items}
          theme={theme}
          lang={lang}
          trayQuantities={trayQuantities}
          onAddToTray={handleAddToTray}
          onAskWaiter={(item) =>
            openWaiterWithNote(`${item.name_tr} hakkında / sipariş`)
          }
          onOpenDetail={handleOpenDish}
          embedded={embedded}
        />
      )}

      {/* ================================================================
          2. SIGNATURE HIGHLIGHTS CAROUSEL (Tailored to Theme)
         ================================================================ */}
      {featuredItems.length > 0 &&
        !searchQuery &&
        activeCategoryId === "all" &&
        activeTag === "all" && (
          <section
            className="mt-4"
            aria-label={lang === "tr" ? "Şefin İmzası" : "Chef's Highlights"}
          >
            <div className="mb-2.5 flex items-baseline justify-between px-5">
              <h2
                className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em]"
                style={{ color: theme.inkMuted }}
              >
                <Sparkles className="h-3.5 w-3.5" style={{ color: theme.accent }} />
                {lang === "tr"
                  ? "Şefin İmzası & Öne Çıkanlar"
                  : "Chef's Signature Selection"}
              </h2>
              <span className="font-mono text-[11px]" style={{ color: theme.inkMuted }}>
                {featuredItems.length} {lang === "tr" ? "seçki" : "picks"}
              </span>
            </div>

            <div className="no-scrollbar flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pb-3">
              {featuredItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenDish(item)}
                  className={`group relative w-[78%] max-w-[286px] shrink-0 snap-start overflow-hidden text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] ${
                    layout === "swiss"
                      ? "border-2 shadow-none"
                      : "border shadow-[0_14px_34px_-18px_rgba(0,0,0,0.3)]"
                  }`}
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: layout === "swiss" ? theme.ink : theme.border,
                    borderRadius: theme.radiusCard,
                  }}
                >
                  <div className="relative h-38 w-full overflow-hidden">
                    <img
                      src={item.image_url || venue.hero_image}
                      alt={lang === "tr" ? item.name_tr : item.name_en || item.name_tr}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/10 to-transparent" />
                    <span
                      className="absolute left-3 top-3 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md"
                      style={{
                        borderRadius: theme.radiusPill,
                        backgroundColor:
                          layout === "swiss"
                            ? theme.ink
                            : "rgba(13,12,11,0.62)",
                        color: "#FFFFFF",
                      }}
                    >
                      {lang === "tr" ? "İmza" : "Signature"}
                    </span>
                    <span
                      className="tabular-price absolute bottom-3 right-3 px-3 py-1 font-mono text-xs font-bold shadow-md"
                      style={{
                        borderRadius: theme.radiusPill,
                        backgroundColor: theme.accent,
                        color: theme.accentInk,
                      }}
                    >
                      {formatPrice(item.price)}
                    </span>
                  </div>
                  <div className="p-3.5">
                    <h3
                      className={`${theme.displayFontClass} line-clamp-1 text-[18px] font-semibold leading-snug ${
                        layout === "swiss" ? "uppercase tracking-tight" : ""
                      }`}
                    >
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
                </button>
              ))}
            </div>
          </section>
        )}

      {/* ================================================================
          3. STICKY SEARCH + APPLE GLASS CATEGORY SCROLLER + DIETARY FILTERS
         ================================================================ */}
      <div
        className="sticky top-0 z-20 mt-3 border-y py-3 backdrop-blur-2xl backdrop-saturate-180"
        style={{
          backgroundColor: theme.isDark ? `${theme.bg}DD` : `${theme.bg}E6`,
          borderColor: layout === "swiss" ? theme.ink : theme.border,
        }}
      >
        <div className="px-5">
          <div
            className="flex items-center gap-2.5 border px-4 py-2.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)] transition-all focus-within:ring-2"
            style={{
              backgroundColor: theme.surface,
              borderColor: layout === "swiss" ? theme.ink : theme.border,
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
              borderColor:
                activeCategoryId === "all"
                  ? theme.ink
                  : layout === "swiss"
                    ? theme.ink
                    : theme.border,
              boxShadow:
                activeCategoryId === "all"
                  ? "0 6px 16px -6px rgba(0,0,0,0.35)"
                  : "0 1px 2px rgba(0,0,0,0.04)",
            }}
          >
            {lang === "tr" ? "Tümü" : "All"}
          </button>
          {sortedCategories.map((cat) => {
            const active = activeCategoryId === cat.id;
            const hasHours = Boolean(formatCategoryHours(cat));
            const isNow =
              currentHour === null ? true : isCategoryActiveNow(cat, currentHour);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryId(cat.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 border px-4 py-2 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                  hasHours && !isNow && !active ? "opacity-60" : ""
                }`}
                style={{
                  borderRadius: theme.radiusPill,
                  backgroundColor: active ? theme.ink : theme.surface,
                  color: active ? theme.bg : theme.ink,
                  borderColor: active
                    ? theme.ink
                    : layout === "swiss"
                      ? theme.ink
                      : theme.border,
                  boxShadow: active
                    ? "0 6px 16px -6px rgba(0,0,0,0.35)"
                    : "0 1px 2px rgba(0,0,0,0.04)",
                }}
              >
                {hasHours && isNow && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: active ? theme.accent : "#22C55E" }}
                  />
                )}
                {lang === "tr" ? cat.name_tr : cat.name_en || cat.name_tr}
              </button>
            );
          })}
        </nav>

        {/* Micro dietary chips + Chef Matchmaker trigger */}
        <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto px-5">
          <button
            type="button"
            onClick={() => setMatchmakerOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 border px-3 py-1.5 text-[11px] font-bold transition-all duration-150 hover:brightness-105 active:scale-94"
            style={{
              borderRadius: theme.radiusPill,
              backgroundColor: theme.accent,
              borderColor: theme.accent,
              color: theme.accentInk,
              boxShadow: `0 6px 16px -6px ${theme.accent}99`,
            }}
          >
            <Wand2 className="h-3 w-3" />
            {lang === "tr" ? "Şef Önersin" : "Chef Pick"}
          </button>
          {FILTER_TAGS.map((tag) => {
            const active = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(active ? "all" : tag)}
                className="inline-flex shrink-0 items-center gap-1 px-3 py-1.5 text-[11px] font-semibold transition-all duration-150 active:scale-94"
                style={{
                  borderRadius: theme.radiusPill,
                  backgroundColor: active ? theme.accent : theme.badgeBg,
                  color: active ? theme.accentInk : theme.ink,
                  boxShadow: active ? `0 6px 16px -6px ${theme.accent}99` : "none",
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
          4. SIX DISTINCT MENU SECTION & CARD LAYOUTS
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
          groupedCategories.map(({ category, items }) => {
            const hoursLabel = formatCategoryHours(category);
            const activeWindow =
              currentHour === null
                ? true
                : isCategoryActiveNow(category, currentHour);
            return (
            <section
              key={category.id}
              className={hoursLabel && !activeWindow ? "opacity-80" : ""}
            >
              {/* Category Header — Tailored to Layout */}
              {layout === "michelin" || layout === "maison" || layout === "coastal" ? (
                <div className="mb-4 text-center">
                  <h2
                    className={`${theme.displayFontClass} text-[28px] font-semibold leading-tight ${
                      layout === "maison" || layout === "michelin" ? "italic" : ""
                    }`}
                  >
                    {lang === "tr"
                      ? category.name_tr
                      : category.name_en || category.name_tr}
                  </h2>
                  {hoursLabel && (
                    <div className="mt-1.5 flex justify-center">
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold"
                        style={{
                          backgroundColor: activeWindow
                            ? theme.badgeBg
                            : "transparent",
                          border: `1px solid ${
                            activeWindow ? `${theme.accent}44` : theme.border
                          }`,
                          color: activeWindow ? theme.accent : theme.inkMuted,
                        }}
                      >
                        <Clock className="h-2.5 w-2.5" />
                        {activeWindow
                          ? lang === "tr"
                            ? `Şu An Servis · ${hoursLabel}`
                            : `Serving Now · ${hoursLabel}`
                          : lang === "tr"
                            ? `Servis Saati · ${hoursLabel}`
                            : `Served ${hoursLabel}`}
                      </span>
                    </div>
                  )}
                  <div className="mt-1.5 flex items-center justify-center gap-2">
                    <span
                      className="h-px w-8"
                      style={{ backgroundColor: `${theme.accent}55` }}
                    />
                    <span
                      className="font-mono text-[10px]"
                      style={{ color: theme.accent }}
                    >
                      {String(items.length).padStart(2, "0")}
                    </span>
                    <span
                      className="h-px w-8"
                      style={{ backgroundColor: `${theme.accent}55` }}
                    />
                  </div>
                </div>
              ) : (
                <div
                  className={`mb-3.5 flex items-baseline justify-between gap-2 pb-2 ${
                    layout === "swiss" ? "border-b-2" : "border-b"
                  }`}
                  style={{
                    borderColor: layout === "swiss" ? theme.ink : theme.border,
                  }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      className={`${theme.displayFontClass} text-2xl font-semibold tracking-tight ${
                        layout === "swiss" ? "font-extrabold uppercase" : ""
                      }`}
                    >
                      {lang === "tr"
                        ? category.name_tr
                        : category.name_en || category.name_tr}
                    </h2>
                    {hoursLabel && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                        style={{
                          backgroundColor: activeWindow
                            ? theme.badgeBg
                            : "transparent",
                          border: `1px solid ${
                            activeWindow ? `${theme.accent}44` : theme.border
                          }`,
                          color: activeWindow ? theme.accent : theme.inkMuted,
                        }}
                      >
                        <Clock className="h-2.5 w-2.5" />
                        {hoursLabel}
                      </span>
                    )}
                  </div>
                  <span
                    className="shrink-0 font-mono text-[11px] font-bold"
                    style={{
                      color: layout === "swiss" ? theme.accent : theme.inkMuted,
                    }}
                  >
                    {String(items.length).padStart(2, "0")}
                  </span>
                </div>
              )}

              {/* LAYOUT A: MAGAZINE (2-Column Kinfolk Visual Grid + Clean Typographic Cards when photo-less) */}
              {layout === "magazine" && (
                <div className="grid grid-cols-2 gap-3">
                  {items.map((item) => {
                    const soldOut = !item.is_available;
                    const hasPhoto = Boolean(item.image_url?.trim());
                    return (
                      <div key={item.id} className="relative">
                      {renderQuickAddBtn(item, "right-2 top-2")}
                      <button
                        type="button"
                        onClick={() => handleOpenDish(item)}
                        className={`group flex h-full w-full flex-col overflow-hidden border text-left shadow-[0_8px_24px_-14px_rgba(31,24,20,0.2)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] ${
                          soldOut ? "opacity-55" : ""
                        }`}
                        style={{
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                          borderRadius: theme.radiusCard,
                        }}
                      >
                        {hasPhoto && (
                          <div className="relative aspect-[4/3] w-full overflow-hidden">
                            <img
                              src={item.image_url}
                              alt={item.name_tr}
                              loading="lazy"
                              className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                                soldOut ? "grayscale" : ""
                              }`}
                            />
                            <span
                              className="tabular-price absolute bottom-2 right-2 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold shadow"
                              style={{
                                backgroundColor: soldOut
                                  ? "#71717A"
                                  : theme.accent,
                                color: "#FFFFFF",
                              }}
                            >
                              {soldOut
                                ? lang === "tr"
                                  ? "Tükendi"
                                  : "Sold Out"
                                : formatPrice(item.price)}
                            </span>
                          </div>
                        )}
                        <div className="flex flex-1 flex-col justify-between p-3">
                          <div className={!hasPhoto ? "pr-7" : ""}>
                            {!hasPhoto && (
                              <span
                                className="mb-1.5 block h-0.5 w-6 rounded-full"
                                style={{ backgroundColor: theme.accent }}
                              />
                            )}
                            <h3 className="line-clamp-2 text-[13px] font-bold leading-snug">
                              {lang === "tr"
                                ? item.name_tr
                                : item.name_en || item.name_tr}
                            </h3>
                            <p
                              className="mt-1 line-clamp-2 text-[11px] leading-relaxed"
                              style={{ color: theme.inkMuted }}
                            >
                              {lang === "tr"
                                ? item.description_tr
                                : item.description_en || item.description_tr}
                            </p>
                          </div>
                          <div className="mt-2.5 flex items-center justify-between gap-1">
                            <span
                              className="inline-flex items-center gap-1 text-[10px]"
                              style={{ color: theme.inkMuted }}
                            >
                              <Clock className="h-2.5 w-2.5" />
                              {item.prep_minutes} dk
                            </span>
                            {!hasPhoto && (
                              <span
                                className="tabular-price rounded-full px-2 py-0.5 font-mono text-[11px] font-bold"
                                style={{
                                  backgroundColor: soldOut
                                    ? "#71717A"
                                    : theme.badgeBg,
                                  color: soldOut ? "#FFFFFF" : theme.accent,
                                }}
                              >
                                {soldOut
                                  ? lang === "tr"
                                    ? "Tükendi"
                                    : "Sold Out"
                                  : formatPrice(item.price)}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* LAYOUT B: SWISS (Zero-Fluff Sharp Poster Rows with 01/02 Indices) */}
              {layout === "swiss" && (
                <div
                  className="divide-y-2 border-y-2"
                  style={{
                    borderColor: theme.ink,
                    // @ts-expect-error divide color
                    "--tw-divide-opacity": 1,
                  }}
                >
                  {items.map((item, idx) => {
                    const soldOut = !item.is_available;
                    return (
                      <div key={item.id} className="relative" style={{ borderColor: "rgba(11,11,11,0.16)" }}>
                      {renderQuickAddBtn(item, "right-1.5 top-5")}
                      <button
                        type="button"
                        onClick={() => handleOpenDish(item)}
                        className={`group flex w-full items-start gap-3.5 py-3.5 text-left transition active:opacity-75 ${
                          soldOut ? "opacity-50" : ""
                        }`}
                      >
                        <span
                          className="w-6 shrink-0 font-mono text-xs font-bold"
                          style={{ color: theme.accent }}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className={`min-w-0 flex-1 ${!item.image_url ? "pr-10" : ""}`}>
                          <h3 className="font-grotesk-display text-[15px] font-extrabold uppercase leading-tight tracking-tight">
                            {lang === "tr"
                              ? item.name_tr
                              : item.name_en || item.name_tr}
                          </h3>
                          <p
                            className="mt-1 line-clamp-2 text-xs leading-snug"
                            style={{ color: theme.inkMuted }}
                          >
                            {lang === "tr"
                              ? item.description_tr
                              : item.description_en || item.description_tr}
                          </p>
                          <div className="mt-2 flex items-center gap-2">
                            <span
                              className="tabular-price inline-block px-2 py-0.5 font-mono text-xs font-bold"
                              style={{
                                backgroundColor: soldOut
                                  ? "#71717A"
                                  : theme.ink,
                                color: "#FFFFFF",
                              }}
                            >
                              {soldOut
                                ? lang === "tr"
                                  ? "TÜKENDİ"
                                  : "SOLD OUT"
                                : formatPrice(item.price)}
                            </span>
                            <span
                              className="font-mono text-[10px]"
                              style={{ color: theme.inkMuted }}
                            >
                              {item.prep_minutes}M
                            </span>
                          </div>
                        </div>
                        {item.image_url && (
                          <div
                            className="h-20 w-20 shrink-0 overflow-hidden border-2"
                            style={{ borderColor: theme.ink }}
                          >
                            <img
                              src={item.image_url}
                              alt={item.name_tr}
                              loading="lazy"
                              className={`h-full w-full object-cover ${
                                soldOut ? "grayscale" : ""
                              }`}
                            />
                          </div>
                        )}
                      </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* LAYOUT C: BOTANICAL (Full-Bleed Wide Editorial Photo Showcase Cards) */}
              {layout === "botanical" && (
                <div className="space-y-4">
                  {items.map((item) => {
                    const soldOut = !item.is_available;
                    return (
                      <div key={item.id} className="relative">
                      {renderQuickAddBtn(item, "right-3 top-3")}
                      <button
                        type="button"
                        onClick={() => handleOpenDish(item)}
                        className={`group block w-full overflow-hidden border text-left shadow-[0_16px_38px_-18px_rgba(0,0,0,0.65)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${
                          soldOut ? "opacity-55" : ""
                        }`}
                        style={{
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                          borderRadius: theme.radiusCard,
                        }}
                      >
                        {item.image_url && (
                          <div className="relative h-44 w-full overflow-hidden">
                            <img
                              src={item.image_url}
                              alt={item.name_tr}
                              loading="lazy"
                              className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                                soldOut ? "grayscale" : ""
                              }`}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#122720] via-transparent to-black/20" />
                            <span
                              className="tabular-price absolute bottom-3 right-3 rounded-full px-3.5 py-1 font-mono text-xs font-bold shadow-lg"
                              style={{
                                backgroundColor: theme.accent,
                                color: theme.accentInk,
                              }}
                            >
                              {soldOut
                                ? lang === "tr"
                                  ? "Tükendi"
                                  : "Sold Out"
                                : formatPrice(item.price)}
                            </span>
                          </div>
                        )}
                        <div className="p-4">
                          <div className={`flex flex-wrap items-center gap-1.5 ${!item.image_url ? "pr-9" : ""}`}>
                            {item.tags.slice(0, 2).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                                style={{
                                  backgroundColor: theme.badgeBg,
                                  color: theme.accent,
                                }}
                              >
                                {TAG_LABELS[tag]?.[lang] || tag}
                              </span>
                            ))}
                            <span
                              className="ml-auto inline-flex items-center gap-1 text-[11px]"
                              style={{ color: theme.inkMuted }}
                            >
                              <Clock className="h-3 w-3" />
                              {item.prep_minutes} dk
                            </span>
                          </div>
                          <div className="mt-2 flex items-baseline justify-between gap-3">
                            <h3 className={`${theme.displayFontClass} text-xl font-semibold`}>
                              {lang === "tr"
                                ? item.name_tr
                                : item.name_en || item.name_tr}
                            </h3>
                            {!item.image_url && (
                              <span
                                className="tabular-price shrink-0 rounded-full px-3 py-0.5 font-mono text-xs font-bold"
                                style={{
                                  backgroundColor: theme.accent,
                                  color: theme.accentInk,
                                }}
                              >
                                {soldOut
                                  ? lang === "tr"
                                    ? "Tükendi"
                                    : "Sold Out"
                                  : formatPrice(item.price)}
                              </span>
                            )}
                          </div>
                          <p
                            className="mt-1 line-clamp-2 text-xs leading-relaxed"
                            style={{ color: theme.inkMuted }}
                          >
                            {lang === "tr"
                              ? item.description_tr
                              : item.description_en || item.description_tr}
                          </p>
                        </div>
                      </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* LAYOUT D: MAISON (Parisian Circular Dish Medallions & Silk Cards) */}
              {layout === "maison" && (
                <div className="space-y-3.5">
                  {items.map((item) => {
                    const soldOut = !item.is_available;
                    return (
                      <div key={item.id} className="relative">
                      {renderQuickAddBtn(item, "right-3 top-3")}
                      <button
                        type="button"
                        onClick={() => handleOpenDish(item)}
                        className={`group flex w-full items-center gap-4 border p-3.5 text-left shadow-[0_10px_28px_-16px_rgba(163,72,94,0.22)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${
                          soldOut ? "opacity-55" : ""
                        }`}
                        style={{
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                          borderRadius: theme.radiusCard,
                        }}
                      >
                        {item.image_url && (
                          <div
                            className="h-22 w-22 shrink-0 overflow-hidden rounded-full border-2 p-0.5"
                            style={{ borderColor: `${theme.accent}44` }}
                          >
                            <img
                              src={item.image_url}
                              alt={item.name_tr}
                              loading="lazy"
                              className={`h-full w-full rounded-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                                soldOut ? "grayscale" : ""
                              }`}
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 pr-6">
                          <h3 className={`${theme.displayFontClass} text-xl font-semibold leading-tight`}>
                            {lang === "tr"
                              ? item.name_tr
                              : item.name_en || item.name_tr}
                          </h3>
                          <p
                            className="mt-1 line-clamp-2 text-xs leading-relaxed"
                            style={{ color: theme.inkMuted }}
                          >
                            {lang === "tr"
                              ? item.description_tr
                              : item.description_en || item.description_tr}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between">
                            <span
                              className="tabular-price font-serif-editorial text-lg font-semibold italic"
                              style={{ color: theme.accent }}
                            >
                              {soldOut
                                ? lang === "tr"
                                  ? "Tükendi"
                                  : "Sold Out"
                                : formatPrice(item.price)}
                            </span>
                            <span
                              className="text-[11px]"
                              style={{ color: theme.inkMuted }}
                            >
                              {item.prep_minutes} dk
                            </span>
                          </div>
                        </div>
                      </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* LAYOUT E: MICHELIN & COASTAL (Refined Fine Dining / Coastal Cards) */}
              {(layout === "michelin" || layout === "coastal") && (
                <div className={layout === "michelin" ? "divide-y" : "space-y-3.5"} style={{ borderColor: theme.border }}>
                  {items.map((item) => {
                    const soldOut = !item.is_available;
                    return (
                      <div key={item.id} className="relative" style={layout === "michelin" ? { borderColor: theme.border } : undefined}>
                      {renderQuickAddBtn(
                        item,
                        layout === "michelin" ? "right-1.5 top-5" : "right-5 top-5"
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenDish(item)}
                        className={`group flex w-full items-stretch gap-3.5 text-left transition-all duration-200 active:scale-[0.985] ${
                          layout === "michelin"
                            ? "py-4 hover:opacity-95"
                            : "border p-3.5 shadow-[0_10px_28px_-16px_rgba(18,75,148,0.18)] hover:-translate-y-0.5"
                        } ${soldOut ? "opacity-55" : ""}`}
                        style={
                          layout === "michelin"
                            ? undefined
                            : {
                                backgroundColor: theme.surface,
                                borderColor: theme.border,
                                borderRadius: theme.radiusCard,
                              }
                        }
                      >
                        <div className={`flex min-w-0 flex-1 flex-col justify-between ${!item.image_url ? "pr-10" : ""}`}>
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

                            <h3
                              className={`${
                                layout === "michelin"
                                  ? `${theme.displayFontClass} text-[21px]`
                                  : "text-[15.5px]"
                              } mt-1.5 font-semibold leading-snug`}
                            >
                              {lang === "tr"
                                ? item.name_tr
                                : item.name_en || item.name_tr}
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
                              style={{
                                color:
                                  layout === "michelin"
                                    ? theme.accent
                                    : theme.ink,
                              }}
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
                          <div
                            className={`relative h-24 w-24 shrink-0 overflow-hidden sm:h-28 sm:w-28 ${
                              layout === "coastal"
                                ? "rounded-t-[48px] rounded-b-[14px] ring-1 ring-[#124B94]/15"
                                : "rounded-2xl ring-1 ring-inset ring-white/15"
                            }`}
                          >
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
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
            );
          })
        )}
      </main>

      {/* ================================================================
          4.8 SMART GOOGLE 5-STAR REVIEW SHIELD CARD
         ================================================================ */}
      <div className="mx-5 mt-8">
        <button
          type="button"
          onClick={() => setReviewOpen(true)}
          className={`flex w-full items-center justify-between gap-3 p-4 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${
            layout === "swiss" ? "border-2" : "border"
          }`}
          style={{
            borderRadius: theme.radiusCard,
            backgroundColor: theme.surface,
            borderColor: layout === "swiss" ? theme.ink : theme.border,
          }}
        >
          <div>
            <div className="flex items-center gap-0.5" style={{ color: theme.accent }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className="h-3.5 w-3.5 fill-current" />
              ))}
            </div>
            <p className="mt-1.5 text-xs font-bold">
              {lang === "tr"
                ? "Deneyiminizi 10 Saniyede Puanlayın"
                : "Rate Your Visit in 10 Seconds"}
            </p>
            <p className="mt-0.5 text-[11px]" style={{ color: theme.inkMuted }}>
              {lang === "tr"
                ? "Görüşleriniz şefimiz ve ekibimiz için çok değerli"
                : "Your feedback goes straight to our team"}
            </p>
          </div>
          <span
            className="shrink-0 rounded-full px-3.5 py-2 text-[11px] font-bold"
            style={{
              backgroundColor: theme.badgeBg,
              color: theme.accent,
            }}
          >
            {lang === "tr" ? "Puanla" : "Rate"}
          </span>
        </button>
      </div>

      {/* ================================================================
          5. VENUE FOOTER & QUICK ACTION PILLS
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
          <button
            type="button"
            onClick={() => setReviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-semibold transition active:scale-95"
            style={{
              borderColor: theme.border,
              backgroundColor: theme.surface,
              color: theme.ink,
            }}
          >
            <Star className="h-3.5 w-3.5" style={{ color: theme.accent }} />
            {lang === "tr" ? "Puanla" : "Rate Us"}
          </button>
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
          5.8 LIVE WAITER / ORDER STATUS TRACKER (APPLE LIVE ACTIVITY BAR)
         ================================================================ */}
      {activeCall && (
        <LiveCallTrackerBanner
          call={activeCall}
          theme={theme}
          lang={lang}
          embedded={embedded}
          onDismiss={() => {
            if (bundle && typeof window !== "undefined") {
              window.sessionStorage.removeItem(
                `minare_active_call_${bundle.venue.id}`
              );
            }
            setActiveCall(null);
            lastActiveStatusRef.current = null;
          }}
          onOpenReview={() => setReviewOpen(true)}
        />
      )}

      {/* ================================================================
          6. FLOATING APPLE LIQUID-GLASS CONCIERGE & TABLE TRAY DOCK
         ================================================================ */}
      <div
        className={`${
          embedded ? "sticky bottom-4" : "fixed bottom-5"
        } inset-x-0 z-30 mx-auto flex max-w-[460px] items-center justify-center gap-2 px-4 pointer-events-none`}
      >
        {traySummary.count > 0 && (
          <button
            type="button"
            onClick={() => setTrayOpen(true)}
            className="pointer-events-auto flex shrink-0 items-center gap-2 px-3.5 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.96]"
            style={{
              borderRadius: layout === "swiss" ? "10px" : "999px",
              backgroundColor: theme.accent,
              color: theme.accentInk,
              boxShadow: `inset 0 0.5px 0 rgba(255,255,255,0.45), 0 18px 36px -12px ${theme.accent}AA`,
            }}
          >
            <ReceiptText className="h-4 w-4 shrink-0" />
            <span className="leading-tight">
              <span className="block text-[11px] font-bold">
                {lang === "tr" ? `Seçtiklerim (${traySummary.count})` : `Picks (${traySummary.count})`}
              </span>
              <span className="tabular-price block font-mono text-[11px] font-extrabold">
                {formatPrice(traySummary.total)}
              </span>
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setCallSuccess(null);
            setCallError(null);
            setWaiterOpen(true);
          }}
          className="pointer-events-auto flex flex-1 items-center justify-between gap-2.5 px-3 py-2.5 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
          style={{
            borderRadius: layout === "swiss" ? "10px" : "999px",
            backgroundColor:
              layout === "coastal"
                ? "rgba(13, 35, 64, 0.9)"
                : layout === "botanical"
                  ? "rgba(14, 34, 27, 0.9)"
                  : layout === "maison"
                    ? "rgba(40, 21, 27, 0.9)"
                    : "rgba(17, 17, 19, 0.9)",
            backdropFilter: "blur(26px) saturate(190%)",
            WebkitBackdropFilter: "blur(26px) saturate(190%)",
            color: "#FAFAFA",
            border: "0.5px solid rgba(255,255,255,0.2)",
            boxShadow:
              "inset 0 0.5px 0 rgba(255,255,255,0.24), 0 20px 44px -12px rgba(0,0,0,0.55), 0 4px 12px rgba(0,0,0,0.25)",
          }}
        >
          <span className="flex items-center gap-2.5">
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
              <span className="block text-[14px] font-semibold tracking-tight text-white">
                {lang === "tr" ? "Garson Çağır" : "Call Waiter"}
              </span>
              {traySummary.count === 0 && (
                <span className="block text-[11px] text-white/65">
                  {lang === "tr"
                    ? "Sipariş, hesap veya servis talebi"
                    : "Order, bill, or table assistance"}
                </span>
              )}
            </span>
          </span>
          {traySummary.count === 0 && (
            <span className="shrink-0 whitespace-nowrap rounded-full border border-white/14 bg-white/10 px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-wide text-white">
              {tableLabel}
            </span>
          )}
        </button>
      </div>

      {/* ================================================================
          7. DISH DETAIL BOTTOM SHEET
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
            {selectedItem.image_url ? (
              <div className="relative h-64 w-full sm:h-68">
                <div className="pointer-events-none absolute left-1/2 top-2.5 z-10 h-1 w-10 -translate-x-1/2 rounded-full bg-white/55 sm:hidden" />
                <img
                  src={selectedItem.image_url}
                  alt={selectedItem.name_tr}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/25" />
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  autoFocus
                  className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-md transition hover:bg-black/75 active:scale-92"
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
            ) : (
              <div
                className="flex items-center justify-between border-b px-5 pb-4 pt-5 sm:px-6"
                style={{ borderColor: theme.border }}
              >
                <span
                  className="tabular-price rounded-full px-3.5 py-1.5 font-mono text-sm font-bold shadow-sm"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentInk,
                  }}
                >
                  {formatPrice(selectedItem.price)}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  autoFocus
                  className="flex h-9 w-9 items-center justify-center rounded-full border transition active:scale-92"
                  style={{ borderColor: theme.border }}
                  aria-label="Kapat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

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
                {selectedItem.calories ? <span>· {selectedItem.calories} kcal</span> : null}
                {selectedItem.allergens.length > 0 && (
                  <span>
                    · {lang === "tr" ? "Alerjen:" : "Allergens:"}{" "}
                    <strong style={{ color: theme.ink }}>
                      {selectedItem.allergens.join(", ")}
                    </strong>
                  </span>
                )}
              </div>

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
                    onClick={() => handleOpenDish(pairedItem)}
                    className="flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition hover:opacity-90 active:scale-[0.98]"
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

              <div className="mt-5 flex gap-2">
                {selectedItem.is_available && (
                  <button
                    type="button"
                    onClick={() => handleAddToTray(selectedItem)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-3.5 text-xs font-bold transition active:scale-[0.97]"
                    style={{
                      borderColor: theme.border,
                      backgroundColor: theme.surfaceElevated,
                      color: theme.ink,
                    }}
                  >
                    {(trayQuantities[selectedItem.id] || 0) > 0 ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-500" />
                        Listemde ({trayQuantities[selectedItem.id]})
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        Listeme Ekle
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const dishName = selectedItem.name_tr;
                    setSelectedItem(null);
                    openWaiterWithNote(`${dishName} hakkında / sipariş`);
                  }}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold transition-all duration-200 hover:brightness-105 active:scale-[0.97]"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentInk,
                    boxShadow: `inset 0 0.5px 0 rgba(255,255,255,0.4), 0 12px 26px -8px ${theme.accent}88`,
                  }}
                >
                  <BellRing className="h-4 w-4" />
                  {lang === "tr" ? "Garson Çağır" : "Call Waiter"}
                </button>
              </div>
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
          <div
            className="mx-auto mb-4 h-1 w-10 rounded-full opacity-25 sm:hidden"
            style={{ backgroundColor: theme.ink }}
          />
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
              className="flex h-9 w-9 items-center justify-center rounded-full border transition active:scale-92"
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
              <div className="mt-6 flex flex-col items-center gap-2.5">
                {requestType === "bill" && (
                  <button
                    type="button"
                    onClick={() => {
                      setWaiterOpen(false);
                      setReviewOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold transition active:scale-95"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.accentInk,
                    }}
                  >
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {lang === "tr"
                      ? "Deneyiminizi Puanlamak İster misiniz?"
                      : "Rate Your Experience"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setWaiterOpen(false)}
                  className="rounded-full px-6 py-2.5 text-xs font-bold transition active:scale-95"
                  style={{
                    backgroundColor: theme.ink,
                    color: theme.bg,
                  }}
                >
                  {lang === "tr" ? "Menüye Dön" : "Back to Menu"}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSendWaiterCall} className="mt-4 space-y-4">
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
                        className="shrink-0 rounded-full border px-3 py-1.5 font-mono text-xs font-semibold transition active:scale-92"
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
                          boxShadow: active ? `0 0 0 1px ${theme.accent}` : "none",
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

      {/* ================================================================
          9. CHEF MATCHMAKER, TABLE TRAY & GOOGLE 5-STAR REVIEW SHIELD
         ================================================================ */}
      <ChefMatchmakerModal
        open={matchmakerOpen}
        onClose={() => setMatchmakerOpen(false)}
        venue={venue}
        categories={bundle.categories}
        items={bundle.items}
        theme={theme}
        lang={lang}
        trayQuantities={trayQuantities}
        onAddToTray={handleAddToTray}
        onCallWaiterWithItem={(item) =>
          openWaiterWithNote(`${item.name_tr} (Şef önerisi)`)
        }
      />

      <TableTrayModal
        open={trayOpen}
        onClose={() => setTrayOpen(false)}
        venue={venue}
        items={bundle.items}
        trayQuantities={trayQuantities}
        theme={theme}
        lang={lang}
        onChangeQty={handleChangeTrayQty}
        onClearTray={() => {
          setTrayQuantities({});
          setTrayOpen(false);
        }}
        onCallWaiterWithSummary={(summaryNote) =>
          openWaiterWithNote(summaryNote, "order")
        }
      />

      <ReviewShieldModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        venue={venue}
        tableLabel={tableLabel}
        theme={theme}
        lang={lang}
      />
    </div>
  );
}
