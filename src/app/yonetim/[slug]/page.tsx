"use client";

import React, { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BellRing,
  Lock,
  Palette,
  Percent,
  QrCode,
  UtensilsCrossed,
} from "lucide-react";
import { MinareLogo } from "@/components/MinareLogo";
import { PinLockGate } from "@/components/panel/PinLockGate";
import { WaiterCallsTab } from "@/components/panel/WaiterCallsTab";
import { MenuManagerTab } from "@/components/panel/MenuManagerTab";
import { BulkPriceTab } from "@/components/panel/BulkPriceTab";
import { QrStudioTab } from "@/components/panel/QrStudioTab";
import { ThemeSettingsTab } from "@/components/panel/ThemeSettingsTab";
import { VenueStatsStrip } from "@/components/panel/VenueStatsStrip";
import {
  getLastSupabaseError,
  getVenueBundleBySlug,
  subscribeVenueRealtime,
} from "@/lib/store";
import { playWaiterChime, unlockAudioContext } from "@/lib/audio";
import type { VenueBundle } from "@/lib/types";

type OwnerTab = "calls" | "menu" | "bulk" | "qr" | "theme";

export default function ClientOwnerPortalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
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
    const unlock = () => unlockAudioContext();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("touchstart", unlock, { once: true });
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
    (c) => c.status === "pending"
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
  ];

  const handleLock = () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(sessionKey);
    }
    setUnlocked(false);
  };

  return (
    <div className="minare-grain min-h-dvh bg-[#F5F1E8] pb-24 text-[#141210] sm:pb-14">
      {/* Private Venue Header (Single-tenant: zero other venues visible) */}
      <header className="no-print sticky top-0 z-30 border-b border-[#141210]/12 bg-[#F5F1E8]/92 backdrop-blur-xl">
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
              className="inline-flex items-center gap-1.5 rounded-full bg-[#141210] px-3.5 py-2 text-xs font-semibold text-[#F5F1E8] transition hover:bg-[#2B2622]"
            >
              <span className="hidden sm:inline">Menümüzü Gör</span>
              <span className="sm:hidden">Menü</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#C89B54]" />
            </Link>

            <button
              type="button"
              onClick={handleLock}
              title="Paneli Kilitle"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#141210]/18 bg-white px-3 py-2 text-xs font-semibold text-[#686056] transition hover:border-[#141210] hover:text-[#141210]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Kilitle</span>
            </button>
          </div>
        </div>

        {/* Desktop / Tablet Top Tab Pills */}
        <div className="mx-auto hidden max-w-5xl px-6 pb-3 sm:block">
          <nav aria-label="İşletme Sekmeleri" className="flex gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-[#141210] bg-[#141210] text-[#F5F1E8] shadow-sm"
                      : "border-[#141210]/12 bg-[#FBF9F4] text-[#5C544B] hover:border-[#141210]/35 hover:text-[#141210]"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${active ? "text-[#C89B54]" : ""}`}
                  />
                  {tab.label}
                  {tab.badge ? (
                    <span className="rounded-full bg-[#C89B54] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#141210]">
                      {tab.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Pending Waiter Call Sticky Alert Strip when on another tab */}
      {pendingCallsCount > 0 && activeTab !== "calls" && (
        <div className="no-print mx-auto max-w-5xl px-4 pt-4 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab("calls")}
            className="flex w-full items-center justify-between rounded-2xl bg-[#141210] px-4 py-3 text-left text-xs font-semibold text-[#F5F1E8] shadow-lg"
          >
            <span className="flex items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C89B54] opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#C89B54]" />
              </span>
              <span>
                {pendingCallsCount} bekleyen garson çağrısı var — görüntülemek
                için dokunun
              </span>
            </span>
            <ArrowUpRight className="h-4 w-4 text-[#C89B54]" />
          </button>
        </div>
      )}

      {/* Main Active Tab Content */}
      <main className="mx-auto max-w-5xl px-4 pt-5 sm:px-6 sm:pt-6">
        {dbError && (
          <div className="no-print mb-4 rounded-2xl border border-amber-500/40 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <strong>Bağlantı Uyarısı:</strong> {dbError}
          </div>
        )}
        <VenueStatsStrip bundle={bundle} />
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
      </main>

      {/* Mobile Native-Style Bottom Tab Navigation */}
      <nav
        aria-label="Mobil Alt Menü"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#141210]/12 bg-[#FBF9F4]/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl sm:hidden"
      >
        <div className="grid grid-cols-5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-semibold transition ${
                  active ? "text-[#141210]" : "text-[#7A7065]"
                }`}
              >
                {active && (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-[#B08448]" />
                )}
                <span className="relative">
                  <Icon
                    className={`h-5 w-5 ${active ? "text-[#9D7035]" : ""}`}
                  />
                  {tab.badge ? (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D9381E] px-1 font-mono text-[9px] font-bold text-white">
                      {tab.badge}
                    </span>
                  ) : null}
                </span>
                <span>{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
