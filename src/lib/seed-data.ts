import type { Category, MenuItem, Venue, VenueBundle, VenueConcept, VenueThemeId, WaiterCall } from "./types";
import { safeUUID } from "./uuid";

const now = new Date().toISOString();

export const SEED_BUNDLES: VenueBundle[] = [
  // =========================================================================
  // 1. SIRA OCAKBAŞI & BİSTRO (Atelier · Koyu Mermer)
  // =========================================================================
  {
    venue: {
      id: "11111111-1111-4111-8111-111111111101",
      slug: "sira-bistro",
      name: "SIRA Ocakbaşı & Bistro",
      subtitle: "Odun Ateşinde Modern Anadolu Mutfağı",
      concept: "restaurant",
      theme: "atelier",
      hero_image: "/images/sira-hero.jpg",
      address: "Karaköy Kemankeş Cad. No:42, İstanbul",
      phone: "+90 212 244 19 88",
      wifi_name: "SIRA_Guest",
      wifi_password: "sira2026",
      google_review_url: "https://g.page/r/",
      hours: "12:00 – 00:00",
      currency: "₺",
      table_count: 24,
      owner_pin: "1234",
      view_count: 486,
      announcement_enabled: true,
      announcement_text: "Her Cuma & Cumartesi 20:30'da canlı akustik · Şefin Katmeri sınırlı sayıda",
      custom_domain: "",
      created_at: now,
    },
    categories: [
      { id: "21111111-1111-4111-8111-111111111101", venue_id: "11111111-1111-4111-8111-111111111101", name_tr: "Odun Ateşinden", name_en: "From the Wood Fire", start_hour: 12, end_hour: 23, sort_order: 1 },
      { id: "21111111-1111-4111-8111-111111111102", venue_id: "11111111-1111-4111-8111-111111111101", name_tr: "Soğuk Mezeler", name_en: "Artisan Mezze", start_hour: null, end_hour: null, sort_order: 2 },
      { id: "21111111-1111-4111-8111-111111111103", venue_id: "11111111-1111-4111-8111-111111111101", name_tr: "Tatlılar", name_en: "Desserts", start_hour: null, end_hour: null, sort_order: 3 },
      { id: "21111111-1111-4111-8111-111111111104", venue_id: "11111111-1111-4111-8111-111111111101", name_tr: "İmza İçecekler", name_en: "Signature Drinks", start_hour: 17, end_hour: 23, sort_order: 4 },
    ],
    items: [
      {
        id: "31111111-1111-4111-8111-111111111101",
        venue_id: "11111111-1111-4111-8111-111111111101",
        category_id: "21111111-1111-4111-8111-111111111101",
        name_tr: "28 Gün Dinlendirilmiş Dana Lokum",
        name_en: "28-Day Dry-Aged Beef Tenderloin",
        description_tr: "Meşe kömüründe mühürlenmiş bonfile dilimleri, közlenmiş arpacık soğan, isli Maldon tuzu ve taze biberiye yağı.",
        description_en: "Oak-charcoal seared tenderloin slices with charred shallots, smoked sea salt, and fresh rosemary oil.",
        price: 890,
        image_url: "/images/sira-hero.jpg",
        is_available: true,
        is_featured: true,
        prep_minutes: 18,
        calories: 620,
        tags: ["chef", "gluten_free"],
        allergens: [],
        pairing_item_id: "31111111-1111-4111-8111-111111111105",
        view_count: 148,
        sort_order: 1,
      },
      {
        id: "31111111-1111-4111-8111-111111111102",
        venue_id: "11111111-1111-4111-8111-111111111101",
        category_id: "21111111-1111-4111-8111-111111111101",
        name_tr: "Zırh Kıyması SIRA Kebap",
        name_en: "Hand-Minced SIRA Adana Kebab",
        description_tr: "Kuzu kaburga ve kapya biberle zırhta çekilmiş özel harç, sumaklı soğan piyazı ve taş fırın lavaş eşliğinde.",
        description_en: "Hand-minced lamb rib & roasted red pepper skewer served with sumac onion salad and stone-oven flatbread.",
        price: 620,
        image_url: "/images/sira-kebab.jpg",
        is_available: true,
        is_featured: true,
        prep_minutes: 15,
        calories: 710,
        tags: ["popular", "spicy"],
        allergens: ["Gluten"],
        pairing_item_id: "31111111-1111-4111-8111-111111111104",
        view_count: 119,
        sort_order: 2,
      },
      {
        id: "31111111-1111-4111-8111-111111111103",
        venue_id: "11111111-1111-4111-8111-111111111101",
        category_id: "21111111-1111-4111-8111-111111111102",
        name_tr: "Köz Patlıcanlı Tahinli Humus",
        name_en: "Smoked Eggplant & Tahini Hummus",
        description_tr: "Taş değirmen tahini, odun ateşinde közlenmiş patlıcan, erken hasat zeytinyağı ve kavrulmuş çam fıstığı.",
        description_en: "Stone-milled tahini, wood-roasted aubergine, early-harvest olive oil, and toasted pine nuts.",
        price: 260,
        image_url: "/images/sira-meze.jpg",
        is_available: true,
        is_featured: false,
        prep_minutes: 6,
        calories: 340,
        tags: ["vegan", "gluten_free", "popular"],
        allergens: ["Susam", "Kuruyemiş"],
        pairing_item_id: "31111111-1111-4111-8111-111111111102",
        view_count: 74,
        sort_order: 1,
      },
      {
        id: "31111111-1111-4111-8111-111111111104",
        venue_id: "11111111-1111-4111-8111-111111111101",
        category_id: "21111111-1111-4111-8111-111111111103",
        name_tr: "Antep Fıstıklı Sıcak Katmer & Kaymak",
        name_en: "Warm Antep Pistachio Katmer & Kaymak",
        description_tr: "İncecik açılmış çıtır hamur, boz Antep fıstığı ve manda sütünden taze Afyon kaymağı.",
        description_en: "Paper-thin crispy phyllo layered with emerald Antep pistachios and fresh water-buffalo clotted cream.",
        price: 340,
        image_url: "/images/sira-kunefe.jpg",
        is_available: true,
        is_featured: true,
        prep_minutes: 12,
        calories: 540,
        tags: ["chef", "popular"],
        allergens: ["Gluten", "Süt", "Kuruyemiş"],
        pairing_item_id: "31111111-1111-4111-8111-111111111105",
        view_count: 162,
        sort_order: 1,
      },
      {
        id: "31111111-1111-4111-8111-111111111105",
        venue_id: "11111111-1111-4111-8111-111111111101",
        category_id: "21111111-1111-4111-8111-111111111104",
        name_tr: "İsli Nar & Hibiskus Eliksir",
        name_en: "Smoked Pomegranate & Hibiscus Elixir",
        description_tr: "Soğuk demleme hibiskus, taze sıkım Hicaz narı, biberiye dumanı ve misket limonu kabuğu. (Alkolsüz)",
        description_en: "Cold-brew hibiscus, fresh pressed pomegranate, rosemary smoke, and lime zest. (Zero-proof)",
        price: 210,
        image_url: "/images/sira-drink.jpg",
        is_available: true,
        is_featured: false,
        prep_minutes: 5,
        calories: 110,
        tags: ["vegan", "gluten_free", "new"],
        allergens: [],
        pairing_item_id: null,
        sort_order: 1,
      },
    ],
    waiterCalls: [
      {
        id: "41111111-1111-4111-8111-111111111101",
        venue_id: "11111111-1111-4111-8111-111111111101",
        table_label: "Masa 07",
        request_type: "order",
        note: "",
        status: "pending",
        created_at: new Date(Date.now() - 90_000).toISOString(),
        resolved_at: null,
      },
    ],
    feedbacks: [
      {
        id: "51111111-1111-4111-8111-111111111101",
        venue_id: "11111111-1111-4111-8111-111111111101",
        table_label: "Masa 04",
        rating: 5,
        comment: "",
        contact: "",
        routed_to_google: true,
        status: "read",
        created_at: new Date(Date.now() - 3_600_000).toISOString(),
      },
      {
        id: "51111111-1111-4111-8111-111111111102",
        venue_id: "11111111-1111-4111-8111-111111111101",
        table_label: "Masa 11",
        rating: 3,
        comment: "Etler efsaneydi ama sıcak çay servisi biraz geç geldi, bilginiz olsun.",
        contact: "Mert Bey",
        routed_to_google: false,
        status: "new",
        created_at: new Date(Date.now() - 1_200_000).toISOString(),
      },
    ],
  },

  // =========================================================================
  // 2. NORA COFFEE & BAKEHOUSE (Roastery · Sıcak Kağıt)
  // =========================================================================
  {
    venue: {
      id: "11111111-1111-4111-8111-111111111102",
      slug: "nora-roastery",
      name: "NORA Coffee & Bakehouse",
      subtitle: "Nitelikli Kavurma & Ekşi Maya Fırın",
      concept: "cafe",
      theme: "roastery",
      hero_image: "/images/nora-hero.jpg",
      address: "Moda Caddesi No:118, Kadıköy",
      phone: "+90 216 337 44 10",
      wifi_name: "NORA_Roastery",
      wifi_password: "flatwhite26",
      google_review_url: "https://g.page/r/",
      hours: "08:00 – 22:30",
      currency: "₺",
      table_count: 16,
      owner_pin: "1234",
      view_count: 612,
      announcement_enabled: true,
      announcement_text: "Sabah 12:00'ye kadar Kruvasan + Flat White eşleşmesi 295 ₺",
      custom_domain: "",
      created_at: now,
    },
    categories: [
      { id: "22222222-2222-4222-8222-222222222201", venue_id: "11111111-1111-4111-8111-111111111102", name_tr: "Espresso Bar", name_en: "Espresso Bar", sort_order: 1 },
      { id: "22222222-2222-4222-8222-222222222202", venue_id: "11111111-1111-4111-8111-111111111102", name_tr: "Demleme Kahveler", name_en: "Filter & Brew", sort_order: 2 },
      { id: "22222222-2222-4222-8222-222222222203", venue_id: "11111111-1111-4111-8111-111111111102", name_tr: "Fırından & Tatlılar", name_en: "Artisan Bakery", sort_order: 3 },
    ],
    items: [
      {
        id: "32222222-2222-4222-8222-222222222201",
        venue_id: "11111111-1111-4111-8111-111111111102",
        category_id: "22222222-2222-4222-8222-222222222201",
        name_tr: "Nora Signature Flat White",
        name_en: "Nora Signature Flat White",
        description_tr: "Etiyopya Guji & Kolombiya Huila harmanı çift ristretto, ipeksi mikroköpük Jersey sütü.",
        description_en: "Double ristretto of Ethiopia Guji & Colombia Huila blend with velvety microfoam Jersey milk.",
        price: 165,
        image_url: "/images/nora-hero.jpg",
        is_available: true,
        is_featured: true,
        prep_minutes: 4,
        calories: 145,
        tags: ["popular", "chef"],
        allergens: ["Süt"],
        pairing_item_id: "32222222-2222-4222-8222-222222222203",
        sort_order: 1,
      },
      {
        id: "32222222-2222-4222-8222-222222222202",
        venue_id: "11111111-1111-4111-8111-111111111102",
        category_id: "22222222-2222-4222-8222-222222222202",
        name_tr: "V60 · Etiyopya Yirgacheffe",
        name_en: "V60 · Ethiopia Yirgacheffe",
        description_tr: "Yasemin çiçeği, beyaz şeftali ve bergamot tadım notaları. Tek kökenli, açık kavrum elde demleme.",
        description_en: "Tasting notes of jasmine blossom, white peach, and bergamot. Single-origin light roast hand pour.",
        price: 195,
        image_url: "/images/nora-espresso.jpg",
        is_available: true,
        is_featured: true,
        prep_minutes: 6,
        calories: 5,
        tags: ["vegan", "gluten_free", "new"],
        allergens: [],
        pairing_item_id: "32222222-2222-4222-8222-222222222204",
        sort_order: 1,
      },
      {
        id: "32222222-2222-4222-8222-222222222203",
        venue_id: "11111111-1111-4111-8111-111111111102",
        category_id: "22222222-2222-4222-8222-222222222203",
        name_tr: "Tereyağlı Ekşi Maya Kruvasan",
        name_en: "Cultured Butter Sourdough Croissant",
        description_tr: "48 saat soğuk fermantasyon, %84 yağlı Fransız tereyağı ile kat kat çıtır sabah fırını.",
        description_en: "48-hour cold-fermented pastry laminated with cultured French butter, baked fresh every morning.",
        price: 155,
        image_url: "/images/nora-croissant.jpg",
        is_available: true,
        is_featured: true,
        prep_minutes: 3,
        calories: 380,
        tags: ["popular"],
        allergens: ["Gluten", "Süt", "Yumurta"],
        pairing_item_id: "32222222-2222-4222-8222-222222222201",
        sort_order: 1,
      },
      {
        id: "32222222-2222-4222-8222-222222222204",
        venue_id: "11111111-1111-4111-8111-111111111102",
        category_id: "22222222-2222-4222-8222-222222222203",
        name_tr: "San Sebastian & Belçika Çikolatası",
        name_en: "Basque Burnt Cheesecake & Dark Ganache",
        description_tr: "Akışkan kremamsı iç doku, karamelize yanık kabuk ve sıcak %54 Belçika çikolata sosu.",
        description_en: "Silky molten center, deeply caramelized crust, finished tableside with warm 54% Belgian chocolate.",
        price: 275,
        image_url: "/images/nora-cheesecake.jpg",
        is_available: true,
        is_featured: true,
        prep_minutes: 4,
        calories: 510,
        tags: ["chef", "popular"],
        allergens: ["Süt", "Yumurta", "Gluten"],
        pairing_item_id: "32222222-2222-4222-8222-222222222202",
        sort_order: 2,
      },
    ],
    waiterCalls: [],
  },

  // =========================================================================
  // 3. FÜME BURGER & CRAFT (Bistro · Modern İsviçre)
  // =========================================================================
  {
    venue: {
      id: "11111111-1111-4111-8111-111111111103",
      slug: "fume-burger",
      name: "FÜME Burger & Craft",
      subtitle: "Dry-Aged Smash Burger & El Yapımı Soslar",
      concept: "bistro",
      theme: "bistro",
      hero_image: "/images/fume-hero.jpg",
      address: "Beşiktaş Akaretler Sıraevler No:19, İstanbul",
      phone: "+90 212 227 55 90",
      wifi_name: "FUME_Craft",
      wifi_password: "smash2026",
      google_review_url: "https://g.page/r/",
      hours: "11:30 – 23:30",
      currency: "₺",
      table_count: 18,
      owner_pin: "1234",
      view_count: 342,
      announcement_enabled: false,
      announcement_text: "",
      custom_domain: "",
      created_at: now,
    },
    categories: [
      { id: "23333333-3333-4333-8333-333333333301", venue_id: "11111111-1111-4111-8111-111111111103", name_tr: "Smash Burgerler", name_en: "Smash Burgers", sort_order: 1 },
      { id: "23333333-3333-4333-8333-333333333302", venue_id: "11111111-1111-4111-8111-111111111103", name_tr: "Çıtır Eşlikçiler", name_en: "Sides & Fries", sort_order: 2 },
    ],
    items: [
      {
        id: "33333333-3333-4333-8333-333333333301",
        venue_id: "11111111-1111-4111-8111-111111111103",
        category_id: "23333333-3333-4333-8333-333333333301",
        name_tr: "Double Füme Smash",
        name_en: "Double Smoked Smash",
        description_tr: "2x90g kaburga-döş smash köfte, çift eskitilmiş cheddar, karamelize soğan, isli chipotle mayonez, tereyağlı brioche.",
        description_en: "Double 90g dry-aged smash patties, aged cheddar, caramelized onions, smoked chipotle mayo on toasted brioche.",
        price: 445,
        image_url: "/images/fume-steakburger.jpg",
        is_available: true,
        is_featured: true,
        prep_minutes: 11,
        calories: 790,
        tags: ["chef", "popular"],
        allergens: ["Gluten", "Süt", "Yumurta"],
        pairing_item_id: "33333333-3333-4333-8333-333333333303",
        sort_order: 1,
      },
      {
        id: "33333333-3333-4333-8333-333333333302",
        venue_id: "11111111-1111-4111-8111-111111111103",
        category_id: "23333333-3333-4333-8333-333333333301",
        name_tr: "Jalapeño & Ballı Cheddar Burger",
        name_en: "Spicy Jalapeño & Hot Honey Burger",
        description_tr: "160g sulu dana köfte, çıtır soğan halkası, ev yapımı jalapeño turşusu, acılı çiçek balı glaze.",
        description_en: "160g juicy beef patty, crispy onion straws, house-pickled jalapeños, and hot wildflower honey glaze.",
        price: 425,
        image_url: "/images/fume-hero.jpg",
        is_available: true,
        is_featured: true,
        prep_minutes: 11,
        calories: 740,
        tags: ["spicy", "new"],
        allergens: ["Gluten", "Süt"],
        pairing_item_id: "33333333-3333-4333-8333-333333333303",
        sort_order: 2,
      },
      {
        id: "33333333-3333-4333-8333-333333333303",
        venue_id: "11111111-1111-4111-8111-111111111103",
        category_id: "23333333-3333-4333-8333-333333333302",
        name_tr: "Trüf & Parmesanlı El Kesimi Patates",
        name_en: "Truffle & Parmesan Hand-Cut Fries",
        description_tr: "Çift kızartılmış çıtır patates, 24 ay dinlendirilmiş parmesan, siyah trüf yağı ve köz sarımsaklı aioli.",
        description_en: "Twice-fried crispy hand-cut fries tossed with 24-month parmesan, black truffle oil, and roasted garlic aioli.",
        price: 195,
        image_url: "/images/fume-fries.jpg",
        is_available: true,
        is_featured: true,
        prep_minutes: 7,
        calories: 460,
        tags: ["popular", "gluten_free"],
        allergens: ["Süt", "Yumurta"],
        pairing_item_id: null,
        sort_order: 1,
      },
    ],
    waiterCalls: [],
  },
];

