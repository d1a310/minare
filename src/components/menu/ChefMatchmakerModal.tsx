"use client";

import React, { useMemo, useState } from "react";
import {
  BellRing,
  Check,
  Clock,
  Plus,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import type { ThemeTokens } from "@/lib/themes";
import type { Category, MenuItem, MenuLang, Venue } from "@/lib/types";
import { ModalSheet } from "../ModalSheet";

interface ChefMatchmakerModalProps {
  open: boolean;
  onClose: () => void;
  venue: Venue;
  categories: Category[];
  items: MenuItem[];
  theme: ThemeTokens;
  lang: MenuLang;
  trayQuantities: Record<string, number>;
  onAddToTray: (item: MenuItem) => void;
  onCallWaiterWithItem: (item: MenuItem) => void;
}

type MoodChoice = "hearty" | "light" | "sweet" | "surprise";
type TasteChoice = "any" | "popular" | "spicy" | "vegan";

export function ChefMatchmakerModal({
  open,
  onClose,
  venue,
  categories,
  items,
  theme,
  lang,
  trayQuantities,
  onAddToTray,
  onCallWaiterWithItem,
}: ChefMatchmakerModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [mood, setMood] = useState<MoodChoice>("surprise");
  const [taste, setTaste] = useState<TasteChoice>("any");
  const [pickCursor, setPickCursor] = useState(0);

  const catNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(c.id, `${c.name_tr} ${c.name_en}`.toLowerCase());
    }
    return map;
  }, [categories]);

  const rankedMatches = useMemo(() => {
    const available = items.filter((i) => i.is_available);
    const scored = available.map((item) => {
      let score = item.is_featured ? 15 : 5;
      score += Math.min(12, Math.floor((item.view_count ?? 0) / 15));
      const catText = catNameById.get(item.category_id) || "";
      const hay = `${item.name_tr} ${item.description_tr} ${catText}`.toLowerCase();

      const isSweetOrDrink =
        /(tatlı|katmer|künefe|cheesecake|kruvasan|pasta|kahve|latte|espresso|v60|flat white|içecek|eliksir|dessert|coffee|bakery)/.test(
          hay
        );
      const isLight =
        /(meze|humus|salata|soğuk|patates|çıtır|vegan|başlangıç|mezze|side|light)/.test(
          hay
        );

      if (mood === "sweet") {
        score += isSweetOrDrink ? 45 : -10;
      } else if (mood === "light") {
        score += isLight || (item.calories && item.calories < 420) ? 40 : 0;
      } else if (mood === "hearty") {
        score += !isSweetOrDrink && !isLight ? 42 : 0;
        if (item.price >= 350) score += 10;
      } else {
        // surprise
        if (item.tags.includes("chef")) score += 30;
        if (item.tags.includes("new")) score += 18;
      }

      if (taste === "spicy" && item.tags.includes("spicy")) score += 45;
      if (
        taste === "vegan" &&
        (item.tags.includes("vegan") || item.tags.includes("gluten_free"))
      ) {
        score += 45;
      }
      if (taste === "popular" && (item.tags.includes("popular") || item.tags.includes("chef"))) {
        score += 35;
      }

      return { item, score };
    });

    return scored.sort((a, b) => b.score - a.score).map((s) => s.item);
  }, [items, catNameById, mood, taste]);

  const recommended =
    rankedMatches.length > 0
      ? rankedMatches[pickCursor % rankedMatches.length]
      : null;

  const pairing = useMemo(() => {
    if (!recommended?.pairing_item_id) return null;
    return items.find((i) => i.id === recommended.pairing_item_id && i.is_available) || null;
  }, [recommended, items]);

  const handleReset = () => {
    setStep(1);
    setPickCursor(0);
  };

  const formatPrice = (price: number) =>
    `${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(price)} ${venue.currency}`;

  const moodOptions: { id: MoodChoice; emoji: string; tr: string; en: string; subTr: string }[] = [
    { id: "hearty", emoji: "🔥", tr: "Doyurucu & Ana Yemek", en: "Hearty & Main Dish", subTr: "Izgara, burger, sıcak ana tabak" },
    { id: "light", emoji: "🥗", tr: "Hafif & Paylaşımlık", en: "Light & Shareable", subTr: "Meze, eşlikçi veya ferah seçenek" },
    { id: "sweet", emoji: "☕", tr: "Tatlı & Kahve Keyfi", en: "Sweet & Coffee", subTr: "Tatlı, fırın veya imza içecek" },
    { id: "surprise", emoji: "✨", tr: "Şef Beni Şaşırtsın", en: "Surprise Me, Chef", subTr: "Mekanın en özel imza tabağı" },
  ];

  const tasteOptions: { id: TasteChoice; tr: string; en: string }[] = [
    { id: "popular", tr: "En Çok Tercih Edilen", en: "Most Popular" },
    { id: "any", tr: "Fark Etmez · En İyisi Olsun", en: "Anything Best" },
    { id: "spicy", tr: "Baharatlı / Yoğun Lezzet", en: "Spicy & Bold" },
    { id: "vegan", tr: "Vegan / Glutensiz / Hafif", en: "Vegan / Light" },
  ];

  return (
    <ModalSheet
      open={open}
      onClose={() => {
        onClose();
        setTimeout(handleReset, 250);
      }}
      ariaLabel="Şef Bana Önersin"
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

        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: theme.accent }}
            >
              <Sparkles className="h-3 w-3" />
              {lang === "tr" ? "Şefin Akıllı Önerisi" : "Chef Matchmaker"}
            </p>
            <h1 className={`${theme.displayFontClass} mt-0.5 text-2xl font-semibold`}>
              {step === 1
                ? lang === "tr"
                  ? "Şu an canın ne çekiyor?"
                  : "What are you craving?"
                : step === 2
                  ? lang === "tr"
                    ? "Özel bir tercihin var mı?"
                    : "Any flavor preference?"
                  : lang === "tr"
                    ? "Şefin Senin İçin Seçimi"
                    : "Chef's Pick For You"}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              setTimeout(handleReset, 250);
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition active:scale-92"
            style={{ borderColor: theme.border }}
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step 1: Mood */}
        {step === 1 && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {moodOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setMood(opt.id);
                  setPickCursor(0);
                  setStep(2);
                }}
                className="flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.97]"
                style={{
                  borderColor: theme.border,
                  backgroundColor: theme.surfaceElevated,
                }}
              >
                <span className="text-xl leading-none">{opt.emoji}</span>
                <div>
                  <p className="text-xs font-bold">
                    {lang === "tr" ? opt.tr : opt.en}
                  </p>
                  <p
                    className="mt-0.5 text-[11px]"
                    style={{ color: theme.inkMuted }}
                  >
                    {opt.subTr}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Step 2: Preference */}
        {step === 2 && (
          <div className="mt-4 space-y-2.5">
            {tasteOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTaste(opt.id);
                  setPickCursor(0);
                  setStep(3);
                }}
                className="flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-xs font-bold transition-all active:scale-[0.98]"
                style={{
                  borderColor: theme.border,
                  backgroundColor: theme.surfaceElevated,
                }}
              >
                <span>{lang === "tr" ? opt.tr : opt.en}</span>
                <Sparkles className="h-3.5 w-3.5" style={{ color: theme.accent }} />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setStep(1)}
              className="pt-1 text-xs font-medium opacity-70 hover:opacity-100"
            >
              ← Geri dön
            </button>
          </div>
        )}

        {/* Step 3: Recommended Dish Reveal */}
        {step === 3 && recommended && (
          <div className="mt-4 space-y-4">
            <div
              className="overflow-hidden rounded-[22px] border"
              style={{
                borderColor: theme.border,
                backgroundColor: theme.surfaceElevated,
              }}
            >
              <div className="relative h-48 w-full">
                <img
                  src={recommended.image_url || venue.hero_image}
                  alt={recommended.name_tr}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15" />
                <span
                  className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentInk,
                  }}
                >
                  {lang === "tr" ? "Mükemmel Eşleşme" : "Perfect Match"}
                </span>
                <span className="tabular-price absolute bottom-3 right-3 rounded-full bg-black/75 px-3 py-1 font-mono text-sm font-bold text-white backdrop-blur-md">
                  {formatPrice(recommended.price)}
                </span>
              </div>

              <div className="p-4">
                <h2 className={`${theme.displayFontClass} text-2xl font-semibold`}>
                  {lang === "tr"
                    ? recommended.name_tr
                    : recommended.name_en || recommended.name_tr}
                </h2>
                <p
                  className="mt-1 text-xs leading-relaxed"
                  style={{ color: theme.inkMuted }}
                >
                  {lang === "tr"
                    ? recommended.description_tr
                    : recommended.description_en || recommended.description_tr}
                </p>
                <div
                  className="mt-2.5 flex items-center gap-3 text-[11px]"
                  style={{ color: theme.inkMuted }}
                >
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" style={{ color: theme.accent }} />
                    ~{recommended.prep_minutes} dk
                  </span>
                  {pairing && (
                    <span className="truncate">
                      · Yanına:{" "}
                      <strong style={{ color: theme.ink }}>
                        {pairing.name_tr}
                      </strong>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => onAddToTray(recommended)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border py-3 text-xs font-bold transition active:scale-96"
                style={{
                  borderColor: theme.border,
                  backgroundColor: theme.surfaceElevated,
                  color: theme.ink,
                }}
              >
                {(trayQuantities[recommended.id] || 0) > 0 ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    Listemde ({trayQuantities[recommended.id]})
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
                  const target = recommended;
                  onClose();
                  setTimeout(handleReset, 250);
                  onCallWaiterWithItem(target);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-3 text-xs font-bold shadow-lg transition hover:brightness-105 active:scale-96"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentInk,
                }}
              >
                <BellRing className="h-3.5 w-3.5" />
                Garson Çağır
              </button>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={handleReset}
                className="opacity-70 hover:opacity-100"
              >
                ← Tercihleri Değiştir
              </button>
              {rankedMatches.length > 1 && (
                <button
                  type="button"
                  onClick={() => setPickCursor((c) => c + 1)}
                  className="inline-flex items-center gap-1.5 font-semibold"
                  style={{ color: theme.accent }}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Başka Öner
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </ModalSheet>
  );
}
