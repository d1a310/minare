"use client";

import React, { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  BellRing,
  Lock,
  Palette,
  Percent,
  QrCode,
  UtensilsCrossed,
  VolumeX,
} from "lucide-react";
import { MinareLogo } from "@/components/MinareLogo";
import { PinLockGate } from "@/components/panel/PinLockGate";
import { WaiterCallsTab } from "@/components/panel/WaiterCallsTab";
import { MenuManagerTab } from "@/components/panel/MenuManagerTab";
import { BulkPriceTab } from "@/components/panel/BulkPriceTab";
import { QrStudioTab } from "@/components/panel/QrStudioTab";
import { ThemeSettingsTab } from "@/components/panel/ThemeSettingsTab";
import { OwnerAnalyticsTab } from "@/components/panel/OwnerAnalyticsTab";
import { VenueStatsStrip } from "@/components/panel/VenueStatsStrip";
import {
  getLastSupabaseError,
  getVenueBundleBySlug,
  subscribeVenueRealtime,
} from "@/lib/store";
import {
  playWaiterChime,
  startWaiterAlarmLoop,
  stopWaiterAlarmLoop,
  unlockAudioContext,
} from "@/lib/audio";
import type { VenueBundle } from "@/lib/types";

type OwnerTab = "calls" | "menu" | "bulk" | "qr" | "theme" | "analytics";

