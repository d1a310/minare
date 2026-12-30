import { NextResponse } from "next/server";
import type { ParsedBulkCategory } from "@/lib/types";

interface GeminiCategoryRaw {
  name_tr?: string;
  name_en?: string;
  items?: {
    name_tr?: string;
    name_en?: string;
    price?: number | string;
    description_tr?: string;
    description_en?: string;
  }[];
}

const PROMPT = `Sen profesyonel bir restoran ve kafe menü dijitalleştirme uzmanısın.
Bu menü fotoğrafındaki TÜM kategorileri ve yemek/içecek ürünlerini eksiksiz oku.
Kurallar:
- Sadece gerçek menü kategorilerini ve ürünleri al (adres, telefon, Wi-Fi, KDV notu veya dekoratif sloganları alma).
- Fiyatları sadece tam sayı (TL cinsinden) olarak döndür. Eğer bir ürünün fiyatı okunmuyorsa 0 yaz.
- Her ürün ve kategori için kısa, doğru İngilizce karşılığını (name_en) ekle.
- Menüde ürün açıklaması yazıyorsa description_tr ve description_en olarak ekle; yoksa boş string ("") bırak.
- Sadece aşağıdaki geçerli JSON formatını döndür, başka hiçbir metin ekleme:
{
  "categories": [
    {
      "name_tr": "Ana Yemekler",
      "name_en": "Main Courses",
      "items": [
        {
          "name_tr": "Adana Kebap",
          "name_en": "Adana Kebab",
          "price": 440,
          "description_tr": "Közlenmiş biber, domates ve lavaş ile",
          "description_en": "Served with charred pepper, tomato and flatbread"
        }
      ]
    }
  ]
}`;

async function callGeminiModel(
  model: string,
  apiKey: string,
  imageBase64: string,
  mimeType: string
) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  return fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: PROMPT },
            {
              inline_data: {
                mime_type: mimeType,
                data: imageBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
  });
}

export async function POST(request: Request) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        ok: false,
        needsKey: true,
        error:
          "Fotoğraftan otomatik AI menü okuma için Vercel Environment Variables içine ücretsiz GEMINI_API_KEY eklemeniz gerekir.",
      },
      { status: 503 }
    );
  }

  let body: { imageBase64?: string; mimeType?: string } = {};
  try {
    body = (await request.json()) as { imageBase64?: string; mimeType?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Geçersiz istek gövdesi." },
      { status: 400 }
    );
  }

  const rawBase64 = (body.imageBase64 || "").replace(/^data:[^;]+;base64,/, "").trim();
  const mimeType = body.mimeType || "image/jpeg";

  if (!rawBase64 || rawBase64.length < 100) {
    return NextResponse.json(
      { ok: false, error: "Lütfen geçerli bir menü fotoğrafı yükleyin." },
      { status: 400 }
    );
  }

  // Guard against overly huge payloads (>7MB base64)
  if (rawBase64.length > 7_500_000) {
    return NextResponse.json(
      { ok: false, error: "Görsel çok büyük, lütfen daha küçük bir fotoğraf deneyin." },
      { status: 413 }
    );
  }

  try {
    let res = await callGeminiModel("gemini-2.5-flash", apiKey, rawBase64, mimeType);
    if (!res.ok && (res.status === 404 || res.status === 400)) {
      res = await callGeminiModel("gemini-2.0-flash", apiKey, rawBase64, mimeType);
    }

    if (!res.ok) {
      const errTxt = await res.text();
      console.error("[MİNARE AI Scan] Gemini error:", res.status, errTxt.slice(0, 300));
      return NextResponse.json(
        {
          ok: false,
          error: "Menü fotoğrafı şu an okunamadı. Lütfen daha net ve aydınlık bir fotoğraf deneyin.",
        },
        { status: 502 }
      );
    }

    const payload = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(
        { ok: false, error: "Fotoğrafta okunabilir menü listesi bulunamadı." },
        { status: 422 }
      );
    }

    const parsedJson = JSON.parse(jsonMatch[0]) as {
      categories?: GeminiCategoryRaw[];
    };
    const categories: ParsedBulkCategory[] = (parsedJson.categories || [])
      .map((cat) => {
        const items = (cat.items || [])
          .map((it) => {
            const name = String(it.name_tr || "").trim();
            const rawPrice =
              typeof it.price === "number"
                ? it.price
                : Number(String(it.price || "0").replace(/[^\d.,]/g, "").replace(",", "."));
            return {
              name,
              name_en: String(it.name_en || name).trim(),
              price: Number.isFinite(rawPrice) && rawPrice >= 0 ? Math.round(rawPrice) : 0,
              description: String(it.description_tr || "").trim(),
              description_en: String(it.description_en || it.description_tr || "").trim(),
            };
          })
          .filter((it) => Boolean(it.name));

        return {
          name: String(cat.name_tr || "Menü Seçkisi").trim(),
          name_en: String(cat.name_en || cat.name_tr || "Menu Selection").trim(),
          items,
        };
      })
      .filter((c) => c.items.length > 0);

    const totalItems = categories.reduce((sum, c) => sum + c.items.length, 0);
    if (totalItems === 0) {
      return NextResponse.json(
        { ok: false, error: "Bu fotoğraftan ürün ayrıştırılamadı. Daha yakından çekip deneyin." },
        { status: 422 }
      );
    }

    return NextResponse.json({
      ok: true,
      categories,
      totalItems,
    });
  } catch (err) {
    console.error("[MİNARE AI Scan] Unexpected error:", err);
    return NextResponse.json(
      { ok: false, error: "Menü taranırken beklenmedik bir hata oluştu." },
      { status: 500 }
    );
  }
}
