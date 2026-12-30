import { getSupabaseClient, isSupabaseConfigured } from "./supabase";
import { safeUUID } from "./uuid";
import {
  SEED_BUNDLES,
  buildStarterTemplateForConcept,
  defaultThemeForConcept,
  slugifyVenueName,
} from "./seed-data";
import type {
  BulkPriceResult,
  Category,
  GuestFeedback,
  MenuItem,
  ParsedBulkCategory,
  Venue,
  VenueBundle,
  VenueConcept,
  VenueThemeId,
  WaiterCall,
  WaiterCallStatus,
  WaiterRequestType,
} from "./types";

const STORAGE_KEY = "minare_store_v1";
const CHANNEL_NAME = "minare_realtime_v1";

interface LocalStoreShape {
  bundles: VenueBundle[];
}

function getBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) return null;
  return new BroadcastChannel(CHANNEL_NAME);
}

function notifyLocalChange(
  venueSlug?: string,
  event: "waiter_call_insert" | "update" = "update"
) {
  const ch = getBroadcastChannel();
  if (ch) {
    ch.postMessage({ type: "sync", venueSlug, event, ts: Date.now() });
    ch.close();
  }
}

function cloneSeed(): LocalStoreShape {
  return { bundles: JSON.parse(JSON.stringify(SEED_BUNDLES)) as VenueBundle[] };
}

function readLocalStore(): LocalStoreShape {
  if (typeof window === "undefined") {
    return cloneSeed();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = cloneSeed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as LocalStoreShape;
    if (!Array.isArray(parsed.bundles) || parsed.bundles.length === 0) {
      const initial = cloneSeed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return parsed;
  } catch {
    return cloneSeed();
  }
}

function writeLocalStore(
  data: LocalStoreShape,
  venueSlug?: string,
  event: "waiter_call_insert" | "update" = "update"
) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    notifyLocalChange(venueSlug, event);
  }
}

let seededDone = false;
let seededPromise: Promise<void> | null = null;
let lastSupabaseError: string | null = null;

export function getLastSupabaseError(): string | null {
  return lastSupabaseError;
}

async function ensureSeededInSupabase(): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  if (seededDone) return true;
  if (seededPromise) {
    await seededPromise;
    return seededDone;
  }

  seededPromise = (async () => {
    try {
      const { count, error } = await sb
        .from("venues")
        .select("id", { count: "exact", head: true });
      if (error) {
        lastSupabaseError = error.message;
        console.error("[MİNARE] Supabase venues count check failed:", error.message);
        return;
      }
      lastSupabaseError = null;
      if ((count ?? 0) > 0) {
        seededDone = true;
        return;
      }

      for (const bundle of SEED_BUNDLES) {
        const { error: vErr } = await sb
          .from("venues")
          .upsert(bundle.venue, { onConflict: "id", ignoreDuplicates: true });
        if (vErr) {
          lastSupabaseError = vErr.message;
          console.error("[MİNARE] Seed venue error:", vErr.message);
          continue;
        }
        if (bundle.categories.length) {
          await sb
            .from("categories")
            .upsert(bundle.categories, { onConflict: "id", ignoreDuplicates: true });
        }
        if (bundle.items.length) {
          const cleanItems = bundle.items.map((it) => ({
            ...it,
            pairing_item_id: null,
          }));
          await sb
            .from("menu_items")
            .upsert(cleanItems, { onConflict: "id", ignoreDuplicates: true });
          for (const it of bundle.items) {
            if (it.pairing_item_id) {
              await sb
                .from("menu_items")
                .update({ pairing_item_id: it.pairing_item_id })
                .eq("id", it.id);
            }
          }
        }
        if (bundle.waiterCalls.length) {
          await sb
            .from("waiter_calls")
            .upsert(bundle.waiterCalls, { onConflict: "id", ignoreDuplicates: true });
        }
      }
      seededDone = true;
    } finally {
      seededPromise = null;
    }
  })();

  await seededPromise;
  return seededDone;
}

