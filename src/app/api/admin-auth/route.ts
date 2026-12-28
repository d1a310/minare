import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const COOKIE_NAME = "minare_admin_session";
const DEFAULT_ADMIN_PIN = "5829";

function getAdminPin(): string {
  const envPin = (process.env.MINARE_ADMIN_PIN || "").trim();
  return envPin.length >= 4 ? envPin : DEFAULT_ADMIN_PIN;
}

function getSigningSecret(): string {
  return (
    process.env.MINARE_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    `minare-master-${getAdminPin()}-key`
  );
}

function expectedToken(): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`admin:${getAdminPin()}`)
    .digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function GET() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value || "";
  const pin = getAdminPin();
  const authenticated = Boolean(token) && safeEqual(token, expectedToken());

  return NextResponse.json({
    authenticated,
    pinLength: pin.length,
  });
}

export async function POST(request: Request) {
  let body: { pin?: unknown } = {};
  try {
    body = (await request.json()) as { pin?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "Geçersiz istek" }, { status: 400 });
  }

  const submitted = typeof body.pin === "string" ? body.pin.trim() : "";
  const expected = getAdminPin();

  if (!submitted || !safeEqual(submitted, expected)) {
    return NextResponse.json(
      { ok: false, error: "Yönetici PIN kodu hatalı." },
      { status: 401 }
    );
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, expectedToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
