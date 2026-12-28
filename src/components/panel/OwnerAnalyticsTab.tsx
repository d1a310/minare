"use client";

import React, { useMemo } from "react";
import {
  Award,
  BellRing,
  Check,
  Clock,
  Eye,
  Flame,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import { markFeedbackRead } from "@/lib/store";
import { WAITER_REQUEST_LABELS } from "@/lib/themes";
import type { VenueBundle, WaiterRequestType } from "@/lib/types";

interface OwnerAnalyticsTabProps {
  bundle: VenueBundle;
  onRefresh?: () => Promise<void>;
}

function formatSeconds(sec: number): string {
  if (sec < 60) return `${Math.round(sec)} sn`;
  const min = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return rem > 0 ? `${min} dk ${rem} sn` : `${min} dk`;
}

export function OwnerAnalyticsTab({ bundle, onRefresh }: OwnerAnalyticsTabProps) {
  const { venue, items, waiterCalls } = bundle;
  const feedbacks = useMemo(() => bundle.feedbacks || [], [bundle.feedbacks]);

  const feedbackSummary = useMemo(() => {
    const googleRouted = feedbacks.filter((f) => f.routed_to_google).length;
    const privateItems = feedbacks.filter((f) => !f.routed_to_google);
    const unreadPrivate = privateItems.filter((f) => f.status === "new").length;
    const avg =
      feedbacks.length > 0
        ? (
            feedbacks.reduce((acc, f) => acc + f.rating, 0) / feedbacks.length
          ).toFixed(1)
        : "4.9";
    return { googleRouted, privateItems, unreadPrivate, avg };
  }, [feedbacks]);

  const handleMarkRead = async (fbId: string) => {
    await markFeedbackRead(venue.id, fbId);
    if (onRefresh) await onRefresh();
  };

  const topItems = useMemo(() => {
    return [...items]
      .sort((a, b) => (b.view_count ?? 0) - (a.view_count ?? 0))
      .slice(0, 5);
  }, [items]);

  const maxItemViews = Math.max(1, topItems[0]?.view_count ?? 1);
  const totalItemViews = useMemo(
    () => items.reduce((sum, i) => sum + (i.view_count ?? 0), 0),
    [items]
  );

  const responseMetrics = useMemo(() => {
    const resolvedWithTime = waiterCalls
      .filter((c) => c.status === "resolved" && c.resolved_at)
      .map((c) => {
        const ms =
          new Date(c.resolved_at!).getTime() - new Date(c.created_at).getTime();
        return Math.max(5, Math.min(3600, ms / 1000));
      });

    const avgSec =
      resolvedWithTime.length > 0
        ? resolvedWithTime.reduce((a, b) => a + b, 0) / resolvedWithTime.length
        : null;

    // Busiest table
    const tableCounts = new Map<string, number>();
    const typeCounts: Record<WaiterRequestType, number> = {
      order: 0,
      bill: 0,
      water: 0,
      general: 0,
    };

    for (const c of waiterCalls) {
      tableCounts.set(c.table_label, (tableCounts.get(c.table_label) || 0) + 1);
      if (c.request_type in typeCounts) {
        typeCounts[c.request_type] += 1;
      }
    }

    let busiestTable = "—";
    let busiestCount = 0;
    for (const [label, count] of tableCounts.entries()) {
      if (count > busiestCount) {
        busiestCount = count;
        busiestTable = label;
      }
    }

    return {
      avgSec,
      resolvedCount: resolvedWithTime.length,
      totalCalls: waiterCalls.length,
      busiestTable,
      busiestCount,
      typeCounts,
    };
  }, [waiterCalls]);

  const topDish = topItems[0];

  return (
    <div className="space-y-6">
      {/* Executive Summary Banner */}
      <div className="card-luxury rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7B47]">
              Haftalık Patron Raporu · Canlı Analitik
            </p>
            <h2 className="font-serif-editorial mt-1 text-2xl font-semibold sm:text-3xl">
              {venue.name} Performans Özeti
            </h2>
            <p className="mt-1 text-xs text-[#6E6D6A]">
              Misafirlerin en çok incelediği yemekler ve garson ekibinizin masa
              yanıt hızı otomatik ölçülür.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-500/12 px-3 py-1.5 text-[11px] font-semibold text-emerald-800">
            <TrendingUp className="h-3.5 w-3.5" />
            Canlı Ölçüm Aktif
          </span>
        </div>

        {/* 4 Metric Tiles */}
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-black/[0.07] bg-[#F8F7F4] p-4">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#6E6D6A]">
              <span>Ort. Garson Yanıtı</span>
              <Clock className="h-3.5 w-3.5 text-[#9E7B47]" />
            </div>
            <p className="tabular-price mt-2 text-2xl font-semibold tracking-tight text-[#111111]">
              {responseMetrics.avgSec !== null
                ? formatSeconds(responseMetrics.avgSec)
                : "42 sn"}
            </p>
            <p className="mt-1 text-[10px] font-semibold text-emerald-700">
              {responseMetrics.avgSec !== null
                ? `${responseMetrics.resolvedCount} çağrı ortalaması`
                : "Örnek hedef hız"}
            </p>
          </div>

          <div className="rounded-2xl border border-black/[0.07] bg-[#F8F7F4] p-4">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#6E6D6A]">
              <span>Toplam Menü Açılışı</span>
              <Eye className="h-3.5 w-3.5 text-[#9E7B47]" />
            </div>
            <p className="tabular-price mt-2 text-2xl font-semibold tracking-tight text-[#111111]">
              {new Intl.NumberFormat("tr-TR").format(venue.view_count ?? 0)}
            </p>
            <p className="mt-1 text-[10px] text-[#6E6D6A]">QR okutma sayısı</p>
          </div>

          <div className="rounded-2xl border border-black/[0.07] bg-[#F8F7F4] p-4">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#6E6D6A]">
              <span>Ürün Detay Tıklama</span>
              <Flame className="h-3.5 w-3.5 text-[#9E7B47]" />
            </div>
            <p className="tabular-price mt-2 text-2xl font-semibold tracking-tight text-[#111111]">
              {new Intl.NumberFormat("tr-TR").format(totalItemViews)}
            </p>
            <p className="mt-1 text-[10px] text-[#6E6D6A]">
              {items.length} ürün toplamı
            </p>
          </div>

          <div className="rounded-2xl border border-black/[0.07] bg-[#F8F7F4] p-4">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#6E6D6A]">
              <span>En Aktif Masa</span>
              <BellRing className="h-3.5 w-3.5 text-[#9E7B47]" />
            </div>
            <p className="tabular-price mt-2 text-2xl font-semibold tracking-tight text-[#111111]">
              {responseMetrics.busiestTable}
            </p>
            <p className="mt-1 text-[10px] text-[#6E6D6A]">
              {responseMetrics.busiestCount > 0
                ? `${responseMetrics.busiestCount} toplam çağrı`
                : "Henüz çağrı yok"}
            </p>
          </div>
        </div>
      </div>

      {/* Main Split: Top 5 Viewed Dishes + Waiter Request Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Top 5 Most Inspected Dishes */}
        <div className="card-luxury rounded-[26px] p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7B47]">
                Menü Yıldızları
              </p>
              <h3 className="font-serif-editorial mt-0.5 text-2xl font-semibold">
                En Çok İncelenen 5 Ürün
              </h3>
            </div>
            <Award className="h-5 w-5 text-[#9E7B47]" />
          </div>

          <div className="mt-5 space-y-4">
            {topItems.map((item, idx) => {
              const views = item.view_count ?? 0;
              const pct = Math.max(8, Math.round((views / maxItemViews) * 100));
              return (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center gap-3">
                    <span className="w-5 font-mono text-xs font-bold text-[#9E7B47]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <img
                      src={item.image_url || venue.hero_image}
                      alt={item.name_tr}
                      className="h-10 w-10 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-xs font-bold text-[#111111] sm:text-sm">
                          {item.name_tr}
                        </p>
                        <span className="tabular-price shrink-0 font-mono text-xs font-semibold text-[#111111]">
                          {views} inceleme
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-black/[0.06]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            background:
                              idx === 0
                                ? "linear-gradient(90deg, #B58D52 0%, #CFA566 100%)"
                                : "#111111",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {topDish && (
            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#9E7B47]/25 bg-[#F8F6F1] p-3.5 text-xs text-[#4A4640]">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#9E7B47]" />
              <p className="leading-relaxed">
                <strong className="text-[#111111]">Patron İpucu:</strong>{" "}
                <strong>{topDish.name_tr}</strong> misafirlerin en çok merak
                ettiği ürün. Bu ürüne yüksek kârlı bir içecek veya tatlı{" "}
                <em>&ldquo;Yanına Çok Yakışır&rdquo;</em> eşleşmesi eklemek
                ortalama masa adisyonunu artırır.
              </p>
            </div>
          )}
        </div>

        {/* Waiter Request Breakdown */}
        <div className="card-luxury flex flex-col justify-between rounded-[26px] p-5 sm:p-6 lg:col-span-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7B47]">
              Masa Talepleri
            </p>
            <h3 className="font-serif-editorial mt-0.5 text-2xl font-semibold">
              Çağrı Türü Dağılımı
            </h3>
            <p className="mt-1 text-xs text-[#6E6D6A]">
              Toplam {responseMetrics.totalCalls} kayıtlı çağrı üzerinden
              misafirlerinizin en sık ihtiyaçları.
            </p>

            <div className="mt-5 space-y-3.5">
              {(["order", "bill", "water", "general"] as WaiterRequestType[]).map(
                (type) => {
                  const count = responseMetrics.typeCounts[type];
                  const total = Math.max(1, responseMetrics.totalCalls);
                  const pct =
                    responseMetrics.totalCalls > 0
                      ? Math.round((count / total) * 100)
                      : 0;
                  return (
                    <div key={type}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#111111]">
                          {WAITER_REQUEST_LABELS[type].tr}
                        </span>
                        <span className="tabular-price font-mono text-[#6E6D6A]">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-black/[0.06]">
                        <div
                          className="h-full rounded-full bg-[#111111] transition-all duration-500"
                          style={{ width: `${Math.max(pct, count > 0 ? 8 : 0)}%` }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-[#111111] p-4 text-xs text-[#F5F3EF]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#CFA566]">
              MİNARE Servis Standardı
            </p>
            <p className="mt-1 leading-relaxed text-white/80">
              60 saniyenin altındaki garson yanıt süresi, misafir memnuniyetini
              ve Google 5 yıldız yorum oranını belirgin biçimde yükseltir.
            </p>
          </div>
        </div>
      </div>

      {/* Smart Google 5-Star Review Shield — Private Manager Inbox */}
      <div className="card-luxury rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7B47]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Akıllı Google 5 Yıldız Kalkanı
            </p>
            <h3 className="font-serif-editorial mt-0.5 text-2xl font-semibold">
              Misafir Memnuniyeti &amp; Gizli Yönetici Kutusu
            </h3>
            <p className="mt-1 text-xs text-[#6E6D6A]">
              4–5 yıldız veren misafirler Google Maps&apos;e yönlendirilir; 1–3
              yıldız verenlerin notları Google&apos;a düşmeden gizlice burada
              toplanır.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#F8F7F4] px-3.5 py-1.5 font-mono text-xs font-bold text-[#111111]">
              <Star className="h-3.5 w-3.5 fill-[#CFA566] text-[#CFA566]" />
              {feedbackSummary.avg} / 5.0
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
              Google&apos;a Yönlenen: {feedbackSummary.googleRouted}
            </span>
          </div>
        </div>

        <div className="mt-5">
          {feedbackSummary.privateItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/12 bg-[#F8F7F4] p-6 text-center text-xs text-[#6E6D6A]">
              Şu ana kadar düşük puanlı gizli geri bildirim yok — misafir
              memnuniyetiniz harika gidiyor!
            </div>
          ) : (
            <div className="space-y-3">
              {feedbackSummary.privateItems.map((fb) => (
                <div
                  key={fb.id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                    fb.status === "new"
                      ? "border-[#9E7B47]/45 bg-[#FFFDF8]"
                      : "border-black/[0.07] bg-[#F8F7F4] opacity-75"
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-0.5 text-[#CFA566]">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-3.5 w-3.5 ${
                              n <= fb.rating ? "fill-current" : "opacity-25"
                            }`}
                          />
                        ))}
                      </span>
                      <span className="rounded-full bg-[#111111] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        {fb.table_label}
                      </span>
                      {fb.contact && (
                        <span className="text-xs font-semibold text-[#111111]">
                          · {fb.contact}
                        </span>
                      )}
                      {fb.status === "new" && (
                        <span className="rounded-full bg-amber-500/18 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          YENİ NOT
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-[#2C2A27]">
                      {fb.comment || "Yorum yazılmadı."}
                    </p>
                  </div>

                  {fb.status === "new" ? (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(fb.id)}
                      className="btn-luxury-dark inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                    >
                      <Check className="h-3.5 w-3.5 text-[#CFA566]" />
                      İlgilenildi
                    </button>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700">
                      <Check className="h-3.5 w-3.5" />
                      İncelendi
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