export function getBackendMode(): "supabase" | "demo" {
  return isSupabaseConfigured() ? "supabase" : "demo";
}

export async function listVenues(): Promise<Venue[]> {
  const sb = getSupabaseClient();
  if (sb) {
    await ensureSeededInSupabase();
    const { data, error } = await sb
      .from("venues")
      .select("*")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });
    if (!error && data && data.length > 0) {
      return data as Venue[];
    }
  }
  return readLocalStore().bundles.map((b) => b.venue);
}

export async function getVenueBundleBySlug(rawSlug: string): Promise<VenueBundle | null> {
  const slug = rawSlug.trim().toLowerCase();
  const sb = getSupabaseClient();
  if (sb) {
    await ensureSeededInSupabase();
    const { data: venue, error } = await sb
      .from("venues")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (!error && venue) {
      const [catsRes, itemsRes, callsRes, fbRes] = await Promise.all([
        sb
          .from("categories")
          .select("*")
          .eq("venue_id", venue.id)
          .order("sort_order", { ascending: true }),
        sb
          .from("menu_items")
          .select("*")
          .eq("venue_id", venue.id)
          .order("sort_order", { ascending: true }),
        sb
          .from("waiter_calls")
          .select("*")
          .eq("venue_id", venue.id)
          .order("created_at", { ascending: false })
          .limit(40),
        sb
          .from("guest_feedback")
          .select("*")
          .eq("venue_id", venue.id)
          .order("created_at", { ascending: false })
          .limit(40),
      ]);

      // Merge any local fallback feedbacks if guest_feedback table isn't migrated yet
      let feedbacks: GuestFeedback[] = [];
      if (!fbRes.error && fbRes.data) {
        feedbacks = fbRes.data as GuestFeedback[];
      } else {
        const localMatch = readLocalStore().bundles.find(
          (b) => b.venue.id === venue.id || b.venue.slug === slug
        );
        feedbacks = localMatch?.feedbacks || [];
      }

      return {
        venue: venue as Venue,
        categories: (catsRes.data || []) as Category[],
        items: ((itemsRes.data || []) as MenuItem[]).map((it) => ({
          ...it,
          price: Number(it.price),
          tags: it.tags || [],
          allergens: it.allergens || [],
        })),
        waiterCalls: (callsRes.data || []) as WaiterCall[],
        feedbacks,
      };
    }
  }

  const local = readLocalStore();
  return local.bundles.find((b) => b.venue.slug === slug) || null;
}

