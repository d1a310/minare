"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import {
  addCategory,
  deleteCategory,
  deleteMenuItem,
  formatCategoryHours,
  renameCategory,
  reorderMenuItem,
  updateItemQuick,
  upsertMenuItem,
} from "@/lib/store";
import { uploadOptimizedImage } from "@/lib/image-upload";
import { safeUUID } from "@/lib/uuid";
import { TAG_LABELS } from "@/lib/themes";
import type { Category, MenuItem, MenuTag, Venue } from "@/lib/types";
import { ModalSheet } from "../ModalSheet";
import { BulkImportMenuModal } from "./BulkImportMenuModal";

interface MenuManagerTabProps {
  venue: Venue;
  categories: Category[];
  items: MenuItem[];
  onRefresh: () => Promise<void>;
}

const ALL_TAGS: MenuTag[] = ["chef", "popular", "vegan", "gluten_free", "spicy", "new"];
const COMMON_ALLERGENS = [
  "Gluten",
  "Süt",
  "Yumurta",
  "Kuruyemiş",
  "Susam",
  "Deniz Ürünleri",
  "Soya",
];

const HOUR_PRESETS: {
  label: string;
  start: number | null;
  end: number | null;
}[] = [
  { label: "Her Zaman", start: null, end: null },
  { label: "Sabah / Kahvaltı (06–13)", start: 6, end: 13 },
  { label: "Öğle & Akşam (12–23)", start: 12, end: 23 },
  { label: "Akşam / Gece (17–03)", start: 17, end: 3 },
];

