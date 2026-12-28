import type { VenueThemeId } from "./types";

export type ThemeLayoutVariant =
  | "michelin"
  | "magazine"
  | "swiss"
  | "coastal"
  | "botanical"
  | "maison";

export interface ThemeTokens {
  id: VenueThemeId;
  layout: ThemeLayoutVariant;
  nameTr: string;
  layoutBadgeTr: string;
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
    layout: "michelin",
    nameTr: "Atelier · Koyu Mermer",
    layoutBadgeTr: "Michelin Tadım Düzeni",
    taglineTr: "Sinematik koyu kapak, ince pirinç çizgiler ve tadım listesi",
    suitableForTr: "Fine Dining · Ocakbaşı · Steakhouse · Lounge",
    isDark: true,
    bg: "#09090B",
    surface: "#141417",
    surfaceElevated: "#1E1E22",
    ink: "#F5F2EC",
    inkMuted: "#9C9890",
    accent: "#CFA566",
    accentInk: "#09090B",
    border: "rgba(207, 165, 102, 0.2)",
    badgeBg: "rgba(207, 165, 102, 0.14)",
    displayFontClass: "font-serif-editorial",
    radiusCard: "18px",
    radiusPill: "999px",
    qrCardBg: "#0F0F11",
    qrCardInk: "#F5F3EF",
    qrDotColor: "#F5F3EF",
  },
  roastery: {
    id: "roastery",
    layout: "magazine",
    nameTr: "Roastery · Kinfolk Dergi",
    layoutBadgeTr: "2 Sütun Dergi Izgarası",
    taglineTr: "Çerçeveli dergi kapağı ve 2 sütunlu görsel kafe kartları",
    suitableForTr: "3. Nesil Kahveci · Fırın · Brunch · Kahvaltı",
    isDark: false,
    bg: "#F5EFE6",
    surface: "#FFFDF9",
    surfaceElevated: "#ECE3D5",
    ink: "#1F1814",
    inkMuted: "#74655A",
    accent: "#B54B2A",
    accentInk: "#FFFFFF",
    border: "rgba(31, 24, 20, 0.1)",
    badgeBg: "rgba(181, 75, 42, 0.11)",
    displayFontClass: "font-serif-warm",
    radiusCard: "22px",
    radiusPill: "999px",
    qrCardBg: "#F5F1E8",
    qrCardInk: "#1F1814",
    qrDotColor: "#1F1814",
  },
  bistro: {
    id: "bistro",
    layout: "swiss",
    nameTr: "Bistro · İsviçre Poster",
    layoutBadgeTr: "Keskin Poster & 01/02 İndeks",
    taglineTr: "Cesur tipografik poster başlık, keskin çizgiler ve numaralı indeks",
    suitableForTr: "Smash Burger · Sokak Lezzetleri · Modern Bistro",
    isDark: false,
    bg: "#F3F2EC",
    surface: "#FFFFFF",
    surfaceElevated: "#E7E5DC",
    ink: "#0B0B0B",
    inkMuted: "#5B5A54",
    accent: "#E03121",
    accentInk: "#FFFFFF",
    border: "rgba(11, 11, 11, 0.18)",
    badgeBg: "rgba(224, 49, 33, 0.1)",
    displayFontClass: "font-grotesk-display",
    radiusCard: "6px",
    radiusPill: "6px",
    qrCardBg: "#FFFFFF",
    qrCardInk: "#0B0B0B",
    qrDotColor: "#0B0B0B",
  },
  aegean: {
    id: "aegean",
    layout: "coastal",
    nameTr: "Ege · Akdeniz Kemeri",
    layoutBadgeTr: "Kemerli Sahil Galerisi",
    taglineTr: "Beyaz badanalı yüzey, kemerli fotoğraf portalı ve kobalt mavisi",
    suitableForTr: "Balık Restoranı · Meyhane · Sahil · Akdeniz",
    isDark: false,
    bg: "#F2F7FD",
    surface: "#FFFFFF",
    surfaceElevated: "#E3EEF9",
    ink: "#0D2340",
    inkMuted: "#546F91",
    accent: "#124B94",
    accentInk: "#FFFFFF",
    border: "rgba(18, 75, 148, 0.14)",
    badgeBg: "rgba(18, 75, 148, 0.1)",
    displayFontClass: "font-serif-editorial",
    radiusCard: "24px",
    radiusPill: "999px",
    qrCardBg: "#0F2544",
    qrCardInk: "#F4F7FB",
    qrDotColor: "#0F2544",
  },
  botanical: {
    id: "botanical",
    layout: "botanical",
    nameTr: "Botanik · Zümrüt Sera",
    layoutBadgeTr: "Tam Genişlik Sinema Kartlar",
    taglineTr: "Derin zümrüt zemin, çift altın çerçeve ve tam ekran yemek vitrinleri",
    suitableForTr: "Bahçeli Restoran · Kokteyl Bar · Organik Mutfak",
    isDark: true,
    bg: "#0A1914",
    surface: "#122720",
    surfaceElevated: "#1A352C",
    ink: "#F2EFE6",
    inkMuted: "#95B0A5",
    accent: "#D2B26E",
    accentInk: "#0A1914",
    border: "rgba(210, 178, 110, 0.22)",
    badgeBg: "rgba(210, 178, 110, 0.15)",
    displayFontClass: "font-serif-warm",
    radiusCard: "24px",
    radiusPill: "999px",
    qrCardBg: "#0D1B16",
    qrCardInk: "#F3F1EA",
    qrDotColor: "#0D1B16",
  },
  patisserie: {
    id: "patisserie",
    layout: "maison",
    nameTr: "Maison · Parisien Pastane",
    layoutBadgeTr: "Oval Madalyon & Dairesel Kart",
    taglineTr: "İpek pudra zemin, oval madalyon kapak ve yuvarlak pasta tabakları",
    suitableForTr: "Pastane · Çikolatacı · Tatlıcı · Gelateria",
    isDark: false,
    bg: "#FCF5F4",
    surface: "#FFFFFF",
    surfaceElevated: "#F4E6E4",
    ink: "#28151B",
    inkMuted: "#84646D",
    accent: "#A3485E",
    accentInk: "#FFFFFF",
    border: "rgba(163, 72, 94, 0.16)",
    badgeBg: "rgba(163, 72, 94, 0.1)",
    displayFontClass: "font-serif-editorial",
    radiusCard: "28px",
    radiusPill: "999px",
    qrCardBg: "#261015",
    qrCardInk: "#FAF4F2",
    qrDotColor: "#261015",
  },
};

export const CURATED_ACCENT_SWATCHES: { name: string; hex: string }[] = [
  { name: "Şampanya Altın", hex: "#CFA566" },
  { name: "Ege Kobalt", hex: "#124B94" },
  { name: "Zümrüt", hex: "#1F6E54" },
  { name: "Terrakota", hex: "#B54B2A" },
  { name: "İsviçre Kırmızı", hex: "#E03121" },
  { name: "Gül Bronzu", hex: "#A3485E" },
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
