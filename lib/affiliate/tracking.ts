import { cookies } from "next/headers";
import crypto from "crypto";
import { prisma } from "../db/prisma";
import { mapClick } from "../services/prisma-mappers";

export const REF_COOKIE_NAME = "skilljobs_ref_attribution";
export const ATTRIBUTION_DAYS = 30;

export function generateReferralCode(name: string): string {
  const cleanName = name.replace(/[^a-zA-Z]/g, "").slice(0, 4).toUpperCase() || "AFF";
  const randomSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${cleanName}${randomSuffix}`;
}

export function hashIp(ip: string): string {
  return crypto.createHash("sha256").update(ip + "skilljobs_salt_2026").digest("hex").slice(0, 16);
}

export function isPrefetchRequest(headerGetter: { get(name: string): string | null }): boolean {
  const nextPrefetch = headerGetter.get("next-router-prefetch");
  const middlewarePrefetch = headerGetter.get("x-middleware-prefetch");
  const purpose = (headerGetter.get("purpose") || headerGetter.get("sec-purpose") || "").toLowerCase();
  return Boolean(nextPrefetch || middlewarePrefetch || purpose.includes("prefetch"));
}

export function extractRequestContext(headerGetter: { get(name: string): string | null }) {
  const forwarded = headerGetter.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || headerGetter.get("x-real-ip")?.trim() || undefined;
  const userAgent = headerGetter.get("user-agent") || undefined;
  const referer = headerGetter.get("referer") || undefined;
  return { ip, userAgent, referer };
}

export function parseDeviceType(userAgent?: string): string {
  if (!userAgent) return "ওয়েব ব্রাউজার";
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet/.test(ua)) return "ট্যাবলেট";
  if (/mobile|iphone|ipod|android/.test(ua)) return "মোবাইল";
  if (/windows|macintosh|linux/.test(ua)) return "ডেস্কটপ";
  return "ওয়েব ব্রাউজার";
}

export function parseRefererSource(referer?: string): string {
  if (!referer) return "ডিরেক্ট ভিজিট";
  try {
    const host = new URL(referer).hostname.toLowerCase().replace(/^www\./, "");
    if (host.includes("facebook.com") || host === "fb.com" || host === "l.facebook.com") return "Facebook";
    if (host.includes("youtube.com") || host === "youtu.be") return "YouTube";
    if (host.includes("instagram.com")) return "Instagram";
    if (host.includes("whatsapp.com") || host === "wa.me") return "WhatsApp";
    if (host === "t.me" || host.includes("telegram.")) return "Telegram";
    if (host.includes("linkedin.com")) return "LinkedIn";
    if (host.includes("google.")) return "Google Search";
    if (host === "localhost" || host === "127.0.0.1") return "প্ল্যাটফর্ম ইন্টারনাল";
    return host || "ডিরেক্ট ভিজিট";
  } catch {
    return "ডিরেক্ট ভিজিট";
  }
}

export interface TrackClickParams {
  referralCode: string;
  courseId?: string;
  courseSlug?: string;
  productId?: string;
  productSlug?: string;
  ip?: string;
  userAgent?: string;
  referer?: string;
  landingPage?: string;
  dedupeWindowMs?: number;
}

export async function processAffiliateClick(params: TrackClickParams) {
  const cleanCode = params.referralCode?.trim().toUpperCase();
  if (!cleanCode) {
    return { success: false, reason: "INVALID_REFERRAL_CODE" as const };
  }

  const marketer = await prisma.marketerProfile.findFirst({
    where: { referralCode: { equals: cleanCode, mode: "insensitive" } },
    include: { user: true },
  });
  if (!marketer || marketer.status !== "APPROVED") {
    return { success: false, reason: "INVALID_OR_INACTIVE_AFFILIATE" as const };
  }

  if (marketer.user && marketer.user.status !== "ACTIVE") {
    return { success: false, reason: "INACTIVE_USER" as const };
  }

  const course = params.courseId
    ? await prisma.course.findUnique({ where: { id: params.courseId } })
    : params.courseSlug
    ? await prisma.course.findUnique({ where: { slug: params.courseSlug } })
    : null;

  const product = params.productId
    ? await prisma.product.findUnique({ where: { id: params.productId } })
    : params.productSlug
    ? await prisma.product.findUnique({ where: { slug: params.productSlug } })
    : null;

  const landingPage =
    params.landingPage ||
    (product ? `/products/${product.slug}` : course ? `/courses/${course.slug}` : "/courses");
  const ipHash = params.ip ? hashIp(params.ip) : undefined;
  const dedupeWindowMs = params.dedupeWindowMs ?? 2000;

  if (ipHash && dedupeWindowMs > 0) {
    const cutoff = new Date(Date.now() - dedupeWindowMs);
    const recentClick = await prisma.affiliateClick.findFirst({
      where: {
        marketerId: marketer.id,
        ipHash,
        landingPage,
        createdAt: { gte: cutoff },
      },
      include: { course: true, product: true },
      orderBy: { createdAt: "desc" },
    });
    if (recentClick) {
      return {
        success: true,
        deduplicated: true,
        marketerId: marketer.id,
        referralCode: marketer.referralCode,
        click: mapClick(recentClick),
      };
    }
  }

  const createdClick = await prisma.$transaction(async (tx) => {
    const click = await tx.affiliateClick.create({
      data: {
        marketerId: marketer.id,
        itemType: product ? "PRODUCT" : "COURSE",
        courseId: course?.id || null,
        productId: product?.id || null,
        landingPage,
        ipHash: ipHash || null,
        userAgent: params.userAgent ? params.userAgent.slice(0, 255) : null,
        deviceType: parseDeviceType(params.userAgent),
        referer: parseRefererSource(params.referer),
      },
      include: { course: true, product: true },
    });

    await tx.marketerProfile.update({
      where: { id: marketer.id },
      data: { totalClicks: { increment: 1 } },
    });

    return click;
  });

  return {
    success: true,
    deduplicated: false,
    marketerId: marketer.id,
    referralCode: marketer.referralCode,
    click: mapClick(createdClick),
  };
}

export async function setAttributionCookie(referralCode: string) {
  try {
    const cookieStore = cookies();
    const maxAge = ATTRIBUTION_DAYS * 24 * 60 * 60; // 30 days in seconds

    cookieStore.set(REF_COOKIE_NAME, referralCode, {
      maxAge,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
  } catch {
    // Graceful fallback when cookies() is called in a read-only context (e.g. Server Component page render)
  }
}

export async function getAttributedReferralCode(): Promise<string | null> {
  const cookieStore = cookies();
  const refCode = cookieStore.get(REF_COOKIE_NAME)?.value;
  return refCode || null;
}
