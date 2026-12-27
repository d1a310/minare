"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  BellRing,
  Database,
  Palette,
  Percent,
  Plus,
  QrCode,
  Send,
  UtensilsCrossed,
} from "lucide-react";
import { MinareLogo } from "@/components/MinareLogo";
import { WaiterCallsTab } from "@/components/panel/WaiterCallsTab";
import { MenuManagerTab } from "@/components/panel/MenuManagerTab";
import { BulkPriceTab } from "@/components/panel/BulkPriceTab";
import { QrStudioTab } from "@/components/panel/QrStudioTab";
import { ThemeSettingsTab } from "@/components/panel/ThemeSettingsTab";
import { QuickVenueModal } from "@/components/panel/QuickVenueModal";
import { ClientHandoffModal } from "@/components/panel/ClientHandoffModal";
import { VenueStatsStrip } from "@/components/panel/VenueStatsStrip";
import {
  getBackendMode,
  getLastSupabaseError,
  getVenueBundleBySlug,
  listVenues,
  subscribeVenueRealtime,
} from "@/lib/store";
import { playWaiterChime, unlockAudioContext } from "@/lib/audio";
import type { Venue, VenueBundle } from "@/lib/types";

type PanelTab = "calls" | "menu" | "bulk" | "qr" | "theme";

function PanelInner() {
  const searchParams = useSearchParams();
  const initialVenueSlug = searchParams.get("venue") || "";
  const initialTab = (searchParams.get("tab") as PanelTab) || "calls";
  const openNewParam = searchParams.get("new") === "1";

  const [venues, setVenues] = useState<Venue[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>(initialVenueSlug);
  const [bundle, setBundle] = useState<VenueBundle | null>(null);
  const [activeTab, setActiveTab] = useState<PanelTab>(
    ["calls", "menu", "bulk", "qr", "theme"].includes(initialTab)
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
    const unlock = () => unlockAudioContext();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("touchstart", unlock, { once: true });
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
    setBackendMode(getBackendMode());
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!bundle?.venue.id) return;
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
  }, [bundle?.venue.id, bundle?.venue.slug, loadAll]);

  const pendingCallsCount =
    bundle?.waiterCalls.filter((c) => c.status === "pending").length || 0;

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
      badge: pendingCallsCount,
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
  ];

  return (
    <div className="minare-grain min-h-dvh bg-[#F5F1E8] pb-24 text-[#141210] sm:pb-16">
      {/* Top Master Agency Studio Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-[#141210]/12 bg-[#F5F1E8]/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label="MİNARE Ana Sayfa">
              <MinareLogo />
            </Link>
            <span className="hidden h-5 w-px bg-[#141210]/15 sm:block" />
            <span className="hidden items-center gap-1.5 rounded-full border border-[#141210]/12 bg-[#FBF9F4] px-3 py-1 text-[11px] font-medium text-[#686056] lg:inline-flex">
              <Database className="h-3 w-3 text-[#9D7035]" />
              {backendMode === "supabase"
                ? "Ajans Paneli · Supabase Canlı"
                : "Ajans Paneli · Demo Modu"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Venue Switcher */}
            <select
              aria-label="Aktif işletme seç"
              value={selectedSlug}
              onChange={(e) => {
                setSelectedSlug(e.target.value);
              }}
              className="max-w-[165px] truncate rounded-full border border-[#141210]/20 bg-white px-3.5 py-2 text-xs font-bold outline-none sm:max-w-[220px]"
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
              className="inline-flex items-center gap-1 rounded-full border border-[#B08448] bg-[#B08448]/12 px-3.5 py-2 text-xs font-bold text-[#7A5422] transition hover:bg-[#B08448]/22"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Yeni Mekan</span>
            </button>

            {bundle && (
              <>
                <button
                  type="button"
                  onClick={() => setHandoffOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#141210]/20 bg-white px-3.5 py-2 text-xs font-bold text-[#141210] transition hover:border-[#141210]"
                >
                  <Send className="h-3.5 w-3.5 text-[#9D7035]" />
                  <span className="hidden md:inline">Müşteriye Teslim Et</span>
                  <span className="md:hidden">Teslim Et</span>
                </button>

                <Link
                  href={`/m/${bundle.venue.slug}?masa=07`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#141210] px-3.5 py-2 text-xs font-semibold text-[#F5F1E8] transition hover:bg-[#2B2622]"
                >
                  <span className="hidden sm:inline">Canlı Menü</span>
                  <span className="sm:hidden">Menü</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#C89B54]" />
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Desktop Navigation Pill Strip */}
        <div className="mx-auto hidden max-w-6xl px-6 pb-3 sm:block">
          <nav
            aria-label="Panel Sekmeleri"
            className="no-scrollbar flex gap-2 overflow-x-auto"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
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
            <VenueStatsStrip bundle={bundle} />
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
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobil Panel Menüsü"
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
