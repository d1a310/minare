import type { VenueThemeId } from "./types";

export interface ThemeTokens {
  id: VenueThemeId;
  nameTr: string;
  taglineTr: string;
  suitableForTr: string;
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceElevated: string;
  ink: string;
  inkMuted: string;
  accent: string;
  accentInk: string;
  border: string;
  badgeBg: string;
  displayFontClass: string;
  radiusCard: string;
  radiusPill: string;
  qrCardBg: string;
  qrCardInk: string;
  qrDotColor: string;
}

export const VENUE_THEMES: Record<VenueThemeId, ThemeTokens> = {
  atelier: {
    id: "atelier",
    nameTr: "Atelier · Koyu Mermer",
    taglineTr: "Fine dining, ocakbaşı ve akşam restoranları",
    suitableForTr: "Restoran · Ocakbaşı · Steakhouse · Lounge",
    isDark: true,
    bg: "#0D0C0B",
    surface: "#161412",
    surfaceElevated: "#1F1C18",
    ink: "#F4EFE6",
    inkMuted: "#A59B8C",
    accent: "#C89B54",
    accentInk: "#0D0C0B",
    border: "rgba(244, 239, 230, 0.12)",
    badgeBg: "rgba(200, 155, 84, 0.14)",
    displayFontClass: "font-serif-editorial",
    radiusCard: "18px",
    radiusPill: "999px",
    qrCardBg: "#11100E",
    qrCardInk: "#F4EFE6",
    qrDotColor: "#F4EFE6",
  },
  roastery: {
    id: "roastery",
    nameTr: "Roastery · Sıcak Kağıt",
    taglineTr: "3. nesil kahveciler, fırın ve tatlı atölyeleri",
    suitableForTr: "Kahveci · Pastane · Tatlıcı · Kahvaltı",
    isDark: false,
    bg: "#F6F1E7",
    surface: "#FDFBF7",
    surfaceElevated: "#EFE7D8",
    ink: "#231914",
    inkMuted: "#736256",
    accent: "#B85334",
    accentInk: "#FDFBF7",
    border: "rgba(35, 25, 20, 0.12)",
    badgeBg: "rgba(184, 83, 52, 0.11)",
    displayFontClass: "font-serif-warm",
    radiusCard: "20px",
    radiusPill: "999px",
    qrCardBg: "#F6F1E7",
    qrCardInk: "#231914",
    qrDotColor: "#231914",
  },
  bistro: {
    id: "bistro",
    nameTr: "Bistro · Modern İsviçre",
    taglineTr: "Gurme burger, sokak lezzetleri ve modern bistro",
    suitableForTr: "Burger · Bistro · Sokak Lezzetleri · Brasserie",
    isDark: false,
    bg: "#F8F7F4",
    surface: "#FFFFFF",
    surfaceElevated: "#ECEAE4",
    ink: "#111111",
    inkMuted: "#61605B",
    accent: "#D9381E",
    accentInk: "#FFFFFF",
    border: "rgba(17, 17, 17, 0.14)",
    badgeBg: "rgba(217, 56, 30, 0.1)",
    displayFontClass: "font-grotesk-display",
    radiusCard: "12px",
    radiusPill: "10px",
    qrCardBg: "#FFFFFF",
    qrCardInk: "#111111",
    qrDotColor: "#111111",
  },
};

export const TAG_LABELS: Record<
  string,
  { tr: string; en: string }
> = {
  chef: { tr: "Şefin İmzası", en: "Chef's Signature" },
  popular: { tr: "Çok Satan", en: "Best Seller" },
  vegan: { tr: "Vegan", en: "Vegan" },
  gluten_free: { tr: "Glutensiz", en: "Gluten-Free" },
  spicy: { tr: "Acılı", en: "Spicy" },
  new: { tr: "Yeni", en: "New" },
};

export const WAITER_REQUEST_LABELS: Record<
  string,
  { tr: string; en: string; descTr: string; descEn: string }
> = {
  order: {
    tr: "Sipariş Vermek İstiyorum",
    en: "Ready to Order",
    descTr: "Menüyü inceledik, sipariş için hazırız",
    descEn: "We are ready to place our order",
  },
  bill: {
    tr: "Hesabı Alabilir miyiz?",
    en: "Request the Bill",
    descTr: "Kart veya nakit ödeme için hesap",
    descEn: "Ready to settle the check",
  },
  water: {
    tr: "Su / Peçete / Servis",
    en: "Water & Table Service",
    descTr: "Ekstra bardak, su veya peçete talebi",
    descEn: "Extra water, napkins, or cutlery",
  },
  general: {
    tr: "Garsonu Masaya Çağır",
    en: "Call Waiter to Table",
    descTr: "Kısa bir soru veya özel talep için",
    descEn: "Quick assistance at the table",
  },
};
