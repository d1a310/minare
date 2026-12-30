"use client";

import React, { Suspense, use } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { GuestMenuExperience } from "@/components/GuestMenuExperience";
import { VENUE_THEMES } from "@/lib/themes";
import type { VenueThemeId } from "@/lib/types";

function VenueMenuInner({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const masa = searchParams.get("masa") || undefined;
  const rawTema = searchParams.get("tema") as VenueThemeId | null;
  const themeOverride =
    rawTema && rawTema in VENUE_THEMES ? rawTema : undefined;

  return (
    <div className="min-h-dvh bg-[#141210] sm:flex sm:flex-col sm:items-center sm:py-6">
      {/* Subtle Desktop Helper Bar */}
      <div className="mb-3 hidden w-full max-w-[460px] items-center justify-between px-1 text-xs text-[#A59B8C] sm:flex">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 transition hover:text-[#F4EFE6]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          MİNARE
        </Link>
        <Link
          href={`/yonetim/${encodeURIComponent(slug)}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-[11px] font-medium text-[#F4EFE6] transition hover:border-[#C89B54]"
        >
          <Lock className="h-3 w-3 text-[#C89B54]" />
          İşletme Girişi
        </Link>
      </div>

      {/* Mobile-first luxury frame (overflow-x-clip keeps sticky headers working on tablet/desktop!) */}
      <div className="mx-auto min-h-dvh w-full max-w-[460px] overflow-x-clip shadow-2xl sm:min-h-[820px] sm:rounded-[34px] sm:border sm:border-white/15">
        <GuestMenuExperience
          slug={slug}
          tableParam={masa}
          themeOverride={themeOverride}
        />
      </div>
    </div>
  );
}

export default function VenueMenuPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: rawSlug } = use(params);
  const slug = decodeURIComponent(rawSlug).trim().toLowerCase();
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#0D0C0B] text-xs uppercase tracking-[0.22em] text-[#A59B8C]">
          MİNARE · Menü Yükleniyor
        </div>
      }
    >
      <VenueMenuInner slug={slug} />
    </Suspense>
  );
}
