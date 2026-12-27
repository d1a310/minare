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
    bg: "#0B0B0C",
    surface: "#151517",
    surfaceElevated: "#1E1E21",
    ink: "#F5F3EF",
    inkMuted: "#9E9B94",
    accent: "#CFA566",
    accentInk: "#0B0B0C",
    border: "rgba(255, 255, 255, 0.09)",
    badgeBg: "rgba(207, 165, 102, 0.13)",
    displayFontClass: "font-serif-editorial",
    radiusCard: "22px",
    radiusPill: "999px",
    qrCardBg: "#0F0F11",
    qrCardInk: "#F5F3EF",
    qrDotColor: "#F5F3EF",
  },
  roastery: {
    id: "roastery",
    nameTr: "Roastery · Sıcak Kağıt",
    taglineTr: "3. nesil kahveciler, fırın ve tatlı atölyeleri",
    suitableForTr: "Kahveci · Pastane · Tatlıcı · Kahvaltı",
    isDark: false,
    bg: "#F5F2EC",
    surface: "#FFFFFF",
    surfaceElevated: "#EFEBE3",
    ink: "#1B1917",
    inkMuted: "#6F6962",
    accent: "#A84E32",
    accentInk: "#FFFFFF",
    border: "rgba(27, 25, 23, 0.085)",
    badgeBg: "rgba(168, 78, 50, 0.1)",
    displayFontClass: "font-serif-warm",
    radiusCard: "22px",
    radiusPill: "999px",
    qrCardBg: "#F5F2EC",
    qrCardInk: "#1B1917",
    qrDotColor: "#1B1917",
  },
  bistro: {
    id: "bistro",
    nameTr: "Bistro · Modern İsviçre",
    taglineTr: "Gurme burger, sokak lezzetleri ve modern bistro",
    suitableForTr: "Burger · Bistro · Sokak Lezzetleri · Brasserie",
    isDark: false,
    bg: "#F4F4F5",
    surface: "#FFFFFF",
    surfaceElevated: "#EAEAEF",
    ink: "#09090B",
    inkMuted: "#63636B",
    accent: "#D63324",
    accentInk: "#FFFFFF",
    border: "rgba(9, 9, 11, 0.09)",
    badgeBg: "rgba(214, 51, 36, 0.09)",
    displayFontClass: "font-grotesk-display",
    radiusCard: "18px",
    radiusPill: "999px",
    qrCardBg: "#FFFFFF",
    qrCardInk: "#09090B",
    qrDotColor: "#09090B",
  },
};

export const TAG_LABELS: Record<string, { tr: string; en: string }> = {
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