export async function createVenueQuick(input: {
  name: string;
  subtitle: string;
  concept: VenueConcept;
  theme?: VenueThemeId;
  address?: string;
  phone?: string;
  wifi_name?: string;
  wifi_password?: string;
  table_count?: number;
  owner_pin?: string;
  withStarterMenu?: boolean;
}): Promise<VenueBundle> {
  const id = safeUUID();
  const baseSlug = slugifyVenueName(input.name);
  const existing = await listVenues();
  const slugTaken = existing.some((v) => v.slug === baseSlug);
  const slug = slugTaken ? `${baseSlug}-${Math.floor(100 + Math.random() * 899)}` : baseSlug;
  const theme = input.theme || defaultThemeForConcept(input.concept);

  const heroByConcept: Record<VenueConcept, string> = {
    restaurant: "/images/sira-hero.jpg",
    cafe: "/images/nora-hero.jpg",
    bistro: "/images/fume-hero.jpg",
  };

  const cleanPin = (input.owner_pin || "1234").replace(/\D/g, "").slice(0, 6) || "1234";

  const venue: Venue = {
    id,
    slug,
    name: input.name.trim(),
    subtitle: input.subtitle.trim() || "Özenle Hazırlanmış Dijital Menü",
    concept: input.concept,
    theme,
    hero_image: heroByConcept[input.concept],
    address: input.address?.trim() || "İstanbul, Türkiye",
    phone: input.phone?.trim() || "",
    wifi_name: input.wifi_name?.trim() || `${slug.toUpperCase().replace(/-/g, "_")}_Guest`,
    wifi_password: input.wifi_password?.trim() || "hosgeldiniz",
    google_review_url: "",
    hours: "09:00 – 23:30",
    currency: "₺",
    table_count: input.table_count || 20,
    owner_pin: cleanPin,
    view_count: 0,
    created_at: new Date().toISOString(),
  };

  const starter =
    input.withStarterMenu !== false
      ? buildStarterTemplateForConcept(id, input.concept)
      : {
          categories: [
            {
              id: safeUUID(),
              venue_id: id,
              name_tr: "Öne Çıkanlar",
              name_en: "Highlights",
              sort_order: 1,
            },
          ],
          items: [],
        };

  const bundle: VenueBundle = {
    venue,
    categories: starter.categories,
    items: starter.items,
    waiterCalls: [],
    feedbacks: [],
  };

  const sb = getSupabaseClient();
  if (sb) {
    const { error: vErr } = await sb.from("venues").insert(venue);
    if (vErr) throw new Error(`Mekan oluşturulamadı: ${vErr.message}`);
    if (bundle.categories.length) {
      const { error: cErr } = await sb.from("categories").insert(bundle.categories);
      if (cErr) console.error("[MİNARE] Starter categories error:", cErr.message);
    }
    if (bundle.items.length) {
      const { error: iErr } = await sb.from("menu_items").insert(bundle.items);
      if (iErr) console.error("[MİNARE] Starter items error:", iErr.message);
    }
    return bundle;
  }

  const local = readLocalStore();
  local.bundles.push(bundle);
  writeLocalStore(local, venue.slug);
  return bundle;
}

export async function updateVenueSettings(
  venueId: string,
  patch: Partial<Venue>
): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("venues").update(patch).eq("id", venueId);
    if (!error) {
      lastSupabaseError = null;
      return;
    }
    // Graceful fallback if optional Pro columns aren't migrated yet
    if (
      error.message.includes("announcement_") ||
      error.message.includes("custom_domain")
    ) {
      const safePatch = { ...patch };
      delete safePatch.announcement_enabled;
      delete safePatch.announcement_text;
      delete safePatch.custom_domain;
      const { error: retryErr } = await sb
        .from("venues")
        .update(safePatch)
        .eq("id", venueId);
      if (!retryErr) {
        lastSupabaseError =
          "Yeni Pro alanları (Duyuru / Özel Domain) için Supabase SQL güncellemesini çalıştırın.";
        return;
      }
    }
    lastSupabaseError = error.message;
  }
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target) {
    target.venue = { ...target.venue, ...patch };
    writeLocalStore(local, target.venue.slug);
  }
}

export async function deleteVenue(venueId: string): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("venues").delete().eq("id", venueId);
    if (!error) {
      lastSupabaseError = null;
      return;
    }
    lastSupabaseError = error.message;
    throw new Error(`Mekan silinemedi: ${error.message}`);
  }
  const local = readLocalStore();
  local.bundles = local.bundles.filter((b) => b.venue.id !== venueId);
  writeLocalStore(local);
}

export function getVenueBaseUrl(venue: Venue, fallbackOrigin: string): string {
  const custom = (venue.custom_domain || "").trim().replace(/\/+$/, "");
  if (!custom) return fallbackOrigin;
  if (custom.startsWith("http://") || custom.startsWith("https://")) {
    return custom;
  }
  return `https://${custom}`;
}

export function isCategoryActiveNow(cat: Category, hour?: number): boolean {
  if (cat.start_hour === null || cat.start_hour === undefined) return true;
  if (cat.end_hour === null || cat.end_hour === undefined) return true;
  const h = hour ?? new Date().getHours();
  if (cat.start_hour <= cat.end_hour) {
    return h >= cat.start_hour && h <= cat.end_hour;
  }
  // Overnight wrap (e.g. 18:00 - 02:00)
  return h >= cat.start_hour || h <= cat.end_hour;
}

