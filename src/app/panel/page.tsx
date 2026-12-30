"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  BarChart3,
  BellRing,
  Database,
  Lock,
  Palette,
  Percent,
  Plus,
  QrCode,
  Send,
  UtensilsCrossed,
  VolumeX,
} from "lucide-react";
import { MinareLogo } from "@/components/MinareLogo";
import { AdminLockGate } from "@/components/panel/AdminLockGate";
import { WaiterCallsTab } from "@/components/panel/WaiterCallsTab";
import { MenuManagerTab } from "@/components/panel/MenuManagerTab";
import { BulkPriceTab } from "@/components/panel/BulkPriceTab";
import { QrStudioTab } from "@/components/panel/QrStudioTab";
import { ThemeSettingsTab } from "@/components/panel/ThemeSettingsTab";
import { OwnerAnalyticsTab } from "@/components/panel/OwnerAnalyticsTab";
import { QuickVenueModal } from "@/components/panel/QuickVenueModal";
import { ClientHandoffModal } from "@/components/panel/ClientHandoffModal";
import { VenueStatsStrip } from "@/components/panel/VenueStatsStrip";
import {
  deleteVenue,
  getBackendMode,
  getLastSupabaseError,
  getVenueBundleBySlug,
  listVenues,
  subscribeVenueRealtime,
} from "@/lib/store";
import {
  playWaiterChime,
  startWaiterAlarmLoop,
  stopWaiterAlarmLoop,
  unlockAudioContext,
} from "@/lib/audio";
import type { Venue, VenueBundle } from "@/lib/types";

type PanelTab = "calls" | "menu" | "bulk" | "qr" | "theme" | "analytics";

