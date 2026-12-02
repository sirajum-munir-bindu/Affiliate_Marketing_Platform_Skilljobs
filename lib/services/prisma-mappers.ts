import { Prisma } from "@prisma/client";
import type {
  MockAffiliateApplication,
  MockAffiliateClick,
  MockAuditLog,
  MockCommission,
  MockCourse,
  MockCourseCategory,
  MockIdentityEvidence,
  MockInstructor,
  MockMarketerProfile,
  MockOrder,
  MockPayment,
  MockPayout,
  MockPayoutCommissionItem,
  MockPlatformSettings,
  MockProduct,
  MockProductCategory,
  MockTestimonial,
} from "../db/mock-data";

export const DEFAULT_COURSE_THUMBNAIL =
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800";
export const DEFAULT_PRODUCT_THUMBNAIL =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80";
export const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80";

export const DEFAULT_HOMEPAGE_SETTINGS: MockPlatformSettings = {
  video: {
    title: "স্কিলজবস অ্যাফিলিয়েশন প্রোগ্রাম",
    subtitle: "অফিসিয়াল ভিডিও গাইড",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0",
    durationText: "ভিডিও ওভারভিউ • ২:৪৯ মিনিট",
    buttonText: "এখনই দেখুন",
    thumbnailUrl: "/images/video-preview.jpg",
    isEnabled: true,
  },
  stats: {
    isManual: false,
    manualAffiliates: 0,
    manualSales: 0,
    manualCommissionPaid: 0,
    manualAvailableCourses: 0,
  },
  dashboardAnalytics: {
    isManual: false,
    totalClicks: 0,
    totalConversions: 0,
    summaryTurnover7d: 0,
    summaryPayout7d: 0,
    summaryOrders7d: 0,
  },
};

export function toNumber(val: Prisma.Decimal | number | string | null | undefined, fallback = 0): number {
  if (val === null || val === undefined) return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function asStringArray(val: Prisma.JsonValue | null | undefined): string[] | undefined {
  if (!Array.isArray(val)) return undefined;
  const items = val.filter((v): v is string => typeof v === "string" && v.trim().length > 0);
  return items.length > 0 ? items : undefined;
}

export function asInstructorsArray(val: Prisma.JsonValue | null | undefined): MockInstructor[] | undefined {
  if (!Array.isArray(val)) return undefined;
  const items = val
    .filter((v): v is Prisma.JsonObject => Boolean(v && typeof v === "object" && !Array.isArray(v)))
    .map((ins) => ({
      name: String(ins.name || "").trim(),
      avatar: String(ins.avatar || "").trim() || DEFAULT_AVATAR,
      designation: String(ins.designation || "").trim() || "কোর্স ইন্সট্রাক্টর",
      instructorType: (ins.instructorType === "CO" ? "CO" : "LEAD") as "LEAD" | "CO",
      instructorTypeBn:
        String(ins.instructorTypeBn || "").trim() ||
        (ins.instructorType === "CO" ? "কো-ইন্সট্রাক্টর" : "লিড ইন্সট্রাক্টর"),
      description: String(ins.description || "").trim(),
    }))
    .filter((ins) => Boolean(ins.name));
  return items.length > 0 ? items : undefined;
}

export function asIdentityEvidence(
  val: Prisma.JsonValue | null | undefined
): MockIdentityEvidence | undefined {
  if (!val || typeof val !== "object" || Array.isArray(val)) return undefined;
  const obj = val as Record<string, unknown>;
  if (!obj.type || !obj.number || !obj.frontImage) return undefined;
  return {
    type: obj.type as MockIdentityEvidence["type"],
    number: String(obj.number),
    info: obj.info ? String(obj.info) : undefined,
    frontImage: String(obj.frontImage),
    backImage: obj.backImage ? String(obj.backImage) : undefined,
  };
}

export function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

type CourseWithRelations = Prisma.CourseGetPayload<{
  include: {
    category: true;
    modules: { include: { lessons: true } };
  };
}>;

export function mapCourse(row: CourseWithRelations): MockCourse {
  const instructors = asInstructorsArray(row.instructors);
  const sortedModules = [...(row.modules || [])].sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    id: row.id,
    title: row.title,
    titleBn: row.titleBn,
    slug: row.slug,
    summaryBn: row.summaryBn,
    descriptionBn: row.descriptionBn,
    thumbnail: row.thumbnail,
    previewVideoUrl: row.previewVideoUrl || undefined,
    price: toNumber(row.price),
    originalPrice: toNumber(row.originalPrice),
    commissionRate: toNumber(row.commissionRate),
    isAffiliateEligible: row.isAffiliateEligible,
    status: row.status,
    categorySlug: row.category?.slug || "web-development",
    categoryNameBn: row.category?.nameBn || "প্রফেশনাল কোর্স",
    duration: row.duration || "২০+ ঘণ্টা",
    totalLessons: row.totalLessons,
    difficulty: row.difficulty || "সকল স্তরের জন্য",
    featured: row.featured,
    learningOutcomes: asStringArray(row.learningOutcomes),
    instructions: asStringArray(row.instructions),
    instructor: instructors?.[0],
    instructors,
    modules: sortedModules.map((mod) => ({
      id: mod.id,
      titleBn: mod.titleBn,
      lessons: [...(mod.lessons || [])]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((les) => ({
          id: les.id,
          titleBn: les.titleBn,
          duration: les.duration || "১০:০০",
          content: les.content || "",
          videoUrl: les.videoUrl || undefined,
          isFreePreview: les.isFreePreview,
        })),
    })),
  };
}