export function formatCategoryHours(cat: Category): string | null {
  if (cat.start_hour === null || cat.start_hour === undefined) return null;
  if (cat.end_hour === null || cat.end_hour === undefined) return null;
  return `${String(cat.start_hour).padStart(2, "0")}:00 – ${String(
    cat.end_hour
  ).padStart(2, "0")}:00`;
}

export async function addCategory(
  venueId: string,
  nameTr: string,
  nameEn: string,
  startHour: number | null = null,
  endHour: number | null = null
): Promise<Category> {
  const cat: Category = {
    id: safeUUID(),
    venue_id: venueId,
    name_tr: nameTr.trim(),
    name_en: nameEn.trim() || nameTr.trim(),
    start_hour: startHour,
    end_hour: endHour,
    sort_order: Math.floor(Date.now() / 1000) % 100000,
  };
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("categories").insert(cat);
    if (!error) {
      lastSupabaseError = null;
      return cat;
    }
    // Graceful fallback if DB hasn't added start_hour/end_hour columns yet
    if (error.message.includes("start_hour") || error.message.includes("end_hour")) {
      const { error: retryErr } = await sb.from("categories").insert({
        id: cat.id,
        venue_id: cat.venue_id,
        name_tr: cat.name_tr,
        name_en: cat.name_en,
        sort_order: cat.sort_order,
      });
      if (!retryErr) return cat;
    }
    lastSupabaseError = error.message;
  }
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target) {
    target.categories.push(cat);
    writeLocalStore(local, target.venue.slug);
  }
  return cat;
}

export async function renameCategory(
  venueId: string,
  categoryId: string,
  nameTr: string,
  nameEn: string,
  startHour?: number | null,
  endHour?: number | null
): Promise<void> {
  const patch: Partial<Category> = {
    name_tr: nameTr.trim(),
    name_en: nameEn.trim() || nameTr.trim(),
  };
  if (startHour !== undefined) patch.start_hour = startHour;
  if (endHour !== undefined) patch.end_hour = endHour;

  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("categories").update(patch).eq("id", categoryId);
    if (!error) {
      lastSupabaseError = null;
      return;
    }
    if (error.message.includes("start_hour") || error.message.includes("end_hour")) {
      const { error: retryErr } = await sb
        .from("categories")
        .update({ name_tr: patch.name_tr, name_en: patch.name_en })
        .eq("id", categoryId);
      if (!retryErr) return;
    }
    lastSupabaseError = error.message;
  }
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target) {
    const found = target.categories.find((c) => c.id === categoryId);
    if (found) {
      Object.assign(found, patch);
      writeLocalStore(local, target.venue.slug);
    }
  }
}

export async function deleteCategory(
  venueId: string,
  categoryId: string
): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("categories").delete().eq("id", categoryId);
    if (!error) {
      lastSupabaseError = null;
      return;
    }
    lastSupabaseError = error.message;
  }
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target) {
    target.categories = target.categories.filter((c) => c.id !== categoryId);
    target.items = target.items.filter((i) => i.category_id !== categoryId);
    writeLocalStore(local, target.venue.slug);
  }
}

export async function reorderMenuItem(
  venueId: string,
  categoryItems: MenuItem[],
  itemId: string,
  direction: "up" | "down"
): Promise<void> {
  const sorted = [...categoryItems].sort((a, b) => a.sort_order - b.sort_order);
  const idx = sorted.findIndex((i) => i.id === itemId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return;

  const temp = sorted[idx];
  sorted[idx] = sorted[swapIdx];
  sorted[swapIdx] = temp;

  const updates = sorted.map((it, orderIdx) => ({
    id: it.id,
    sort_order: orderIdx + 1,
  }));

  const sb = getSupabaseClient();
  if (sb) {
    await Promise.all(
      updates.map((u) =>
        sb.from("menu_items").update({ sort_order: u.sort_order }).eq("id", u.id)
      )
    );
    return;
  }

  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target) {
    const orderMap = new Map(updates.map((u) => [u.id, u.sort_order]));
    for (const it of target.items) {
      if (orderMap.has(it.id)) it.sort_order = orderMap.get(it.id)!;
    }
    target.items.sort((a, b) => a.sort_order - b.sort_order);
    writeLocalStore(local, target.venue.slug);
  }
}