function PanelInner() {
  const searchParams = useSearchParams();
  const initialVenueSlug = searchParams.get("venue") || "";
  const initialTab = (searchParams.get("tab") as PanelTab) || "calls";
  const openNewParam = searchParams.get("new") === "1";

  const [authChecked, setAuthChecked] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPinLength, setAdminPinLength] = useState(4);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>(initialVenueSlug);
  const [bundle, setBundle] = useState<VenueBundle | null>(null);
  const [activeTab, setActiveTab] = useState<PanelTab>(
    ["calls", "menu", "bulk", "qr", "theme", "analytics"].includes(initialTab)
      ? initialTab
      : "calls"
  );
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [quickCreateOpen, setQuickCreateOpen] = useState(openNewParam);
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [backendMode, setBackendMode] = useState<"supabase" | "demo">("demo");
  const [dbError, setDbError] = useState<string | null>(null);
  const knownPendingIdsRef = useRef<Set<string> | null>(null);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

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

  const loadAll = useCallback(
    async (slugOverride?: string) => {
      const list = await listVenues();
      setVenues(list);
      const targetSlug =
        slugOverride ||
        selectedSlug ||
        initialVenueSlug ||
        list[0]?.slug ||
        "sira-bistro";
      if (targetSlug !== selectedSlug) setSelectedSlug(targetSlug);
      const data = await getVenueBundleBySlug(targetSlug);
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
    },
    [selectedSlug, initialVenueSlug]
  );

  useEffect(() => {
    knownPendingIdsRef.current = null;
  }, [selectedSlug]);

  useEffect(() => {
    void fetch("/api/admin-auth")
      .then((r) => r.json())
      .then((data: { authenticated?: boolean; pinLength?: number }) => {
        setAdminUnlocked(Boolean(data.authenticated));
        if (typeof data.pinLength === "number" && data.pinLength >= 4) {
          setAdminPinLength(data.pinLength);
        }
      })
      .catch(() => {
        setAdminUnlocked(false);
      })
      .finally(() => {
        setAuthChecked(true);
      });
  }, []);

  useEffect(() => {
    if (!adminUnlocked) return;
    setBackendMode(getBackendMode());
    void loadAll();
  }, [adminUnlocked, loadAll]);

  useEffect(() => {
    if (!adminUnlocked || !bundle?.venue.id) return;
    const unsub = subscribeVenueRealtime(bundle.venue.id, () => {
      void loadAll(bundle.venue.slug);
    });
    // 4s live polling backup guarantees delivery even if mobile Wi-Fi drops WebSocket
    const pollId = window.setInterval(() => {
      void loadAll(bundle.venue.slug);
    }, 4000);
    return () => {
      unsub();
      window.clearInterval(pollId);
    };
  }, [adminUnlocked, bundle?.venue.id, bundle?.venue.slug, loadAll]);

  const unansweredPendingCalls =
    bundle?.waiterCalls.filter((c) => c.status === "pending") || [];
  const unansweredCount = unansweredPendingCalls.length;
  const unansweredTablesKey = unansweredPendingCalls
    .slice(0, 2)
    .map((c) => c.table_label)
    .join(", ");
  const activeCallsCount =
    bundle?.waiterCalls.filter((c) => c.status !== "resolved").length || 0;

  // Continuous loud alarm + flashing tab title until EVERY pending call is acknowledged/resolved
  useEffect(() => {
    if (!adminUnlocked || !soundEnabled || unansweredCount === 0) {
      stopWaiterAlarmLoop();
      if (typeof document !== "undefined") {
        document.title = "MİNARE — Premium QR Menü & Canlı Masa Deneyimi";
      }
      return;
    }

    startWaiterAlarmLoop();
    let toggle = false;
    const titleId = window.setInterval(() => {
      toggle = !toggle;
      document.title = toggle
        ? `🔔 (${unansweredCount}) ${unansweredTablesKey} ÇAĞIRIYOR! — MİNARE`
        : `⚠️ GARSON BEKLENİYOR (${unansweredCount}) — MİNARE`;
    }, 1100);

    return () => {
      window.clearInterval(titleId);
      stopWaiterAlarmLoop();
      document.title = "MİNARE — Premium QR Menü & Canlı Masa Deneyimi";
    };
  }, [adminUnlocked, soundEnabled, unansweredCount, unansweredTablesKey]);

  const handleLockAdmin = async () => {
    stopWaiterAlarmLoop();
    await fetch("/api/admin-auth", { method: "DELETE" }).catch(() => {});
    setAdminUnlocked(false);
    setBundle(null);
    setVenues([]);
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0B0B0D] text-xs uppercase tracking-[0.22em] text-white/55">
        MİNARE · Güvenlik Kontrolü
      </div>
    );
  }

  if (!adminUnlocked) {
    return (
      <AdminLockGate
        pinLength={adminPinLength}
        onUnlock={() => setAdminUnlocked(true)}
      />
    );
  }

  const tabs: {
    id: PanelTab;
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
      badge: activeCallsCount,
    },
    {
      id: "menu",
      label: "Menü & Stok",
      shortLabel: "Menü",
      icon: UtensilsCrossed,
    },
    { id: "bulk", label: "Toplu Zam", shortLabel: "Zam", icon: Percent },
    { id: "qr", label: "QR Stüdyo", shortLabel: "QR", icon: QrCode },
    { id: "theme", label: "Tema & Marka", shortLabel: "Tema", icon: Palette },
    { id: "analytics", label: "Patron Raporu", shortLabel: "Rapor", icon: BarChart3 },
  ];

  const mobileTabs = tabs.filter((t) => t.id !== "analytics");

  return (
    <div className="minare-grain min-h-dvh pb-28 text-[#111111] sm:pb-16">
      {/* Apple-Style Translucent Studio Header */}
      <header className="no-print sticky top-0 z-30 border-b border-black/[0.06] bg-[#F4F2EE]/82 backdrop-blur-2xl backdrop-saturate-180">
        <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <Link href="/" aria-label="MİNARE Ana Sayfa" className="shrink-0">
                <span className="min-[390px]:hidden">
                  <MinareLogo compact />
                </span>
                <span className="hidden min-[390px]:inline-flex">
                  <MinareLogo />
                </span>
              </Link>
              <span className="hidden h-5 w-px bg-[#141210]/15 lg:block" />
              <span className="hidden items-center gap-1.5 rounded-full border border-[#141210]/10 bg-white/80 px-3 py-1 text-[11px] font-medium text-[#686056] shadow-xs lg:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <Database className="h-3 w-3 text-[#9D7035]" />
                {backendMode === "supabase"
                  ? "Supabase Canlı"
                  : "Demo Modu"}
              </span>
            </div>

            {/* Desktop inline switcher + actions (lg+ so 768px tablets never cramp) */}
            <div className="hidden items-center gap-2 lg:flex">
              <select
                aria-label="Aktif işletme seç"
                value={selectedSlug}
                onChange={(e) => setSelectedSlug(e.target.value)}
                className="btn-luxury-soft max-w-[210px] cursor-pointer truncate rounded-full px-4 py-2 text-xs font-bold outline-none"
              >
                {venues.map((v) => (
                  <option key={v.id} value={v.slug}>
                    {v.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setQuickCreateOpen(true)}
                className="btn-luxury-brass inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" />
                Yeni Mekan
              </button>

              {bundle && (
                <>
                  <button
                    type="button"
                    onClick={() => setHandoffOpen(true)}
                    className="btn-luxury-soft inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
                  >
                    <Send className="h-3.5 w-3.5 text-[#9D7035]" />
                    Teslim Et
                  </button>

                  <Link
                    href={`/m/${bundle.venue.slug}?masa=07`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-luxury-dark inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                  >
                    Canlı Menü
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#D7AD6A]" />
                  </Link>
                </>
              )}

              <button
                type="button"
                onClick={handleLockAdmin}
                title="Yönetici Panelini Kilitle"
                className="btn-luxury-soft inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-[#5C544B]"
              >
                <Lock className="h-3.5 w-3.5" />
                Kilitle
              </button>
            </div>

            {/* Mobile & Tablet right actions (Row 1 — spacious at 360px, 390px, and 768px) */}
            <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
              {bundle && (
                <>
                  <button
                    type="button"
                    onClick={() => setHandoffOpen(true)}
                    className="btn-luxury-soft inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-bold sm:px-3.5 sm:py-2 sm:text-xs"
                  >
                    <Send className="h-3 w-3 text-[#9D7035]" />
                    <span>Teslim Et</span>
                  </button>
                  <Link
                    href={`/m/${bundle.venue.slug}?masa=07`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-luxury-dark inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold sm:px-3.5 sm:py-2 sm:text-xs"
                  >
                    <span>Menü</span>
                    <ArrowUpRight className="h-3 w-3 text-[#D7AD6A]" />
                  </Link>
                </>
              )}
              <button
                type="button"
                onClick={handleLockAdmin}
                aria-label="Paneli Kilitle"
                className="btn-luxury-soft flex h-8 w-8 items-center justify-center rounded-full text-[#5C544B] sm:h-9 sm:w-9"
              >
                <Lock className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Mobile & Tablet Row 2: Unified Venue Selector + Burnished Brass "+ Yeni" */}
          <div className="mt-2.5 flex items-center gap-2 lg:hidden">
            <select
              aria-label="Aktif işletme seç"
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              className="btn-luxury-soft min-w-0 flex-1 truncate rounded-full px-3.5 py-2 text-xs font-bold outline-none"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.slug}>
                  {v.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setQuickCreateOpen(true)}
              className="btn-luxury-brass inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold"
            >
              <Plus className="h-3.5 w-3.5" />
              Yeni Mekan
            </button>
          </div>
        </div>

        {/* Desktop & Tablet Apple Segmented Control Navigation (smooth scroll on narrow tablets) */}
        <div className="mx-auto hidden max-w-6xl px-6 pb-3.5 sm:block">
          <div className="no-scrollbar overflow-x-auto">
            <nav
              aria-label="Panel Sekmeleri"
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
        <div className="no-print mx-auto max-w-6xl px-4 pt-4 sm:px-6">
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
                  className="rounded-full bg-[#CFA566] px-3 py-1.5 text-[11px] font-bold text-[#111111] transition hover:brightness-105"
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
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/20"
                >
                  <VolumeX className="h-3 w-3" />
                  Sustur
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {dbError && (
          <div className="no-print mb-4 rounded-2xl border border-amber-500/40 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <strong>Supabase Uyarı:</strong> {dbError} — İşlemler yerel yedekle
            devam ediyor. (Supabase SQL Editor&apos;de şemanın çalıştığından ve
            Vercel API anahtarlarının doğru olduğundan emin olun.)
          </div>
        )}
        {!bundle ? (
          <div className="flex h-64 items-center justify-center text-xs uppercase tracking-[0.2em] text-[#686056]">
            MİNARE Panel Yükleniyor...
          </div>
        ) : (
          <>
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
                onRefresh={() => loadAll(bundle.venue.slug)}
              />
            )}

            {activeTab === "menu" && (
              <MenuManagerTab
                venue={bundle.venue}
                categories={bundle.categories}
                items={bundle.items}
                onRefresh={() => loadAll(bundle.venue.slug)}
              />
            )}

            {activeTab === "bulk" && (
              <BulkPriceTab
                venue={bundle.venue}
                categories={bundle.categories}
                items={bundle.items}
                onRefresh={() => loadAll(bundle.venue.slug)}
              />
            )}

            {activeTab === "qr" && <QrStudioTab venue={bundle.venue} />}

            {activeTab === "theme" && (
              <ThemeSettingsTab
                venue={bundle.venue}
                onRefresh={() => loadAll(bundle.venue.slug)}
                onDeleteVenue={
                  venues.length > 1
                    ? async () => {
                        const deletedId = bundle.venue.id;
                        const nextVenue = venues.find((v) => v.id !== deletedId);
                        await deleteVenue(deletedId);
                        const nextSlug = nextVenue?.slug || "sira-bistro";
                        setSelectedSlug(nextSlug);
                        setActiveTab("calls");
                        await loadAll(nextSlug);
                      }
                    : undefined
                }
              />
            )}

            {activeTab === "analytics" && (
              <OwnerAnalyticsTab
                bundle={bundle}
                onRefresh={() => loadAll(bundle.venue.slug)}
              />
            )}
          </>
        )}
      </main>

      {/* Apple Liquid Glass Floating Mobile Dock */}
      <div className="no-print pointer-events-none fixed inset-x-0 bottom-3 z-30 px-3.5 pb-[env(safe-area-inset-bottom)] sm:hidden">
        <nav
          aria-label="Mobil Panel Menüsü"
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

      <QuickVenueModal
        open={quickCreateOpen}
        onClose={() => setQuickCreateOpen(false)}
        onCreated={(newVenue) => {
          setSelectedSlug(newVenue.slug);
          setActiveTab("qr");
          void loadAll(newVenue.slug).then(() => {
            setHandoffOpen(true);
          });
        }}
      />

      <ClientHandoffModal
        venue={bundle?.venue || null}
        open={handoffOpen}
        onClose={() => setHandoffOpen(false)}
      />
    </div>
  );
}

export default function PanelPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F5F1E8] text-xs uppercase tracking-[0.22em] text-[#686056]">
          MİNARE · Panel Hazırlanıyor
        </div>
      }
    >
      <PanelInner />
    </Suspense>
  );
}
