"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
  Check,
  MessageSquareHeart,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { createGuestFeedback } from "@/lib/store";
import type { ThemeTokens } from "@/lib/themes";
import type { MenuLang, Venue } from "@/lib/types";
import { ModalSheet } from "../ModalSheet";

interface ReviewShieldModalProps {
  open: boolean;
  onClose: () => void;
  venue: Venue;
  tableLabel: string;
  theme: ThemeTokens;
  lang: MenuLang;
}

const MOOD_LABELS: Record<number, { tr: string; en: string }> = {
  1: { tr: "Üzgünüz, telafi edelim", en: "Sorry to hear that" },
  2: { tr: "Daha iyisini yapabiliriz", en: "We can do better" },
  3: { tr: "Fena değildi, öneriniz nedir?", en: "Tell us how to improve" },
  4: { tr: "Çok beğendim!", en: "Loved it!" },
  5: { tr: "Harika bir deneyimdi!", en: "Outstanding experience!" },
};

export function ReviewShieldModal({
  open,
  onClose,
  venue,
  tableLabel,
  theme,
  lang,
}: ReviewShieldModalProps) {
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState("");
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedPrivate, setSubmittedPrivate] = useState(false);

  const googleReviewHref =
    venue.google_review_url &&
    venue.google_review_url.trim().length > 20 &&
    venue.google_review_url.trim() !== "https://g.page/r/"
      ? venue.google_review_url.trim()
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${venue.name} ${venue.address || ""}`.trim()
        )}`;

  const handleClose = () => {
    onClose();
    setTimeout(() => {
      setRating(0);
      setComment("");
      setContact("");
      setSubmittedPrivate(false);
    }, 250);
  };

  const handleGoogleShare = async () => {
    setSubmitting(true);
    try {
      await createGuestFeedback({
        venueId: venue.id,
        venueSlug: venue.slug,
        tableLabel,
        rating,
        routedToGoogle: true,
      });
    } finally {
      setSubmitting(false);
    }
    window.open(googleReviewHref, "_blank", "noopener,noreferrer");
    handleClose();
  };

  const handlePrivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || rating === 0) return;
    setSubmitting(true);
    try {
      await createGuestFeedback({
        venueId: venue.id,
        venueSlug: venue.slug,
        tableLabel,
        rating,
        comment,
        contact,
        routedToGoogle: false,
      });
      setSubmittedPrivate(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalSheet
      open={open}
      onClose={handleClose}
      ariaLabel="Deneyiminizi Puanlayın"
    >
      <div
        className="overflow-hidden rounded-t-[30px] border p-5 shadow-2xl sm:rounded-[30px] sm:p-6"
        style={{
          backgroundColor: theme.surface,
          color: theme.ink,
          borderColor: theme.border,
        }}
      >
        <div
          className="mx-auto mb-4 h-1 w-10 rounded-full opacity-25 sm:hidden"
          style={{ backgroundColor: theme.ink }}
        />

        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: theme.accent }}
            >
              {venue.name} · {tableLabel}
            </p>
            <h1 className={`${theme.displayFontClass} mt-0.5 text-2xl font-semibold`}>
              {lang === "tr" ? "Deneyiminiz Nasıldı?" : "How Was Your Visit?"}
            </h1>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition active:scale-92"
            style={{ borderColor: theme.border }}
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submittedPrivate ? (
          <div className="py-8 text-center">
            <div
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-full"
              style={{ backgroundColor: theme.badgeBg, color: theme.accent }}
            >
              <Check className="h-7 w-7" />
            </div>
            <h2 className={`${theme.displayFontClass} mt-4 text-2xl font-semibold`}>
              {lang === "tr" ? "Notunuz Yönetime İletildi" : "Sent to Management"}
            </h2>
            <p
              className="mx-auto mt-2 max-w-xs text-xs leading-relaxed"
              style={{ color: theme.inkMuted }}
            >
              {lang === "tr"
                ? "Geri bildiriminiz için teşekkür ederiz. İşletme müdürümüz notunuzu anında gördü ve en kısa sürede ilgilenecektir."
                : "Thank you for your candid feedback. Our manager has received your note privately."}
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-6 rounded-full px-6 py-2.5 text-xs font-bold transition active:scale-95"
              style={{ backgroundColor: theme.ink, color: theme.bg }}
            >
              {lang === "tr" ? "Menüye Dön" : "Back to Menu"}
            </button>
          </div>
        ) : (
          <div className="mt-5">
            {/* 5 Large Tactile Stars */}
            <div className="flex items-center justify-center gap-2.5 py-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= rating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star} Yıldız`}
                    className="flex h-12 w-12 items-center justify-center rounded-2xl border transition-all duration-150 hover:scale-110 active:scale-92"
                    style={{
                      borderColor: active ? theme.accent : theme.border,
                      backgroundColor: active
                        ? theme.badgeBg
                        : theme.surfaceElevated,
                    }}
                  >
                    <Star
                      className={`h-6 w-6 transition-colors ${
                        active ? "fill-current" : ""
                      }`}
                      style={{
                        color: active ? theme.accent : theme.inkMuted,
                      }}
                    />
                  </button>
                );
              })}
            </div>

            <p
              className="mt-2 h-5 text-center text-xs font-semibold"
              style={{ color: rating > 0 ? theme.accent : theme.inkMuted }}
            >
              {rating > 0
                ? MOOD_LABELS[rating][lang]
                : lang === "tr"
                  ? "Puan vermek için yıldızlara dokunun"
                  : "Tap a star to rate"}
            </p>

            {/* 4-5 STARS -> Google 5-Star Fast Lane */}
            {rating >= 4 && (
              <div
                className="mt-5 space-y-4 rounded-2xl border p-4 text-center"
                style={{
                  borderColor: `${theme.accent}44`,
                  backgroundColor: theme.badgeBg,
                }}
              >
                <MessageSquareHeart
                  className="mx-auto h-7 w-7"
                  style={{ color: theme.accent }}
                />
                <p className="text-xs leading-relaxed">
                  {lang === "tr"
                    ? "Memnun kalmanıza çok sevindik! Bu güzel yorumu Google'da 10 saniyede paylaşarak ekibimize destek olur musunuz?"
                    : "We're thrilled you enjoyed it! Would you share your review on Google to support our team?"}
                </p>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleShare}
                  className="flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold shadow-lg transition hover:brightness-105 active:scale-[0.97]"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentInk,
                  }}
                >
                  <Star className="h-4 w-4 fill-current" />
                  {lang === "tr"
                    ? "Google'da 5 Yıldız Paylaş"
                    : "Share 5 Stars on Google"}
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* 1-3 STARS -> Private Manager Shield Form */}
            {rating > 0 && rating <= 3 && (
              <form onSubmit={handlePrivateSubmit} className="mt-5 space-y-3">
                <div
                  className="flex items-start gap-2.5 rounded-2xl border p-3 text-xs"
                  style={{
                    borderColor: theme.border,
                    backgroundColor: theme.surfaceElevated,
                  }}
                >
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0"
                    style={{ color: theme.accent }}
                  />
                  <p className="leading-relaxed" style={{ color: theme.inkMuted }}>
                    {lang === "tr"
                      ? "Yaşadığınız aksaklık için üzgünüz. Mesajınız herkese açık yayınlanmaz; doğrudan işletme müdürüne gizli olarak iletilir."
                      : "We're sorry we fell short. Your message goes privately to our venue manager so we can make it right."}
                  </p>
                </div>

                <textarea
                  required
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={
                    lang === "tr"
                      ? "Neyi daha iyi yapabilirdik? (Servis, sıcaklık, lezzet...)"
                      : "How could we improve?"
                  }
                  className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-xs outline-none"
                  style={{ borderColor: theme.border, color: theme.ink }}
                />

                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder={
                    lang === "tr"
                      ? "İsim veya telefon (opsiyonel — size dönüş yapabilmemiz için)"
                      : "Name or phone (optional)"
                  }
                  className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-xs outline-none"
                  style={{ borderColor: theme.border, color: theme.ink }}
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold transition hover:brightness-105 active:scale-[0.97]"
                  style={{
                    backgroundColor: theme.ink,
                    color: theme.bg,
                  }}
                >
                  <ShieldCheck className="h-4 w-4" />
                  {submitting
                    ? "İletiliyor..."
                    : lang === "tr"
                      ? "İşletme Müdürüne Gizli İlet"
                      : "Send Privately to Manager"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </ModalSheet>
  );
}