export async function trackVenueView(venueId: string, currentCount?: number): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const next = (currentCount ?? 0) + 1;
    await sb.from("venues").update({ view_count: next }).eq("id", venueId);
    return;
  }
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target) {
    target.venue.view_count = (target.venue.view_count ?? 0) + 1;
    writeLocalStore(local, target.venue.slug);
  }
}

export async function trackMenuItemView(
  venueId: string,
  itemId: string,
  currentCount?: number
): Promise<void> {
  const next = (currentCount ?? 0) + 1;
  const sb = getSupabaseClient();
  if (sb) {
    await sb.from("menu_items").update({ view_count: next }).eq("id", itemId);
    return;
  }
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target) {
    const found = target.items.find((i) => i.id === itemId);
    if (found) {
      found.view_count = next;
      writeLocalStore(local, target.venue.slug);
    }
  }
}

export async function upsertMenuItem(item: MenuItem): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("menu_items").upsert(item, { onConflict: "id" });
    if (!error) {
      lastSupabaseError = null;
      return;
    }
    lastSupabaseError = error.message;
  }
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === item.venue_id);
  if (target) {
    const idx = target.items.findIndex((i) => i.id === item.id);
    if (idx >= 0) target.items[idx] = item;
    else target.items.push(item);
    writeLocalStore(local, target.venue.slug);
  }
}

export async function deleteMenuItem(venueId: string, itemId: string): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("menu_items").delete().eq("id", itemId);
    if (!error) {
      lastSupabaseError = null;
      return;
    }
    lastSupabaseError = error.message;
  }
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target) {
    target.items = target.items.filter((i) => i.id !== itemId);
    writeLocalStore(local, target.venue.slug);
  }
}

export async function updateItemQuick(
  venueId: string,
  itemId: string,
  patch: Partial<Pick<MenuItem, "price" | "is_available" | "is_featured">>
): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("menu_items").update(patch).eq("id", itemId);
    if (!error) {
      lastSupabaseError = null;
      return;
    }
    lastSupabaseError = error.message;
  }
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target) {
    const found = target.items.find((i) => i.id === itemId);
    if (found) {
      Object.assign(found, patch);
      writeLocalStore(local, target.venue.slug);
    }
  }
}

export function roundPrice(value: number, step: 1 | 5 | 10): number {
  const safe = Math.max(1, value);
  return Math.max(step, Math.round(safe / step) * step);
}

export async function applyBulkPriceAdjustment(
  venueId: string,
  items: MenuItem[],
  options: {
    categoryId: string | "all";
    percent: number;
    roundStep: 1 | 5 | 10;
  }
): Promise<BulkPriceResult> {
  const affected = items.filter(
    (it) => options.categoryId === "all" || it.category_id === options.categoryId
  );
  const previousPrices: Record<string, number> = {};
  const updates: { id: string; price: number }[] = [];

  for (const it of affected) {
    previousPrices[it.id] = it.price;
    const raw = it.price * (1 + options.percent / 100);
    const nextPrice = roundPrice(raw, options.roundStep);
    updates.push({ id: it.id, price: nextPrice });
  }

  const sb = getSupabaseClient();
  if (sb) {
    await Promise.all(
      updates.map((u) =>
        sb.from("menu_items").update({ price: u.price }).eq("id", u.id)
      )
    );
    return { updatedCount: updates.length, previousPrices };
  }

  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target) {
    const map = new Map(updates.map((u) => [u.id, u.price]));
    for (const it of target.items) {
      if (map.has(it.id)) {
        it.price = map.get(it.id)!;
      }
    }
    writeLocalStore(local, target.venue.slug);
  }
  return { updatedCount: updates.length, previousPrices };
}