export function MenuManagerTab({
  venue,
  categories,
  items,
  onRefresh,
}: MenuManagerTabProps) {
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [inlinePriceId, setInlinePriceId] = useState<string | null>(null);
  const [inlinePriceVal, setInlinePriceVal] = useState<string>("");

  // Category modal / inline state
  const [addingCat, setAddingCat] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catTr, setCatTr] = useState("");
  const [catEn, setCatEn] = useState("");
  const [catStartHour, setCatStartHour] = useState<number | null>(null);
  const [catEndHour, setCatEndHour] = useState<number | null>(null);

  // Item modal & Bulk text importer
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [savingItem, setSavingItem] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadMeta, setUploadMeta] = useState<string | null>(null);

  const visibleItems = items
    .filter((it) => selectedCat === "all" || it.category_id === selectedCat)
    .sort((a, b) => a.sort_order - b.sort_order);

  const activeCategoryObj =
    selectedCat !== "all"
      ? categories.find((c) => c.id === selectedCat) || null
      : null;

  const handleSaveInlinePrice = async (item: MenuItem) => {
    const parsed = Number(inlinePriceVal.replace(",", "."));
    if (!Number.isFinite(parsed) || parsed < 0) {
      setInlinePriceId(null);
      return;
    }
    await updateItemQuick(venue.id, item.id, { price: parsed });
    setInlinePriceId(null);
    await onRefresh();
  };

  const handleToggleAvailable = async (item: MenuItem) => {
    await updateItemQuick(venue.id, item.id, { is_available: !item.is_available });
    await onRefresh();
  };

  const handleToggleFeatured = async (item: MenuItem) => {
    await updateItemQuick(venue.id, item.id, { is_featured: !item.is_featured });
    await onRefresh();
  };

  const handleDelete = async (item: MenuItem) => {
    const ok = window.confirm(`"${item.name_tr}" ürününü menüden silmek istediğinize emin misiniz?`);
    if (!ok) return;
    await deleteMenuItem(venue.id, item.id);
    await onRefresh();
  };

  const handleReorder = async (item: MenuItem, dir: "up" | "down") => {
    const sameCat = items.filter((i) => i.category_id === item.category_id);
    await reorderMenuItem(venue.id, sameCat, item.id, dir);
    await onRefresh();
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catTr.trim()) return;
    if (editingCatId) {
      await renameCategory(
        venue.id,
        editingCatId,
        catTr,
        catEn,
        catStartHour,
        catEndHour
      );
    } else {
      await addCategory(venue.id, catTr, catEn, catStartHour, catEndHour);
    }
    setCatTr("");
    setCatEn("");
    setCatStartHour(null);
    setCatEndHour(null);
    setEditingCatId(null);
    setAddingCat(false);
    await onRefresh();
  };

  const handleDeleteActiveCategory = async () => {
    if (!activeCategoryObj) return;
    const count = items.filter((i) => i.category_id === activeCategoryObj.id).length;
    const ok = window.confirm(
      count > 0
        ? `"${activeCategoryObj.name_tr}" kategorisi ve içindeki ${count} ürün silinsin mi?`
        : `"${activeCategoryObj.name_tr}" kategorisi silinsin mi?`
    );
    if (!ok) return;
    await deleteCategory(venue.id, activeCategoryObj.id);
    setSelectedCat("all");
    await onRefresh();
  };

  const openNewItem = () => {
    setUploadMeta(null);
    setEditingItem({
      id: safeUUID(),
      venue_id: venue.id,
      category_id:
        selectedCat !== "all" ? selectedCat : categories[0]?.id || "",
      name_tr: "",
      name_en: "",
      description_tr: "",
      description_en: "",
      price: 250,
      image_url: "",
      is_available: true,
      is_featured: false,
      prep_minutes: 10,
      calories: null,
      tags: [],
      allergens: [],
      pairing_item_id: null,
      sort_order: items.length + 1,
    });
  };

  const handleFileImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingItem) return;
    setUploadingImg(true);
    setUploadMeta(null);
    try {
      const res = await uploadOptimizedImage(file, venue.slug, "items");
      setEditingItem({ ...editingItem, image_url: res.url });
      setUploadMeta(
        res.uploadedToCloud
          ? `Retina kalite · ${res.sizeKb} KB · Buluta yüklendi ✓`
          : `Retina kalite · ${res.sizeKb} KB optimize edildi ✓`
      );
    } catch {
      setUploadMeta("Görsel işlenemedi, lütfen JPG/PNG/WebP deneyin.");
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.name_tr?.trim() || !editingItem.category_id) {
      return;
    }
    setSavingItem(true);
    try {
      await upsertMenuItem({
        id: editingItem.id || safeUUID(),
        venue_id: venue.id,
        category_id: editingItem.category_id,
        name_tr: editingItem.name_tr.trim(),
        name_en: editingItem.name_en?.trim() || editingItem.name_tr.trim(),
        description_tr: editingItem.description_tr?.trim() || "",
        description_en:
          editingItem.description_en?.trim() ||
          editingItem.description_tr?.trim() ||
          "",
        price: Number(editingItem.price) || 0,
        image_url: editingItem.image_url?.trim() || "",
        is_available: editingItem.is_available !== false,
        is_featured: Boolean(editingItem.is_featured),
        prep_minutes: Number(editingItem.prep_minutes) || 10,
        calories: editingItem.calories ? Number(editingItem.calories) : null,
        tags: editingItem.tags || [],
        allergens: editingItem.allergens || [],
        pairing_item_id: editingItem.pairing_item_id || null,
        sort_order: editingItem.sort_order || items.length + 1,
      });
      setEditingItem(null);
      await onRefresh();
    } finally {
      setSavingItem(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Action Header */}
      <div className="card-luxury flex flex-col justify-between gap-3 rounded-[26px] p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9D7035]">
            Anlık Fiyat, Fotoğraf &amp; Stok Kontrolü
          </p>
          <h2 className="font-serif-editorial mt-1 text-2xl font-semibold">
            Menü Yönetimi ({items.length} ürün)
          </h2>
          <p className="mt-0.5 text-xs text-[#686056]">
            Telefondan çektiğiniz ürün fotoğrafları otomatik retina kalitesinde
            optimize edilip menüye aynı estetikte yerleşir.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setBulkImportOpen(true)}
            className="btn-luxury-brass inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold"
          >
            <Camera className="h-3.5 w-3.5" />
            AI Menü Tara / Toplu Ekle
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingCatId(null);
              setCatTr("");
              setCatEn("");
              setCatStartHour(null);
              setCatEndHour(null);
              setAddingCat((v) => !v);
            }}
            className="btn-luxury-soft inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5 text-[#9D7035]" />
            Kategori Ekle
          </button>
          <button
            type="button"
            onClick={openNewItem}
            disabled={categories.length === 0}
            className="btn-luxury-dark inline-flex items-center gap-1.5 rounded-full px-4.5 py-2.5 text-xs font-semibold disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5 text-[#D7AD6A]" />
            Yeni Ürün Ekle
          </button>
        </div>
      </div>

      {/* Inline Add / Edit Category Form with Smart Time-of-Day Scheduling */}
      {addingCat && (
        <form
          onSubmit={handleSaveCategory}
          className="card-luxury space-y-3.5 rounded-[22px] border border-[#9E7B47]/35 p-4 sm:p-5"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <input
              type="text"
              required
              autoFocus
              value={catTr}
              onChange={(e) => setCatTr(e.target.value)}
              placeholder="Kategori adı (ör. Kahvaltı & Kruvasan)"
              className="flex-1 rounded-xl border border-black/12 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#111111]"
            />
            <input
              type="text"
              value={catEn}
              onChange={(e) => setCatEn(e.target.value)}
              placeholder="İngilizce (opsiyonel — ör. Breakfast)"
              className="flex-1 rounded-xl border border-black/12 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#111111]"
            />
          </div>

          <div className="rounded-2xl border border-black/[0.07] bg-[#F8F7F4] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#111111]">
                <Clock className="h-3.5 w-3.5 text-[#9E7B47]" />
                Akıllı Servis Saati (Opsiyonel)
              </span>
              <span className="text-[10px] text-[#6E6D6A]">
                Aktif saatteki kategoriler misafir menüsünde otomatik en üste
                çıkar
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {HOUR_PRESETS.map((preset) => {
                const active =
                  catStartHour === preset.start && catEndHour === preset.end;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setCatStartHour(preset.start);
                      setCatEndHour(preset.end);
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all active:scale-95 ${
                      active ? "btn-luxury-dark" : "btn-luxury-soft"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {catStartHour !== null && catEndHour !== null && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#6E6D6A]">
                  Başlangıç:
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={catStartHour}
                    onChange={(e) =>
                      setCatStartHour(
                        Math.max(0, Math.min(23, Number(e.target.value) || 0))
                      )
                    }
                    className="w-16 rounded-lg border border-black/12 bg-white px-2 py-1 text-center font-mono text-xs font-bold text-[#111111] outline-none"
                  />
                  :00
                </label>
                <span className="text-[#6E6D6A]">–</span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#6E6D6A]">
                  Bitiş:
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={catEndHour}
                    onChange={(e) =>
                      setCatEndHour(
                        Math.max(0, Math.min(23, Number(e.target.value) || 0))
                      )
                    }
                    className="w-16 rounded-lg border border-black/12 bg-white px-2 py-1 text-center font-mono text-xs font-bold text-[#111111] outline-none"
                  />
                  :00
                </label>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setAddingCat(false);
                setEditingCatId(null);
              }}
              className="btn-luxury-soft rounded-full px-4 py-2 text-xs font-semibold"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="btn-luxury-dark rounded-full px-5 py-2 text-xs font-semibold"
            >
              {editingCatId ? "Kategoriyi Güncelle" : "Kategoriyi Kaydet"}
            </button>
          </div>
        </form>
      )}

      {/* Category Filter Strip + Active Category Edit/Delete */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCat("all")}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              selectedCat === "all"
                ? "border-[#141210] bg-[#141210] text-[#F5F1E8]"
                : "border-[#141210]/15 bg-[#FBF9F4] text-[#141210]"
            }`}
          >
            Tümü ({items.length})
          </button>
          {categories.map((cat) => {
            const count = items.filter((i) => i.category_id === cat.id).length;
            const hours = formatCategoryHours(cat);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                  selectedCat === cat.id
                    ? "border-[#141210] bg-[#141210] text-[#F5F1E8]"
                    : "border-[#141210]/15 bg-[#FBF9F4] text-[#141210]"
                }`}
              >
                <span>
                  {cat.name_tr} ({count})
                </span>
                {hours && (
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[9px] ${
                      selectedCat === cat.id
                        ? "bg-white/15 text-[#CFA566]"
                        : "bg-[#9E7B47]/12 text-[#876430]"
                    }`}
                  >
                    <Clock className="h-2.5 w-2.5" />
                    {String(cat.start_hour).padStart(2, "0")}–
                    {String(cat.end_hour).padStart(2, "0")}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeCategoryObj && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEditingCatId(activeCategoryObj.id);
                setCatTr(activeCategoryObj.name_tr);
                setCatEn(activeCategoryObj.name_en);
                setCatStartHour(activeCategoryObj.start_hour ?? null);
                setCatEndHour(activeCategoryObj.end_hour ?? null);
                setAddingCat(true);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#141210]/15 bg-white px-3 py-1 text-[11px] font-semibold text-[#141210]"
            >
              <Pencil className="h-3 w-3" />
              Düzenle / Saat
            </button>
            <button
              type="button"
              onClick={handleDeleteActiveCategory}
              className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-3 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="h-3 w-3" />
              Kategoriyi Sil
            </button>
          </div>
        )}
      </div>

      {/* Product Rows */}
      {visibleItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#141210]/20 bg-[#FBF9F4] p-8 text-center">
          <p className="font-serif-editorial text-xl font-semibold">
            {categories.length === 0
              ? "Önce bir kategori ekleyin"
              : "Bu kategoride henüz ürün yok"}
          </p>
          <p className="mt-1 text-xs text-[#686056]">
            {categories.length === 0
              ? "Yukarıdaki 'Kategori Ekle' butonundan ilk kategorinizi oluşturun."
              : "Yukarıdaki 'Yeni Ürün Ekle' butonuna basarak ilk ürününüzü ekleyebilirsiniz."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
        {visibleItems.map((item, idx) => {
          const isEditingPrice = inlinePriceId === item.id;
          return (
            <div
              key={item.id}
              className={`card-luxury flex flex-col gap-3 rounded-[22px] p-4 sm:flex-row sm:items-center ${
                !item.is_available ? "opacity-70" : ""
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                {/* Reorder Controls when viewing a single category */}
                {selectedCat !== "all" && (
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleReorder(item, "up")}
                      className="rounded p-0.5 text-[#686056] hover:bg-[#F5F1E8] disabled:opacity-25"
                      aria-label="Yukarı taşı"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === visibleItems.length - 1}
                      onClick={() => handleReorder(item, "down")}
                      className="rounded p-0.5 text-[#686056] hover:bg-[#F5F1E8] disabled:opacity-25"
                      aria-label="Aşağı taşı"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={item.name_tr}
                    className={`h-16 w-16 shrink-0 rounded-xl object-cover ${
                      !item.is_available ? "grayscale" : ""
                    }`}
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-[#141210]/15 bg-[#F8F7F4] text-[#9E7B47]">
                    <UtensilsCrossed className="h-5 w-5 opacity-70" />
                    <span className="mt-0.5 text-[9px] font-medium text-[#6E6D6A]">
                      Metin
                    </span>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="truncate text-sm font-bold text-[#141210]">
                      {item.name_tr}
                    </h3>
                    {item.is_featured && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#B08448]/15 px-2 py-0.5 text-[10px] font-semibold text-[#8A6128]">
                        <Sparkles className="h-2.5 w-2.5" />
                        Vitrin
                      </span>
                    )}
                    {!item.is_available && (
                      <span className="rounded-full bg-rose-600/15 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                        Tükendi
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-[#686056]">
                    {item.description_tr}
                  </p>
                </div>
              </div>

              {/* Right Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#141210]/8 pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                {isEditingPrice ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      step="1"
                      autoFocus
                      value={inlinePriceVal}
                      onChange={(e) => setInlinePriceVal(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void handleSaveInlinePrice(item);
                        if (e.key === "Escape") setInlinePriceId(null);
                      }}
                      className="w-24 rounded-xl border border-[#141210] px-2.5 py-1.5 font-mono text-sm font-bold outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveInlinePrice(item)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-700 text-white"
                      aria-label="Fiyatı kaydet"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setInlinePriceId(item.id);
                      setInlinePriceVal(String(item.price));
                    }}
                    title="Fiyatı hızlıca değiştirmek için dokunun"
                    className="tabular-price inline-flex items-center gap-1.5 rounded-xl border border-[#141210]/15 bg-[#FBF9F4] px-3 py-1.5 font-mono text-sm font-bold text-[#141210] transition hover:border-[#B08448]"
                  >
                    {item.price} {venue.currency}
                    <Pencil className="h-3 w-3 opacity-50" />
                  </button>
                )}

                {/* Native iOS-Style Stock Toggle Switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.is_available}
                  onClick={() => handleToggleAvailable(item)}
                  className="inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 text-xs font-semibold transition active:scale-95"
                >
                  <span
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                      item.is_available ? "bg-[#34C759]" : "bg-[#D1D1D6]"
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full bg-white shadow-[0_2px_5px_rgba(0,0,0,0.22)] transition-transform duration-200 ${
                        item.is_available ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </span>
                  <span
                    className={
                      item.is_available ? "text-[#111111]" : "text-[#8E8E93]"
                    }
                  >
                    {item.is_available ? "Stokta" : "Tükendi"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleFeatured(item)}
                  title="Şefin İmzası vitrininde göster"
                  className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                    item.is_featured
                      ? "border-[#B08448] bg-[#B08448]/15 text-[#9D7035]"
                      : "border-[#141210]/15 text-[#686056]"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUploadMeta(null);
                    setEditingItem(item);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#141210]/15 text-[#141210] hover:border-[#141210]"
                  aria-label="Ürünü düzenle"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-rose-200 text-rose-700 hover:bg-rose-50"
                  aria-label="Ürünü sil"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
        </div>
      )}

      {/* Edit / Create Item Modal with Live Photo Preview, Allergens & Cross-Sell Pairing */}
      <ModalSheet
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        ariaLabel="Ürün Düzenle"
      >
        {editingItem && (
          <form
            onSubmit={handleSaveItem}
            className="max-h-[90dvh] overflow-y-auto rounded-t-[28px] border border-[#141210]/15 bg-[#FBF9F4] p-5 text-[#141210] sm:rounded-[28px] sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h1 className="font-serif-editorial text-2xl font-semibold">
                {items.some((i) => i.id === editingItem.id)
                  ? "Ürünü Düzenle"
                  : "Yeni Ürün Ekle"}
              </h1>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#141210]/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              {/* Live Editorial Photo Preview + Studio Uploader */}
              <div className="overflow-hidden rounded-2xl border border-[#141210]/12 bg-white">
                <div className="relative h-40 w-full bg-[#EFE7D8]">
                  {editingItem.image_url ? (
                    <>
                      <img
                        src={editingItem.image_url}
                        alt="Önizleme"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingItem({ ...editingItem, image_url: "" })
                        }
                        className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-md hover:bg-black/75"
                      >
                        Fotoğrafı Kaldır
                      </button>
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center px-6 text-center text-[#6E6D6A]">
                      <UtensilsCrossed className="h-7 w-7 text-[#9E7B47] opacity-70" />
                      <p className="mt-2 text-xs font-semibold text-[#111111]">
                        Fotoğraf Opsiyoneldir
                      </p>
                      <p className="mt-0.5 text-[11px]">
                        Fotoğraf eklemezseniz ürün menüde zarif editoryal tipografiyle görünür.
                      </p>
                    </div>
                  )}
                  <label className="absolute bottom-3 right-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-2 text-xs font-bold text-[#141210] shadow-lg transition hover:bg-white">
                    {uploadingImg ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Optimize Ediliyor...
                      </>
                    ) : (
                      <>
                        <Camera className="h-3.5 w-3.5 text-[#9D7035]" />
                        Fotoğraf Çek / Yükle
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileImage}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                  <input
                    type="text"
                    value={editingItem.image_url || ""}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, image_url: e.target.value })
                    }
                    placeholder="veya fotoğraf linki yapıştırın (https://...)"
                    className="w-full bg-transparent text-[11px] text-[#686056] outline-none"
                  />
                  {uploadMeta && (
                    <span className="shrink-0 text-[10px] font-semibold text-emerald-700">
                      {uploadMeta}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold">Ürün Adı (TR) *</label>
                  <input
                    type="text"
                    required
                    value={editingItem.name_tr || ""}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, name_tr: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#141210]/15 bg-white px-3 py-2.5 outline-none focus:border-[#141210]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Ürün Adı (EN)</label>
                  <input
                    type="text"
                    value={editingItem.name_en || ""}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, name_en: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#141210]/15 bg-white px-3 py-2.5 outline-none focus:border-[#141210]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="col-span-2 sm:col-span-2">
                  <label className="mb-1 block font-semibold">Kategori *</label>
                  <select
                    value={editingItem.category_id || ""}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, category_id: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#141210]/15 bg-white px-3 py-2.5 outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_tr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold">
                    Fiyat ({venue.currency}) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editingItem.price ?? 0}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        price: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-[#141210]/15 bg-white px-3 py-2.5 font-mono font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Süre (dk)</label>
                  <input
                    type="number"
                    min={1}
                    value={editingItem.prep_minutes ?? 10}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        prep_minutes: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-[#141210]/15 bg-white px-3 py-2.5 font-mono outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold">Açıklama (TR)</label>
                  <textarea
                    rows={2}
                    value={editingItem.description_tr || ""}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        description_tr: e.target.value,
                      })
                    }
                    placeholder="Malzemeler, pişirme yöntemi ve iştah açıcı kısa not..."
                    className="w-full rounded-xl border border-[#141210]/15 bg-white px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">
                    Açıklama (EN · opsiyonel)
                  </label>
                  <textarea
                    rows={2}
                    value={editingItem.description_en || ""}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        description_en: e.target.value,
                      })
                    }
                    placeholder="İngilizce menü için kısa açıklama..."
                    className="w-full rounded-xl border border-[#141210]/15 bg-white px-3 py-2 outline-none"
                  />
                </div>
              </div>

              {/* Cross-Sell Pairing Selector */}
              <div>
                <label className="mb-1 block font-semibold">
                  Yanına Çok Yakışır (Çapraz Satış Önerisi)
                </label>
                <select
                  value={editingItem.pairing_item_id || ""}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      pairing_item_id: e.target.value || null,
                    })
                  }
                  className="w-full rounded-xl border border-[#141210]/15 bg-white px-3 py-2.5 outline-none"
                >
                  <option value="">Öneri yok</option>
                  {items
                    .filter((other) => other.id !== editingItem.id)
                    .map((other) => (
                      <option key={other.id} value={other.id}>
                        {other.name_tr} ({other.price} {venue.currency})
                      </option>
                    ))}
                </select>
              </div>

              {/* Tags */}
              <div>
                <label className="mb-1.5 block font-semibold">Etiketler</label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_TAGS.map((tag) => {
                    const active = (editingItem.tags || []).includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          const curr = editingItem.tags || [];
                          setEditingItem({
                            ...editingItem,
                            tags: active
                              ? curr.filter((t) => t !== tag)
                              : [...curr, tag],
                          });
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          active
                            ? "bg-[#141210] text-[#F5F1E8]"
                            : "border border-[#141210]/15 bg-white text-[#686056]"
                        }`}
                      >
                        {TAG_LABELS[tag].tr}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Allergens */}
              <div>
                <label className="mb-1.5 block font-semibold">Alerjenler</label>
                <div className="flex flex-wrap gap-1.5">
                  {COMMON_ALLERGENS.map((al) => {
                    const active = (editingItem.allergens || []).includes(al);
                    return (
                      <button
                        key={al}
                        type="button"
                        onClick={() => {
                          const curr = editingItem.allergens || [];
                          setEditingItem({
                            ...editingItem,
                            allergens: active
                              ? curr.filter((x) => x !== al)
                              : [...curr, al],
                          });
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          active
                            ? "bg-[#B08448] text-white"
                            : "border border-[#141210]/15 bg-white text-[#686056]"
                        }`}
                      >
                        {al}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingItem || uploadingImg}
                className="mt-2 w-full rounded-full bg-[#141210] py-3.5 text-sm font-bold text-[#F5F1E8] transition hover:bg-[#2A2622] disabled:opacity-50"
              >
                {savingItem ? "Kaydediliyor..." : "Ürünü Kaydet"}
              </button>
            </div>
          </form>
        )}
      </ModalSheet>
      <BulkImportMenuModal
        open={bulkImportOpen}
        onClose={() => setBulkImportOpen(false)}
        venue={venue}
        existingCategories={categories}
        onImported={onRefresh}
      />
    </div>
  );
}
