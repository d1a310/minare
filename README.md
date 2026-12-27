# MİNARE — Premium QR Menü & Canlı Masa Deneyimi

Restoran, 3. nesil kahveci ve modern bistrolar için editoryal QR menü, 3 saniyede toplu fiyat güncelleme, baskılık QR masa kartı stüdyosu, PIN korumalı işletme paneli ve canlı garson çağrı sistemi.

## Rotalar

- `/` — MİNARE Vitrin & Canlı Etkileşimli Telefon Önizlemesi
- `/m/[slug]?masa=07` — Masadaki misafirin QR okutarak açtığı menü ve Garson Çağır ekranı
- `/yonetim/[slug]` — **İşletme sahibine teslim edilen** PIN korumalı özel yönetim paneli (yalnızca kendi mekanını görür)
- `/panel` — **MİNARE Ajans Paneli** (tüm mekanları yönetme, 30 sn'de yeni mekan kurma ve WhatsApp teslimat paketi oluşturma)

## 2 Dakikada Canlıya Alma (Supabase + Vercel)

1. **Supabase Kurulumu**
   - Supabase Dashboard'da yeni bir proje oluşturun.
   - `SQL Editor` sekmesini açın, `supabase/schema.sql` dosyasının tamamını yapıştırıp **Run** butonuna basın.
   - `Settings → API` bölümünden `Project URL` ve `anon public` anahtarını kopyalayın.

2. **Vercel Yayını**
   - Proje klasöründe `vercel --prod` çalıştırın (veya GitHub'a yükleyip Vercel'e bağlayın).
   - Vercel Project Settings → Environment Variables bölümüne şu iki değişkeni ekleyin:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Tekrar deploy ettiğinizde 3 hazır konsept mekan (**SIRA Ocakbaşı**, **NORA Coffee**, **FÜME Burger**) veritabanına otomatik yüklenir ve canlı Garson Çağrıları gerçek zamanlı çalışır.
