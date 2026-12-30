export type VenueConcept = "restaurant" | "cafe" | "bistro";
export type VenueThemeId =
  | "atelier"
  | "roastery"
  | "bistro"
  | "aegean"
  | "botanical"
  | "patisserie";
export type MenuTag = "chef" | "popular" | "vegan" | "gluten_free" | "spicy" | "new";
export type WaiterRequestType = "order" | "bill" | "water" | "general";
export type WaiterCallStatus = "pending" | "acknowledged" | "preparing" | "resolved";
export type MenuLang = "tr" | "en";

export interface Venue {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  concept: VenueConcept;
  theme: VenueThemeId;
  accent_color?: string | null;
  hero_image: string;
  address: string;
  phone: string;
  wifi_name: string;
  wifi_password: string;
  google_review_url: string;
  hours: string;
  currency: string;
  table_count: number;
  owner_pin: string;
  view_count?: number;
  announcement_enabled?: boolean;
  announcement_text?: string;
  custom_domain?: string;
  created_at: string;
}

export interface Category {
  id: string;
  venue_id: string;
  name_tr: string;
  name_en: string;
  start_hour?: number | null;
  end_hour?: number | null;
  sort_order: number;
}

export interface MenuItem {
  id: string;
  venue_id: string;
  category_id: string;
  name_tr: string;
  name_en: string;
  description_tr: string;
  description_en: string;
  price: number;
  image_url: string;
  is_available: boolean;
  is_featured: boolean;
  prep_minutes: number;
  calories?: number | null;
  tags: MenuTag[];
  allergens: string[];
  pairing_item_id?: string | null;
  view_count?: number;
  sort_order: number;
}

export interface WaiterCall {
  id: string;
  venue_id: string;
  table_label: string;
  request_type: WaiterRequestType;
  note: string;
  status: WaiterCallStatus;
  created_at: string;
  resolved_at?: string | null;
}

export interface GuestFeedback {
  id: string;
  venue_id: string;
  table_label: string;
  rating: number;
  comment: string;
  contact?: string;
  routed_to_google: boolean;
  status: "new" | "read";
  created_at: string;
}

export interface VenueBundle {
  venue: Venue;
  categories: Category[];
  items: MenuItem[];
  waiterCalls: WaiterCall[];
  feedbacks?: GuestFeedback[];
}

export interface BulkPriceResult {
  updatedCount: number;
  previousPrices: Record<string, number>;
}

export interface ParsedBulkCategory {
  name: string;
  name_en?: string;
  items: {
    name: string;
    name_en?: string;
    price: number;
    description: string;
    description_en?: string;
  }[];
}
