import { notFound, redirect } from "next/navigation";

export default async function ShortVenueRedirectPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug: rawSlug } = await params;
  const slug = decodeURIComponent(rawSlug || "").trim().toLowerCase();
  // Ignore asset / metadata filenames like favicon.ico or robots.txt
  if (!slug || slug.includes(".")) {
    notFound();
  }

  const query = await searchParams;
  const qs = new URLSearchParams();

  for (const [k, v] of Object.entries(query)) {
    if (typeof v === "string") qs.set(k, v);
  }

  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  redirect(`/m/${encodeURIComponent(slug)}${suffix}`);
}
