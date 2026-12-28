import { getSupabaseClient } from "./supabase";

const BUCKET_NAME = "minare-media";
const MAX_DIMENSION = 1280;
const QUALITY = 0.86;
const FALLBACK_MAX_DIMENSION = 760;
const FALLBACK_QUALITY = 0.78;

async function compressImageToBlob(
  file: File,
  maxDim: number = MAX_DIMENSION,
  quality: number = QUALITY
): Promise<{ blob: Blob; ext: string; mime: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Görsel okunamadı"));
      el.src = objectUrl;
    });

    let { width, height } = img;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas desteklenmiyor");

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, width, height);

    // Prefer WebP for crisp retina quality at ~80-140KB; fallback to JPEG
    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality)
    );
    if (webpBlob && webpBlob.type === "image/webp") {
      return { blob: webpBlob, ext: "webp", mime: "image/webp" };
    }

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );
    if (!jpegBlob) throw new Error("Görsel sıkıştırılamadı");
    return { blob: jpegBlob, ext: "jpg", mime: "image/jpeg" };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("DataURL dönüşümü başarısız"));
    reader.onerror = () => reject(new Error("Dosya okunamadı"));
    reader.readAsDataURL(blob);
  });
}

/**
 * Optimizes any phone camera photo to crisp retina WebP (~100KB),
 * uploads to Supabase Storage CDN when configured, and falls back
 * gracefully to ultra-lightweight compressed DataURL (~45KB) if Storage bucket isn't ready.
 */
export async function uploadOptimizedImage(
  file: File,
  venueSlug: string,
  folder: "items" | "hero" = "items"
): Promise<{ url: string; sizeKb: number; uploadedToCloud: boolean }> {
  const { blob, ext, mime } = await compressImageToBlob(file);
  const sizeKb = Math.max(1, Math.round(blob.size / 1024));

  const sb = getSupabaseClient();
  if (sb) {
    const path = `${venueSlug}/${folder}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`;
    const { error } = await sb.storage
      .from(BUCKET_NAME)
      .upload(path, blob, {
        contentType: mime,
        cacheControl: "31536000",
        upsert: true,
      });

    if (!error) {
      const { data } = sb.storage.from(BUCKET_NAME).getPublicUrl(path);
      if (data?.publicUrl) {
        return { url: data.publicUrl, sizeKb, uploadedToCloud: true };
      }
    }
  }

  // Ultra-lightweight retina-mobile fallback (~45KB) so DB stays blazingly fast
  const compact = await compressImageToBlob(
    file,
    FALLBACK_MAX_DIMENSION,
    FALLBACK_QUALITY
  );
  const dataUrl = await blobToDataUrl(compact.blob);
  return {
    url: dataUrl,
    sizeKb: Math.max(1, Math.round(compact.blob.size / 1024)),
    uploadedToCloud: false,
  };
}