export async function restorePrices(
  venueId: string,
  previousPrices: Record<string, number>
): Promise<void> {
  const entries = Object.entries(previousPrices);
  const sb = getSupabaseClient();
  if (sb) {
    await Promise.all(
      entries.map(([id, price]) =>
        sb.from("menu_items").update({ price }).eq("id", id)
      )
    );
    return;
  }
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target) {
    for (const it of target.items) {
      if (previousPrices[it.id] !== undefined) {
        it.price = previousPrices[it.id];
      }
    }
    writeLocalStore(local, target.venue.slug);
  }
}

export async function createWaiterCall(input: {
  venueId: string;
  venueSlug: string;
  tableLabel: string;
  requestType: WaiterRequestType;
  note?: string;
}): Promise<WaiterCall> {
  const call: WaiterCall = {
    id: safeUUID(),
    venue_id: input.venueId,
    table_label: input.tableLabel.trim() || "Masa 01",
    request_type: input.requestType,
    note: input.note?.trim() || "",
    status: "pending",
    created_at: new Date().toISOString(),
    resolved_at: null,
  };

  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("waiter_calls").insert(call);
    if (!error) {
      lastSupabaseError = null;
      return call;
    }
    lastSupabaseError = error.message;
    console.error("[MİNARE] Waiter call insert failed, falling back to local:", error.message);
  }

  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === input.venueId);
  if (target) {
    target.waiterCalls.unshift(call);
    writeLocalStore(local, input.venueSlug, "waiter_call_insert");
  }
  return call;
}

export async function updateWaiterCallStatus(
  venueId: string,
  callId: string,
  nextStatus: WaiterCallStatus
): Promise<void> {
  const resolvedAt = nextStatus === "resolved" ? new Date().toISOString() : null;
  const patch =
    nextStatus === "resolved"
      ? { status: nextStatus, resolved_at: resolvedAt }
      : { status: nextStatus };

  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from("waiter_calls")
      .update(patch)
      .eq("id", callId)
      .select("id");
    if (!error && data && data.length > 0) {
      lastSupabaseError = null;
      return;
    }
    if (error) {
      if (error.message.includes("waiter_calls_status_check")) {
        lastSupabaseError =
          "Canlı 'Geliyorum / Hazırlanıyor' aşamaları için Supabase SQL güncellemesini çalıştırın.";
      } else {
        lastSupabaseError = error.message;
      }
      console.error("[MİNARE] Waiter call status update failed:", error.message);
    }
  }

  // Keep local store synchronized for demo mode or before SQL check migration
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target) {
    const call = target.waiterCalls.find((c) => c.id === callId);
    if (call) {
      call.status = nextStatus;
      if (nextStatus === "resolved") {
        call.resolved_at = resolvedAt;
      }
      writeLocalStore(local, target.venue.slug, "update");
    }
  }
}

export async function resolveWaiterCall(
  venueId: string,
  callId: string
): Promise<void> {
  await updateWaiterCallStatus(venueId, callId, "resolved");
}

export async function getWaiterCallById(
  venueId: string,
  callId: string
): Promise<WaiterCall | null> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from("waiter_calls")
      .select("*")
      .eq("id", callId)
      .maybeSingle();
    if (!error && data) {
      return data as WaiterCall;
    }
  }
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  return target?.waiterCalls.find((c) => c.id === callId) || null;
}

