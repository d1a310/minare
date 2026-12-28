"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BellRing, Check, Clock, Plus, Sparkles, X } from "lucide-react";
import type { ThemeTokens } from "@/lib/themes";
import type { MenuItem, MenuLang, Venue } from "@/lib/types";

interface ChefStoriesBarProps {
  venue: Venue;
  items: MenuItem[];
  theme: ThemeTokens;
  lang: MenuLang;
  trayQuantities: Record<string, number>;
  onAddToTray: (item: MenuItem) => void;
  onAskWaiter: (item: MenuItem) => void;
  onOpenDetail: (item: MenuItem) => void;
  embedded?: boolean;
}

const STORY_DURATION_MS = 5500;

export function ChefStoriesBar({
  venue,
  items,
  theme,
  lang,
  trayQuantities,
  onAddToTray,
  onAskWaiter,
  onOpenDetail,
  embedded = false,
}: ChefStoriesBarProps) {
  const storyItems = useMemo(() => {
    const available = items.filter((i) => i.is_available);
    const featured = available.filter((i) => i.is_featured);
    const pool = featured.length >= 2 ? featured : available;
    return pool.slice(0, 8);
  }, [items]);

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [seenIds, setSeenIds] = useState<Set<string>>(() => new Set());
  const startRef = useRef<number>(0);
  const elapsedRef = useRef<number>(0);

  const openStory = (idx: number) => {
    setActiveIndex(idx);
    setProgress(0);
    elapsedRef.current = 0;
    startRef.current = performance.now();
    const target = storyItems[idx];
    if (target) {
      setSeenIds((prev) => {
        const next = new Set(prev);
        next.add(target.id);
        return next;
      });
    }
  };

  const closeStory = useCallback(() => {
    setActiveIndex(null);
    setProgress(0);
    setPaused(false);
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex((curr) => {
      if (curr === null) return null;
      if (curr + 1 >= storyItems.length) {
        return null;
      }
      const nextIdx = curr + 1;
      const target = storyItems[nextIdx];
      if (target) {
        setSeenIds((prev) => {
          const next = new Set(prev);
          next.add(target.id);
          return next;
        });
      }
      elapsedRef.current = 0;
      startRef.current = performance.now();
      setProgress(0);
      return nextIdx;
    });
  }, [storyItems]);

  const goPrev = useCallback(() => {
    setActiveIndex((curr) => {
      if (curr === null) return null;
      const nextIdx = Math.max(0, curr - 1);
      elapsedRef.current = 0;
      startRef.current = performance.now();
      setProgress(0);
      return nextIdx;
    });
  }, []);

  // Auto-advance timer (respects pause and prefers-reduced-motion)
  useEffect(() => {
    if (activeIndex === null) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || paused) return;

    startRef.current = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const total = elapsedRef.current + (now - startRef.current);
      const pct = Math.min(100, (total / STORY_DURATION_MS) * 100);
      setProgress(pct);
      if (total >= STORY_DURATION_MS) {
        goNext();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      elapsedRef.current += performance.now() - startRef.current;
    };
  }, [activeIndex, paused, goNext]);

  // Keyboard navigation
  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeStory();
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, closeStory, goNext, goPrev]);

  if (storyItems.length === 0) return null;

  const formatPrice = (price: number) =>
    `${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(price)} ${venue.currency}`;

  const currentItem = activeIndex !== null ? storyItems[activeIndex] : null;
  const isSwiss = theme.layout === "swiss";

  const getBadgeText = (item: MenuItem) => {
    if (item.tags.includes("new")) return lang === "tr" ? "YENİ" : "NEW";
    if (item.tags.includes("chef")) return lang === "tr" ? "ŞEF" : "CHEF";
    if (item.tags.includes("popular")) return lang === "tr" ? "FAVORİ" : "TOP";
    return lang === "tr" ? "VİTRİN" : "PICK";
  };

  return (
    <>
      {/* Horizontal Story Rings Strip */}
      <section
        className="mt-4"
        aria-label={lang === "tr" ? "Şefin Hikâyeleri" : "Chef Stories"}
      >
        <div className="mb-2 flex items-center justify-between px-5">
          <span
            className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em]"
            style={{ color: theme.inkMuted }}
          >
            <Sparkles className="h-3 w-3" style={{ color: theme.accent }} />
            {lang === "tr" ? "Şefin Hikâyeleri" : "Chef's Stories"}
          </span>
          <span
            className="text-[10px] font-medium"
            style={{ color: theme.inkMuted }}
          >
            {lang === "tr" ? "Dokun & izle" : "Tap to watch"}
          </span>
        </div>

        <div className="no-scrollbar flex gap-3.5 overflow-x-auto px-5 pb-1">
          {storyItems.map((item, idx) => {
            const seen = seenIds.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openStory(idx)}
                className="group flex w-[74px] shrink-0 flex-col items-center gap-1.5 text-center transition active:scale-94"
              >
                <div
                  className={`relative p-[2.5px] transition-transform duration-200 group-hover:scale-105 ${
                    isSwiss ? "rounded-[14px]" : "rounded-full"
                  }`}
                  style={{
                    background: seen
                      ? theme.border
                      : `linear-gradient(135deg, ${theme.accent} 0%, ${theme.ink} 100%)`,
                  }}
                >
                  <div
                    className={`p-[2px] ${isSwiss ? "rounded-[11px]" : "rounded-full"}`}
                    style={{ backgroundColor: theme.bg }}
                  >
                    <img
                      src={item.image_url || venue.hero_image}
                      alt={item.name_tr}
                      className={`h-[58px] w-[58px] object-cover ${
                        isSwiss ? "rounded-[9px]" : "rounded-full"
                      }`}
                    />
                  </div>
                  <span
                    className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-[1px] font-mono text-[8px] font-bold tracking-wider shadow"
                    style={{
                      borderRadius: isSwiss ? "3px" : "999px",
                      backgroundColor: theme.accent,
                      color: theme.accentInk,
                    }}
                  >
                    {getBadgeText(item)}
                  </span>
                </div>
                <span
                  className="line-clamp-1 w-full text-[10.5px] font-medium leading-tight"
                  style={{ color: theme.ink }}
                >
                  {lang === "tr" ? item.name_tr : item.name_en || item.name_tr}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Full-Screen Cinematic Story Viewer */}
      {currentItem && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={currentItem.name_tr}
          className={`${
            embedded ? "absolute" : "fixed"
          } inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-xl`}
        >
          <div className="relative flex h-full w-full max-w-[460px] flex-col overflow-hidden bg-[#0B0B0D] text-white sm:my-4 sm:max-h-[840px] sm:rounded-[32px] sm:border sm:border-white/15">
            {/* Full-Bleed Food Photo */}
            <img
              src={currentItem.image_url || venue.hero_image}
              alt={currentItem.name_tr}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.12) 32%, rgba(0,0,0,0.4) 58%, rgba(0,0,0,0.94) 100%)",
              }}
            />

            {/* Tap Navigation Zones (Left = Prev, Right = Next, Hold = Pause) */}
            <div
              className="absolute inset-0 z-10 flex"
              onPointerDown={() => setPaused(true)}
              onPointerUp={() => setPaused(false)}
              onPointerCancel={() => setPaused(false)}
            >
              <button
                type="button"
                aria-label="Önceki Hikâye"
                onClick={goPrev}
                className="h-full w-1/3 cursor-pointer bg-transparent outline-none"
              />
              <button
                type="button"
                aria-label="Sonraki Hikâye"
                onClick={goNext}
                className="h-full w-2/3 cursor-pointer bg-transparent outline-none"
              />
            </div>

            {/* Top Segmented Progress Bars + Header */}
            <div className="relative z-20 px-4 pt-4">
              <div className="flex gap-1.5">
                {storyItems.map((st, idx) => (
                  <div
                    key={st.id}
                    className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25"
                  >
                    <div
                      className="h-full rounded-full bg-white transition-none"
                      style={{
                        width:
                          idx < activeIndex
                            ? "100%"
                            : idx === activeIndex
                              ? `${progress}%`
                              : "0%",
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src={venue.hero_image || "/images/sira-hero.jpg"}
                    alt={venue.name}
                    className="h-8 w-8 rounded-full border border-white/30 object-cover"
                  />
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-white">{venue.name}</p>
                    <p className="text-[10px] text-white/70">
                      {lang === "tr" ? "Şefin Vitrini" : "Chef's Showcase"} ·{" "}
                      {activeIndex + 1}/{storyItems.length}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeStory}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition hover:bg-black/75 active:scale-90"
                  aria-label="Hikâyeyi Kapat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Bottom Dish Card Overlay */}
            <div className="relative z-20 mt-auto space-y-3.5 px-5 pb-7 pt-6">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-3 py-1 font-mono text-xs font-bold shadow-lg"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentInk,
                  }}
                >
                  {formatPrice(currentItem.price)}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/40 px-2.5 py-1 text-[11px] text-white/85 backdrop-blur-md">
                  <Clock className="h-3 w-3" />~{currentItem.prep_minutes} dk
                </span>
              </div>

              <div>
                <h2
                  className={`${theme.displayFontClass} text-3xl font-semibold leading-tight text-white`}
                >
                  {lang === "tr"
                    ? currentItem.name_tr
                    : currentItem.name_en || currentItem.name_tr}
                </h2>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-white/80">
                  {lang === "tr"
                    ? currentItem.description_tr
                    : currentItem.description_en || currentItem.description_tr}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onAddToTray(currentItem);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/14 px-4 py-3 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/22 active:scale-95"
                >
                  {(trayQuantities[currentItem.id] || 0) > 0 ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      {trayQuantities[currentItem.id]} Seçildi
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      Listeme Ekle
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const target = currentItem;
                    closeStory();
                    onAskWaiter(target);
                  }}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-xs font-bold shadow-xl transition hover:brightness-105 active:scale-96"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentInk,
                  }}
                >
                  <BellRing className="h-3.5 w-3.5" />
                  {lang === "tr" ? "Bunu İste · Garson Çağır" : "Order · Call Waiter"}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const target = currentItem;
                  closeStory();
                  onOpenDetail(target);
                }}
                className="w-full text-center text-[11px] font-medium text-white/70 underline-offset-4 hover:text-white hover:underline"
              >
                {lang === "tr"
                  ? "İçindekiler, alerjen & eşleşmeleri gör"
                  : "View ingredients, allergens & pairings"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