export default function ClientOwnerPortalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: rawSlug } = use(params);
  const slug = decodeURIComponent(rawSlug).trim().toLowerCase();
  const [bundle, setBundle] = useState<VenueBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState<OwnerTab>("calls");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const knownPendingIdsRef = useRef<Set<string> | null>(null);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const sessionKey = `minare_owner_unlocked_${slug}`;

  const loadVenue = useCallback(async () => {
    const data = await getVenueBundleBySlug(slug);
    if (data) {
      const nextPending = new Set(
        data.waiterCalls
          .filter((c) => c.status === "pending")
          .map((c) => c.id)
      );
      if (knownPendingIdsRef.current !== null) {
        let hasBrandNew = false;
        for (const id of nextPending) {
          if (!knownPendingIdsRef.current.has(id)) {
            hasBrandNew = true;
            break;
          }
        }
        if (hasBrandNew && soundEnabledRef.current) {
          playWaiterChime();
        }
      }
      knownPendingIdsRef.current = nextPending;
    }
    setBundle(data);
    setDbError(getLastSupabaseError());
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.sessionStorage.getItem(sessionKey) === "1") {
        setUnlocked(true);
      }
    }
    void loadVenue();
  }, [loadVenue, sessionKey]);

  useEffect(() => {
    const unlock = () => {
      unlockAudioContext();
      if (
        soundEnabledRef.current &&
        knownPendingIdsRef.current &&
        knownPendingIdsRef.current.size > 0
      ) {
        startWaiterAlarmLoop();
      }
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("touchstart", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("touchstart", unlock);
    };
  }, []);

  useEffect(() => {
    if (!bundle?.venue.id || !unlocked) return;
    const unsub = subscribeVenueRealtime(bundle.venue.id, () => {
      void loadVenue();
    });
    const pollId = window.setInterval(() => {
      void loadVenue();
    }, 4000);
    return () => {
      unsub();
      window.clearInterval(pollId);
    };
  }, [bundle?.venue.id, unlocked, loadVenue]);

  const unansweredPendingCalls =
    bundle?.waiterCalls.filter((c) => c.status === "pending") || [];
  const unansweredCount = unansweredPendingCalls.length;
  const unansweredTablesKey = unansweredPendingCalls
    .slice(0, 2)
    .map((c) => c.table_label)
    .join(", ");

  // Continuous loud alarm + flashing browser tab title until every pending call is answered
  useEffect(() => {
    if (!unlocked || !soundEnabled || unansweredCount === 0) {
      stopWaiterAlarmLoop();
      if (typeof document !== "undefined") {
        document.title = bundle?.venue.name
          ? `${bundle.venue.name} · MİNARE Panel`
          : "MİNARE — İşletme Paneli";
      }
      return;
    }

    startWaiterAlarmLoop();
    let toggle = false;
    const titleId = window.setInterval(() => {
      toggle = !toggle;
      document.title = toggle
        ? `🔔 (${unansweredCount}) ${unansweredTablesKey} ÇAĞIRIYOR!`
        : `⚠️ GARSON BEKLENİYOR (${unansweredCount}) — MİNARE`;
    }, 1100);

    return () => {
      window.clearInterval(titleId);
      stopWaiterAlarmLoop();
    };
  }, [unlocked, soundEnabled, unansweredCount, unansweredTablesKey, bundle?.venue.name]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#141210] text-xs uppercase tracking-[0.22em] text-[#A59B8C]">
        MİNARE · İşletme Paneli Yükleniyor
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#F5F1E8] p-6 text-center text-[#141210]">
        <MinareLogo />
        <h1 className="font-serif-editorial text-3xl font-semibold">
          İşletme bulunamadı
        </h1>
        <p className="max-w-sm text-xs text-[#686056]">
          Bu yönetim bağlantısına ait aktif bir mekan bulunamadı. Linki kontrol
          edin veya MİNARE desteğe ulaşın.
        </p>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <PinLockGate
        venue={bundle.venue}
        onUnlock={() => {
          if (typeof window !== "undefined") {
            window.sessionStorage.setItem(sessionKey, "1");
          }
          setUnlocked(true);
        }}
      />
    );
  }

  const pendingCallsCount = bundle.waiterCalls.filter(
    (c) => c.status !== "resolved"
  ).length;

  const tabs: {
    id: OwnerTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    {
      id: "calls",
      label: "Garson Çağrıları",
      shortLabel: "Çağrılar",
      icon: BellRing,
      badge: pendingCallsCount,
    },
    {
      id: "menu",
      label: "Menü & Stok",
      shortLabel: "Menü",
      icon: UtensilsCrossed,
    },
    {
      id: "bulk",
      label: "Toplu Zam",
      shortLabel: "Zam",
      icon: Percent,
    },
    {
      id: "qr",
      label: "QR Kartları",
      shortLabel: "QR",
      icon: QrCode,
    },
    {
      id: "theme",
      label: "Tema & Ayarlar",
      shortLabel: "Ayarlar",
      icon: Palette,
    },
    {
      id: "analytics",
      label: "Patron Raporu",
      shortLabel: "Rapor",
      icon: BarChart3,
    },
  ];

  const mobileTabs = tabs.filter((t) => t.id !== "analytics");

  const handleLock = () => {
    stopWaiterAlarmLoop();
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(sessionKey);
    }
    setUnlocked(false);
  };

  return (
    <div className="minare-grain min-h-dvh pb-28 text-[#111111] sm:pb-14">
      {/* Private Venue Apple Translucent Header */}
      <header className="no-print sticky top-0 z-30 border-b border-black/[0.06] bg-[#F4F2EE]/82 backdrop-blur-2xl backdrop-saturate-180">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={bundle.venue.hero_image || "/images/sira-hero.jpg"}
              alt={bundle.venue.name}
              className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-sm"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9D7035]">
                MİNARE · İşletme Paneli
              </p>
              <h1 className="font-serif-editorial truncate text-xl font-semibold leading-tight sm:text-2xl">
                {bundle.venue.name}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={`/m/${bundle.venue.slug}?masa=01`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-luxury-dark inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold sm:px-4"
            >
              <span className="hidden sm:inline">Menümüzü Gör</span>
              <span className="sm:hidden">Menü</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#D7AD6A]" />
            </Link>

            <button
              type="button"
              onClick={handleLock}
              title="Paneli Kilitle"
              className="btn-luxury-soft inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#5C544B]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Kilitle</span>
            </button>
          </div>
        </div>

        {/* Desktop / Tablet Apple Segmented Control (smooth scroll on narrow tablets) */}
        <div className="mx-auto hidden max-w-5xl px-6 pb-3.5 sm:block">
          <div className="no-scrollbar overflow-x-auto">
            <nav
              aria-label="İşletme Sekmeleri"
              className="apple-segmented-track inline-flex items-center gap-1 rounded-full p-1"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 lg:gap-2 lg:px-4 ${
                      active
                        ? "apple-segmented-active"
                        : "text-[#6E6D6A] hover:text-[#111111]"
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        active ? "text-[#9E7B47]" : "text-[#8A8985]"
                      }`}
                    />
                    {tab.label}
                    {tab.badge ? (
                      <span className="rounded-full bg-[#111111] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        {tab.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Urgent Continuous Alarm Strip — Visible on ALL Tabs While Any Pending Call Awaits */}
      {unansweredCount > 0 && (
        <div className="no-print mx-auto max-w-5xl px-4 pt-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-rose-500/40 bg-gradient-to-r from-[#220B0E] via-[#1B1210] to-[#141210] px-4 py-3 text-xs text-white shadow-xl">
            <button
              type="button"
              onClick={() => setActiveTab("calls")}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <span className="relative flex h-3 w-3 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-85" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-500" />
              </span>
              <span className="truncate font-semibold">
                {unansweredPendingCalls
                  .slice(0, 3)
                  .map((c) => c.table_label)
                  .join(", ")}{" "}
                çağırıyor!{" "}
                <span className="font-normal text-white/75">
                  {soundEnabled
                    ? "Yanıt verilene kadar alarm çalar."
                    : "Ses kapalı."}
                </span>
              </span>
            </button>
            <div className="flex shrink-0 items-center gap-2">
              {activeTab !== "calls" && (
                <button
                  type="button"
                  onClick={() => setActiveTab("calls")}
                  className="rounded-full bg-[#CFA566] px-3 py-1.5 text-[11px] font-bold text-[#111111]"
                >
                  Çağrıyı Aç →
                </button>
              )}
              {soundEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    stopWaiterAlarmLoop();
                    setSoundEnabled(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white"
                >
                  <VolumeX className="h-3 w-3" />
                  Sustur
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Active Tab Content */}
      <main className="mx-auto max-w-5xl px-4 pt-5 sm:px-6 sm:pt-6">
        {dbError && (
          <div className="no-print mb-4 rounded-2xl border border-amber-500/40 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <strong>Bağlantı Uyarısı:</strong> {dbError}
          </div>
        )}
        <VenueStatsStrip
          bundle={bundle}
          analyticsActive={activeTab === "analytics"}
          onOpenAnalytics={() => setActiveTab("analytics")}
          onBackFromAnalytics={() => setActiveTab("calls")}
        />
        {activeTab === "calls" && (
          <WaiterCallsTab
            venue={bundle.venue}
            calls={bundle.waiterCalls}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((s) => !s)}
            onRefresh={loadVenue}
          />
        )}

        {activeTab === "menu" && (
          <MenuManagerTab
            venue={bundle.venue}
            categories={bundle.categories}
            items={bundle.items}
            onRefresh={loadVenue}
          />
        )}

        {activeTab === "bulk" && (
          <BulkPriceTab
            venue={bundle.venue}
            categories={bundle.categories}
            items={bundle.items}
            onRefresh={loadVenue}
          />
        )}

        {activeTab === "qr" && <QrStudioTab venue={bundle.venue} />}

        {activeTab === "theme" && (
          <ThemeSettingsTab
            venue={bundle.venue}
            onRefresh={loadVenue}
            isClientPortal
          />
        )}

        {activeTab === "analytics" && (
          <OwnerAnalyticsTab bundle={bundle} onRefresh={loadVenue} />
        )}
      </main>

      {/* Apple Liquid Glass Floating Mobile Dock */}
      <div className="no-print pointer-events-none fixed inset-x-0 bottom-3 z-30 px-3.5 pb-[env(safe-area-inset-bottom)] sm:hidden">
        <nav
          aria-label="Mobil Alt Menü"
          className="apple-liquid-dock pointer-events-auto mx-auto grid max-w-md grid-cols-5 rounded-[26px] p-1.5 text-[#A1A1AA]"
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-[20px] py-2 text-[10px] font-medium transition-all duration-200 active:scale-94 ${
                  active
                    ? "bg-white/[0.14] text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.22)]"
                    : "text-white/60 hover:text-white/90"
                }`}
              >
                <span className="relative">
                  <Icon
                    className={`h-4.5 w-4.5 ${active ? "text-[#CFA566]" : ""}`}
                  />
                  {tab.badge ? (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono text-[9px] font-bold text-white shadow">
                      {tab.badge}
                    </span>
                  ) : null}
                </span>
                <span>{tab.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