export async function createGuestFeedback(input: {
  venueId: string;
  venueSlug: string;
  tableLabel: string;
  rating: number;
  comment?: string;
  contact?: string;
  routedToGoogle: boolean;
}): Promise<GuestFeedback> {
  const fb: GuestFeedback = {
    id: safeUUID(),
    venue_id: input.venueId,
    table_label: input.tableLabel.trim() || "Masa 01",
    rating: Math.max(1, Math.min(5, Math.round(input.rating))),
    comment: input.comment?.trim() || "",
    contact: input.contact?.trim() || "",
    routed_to_google: input.routedToGoogle,
    status: input.routedToGoogle ? "read" : "new",
    created_at: new Date().toISOString(),
  };

  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from("guest_feedback").insert(fb);
    if (!error) {
      lastSupabaseError = null;
      return fb;
    }
  }

  const local = readLocalStore();
  let target = local.bundles.find((b) => b.venue.id === input.venueId);
  if (!target) {
    target = local.bundles.find((b) => b.venue.slug === input.venueSlug);
  }
  if (target) {
    target.feedbacks = [fb, ...(target.feedbacks || [])];
    writeLocalStore(local, input.venueSlug, "update");
  }
  return fb;
}

export async function markFeedbackRead(
  venueId: string,
  feedbackId: string
): Promise<void> {
  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb
      .from("guest_feedback")
      .update({ status: "read" })
      .eq("id", feedbackId);
    if (!error) {
      lastSupabaseError = null;
      return;
    }
  }
  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venueId);
  if (target && target.feedbacks) {
    const item = target.feedbacks.find((f) => f.id === feedbackId);
    if (item) {
      item.status = "read";
      writeLocalStore(local, target.venue.slug, "update");
    }
  }
}