export function buildStarterTemplateForConcept(
  venueId: string,
  concept: VenueConcept
): { categories: Category[]; items: MenuItem[] } {
  const sourceSlug =
    concept === "cafe"
      ? "nora-roastery"
      : concept === "bistro"
        ? "fume-burger"
        : "sira-bistro";
  const template = SEED_BUNDLES.find((b) => b.venue.slug === sourceSlug) || SEED_BUNDLES[0];
  const catMap = new Map<string, string>();
  const categories: Category[] = template.categories.map((cat) => {
    const newId = safeUUID();
    catMap.set(cat.id, newId);
    return {
      ...cat,
      id: newId,
      venue_id: venueId,
    };
  });
  const items: MenuItem[] = template.items.map((item) => ({
    ...item,
    id: safeUUID(),
    venue_id: venueId,
    category_id: catMap.get(item.category_id) || categories[0].id,
    pairing_item_id: null,
  }));
  return { categories, items };
}

export function slugifyVenueName(name: string): string {
  const trMap: Record<string, string> = {
    ç: "c", Ç: "c", ğ: "g", Ğ: "g", ı: "i", İ: "i",
    ö: "o", Ö: "o", ş: "s", Ş: "s", ü: "u", Ü: "u",
  };
  return (
    name
      .split("")
      .map((ch) => trMap[ch] || ch)
      .join("")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || `mekan-${Date.now().toString(36)}`
  );
}

export function defaultThemeForConcept(concept: VenueConcept): VenueThemeId {
  if (concept === "cafe") return "roastery";
  if (concept === "bistro") return "bistro";
  return "atelier";
}
