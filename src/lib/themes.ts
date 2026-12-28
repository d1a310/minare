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
    taglineTr: "Fine dining, ocakbaşı, steakhouse ve akşam restoranları",
    suitableForTr: "Restoran · Ocakbaşı · Steakhouse · Lounge",
    isDark: true,
    bg: "#0B0B0C",
    surface: "#151517",
    surfaceElevated: "#1F1F23",
    ink: "#F5F3EF",
    inkMuted: "#9E9B94",
    accent: "#CFA566",
    accentInk: "#0B0B0C",
    border: "rgba(255, 255, 255, 0.095)",
    badgeBg: "rgba(207, 165, 102, 0.14)",
    displayFontClass: "font-serif-editorial",
    radiusCard: "22px",
    radiusPill: "999px",
    qrCardBg: "#0F0F11",
    qrCardInk: "#F5F3EF",
    qrDotColor: "#F5F3EF",
  },
  roastery: {
    id: "roastery",
    nameTr: "Roastery · Sıcak Ketenden",
    taglineTr: "3. nesil kahveciler, ekşi maya fırın ve kahvaltı evleri",
    suitableForTr: "Kahveci · Fırın · Brunch · Kahvaltı",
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
    taglineTr: "Gurme burger, sokak lezzetleri ve modern şehir bistroları",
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
  aegean: {
    id: "aegean",
    nameTr: "Ege · Sahil & Kobalt",
    taglineTr: "Balık restoranları, meyhane, teras ve Akdeniz mutfağı",
    suitableForTr: "Balık · Meyhane · Sahil · Akdeniz Mutfağı",
    isDark: false,
    bg: "#F4F7FB",
    surface: "#FFFFFF",
    surfaceElevated: "#E8EFF8",
    ink: "#0F1E33",
    inkMuted: "#5B6E87",
    accent: "#1B5299",
    accentInk: "#FFFFFF",
    border: "rgba(15, 30, 51, 0.09)",
    badgeBg: "rgba(27, 82, 153, 0.1)",
    displayFontClass: "font-serif-editorial",
    radiusCard: "22px",
    radiusPill: "999px",
    qrCardBg: "#0F2544",
    qrCardInk: "#F4F7FB",
    qrDotColor: "#0F2544",
  },
  botanical: {
    id: "botanical",
    nameTr: "Botanik · Zümrüt Gece",
    taglineTr: "Bahçeli restoranlar, organik mutfak, kokteyl & lounge",
    suitableForTr: "Bahçe · Organik Mutfak · Kokteyl Bar · Fine Cafe",
    isDark: true,
    bg: "#0C1713",
    surface: "#13231D",
    surfaceElevated: "#1B3028",
    ink: "#F3F1EA",
    inkMuted: "#98ADA4",
    accent: "#C8AA6B",
    accentInk: "#0C1713",
    border: "rgba(243, 241, 234, 0.1)",
    badgeBg: "rgba(200, 170, 107, 0.14)",
    displayFontClass: "font-serif-warm",
    radiusCard: "22px",
    radiusPill: "999px",
    qrCardBg: "#0D1B16",
    qrCardInk: "#F3F1EA",
    qrDotColor: "#0D1B16",
  },
  patisserie: {
    id: "patisserie",
    nameTr: "Maison · İpek & Gül Bronzu",
    taglineTr: "Butik pastane, çikolata atölyesi, tatlıcı ve gelateria",
    suitableForTr: "Pastane · Tatlıcı · Çikolatacı · Gelateria",
    isDark: false,
    bg: "#FAF5F3",
    surface: "#FFFFFF",
    surfaceElevated: "#F2E7E3",
    ink: "#231619",
    inkMuted: "#7C646B",
    accent: "#9E4D60",
    accentInk: "#FFFFFF",
    border: "rgba(35, 22, 25, 0.085)",
    badgeBg: "rgba(158, 77, 96, 0.1)",
    displayFontClass: "font-serif-editorial",
    radiusCard: "24px",
    radiusPill: "999px",
    qrCardBg: "#2A1116",
    qrCardInk: "#FAF5F3",
    qrDotColor: "#2A1116",
  },
};

export const CURATED_ACCENT_SWATCHES: { name: string; hex: string }[] = [
  { name: "Şampanya Altın", hex: "#CFA566" },
  { name: "Ege Kobalt", hex: "#1B5299" },
  { name: "Zümrüt", hex: "#1F6E54" },
  { name: "Terrakota", hex: "#A84E32" },
  { name: "İsviçre Kırmızı", hex: "#D63324" },
  { name: "Gül Bronzu", hex: "#9E4D60" },
  { name: "Mürdüm Kadife", hex: "#6B3850" },
  { name: "Grafit Siyah", hex: "#18181B" },
];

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