export function parseBulkMenuText(rawText: string): {
  categories: ParsedBulkCategory[];
  totalItems: number;
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const categories: ParsedBulkCategory[] = [];
  let current: ParsedBulkCategory | null = null;

  const ensureCategory = (name: string) => {
    const clean = name.replace(/^[#*\-•]+\s*/, "").replace(/:+$/, "").trim();
    const label = clean || "Menü Seçkisi";
    const existing = categories.find(
      (c) => c.name.toLowerCase() === label.toLowerCase()
    );
    if (existing) {
      current = existing;
      return existing;
    }
    const created: ParsedBulkCategory = { name: label, items: [] };
    categories.push(created);
    current = created;
    return created;
  };

  for (const line of lines) {
    // Explicit category heading (# Heading, == Heading ==, or ends with :)
    if (/^(#{1,3}\s+|==\s*)/.test(line) || (/^[^0-9]+:$/.test(line) && line.length <= 48)) {
      ensureCategory(line.replace(/^==\s*|\s*==$/g, ""));
      continue;
    }

    // Optional description after | or //
    let mainPart = line;
    let description = "";
    const pipeIdx = line.indexOf("|");
    if (pipeIdx > 0) {
      mainPart = line.slice(0, pipeIdx).trim();
      description = line.slice(pipeIdx + 1).trim();
    }

    // Extract price near the end: e.g. "Adana Kebap - 420 TL", "Latte 165₺", "Çay: 45"
    const priceMatch = mainPart.match(
      /(?:[-–—:·.\s]+)(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:₺|tl|TL|TRY|try|€|\$)?\s*$/
    );

    if (priceMatch) {
      const priceNum = Number(priceMatch[1].replace(",", "."));
      const rawName = mainPart
        .slice(0, priceMatch.index)
        .replace(/^[\d]+[.)]\s*/, "")
        .replace(/[-–—:·.\s]+$/, "")
        .trim();

      if (rawName && Number.isFinite(priceNum) && priceNum >= 0) {
        const cat = current || ensureCategory("Yeni Eklenenler");
        cat.items.push({
          name: rawName,
          price: Math.round(priceNum),
          description,
        });
        continue;
      }
    }

    // Standalone short line without digits -> treat as a category header
    if (!/\d/.test(line) && line.length <= 42) {
      ensureCategory(line);
    }
  }

  const nonEmpty = categories.filter((c) => c.items.length > 0);
  const totalItems = nonEmpty.reduce((acc, c) => acc + c.items.length, 0);
  return { categories: nonEmpty, totalItems };
}

export async function bulkImportMenu(
  venue: Venue,
  existingCategories: Category[],
  parsedCategories: ParsedBulkCategory[]
): Promise<{ addedCategories: number; addedItems: number }> {
  const catMap = new Map<string, string>();
  for (const c of existingCategories) {
    catMap.set(c.name_tr.trim().toLowerCase(), c.id);
  }

  let addedCategories = 0;
  let addedItems = 0;
  const newCategories: Category[] = [];
  const newItems: MenuItem[] = [];
  let catOrder = existingCategories.length + 1;

  for (const group of parsedCategories) {
    const key = group.name.trim().toLowerCase();
    let catId = catMap.get(key);
    if (!catId) {
      catId = safeUUID();
      catMap.set(key, catId);
      newCategories.push({
        id: catId,
        venue_id: venue.id,
        name_tr: group.name.trim(),
        name_en: (group.name_en || group.name).trim(),
        start_hour: null,
        end_hour: null,
        sort_order: catOrder++,
      });
      addedCategories += 1;
    }

    group.items.forEach((it, idx) => {
      newItems.push({
        id: safeUUID(),
        venue_id: venue.id,
        category_id: catId!,
        name_tr: it.name,
        name_en: it.name_en || it.name,
        description_tr: it.description,
        description_en: it.description_en || it.description,
        price: it.price,
        image_url: "",
        is_available: true,
        is_featured: false,
        prep_minutes: 10,
        calories: null,
        tags: [],
        allergens: [],
        pairing_item_id: null,
        view_count: 0,
        sort_order: idx + 1,
      });
      addedItems += 1;
    });
  }

  const sb = getSupabaseClient();
  if (sb) {
    if (newCategories.length > 0) {
      const { error: cErr } = await sb.from("categories").insert(newCategories);
      if (cErr && (cErr.message.includes("start_hour") || cErr.message.includes("end_hour"))) {
        await sb.from("categories").insert(
          newCategories.map((c) => ({
            id: c.id,
            venue_id: c.venue_id,
            name_tr: c.name_tr,
            name_en: c.name_en,
            sort_order: c.sort_order,
          }))
        );
      }
    }
    if (newItems.length > 0) {
      const { error: iErr } = await sb.from("menu_items").insert(newItems);
      if (iErr && iErr.message.includes("view_count")) {
        await sb.from("menu_items").insert(
          newItems.map((it) => {
            const copy = { ...it };
            delete copy.view_count;
            return copy;
          })
        );
      }
    }
    return { addedCategories, addedItems };
  }

  const local = readLocalStore();
  const target = local.bundles.find((b) => b.venue.id === venue.id);
  if (target) {
    target.categories.push(...newCategories);
    target.items.push(...newItems);
    writeLocalStore(local, target.venue.slug, "update");
  }
  return { addedCategories, addedItems };
}

export function subscribeVenueRealtime(
  venueId: string,
  onChange: (event?: "waiter_call_insert" | "update") => void
): () => void {
  const sb = getSupabaseClient();
  if (sb) {
    const topic = `minare-venue-${venueId}-${Math.random().toString(36).slice(2, 8)}`;
    const channel = sb
      .channel(topic)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "waiter_calls",
          filter: `venue_id=eq.${venueId}`,
        },
        () => onChange("waiter_call_insert")
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "waiter_calls",
          filter: `venue_id=eq.${venueId}`,
        },
        () => onChange("update")
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "menu_items",
          filter: `venue_id=eq.${venueId}`,
        },
        () => onChange("update")
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "categories",
          filter: `venue_id=eq.${venueId}`,
        },
        () => onChange("update")
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "venues",
          filter: `id=eq.${venueId}`,
        },
        () => onChange("update")
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "guest_feedback",
          filter: `venue_id=eq.${venueId}`,
        },
        () => onChange("update")
      )
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  }

  // Local cross-tab realtime fallback via BroadcastChannel + storage event
  const ch = getBroadcastChannel();
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onChange("update");
  };
  if (ch) {
    ch.onmessage = (msg) => {
      const ev =
        msg.data?.event === "waiter_call_insert" ? "waiter_call_insert" : "update";
      onChange(ev);
    };
  }
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    ch?.close();
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}