type ProductWithCategory = Prisma.ProductGetPayload<{
  include: { category: true };
}>;

export function mapProduct(row: ProductWithCategory): MockProduct {
  return {
    id: row.id,
    title: row.title,
    titleBn: row.titleBn,
    slug: row.slug,
    sku: row.sku || undefined,
    summaryBn: row.summaryBn,
    descriptionBn: row.descriptionBn,
    thumbnail: row.thumbnail,
    galleryImages: asStringArray(row.galleryImages),
    externalUrl: row.externalUrl || undefined,
    price: toNumber(row.price),
    originalPrice: toNumber(row.originalPrice),
    commissionRate: toNumber(row.commissionRate),
    isAffiliateEligible: row.isAffiliateEligible,
    status: row.status,
    categorySlug: row.category?.slug || "tech-gadgets",
    categoryNameBn: row.category?.nameBn || "টেক ও গ্যাজেট",
    productType: row.productType,
    stockCount: row.stockCount,
    brand: row.brand || undefined,
    highlights: asStringArray(row.highlights),
    featured: row.featured,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapCourseCategory(row: {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  createdAt: Date;
}): MockCourseCategory {
  return {
    id: row.id,
    name: row.name,
    nameBn: row.nameBn,
    slug: row.slug,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapProductCategory(row: {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  createdAt: Date;
}): MockProductCategory {
  return {
    id: row.id,
    name: row.name,
    nameBn: row.nameBn,
    slug: row.slug,
    createdAt: row.createdAt.toISOString(),
  };
}

type MarketerWithUser = Prisma.MarketerProfileGetPayload<{
  include: { user: true };
}>;

export function mapMarketer(
  row: MarketerWithUser
): MockMarketerProfile & { userName: string; userEmail: string; userPhone: string } {
  return {
    id: row.id,
    userId: row.userId,
    referralCode: row.referralCode,
    status: row.status,
    occupation: row.occupation || "",
    experience: row.experience || "",
    channels: row.channels || "",
    whyJoin: row.whyJoin || "",
    identityEvidence: asIdentityEvidence(row.identityEvidence),
    totalClicks: row.totalClicks,
    totalConversions: row.totalConversions,
    lifetimeEarnings: toNumber(row.lifetimeEarnings),
    currentBalance: toNumber(row.currentBalance),
    pendingBalance: toNumber(row.pendingBalance),
    paidEarnings: toNumber(row.paidEarnings),
    payoutMethod: row.payoutMethod,
    payoutAccountNo: row.payoutAccountNo || "",
    approvedAt: row.approvedAt?.toISOString(),
    rejectionReason: row.rejectionReason || undefined,
    createdAt: row.createdAt.toISOString(),
    userName: row.user?.name || "Unknown",
    userEmail: row.user?.email || "",
    userPhone: row.user?.phone || "",
  };
}

export function mapApplication(row: {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  email: string;
  occupation: string;
  channels: string;
  marketingExperience: string;
  whyJoin: string;
  identityEvidence: Prisma.JsonValue | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  rejectionReason: string | null;
  createdAt: Date;
}): MockAffiliateApplication {
  return {
    id: row.id,
    userId: row.userId,
    fullName: row.fullName,
    phone: row.phone,
    email: row.email,
    occupation: row.occupation,
    channels: row.channels,
    marketingExperience: row.marketingExperience,
    whyJoin: row.whyJoin,
    identityEvidence: asIdentityEvidence(row.identityEvidence),
    status: row.status === "APPROVED" ? "APPROVED" : row.status === "REJECTED" ? "REJECTED" : "PENDING",
    rejectionReason: row.rejectionReason || undefined,
    createdAt: row.createdAt.toISOString(),
  };
}

export type OrderWithRelations = Prisma.OrderGetPayload<{
  include: {
    customer: true;
    marketer: { include: { user: true } };
    items: { include: { course: true; product: true } };
  };
}>;

export function mapOrder(row: OrderWithRelations): MockOrder {
  const firstItem = row.items[0];
  const isProduct = firstItem?.itemType === "PRODUCT" || Boolean(firstItem?.productId && !firstItem?.courseId);
  const itemTitleBn =
    firstItem?.product?.titleBn ||
    firstItem?.course?.titleBn ||
    "কোর্স / প্রোডাক্ট";

  const isAffiliate = Boolean(row.marketerId);
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    customerId: row.customerId,
    customerName: row.customer?.name || "Customer",
    customerEmail: row.customer?.email || "",
    customerPhone: row.customer?.phone || "",
    marketerId: row.marketerId || undefined,
    marketerCode: row.marketer?.referralCode || undefined,
    marketerName: row.marketer?.user?.name || undefined,
    leadType: isAffiliate ? "AFFILIATE" : "RAW_LEAD",
    itemType: isProduct ? "PRODUCT" : "COURSE",
    productId: firstItem?.productId || undefined,
    courseId: firstItem?.courseId || firstItem?.productId || "",
    courseTitleBn: itemTitleBn,
    price: toNumber(row.totalAmount),
    commissionRate: firstItem ? toNumber(firstItem.commissionRate) : 0,
    commissionAmount: firstItem ? toNumber(firstItem.commissionAmount) : 0,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

export type PaymentWithRelations = Prisma.PaymentGetPayload<{
  include: {
    order: {
      include: {
        customer: true;
        marketer: { include: { user: true } };
        items: { include: { course: true; product: true } };
      };
    };
  };
}>;

export function mapPayment(row: PaymentWithRelations): MockPayment {
  const order = row.order;
  const firstItem = order?.items?.[0];
  const isAffiliate = Boolean(order?.marketerId);
  const status: MockPayment["status"] =
    row.status === "APPROVED"
      ? "APPROVED"
      : row.status === "REJECTED"
      ? "REJECTED"
      : row.status === "CANCELLED" || row.status === "REFUNDED"
      ? "CANCELLED"
      : "SUBMITTED";

  return {
    id: row.id,
    orderId: row.orderId,
    orderNumber: order?.orderNumber || "",
    customerName: order?.customer?.name || "Customer",
    courseTitleBn: firstItem?.product?.titleBn || firstItem?.course?.titleBn || "কোর্স / প্রোডাক্ট",
    marketerId: order?.marketerId || undefined,
    marketerCode: order?.marketer?.referralCode || undefined,
    marketerName: order?.marketer?.user?.name || undefined,
    leadType: isAffiliate ? "AFFILIATE" : "RAW_LEAD",
    commissionAmount: firstItem ? toNumber(firstItem.commissionAmount) : 0,
    commissionRate: firstItem ? toNumber(firstItem.commissionRate) : 0,
    amount: toNumber(row.amount),
    paymentMethod: row.paymentMethod,
    senderNumber: row.senderNumber,
    transactionId: row.transactionId,
    status,
    customerNote: row.customerNote || undefined,
    rejectionReason: row.rejectionReason || undefined,
    reviewedById: row.reviewedById || undefined,
    reviewedAt: row.reviewedAt?.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

export type CommissionWithRelations = Prisma.CommissionGetPayload<{
  include: {
    order: { include: { marketer: { include: { user: true } } } };
    marketer: { include: { user: true } };
    course: true;
    product: true;
  };
}>;

export function mapCommission(
  row: CommissionWithRelations
): MockCommission & { marketerName: string; marketerCode?: string } {
  return {
    id: row.id,
    orderId: row.orderId,
    orderNumber: row.order?.orderNumber || "",
    marketerId: row.marketerId,
    courseId: row.courseId || row.productId || "",
    courseTitleBn: row.product?.titleBn || row.course?.titleBn || "কোর্স / প্রোডাক্ট",
    amount: toNumber(row.amount),
    rate: toNumber(row.rate),
    status: row.status,
    approvedAt: (row.approvedAt || row.createdAt).toISOString(),
    createdAt: row.createdAt.toISOString(),
    marketerName: row.marketer?.user?.name || row.marketerId,
    marketerCode: row.marketer?.referralCode,
  };
}

export type PayoutWithRelations = Prisma.PayoutGetPayload<{
  include: {
    marketer: { include: { user: true } };
    payoutItems: {
      include: {
        commission: {
          include: {
            order: { include: { payments: true } };
            course: true;
            product: true;
          };
        };
      };
    };
  };
}>;

export function mapPayout(row: PayoutWithRelations): MockPayout {
  const commissionItems: MockPayoutCommissionItem[] = (row.payoutItems || []).map((pi) => {
    const c = pi.commission;
    const approvedOrLatestPayment =
      c.order?.payments?.find((p) => p.status === "APPROVED") || c.order?.payments?.[0];
    return {
      commissionId: c.id,
      orderNumber: c.order?.orderNumber || "",
      courseTitleBn: c.product?.titleBn || c.course?.titleBn || "কোর্স / প্রোডাক্ট",
      amount: toNumber(c.amount),
      rate: toNumber(c.rate),
      studentTransactionId: approvedOrLatestPayment?.transactionId,
      paymentMethod: approvedOrLatestPayment?.paymentMethod,
      orderDate: c.createdAt.toISOString(),
    };
  });

  return {
    id: row.id,
    payoutNumber: row.payoutNumber,
    marketerId: row.marketerId,
    marketerName: row.marketer?.user?.name || "Marketer",
    amount: toNumber(row.amount),
    method: row.method,
    destinationNumber: row.destinationNumber,
    status: row.status,
    transactionReference: row.transactionReference || undefined,
    adminNotes: row.adminNotes || undefined,
    requestedAt: row.requestedAt.toISOString(),
    processedAt: row.processedAt?.toISOString(),
    commissionItems: commissionItems.length > 0 ? commissionItems : undefined,
  };
}

export function mapTestimonial(row: {
  id: string;
  name: string;
  avatarUrl: string | null;
  roleBn: string;
  quoteBn: string;
  earningsText: string | null;
  rating: number;
  isPublished: boolean;
  sortOrder: number;
}): MockTestimonial {
  return {
    id: row.id,
    name: row.name,
    avatar: row.avatarUrl || DEFAULT_AVATAR,
    roleBn: row.roleBn,
    quoteBn: row.quoteBn,
    earningsText: row.earningsText || undefined,
    rating: row.rating,
    isPublished: row.isPublished,
    sortOrder: row.sortOrder,
  };
}

export function mapClick(row: {
  id: string;
  marketerId: string;
  itemType: "COURSE" | "PRODUCT";
  courseId: string | null;
  productId: string | null;
  landingPage: string | null;
  ipHash: string | null;
  userAgent: string | null;
  deviceType: string | null;
  referer: string | null;
  createdAt: Date;
  course?: { titleBn: string } | null;
  product?: { titleBn: string } | null;
}): MockAffiliateClick {
  return {
    id: row.id,
    marketerId: row.marketerId,
    itemType: row.itemType,
    courseId: row.courseId || undefined,
    courseTitleBn: row.course?.titleBn || undefined,
    productId: row.productId || undefined,
    productTitleBn: row.product?.titleBn || undefined,
    landingPage: row.landingPage || "/courses",
    ipHash: row.ipHash || undefined,
    userAgent: row.userAgent || undefined,
    deviceType: row.deviceType || undefined,
    referer: row.referer || undefined,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapAuditLog(row: {
  id: string;
  actorEmail: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  details: string | null;
  createdAt: Date;
}): MockAuditLog {
  return {
    id: row.id,
    actorEmail: row.actorEmail || "system",
    action: row.action,
    entity: row.entity,
    entityId: row.entityId || undefined,
    details: row.details || "",
    createdAt: row.createdAt.toISOString(),
  };
}
