import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "../db/prisma";
import {
  DEFAULT_COURSE_CATEGORIES,
  DEFAULT_PRODUCT_CATEGORIES,
  MockCourse,
  MockCourseCategory,
  MockIdentityEvidence,
  MockInstructor,
  MockMarketerProfile,
  MockOrder,
  MockPayment,
  MockPlatformSettings,
  MockProduct,
  MockProductCategory,
  MockTestimonial,
} from "../db/mock-data";
import { generateReferralCode } from "../affiliate/tracking";
import {
  DEFAULT_AVATAR,
  DEFAULT_COURSE_THUMBNAIL,
  DEFAULT_HOMEPAGE_SETTINGS,
  DEFAULT_PRODUCT_THUMBNAIL,
  mapApplication,
  mapAuditLog,
  mapClick,
  mapCommission,
  mapCourse,
  mapCourseCategory,
  mapMarketer,
  mapOrder,
  mapPayment,
  mapPayout,
  mapProduct,
  mapProductCategory,
  mapTestimonial,
  sanitizeSlug,
  toNumber,
} from "./prisma-mappers";

export interface AdminChartPoint {
  label: string;
  revenue: number;
  commission: number;
  orders: number;
}

export interface AdminTimeframeData {
  summaryTurnover: number;
  summaryPayout: number;
  summaryOrders: number;
  growthText?: string;
  payoutNote?: string;
  conversionRateText?: string;
  points: AdminChartPoint[];
}

export interface TopCourseItem {
  id: string;
  name: string;
  category: string;
  sales: number;
  revenue: number;
  percentage: number;
  color: string;
}

export interface AdminAnalyticsData {
  chartDatasets: {
    "7d": AdminTimeframeData;
    "30d": AdminTimeframeData;
    year: AdminTimeframeData;
  };
  topCourses: TopCourseItem[];
  bestPerformer: {
    title: string;
    sales: number;
    affiliateShare: number;
  };
  totalClicks: number;
  totalConversions: number;
  conversionRate: string;
}

const DEFAULT_FAQS = [
  {
    questionBn: "স্কিলজবস অ্যাফিলিয়েট প্রোগ্রাম কী এবং কীভাবে কাজ করে?",
    answerBn:
      "এটি একটি নির্ভরযোগ্য পারফরম্যান্স-ভিত্তিক ইনকাম মডেল। আপনি আমাদের প্ল্যাটফর্মে একজন অনুমোদিত অ্যাফিলিয়েট মার্কেটার হিসেবে যুক্ত হয়ে প্রতিটি কোর্সের ইউনিক রেফারেল লিংক পাবেন। আপনার লিংক দিয়ে কোনো শিক্ষার্থী কোর্স কিনলে এবং তা bKash ভেরিফিকেশনে নিশ্চিত হলে আপনি স্বয়ংক্রিয়ভাবে ২০% থেকে ৩৫% কমিশন পাবেন।",
    sortOrder: 1,
  },
  {
    questionBn: "রেজিস্ট্রেশনের পর অ্যাফিলিয়েট অনুমোদন হতে কত সময় লাগে?",
    answerBn:
      "সাধারণত ২৪ ঘণ্টার মধ্যে আমাদের টিম আপনার প্রোফাইল ও প্রচারের মাধ্যমগুলো যাচাই করে একাউন্ট অনুমোদন করে। অনুমোদিত হওয়ার সাথে সাথে আপনার ড্যাশবোর্ডে লিংক জেনারেটর এবং লাইভ অ্যানালিটিক্স অ্যাক্টিভ হয়ে যাবে।",
    sortOrder: 2,
  },
  {
    questionBn: "কমিশন উত্তোলনের (Payout) নিয়ম কী?",
    answerBn:
      "আপনার অ্যাফিলিয়েট ব্যালেন্সে ন্যূনতম ৫০০ টাকা জমা হলেই আপনি bKash বা ব্যাংক ট্রান্সফারের মাধ্যমে পেমেন্ট রিকোয়েস্ট পাঠাতে পারবেন। আমাদের এডমিন টিম দ্রুত bKash এর মাধ্যমে পেমেন্ট সম্পন্ন করে।",
    sortOrder: 3,
  },
  {
    questionBn: "রেফারেল কুকি কতদিন স্থায়ী থাকে?",
    answerBn:
      "আমাদের ট্র্যাকিং সিস্টেমে ৩০ দিনের (30-day attribution window) কুকি মেয়াদ রয়েছে। কোনো শিক্ষার্থী আপনার লিংকে ক্লিক করে ৩০ দিনের মধ্যে কোর্স কিনলেই আপনি কমিশন পাবেন (লাস্ট-ক্লিক অ্যাট্রিবিউশন অনুসারে)।",
    sortOrder: 4,
  },
  {
    questionBn: "আমি কি নিজের লিংকে নিজে কিনে কমিশন পেতে পারি?",
    answerBn:
      "না, আত্ম-রেফারেল (Self-referral) সম্পূর্ণ নিষিদ্ধ। আমাদের সিকিউরিটি ইঞ্জিন আইপি এবং ইউজার আইডি ট্র্যাক করে স্ব-রেফারেল বাতিল করে দেয়।",
    sortOrder: 5,
  },
];

const COURSE_INCLUDE = {
  category: true,
  modules: {
    orderBy: { sortOrder: "asc" as const },
    include: {
      lessons: {
        orderBy: { sortOrder: "asc" as const },
      },
    },
  },
};

const ORDER_INCLUDE = {
  customer: true,
  marketer: { include: { user: true } },
  items: { include: { course: true, product: true } },
};

const PAYMENT_INCLUDE = {
  order: {
    include: ORDER_INCLUDE,
  },
};

const PAYOUT_INCLUDE = {
  marketer: { include: { user: true } },
  payoutItems: {
    include: {
      commission: {
        include: {
          order: { include: { payments: true } },
          course: true,
          product: true,
        },
      },
    },
  },
};

const HOMEPAGE_SETTINGS_KEY = "HOMEPAGE_SETTINGS";

export class DataService {
  private static async writeAuditLog(
    actorEmail: string | undefined,
    action: string,
    entity: string,
    entityId: string | undefined,
    details: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma
  ) {
    if (!actorEmail) return;
    await tx.auditLog.create({
      data: {
        actorEmail,
        action,
        entity,
        entityId,
        details,
      },
    });
  }

  private static normalizeInstructors(data: {
    instructors?: MockInstructor[];
    instructor?: MockInstructor;
  }): MockInstructor[] | undefined {
    if (data.instructors !== undefined) {
      return Array.isArray(data.instructors)
        ? data.instructors
            .map((ins) => ({
              name: ins.name?.trim() || "",
              avatar: ins.avatar?.trim() || DEFAULT_AVATAR,
              designation: ins.designation?.trim() || "কোর্স ইন্সট্রাক্টর",
              instructorType: (ins.instructorType === "CO" ? "CO" : "LEAD") as "LEAD" | "CO",
              instructorTypeBn:
                ins.instructorTypeBn?.trim() ||
                (ins.instructorType === "CO" ? "কো-ইন্সট্রাক্টর" : "লিড ইন্সট্রাক্টর"),
              description: ins.description?.trim() || "",
            }))
            .filter((ins) => Boolean(ins.name))
        : [];
    }

    if (data.instructor !== undefined) {
      return data.instructor?.name?.trim()
        ? [
            {
              name: data.instructor.name.trim(),
              avatar: data.instructor.avatar?.trim() || DEFAULT_AVATAR,
              designation: data.instructor.designation?.trim() || "কোর্স ইন্সট্রাক্টর",
              instructorType: (data.instructor.instructorType === "CO" ? "CO" : "LEAD") as
                | "LEAD"
                | "CO",
              instructorTypeBn:
                data.instructor.instructorTypeBn?.trim() ||
                (data.instructor.instructorType === "CO" ? "কো-ইন্সট্রাক্টর" : "লিড ইন্সট্রাক্টর"),
              description: data.instructor.description?.trim() || "",
            },
          ]
        : [];
    }

    return undefined;
  }

  private static async resolveUniqueReferralCode(
    preferredNameOrCode: string,
    isExplicitCode: boolean,
    tx: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<string> {
    let code = isExplicitCode
      ? preferredNameOrCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "")
      : generateReferralCode(preferredNameOrCode);

    if (!code) {
      code = generateReferralCode(preferredNameOrCode);
    }

    const existing = await tx.marketerProfile.findUnique({ where: { referralCode: code } });
    if (existing) {
      if (isExplicitCode) {
        throw new Error("এই রেফারেল কোডটি ইতিমধ্যে ব্যবহৃত হচ্ছে।");
      }
      code = `${code}${Date.now().toString().slice(-3)}`;
    }
    return code;
  }

  // --- AUTH & USERS ---
  static async findUserById(id: string) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return null;
    return {
      ...user,
      avatarUrl: user.avatarUrl || undefined,
      createdAt: user.createdAt.toISOString(),
    };
  }

  static async findUserByEmailOrPhone(identifier: string) {
    const trimmed = identifier.trim();
    const lowered = trimmed.toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: { equals: lowered, mode: "insensitive" } }, { phone: trimmed }],
      },
    });
    if (!user) return null;
    return {
      ...user,
      avatarUrl: user.avatarUrl || undefined,
      createdAt: user.createdAt.toISOString(),
    };
  }

  static async registerUser(data: { name: string; email: string; phone: string; password: string }) {
    const email = data.email.trim().toLowerCase();
    const phone = data.phone.trim();

    const existingEmail = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });
    if (existingEmail) {
      throw new Error("এই ইমেইল দিয়ে ইতিমধ্যে একটি একাউন্ট খোলা আছে।");
    }

    const existingPhone = await prisma.user.findUnique({ where: { phone } });
    if (existingPhone) {
      throw new Error("এই মোবাইল নম্বর দিয়ে ইতিমধ্যে একটি একাউন্ট খোলা আছে।");
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(data.password, salt);

    const newUser = await prisma.user.create({
      data: {
        name: data.name.trim(),
        email,
        phone,
        passwordHash,
        role: "STUDENT",
        status: "ACTIVE",
      },
    });

    return {
      ...newUser,
      avatarUrl: newUser.avatarUrl || undefined,
      createdAt: newUser.createdAt.toISOString(),
    };
  }

  private static hashResetToken(rawToken: string): string {
    return crypto.createHash("sha256").update(rawToken.trim()).digest("hex");
  }

  static async createPasswordResetToken(identifier: string) {
    const user = await this.findUserByEmailOrPhone(identifier);
    if (!user) return null;

    if (user.status === "SUSPENDED") {
      throw new Error("আপনার একাউন্টটি সাময়িকভাবে স্থগিত করা হয়েছে। এডমিনের সাথে যোগাযোগ করুন।");
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = this.hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      });

      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          email: user.email,
          tokenHash,
          expiresAt,
        },
      });

      await this.writeAuditLog(
        user.email,
        "PASSWORD_RESET_REQUESTED",
        "User",
        user.id,
        `${user.email} এর জন্য পাসওয়ার্ড রিসেট লিংক তৈরি করা হয়েছে।`,
        tx
      );
    });

    return {
      user,
      rawToken,
      expiresAt: expiresAt.toISOString(),
    };
  }

  static async verifyPasswordResetToken(rawToken: string) {
    if (!rawToken || rawToken.trim().length < 20) {
      return {
        valid: false as const,
        reason: "পাসওয়ার্ড রিসেট লিংকটি সঠিক নয়। অনুগ্রহ করে নতুন করে আবেদন করুন।",
      };
    }

    const tokenHash = this.hashResetToken(rawToken);
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!record) {
      return {
        valid: false as const,
        reason: "পাসওয়ার্ড রিসেট লিংকটি অবৈধ বা বাতিল করা হয়েছে।",
      };
    }
    if (record.usedAt) {
      return {
        valid: false as const,
        reason: "এই পাসওয়ার্ড রিসেট লিংকটি ইতিমধ্যে ব্যবহার করা হয়েছে।",
      };
    }
    if (record.expiresAt.getTime() < Date.now()) {
      return {
        valid: false as const,
        reason: "পাসওয়ার্ড রিসেট লিংকটির মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে নতুন লিংক নিন।",
      };
    }
    if (!record.user || record.user.status === "SUSPENDED") {
      return {
        valid: false as const,
        reason: "আপনার একাউন্টটি সক্রিয় নয়। এডমিনের সাথে যোগাযোগ করুন।",
      };
    }

    return {
      valid: true as const,
      tokenRecord: {
        id: record.id,
        userId: record.userId,
        email: record.email,
        tokenHash: record.tokenHash,
        expiresAt: record.expiresAt.toISOString(),
        createdAt: record.createdAt.toISOString(),
      },
      user: {
        ...record.user,
        avatarUrl: record.user.avatarUrl || undefined,
        createdAt: record.user.createdAt.toISOString(),
      },
    };
  }

  static async resetPasswordWithToken(rawToken: string, newPassword: string) {
    const verified = await this.verifyPasswordResetToken(rawToken);
    if (!verified.valid) {
      throw new Error(verified.reason);
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: verified.user.id },
        data: { passwordHash },
      });

      await tx.passwordResetToken.updateMany({
        where: { userId: verified.user.id, usedAt: null },
        data: { usedAt: now },
      });

      await this.writeAuditLog(
        verified.user.email,
        "PASSWORD_RESET_COMPLETED",
        "User",
        verified.user.id,
        `${verified.user.email} সফলভাবে নতুন পাসওয়ার্ড সেট করেছেন।`,
        tx
      );
    });

    return { user: verified.user };
  }

  // --- COURSE CATEGORIES ---
  static async getCategories(): Promise<MockCourseCategory[]> {
    let rows = await prisma.courseCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    if (rows.length === 0) {
      await prisma.courseCategory.createMany({
        data: DEFAULT_COURSE_CATEGORIES.map((c, idx) => ({
          name: c.name,
          nameBn: c.nameBn,
          slug: c.slug,
          sortOrder: idx + 1,
        })),
        skipDuplicates: true,
      });
      rows = await prisma.courseCategory.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });
    }

    return rows.map(mapCourseCategory);
  }

  static async createCategory(
    data: { name?: string; nameBn: string; slug?: string },
    adminEmail?: string
  ): Promise<MockCourseCategory> {
    const nameBn = data.nameBn?.trim() || data.name?.trim();
    if (!nameBn) {
      throw new Error("ক্যাটাগরির নাম প্রদান করুন।");
    }

    const name = data.name?.trim() || nameBn;
    let slug = sanitizeSlug(data.slug || data.name || "");
    if (!slug) {
      slug = `category-${Date.now().toString(36)}`;
    }

    const duplicateName = await prisma.courseCategory.findFirst({
      where: { nameBn: { equals: nameBn, mode: "insensitive" } },
    });
    if (duplicateName) {
      throw new Error("এই নামে একটি ক্যাটাগরি ইতিমধ্যে রয়েছে।");
    }

    const duplicateSlug = await prisma.courseCategory.findUnique({ where: { slug } });
    if (duplicateSlug) {
      if (data.slug?.trim()) {
        throw new Error("এই স্লাগ (Slug) দিয়ে একটি ক্যাটাগরি ইতিমধ্যে রয়েছে।");
      }
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const created = await prisma.courseCategory.create({
      data: { name, nameBn, slug },
    });

    await this.writeAuditLog(
      adminEmail,
      "CATEGORY_CREATED",
      "CourseCategory",
      created.id,
      `Created course category: ${created.nameBn} (${created.slug})`
    );

    return mapCourseCategory(created);
  }

  static async updateCategory(
    id: string,
    data: { name?: string; nameBn?: string; slug?: string },
    adminEmail?: string
  ): Promise<MockCourseCategory> {
    const current = await prisma.courseCategory.findUnique({ where: { id } });
    if (!current) {
      throw new Error("ক্যাটাগরি খুঁজে পাওয়া যায়নি।");
    }

    const nextNameBn = data.nameBn !== undefined ? data.nameBn.trim() : current.nameBn;
    if (!nextNameBn) {
      throw new Error("ক্যাটাগরির নাম খালি রাখা যাবে না।");
    }

    const nextName = data.name !== undefined ? data.name.trim() || nextNameBn : current.name;
    let nextSlug = current.slug;
    if (data.slug !== undefined && data.slug.trim()) {
      const sanitized = sanitizeSlug(data.slug);
      if (!sanitized) {
        throw new Error("সঠিক ইংরেজি স্লাগ (Slug) প্রদান করুন।");
      }
      const slugConflict = await prisma.courseCategory.findFirst({
        where: { id: { not: id }, slug: sanitized },
      });
      if (slugConflict) {
        throw new Error("এই স্লাগটি অন্য একটি ক্যাটাগরিতে ব্যবহৃত হচ্ছে।");
      }
      nextSlug = sanitized;
    }

    const nameConflict = await prisma.courseCategory.findFirst({
      where: { id: { not: id }, nameBn: { equals: nextNameBn, mode: "insensitive" } },
    });
    if (nameConflict) {
      throw new Error("এই নামে আরেকটি ক্যাটাগরি ইতিমধ্যে রয়েছে।");
    }

    const updated = await prisma.courseCategory.update({
      where: { id },
      data: { name: nextName, nameBn: nextNameBn, slug: nextSlug },
    });

    await this.writeAuditLog(
      adminEmail,
      "CATEGORY_UPDATED",
      "CourseCategory",
      id,
      `Updated course category: ${updated.nameBn} (${updated.slug})`
    );

    return mapCourseCategory(updated);
  }

  static async deleteCategory(id: string, adminEmail?: string): Promise<MockCourseCategory> {
    const target = await prisma.courseCategory.findUnique({ where: { id } });
    if (!target) {
      throw new Error("ক্যাটাগরি খুঁজে পাওয়া যায়নি।");
    }

    const courseCount = await prisma.course.count({ where: { categoryId: id } });
    if (courseCount > 0) {
      throw new Error("এই ক্যাটাগরির অধীনে কোর্স রয়েছে, তাই এটি ডিলিট করা যাবে না।");
    }

    await prisma.courseCategory.delete({ where: { id } });

    await this.writeAuditLog(
      adminEmail,
      "CATEGORY_DELETED",
      "CourseCategory",
      id,
      `Deleted course category: ${target.nameBn} (${target.slug})`
    );

    return mapCourseCategory(target);
  }

  // --- COURSES ---
  static async getCourses(onlyPublished = true): Promise<MockCourse[]> {
    const rows = await prisma.course.findMany({
      where: onlyPublished ? { status: "PUBLISHED" } : undefined,
      include: COURSE_INCLUDE,
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    });
    return rows.map(mapCourse);
  }

  static async getCourseBySlug(slug: string): Promise<MockCourse | null> {
    const row = await prisma.course.findUnique({
      where: { slug },
      include: COURSE_INCLUDE,
    });
    return row ? mapCourse(row) : null;
  }

  static async getCourseById(id: string): Promise<MockCourse | null> {
    const row = await prisma.course.findUnique({
      where: { id },
      include: COURSE_INCLUDE,
    });
    return row ? mapCourse(row) : null;
  }

  static async createCourse(data: Partial<MockCourse>, adminEmail?: string): Promise<MockCourse> {
    const slugBase =
      data.slug?.trim() ||
      (data.title || data.titleBn || "course")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") ||
      `course-${Date.now()}`;

    const slugExists = await prisma.course.findUnique({ where: { slug: slugBase } });
    const finalSlug = slugExists ? `${slugBase}-${Date.now().toString().slice(-4)}` : slugBase;

    const categories = await this.getCategories();
    const requestedSlug = data.categorySlug?.trim() || categories[0]?.slug || "web-development";
    let category = await prisma.courseCategory.findUnique({ where: { slug: requestedSlug } });
    if (!category) {
      category = await prisma.courseCategory.create({
        data: {
          name: requestedSlug.replace(/-/g, " "),
          nameBn: data.categoryNameBn?.trim() || requestedSlug,
          slug: requestedSlug,
        },
      });
    }

    const processedInstructors = this.normalizeInstructors(data) || [];
    const learningOutcomes = Array.isArray(data.learningOutcomes)
      ? data.learningOutcomes.map((item) => item.trim()).filter(Boolean)
      : undefined;
    const instructions = Array.isArray(data.instructions)
      ? data.instructions.map((item) => item.trim()).filter(Boolean)
      : undefined;
    const modules = Array.isArray(data.modules) ? data.modules : [];

    const title = data.title?.trim() || data.titleBn?.trim() || "New Course";
    const titleBn = data.titleBn?.trim() || title;
    const summaryBn =
      data.summaryBn?.trim() || "বিস্তারিত কোর্স সিলেবাস ও প্রজেক্ট ভিত্তিক প্রশিক্ষণ।";
    const descriptionBn =
      data.descriptionBn?.trim() || "এই কোর্সটি আপনাকে বাস্তব জীবনের প্রজেক্টের মাধ্যমে দক্ষ করে তুলবে।";

    const created = await prisma.course.create({
      data: {
        title,
        titleBn,
        slug: finalSlug,
        summary: summaryBn,
        summaryBn,
        description: descriptionBn,
        descriptionBn,
        thumbnail: data.thumbnail?.trim() || DEFAULT_COURSE_THUMBNAIL,
        previewVideoUrl: data.previewVideoUrl?.trim() || null,
        price: Number(data.price ?? 2000),
        originalPrice: Number(data.originalPrice ?? 4000),
        commissionRate: Number(data.commissionRate ?? 20),
        isAffiliateEligible: data.isAffiliateEligible ?? true,
        status: data.status || "PUBLISHED",
        categoryId: category.id,
        duration: data.duration?.trim() || "২০+ ঘণ্টা",
        totalLessons: Number(data.totalLessons ?? 20),
        difficulty: data.difficulty?.trim() || "সকল স্তরের জন্য",
        featured: data.featured ?? false,
        learningOutcomes: learningOutcomes as Prisma.InputJsonValue | undefined,
        instructions: instructions as Prisma.InputJsonValue | undefined,
        instructors:
          processedInstructors.length > 0
            ? (processedInstructors as unknown as Prisma.InputJsonValue)
            : undefined,
        modules:
          modules.length > 0
            ? {
                create: modules.map((mod, mIdx) => ({
                  title: mod.titleBn || `Module ${mIdx + 1}`,
                  titleBn: mod.titleBn || `মডিউল ${mIdx + 1}`,
                  sortOrder: mIdx,
                  lessons: {
                    create: (mod.lessons || []).map((les, lIdx) => ({
                      title: les.titleBn || `Lesson ${lIdx + 1}`,
                      titleBn: les.titleBn || `লেসন ${lIdx + 1}`,
                      duration: les.duration || "১০:০০",
                      content: les.content || "",
                      videoUrl: les.videoUrl || null,
                      isFreePreview: Boolean(les.isFreePreview),
                      sortOrder: lIdx,
                    })),
                  },
                })),
              }
            : undefined,
      },
      include: COURSE_INCLUDE,
    });

    await this.writeAuditLog(
      adminEmail,
      "COURSE_CREATED",
      "Course",
      created.id,
      `Created course: ${created.titleBn} (৳${Number(created.price)})`
    );

    return mapCourse(created);
  }

  static async updateCourse(
    id: string,
    data: Partial<MockCourse>,
    adminEmail?: string
  ): Promise<MockCourse> {
    const existing = await prisma.course.findUnique({
      where: { id },
      include: COURSE_INCLUDE,
    });
    if (!existing) throw new Error("Course not found");

    let categoryId = existing.categoryId;
    if (data.categorySlug && data.categorySlug.trim() !== existing.category.slug) {
      const slug = data.categorySlug.trim();
      let cat = await prisma.courseCategory.findUnique({ where: { slug } });
      if (!cat) {
        cat = await prisma.courseCategory.create({
          data: {
            name: slug.replace(/-/g, " "),
            nameBn: data.categoryNameBn?.trim() || slug,
            slug,
          },
        });
      }
      categoryId = cat.id;
    }

    const processedInstructors = this.normalizeInstructors(data);
    const learningOutcomes =
      data.learningOutcomes !== undefined
        ? data.learningOutcomes.map((item) => item.trim()).filter(Boolean)
        : undefined;
    const instructions =
      data.instructions !== undefined
        ? data.instructions.map((item) => item.trim()).filter(Boolean)
        : undefined;

    const updated = await prisma.$transaction(async (tx) => {
      if (data.modules !== undefined) {
        await tx.courseModule.deleteMany({ where: { courseId: id } });
      }

      const row = await tx.course.update({
        where: { id },
        data: {
          title: data.title !== undefined ? data.title.trim() || existing.title : undefined,
          titleBn: data.titleBn !== undefined ? data.titleBn.trim() || existing.titleBn : undefined,
          slug: data.slug !== undefined ? data.slug.trim() || existing.slug : undefined,
          summary: data.summaryBn !== undefined ? data.summaryBn.trim() : undefined,
          summaryBn: data.summaryBn !== undefined ? data.summaryBn.trim() : undefined,
          description: data.descriptionBn !== undefined ? data.descriptionBn.trim() : undefined,
          descriptionBn: data.descriptionBn !== undefined ? data.descriptionBn.trim() : undefined,
          thumbnail: data.thumbnail !== undefined ? data.thumbnail.trim() : undefined,
          previewVideoUrl:
            data.previewVideoUrl !== undefined ? data.previewVideoUrl?.trim() || null : undefined,
          price: data.price !== undefined ? Number(data.price) : undefined,
          originalPrice: data.originalPrice !== undefined ? Number(data.originalPrice) : undefined,
          commissionRate: data.commissionRate !== undefined ? Number(data.commissionRate) : undefined,
          isAffiliateEligible: data.isAffiliateEligible,
          status: data.status,
          categoryId,
          duration: data.duration,
          totalLessons: data.totalLessons !== undefined ? Number(data.totalLessons) : undefined,
          difficulty: data.difficulty,
          featured: data.featured,
          learningOutcomes:
            learningOutcomes !== undefined
              ? (learningOutcomes as Prisma.InputJsonValue)
              : undefined,
          instructions:
            instructions !== undefined ? (instructions as Prisma.InputJsonValue) : undefined,
          instructors:
            processedInstructors !== undefined
              ? (processedInstructors as unknown as Prisma.InputJsonValue)
              : undefined,
          modules:
            data.modules !== undefined && data.modules.length > 0
              ? {
                  create: data.modules.map((mod, mIdx) => ({
                    title: mod.titleBn || `Module ${mIdx + 1}`,
                    titleBn: mod.titleBn || `মডিউল ${mIdx + 1}`,
                    sortOrder: mIdx,
                    lessons: {
                      create: (mod.lessons || []).map((les, lIdx) => ({
                        title: les.titleBn || `Lesson ${lIdx + 1}`,
                        titleBn: les.titleBn || `লেসন ${lIdx + 1}`,
                        duration: les.duration || "১০:০০",
                        content: les.content || "",
                        videoUrl: les.videoUrl || null,
                        isFreePreview: Boolean(les.isFreePreview),
                        sortOrder: lIdx,
                      })),
                    },
                  })),
                }
              : undefined,
        },
        include: COURSE_INCLUDE,
      });

      await this.writeAuditLog(
        adminEmail,
        "COURSE_UPDATED",
        "Course",
        id,
        `Updated course: ${row.titleBn}`,
        tx
      );

      return row;
    });

    return mapCourse(updated);
  }

  static async deleteCourse(id: string, adminEmail?: string): Promise<MockCourse> {
    const existing = await prisma.course.findUnique({
      where: { id },
      include: COURSE_INCLUDE,
    });
    if (!existing) throw new Error("Course not found");

    const orderItemsCount = await prisma.orderItem.count({ where: { courseId: id } });
    const enrollmentsCount = await prisma.enrollment.count({ where: { courseId: id } });
    if (orderItemsCount > 0 || enrollmentsCount > 0) {
      throw new Error(
        "এই কোর্সের সাথে অর্ডার বা এনরোলমেন্ট যুক্ত আছে, তাই ডিলিট না করে স্ট্যাটাস UNPUBLISHED বা ARCHIVED করুন।"
      );
    }

    await prisma.course.delete({ where: { id } });

    await this.writeAuditLog(
      adminEmail,
      "COURSE_DELETED",
      "Course",
      id,
      `Deleted course: ${existing.titleBn}`
    );

    return mapCourse(existing);
  }

  // --- PRODUCT CATEGORIES ---
  static async getProductCategories(): Promise<MockProductCategory[]> {
    let rows = await prisma.productCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    if (rows.length === 0) {
      await prisma.productCategory.createMany({
        data: DEFAULT_PRODUCT_CATEGORIES.map((c, idx) => ({
          name: c.name,
          nameBn: c.nameBn,
          slug: c.slug,
          sortOrder: idx + 1,
        })),
        skipDuplicates: true,
      });
      rows = await prisma.productCategory.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });
    }

    return rows.map(mapProductCategory);
  }

  static async createProductCategory(
    data: { name?: string; nameBn: string; slug?: string },
    adminEmail?: string
  ): Promise<MockProductCategory> {
    const nameBn = data.nameBn?.trim();
    if (!nameBn) {
      throw new Error("ক্যাটাগরির নাম আবশ্যক।");
    }

    const rawSlug = data.slug?.trim() || data.name?.trim() || nameBn;
    let slug = sanitizeSlug(rawSlug);
    if (!slug) slug = `pcat-${Date.now().toString().slice(-5)}`;

    const existingSlug = await prisma.productCategory.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString().slice(-3)}`;
    }

    const created = await prisma.productCategory.create({
      data: {
        name: data.name?.trim() || nameBn,
        nameBn,
        slug,
      },
    });

    await this.writeAuditLog(
      adminEmail,
      "PRODUCT_CATEGORY_CREATED",
      "ProductCategory",
      created.id,
      `Created product category: ${created.nameBn} (${created.slug})`
    );

    return mapProductCategory(created);
  }

  static async updateProductCategory(
    id: string,
    data: { name?: string; nameBn?: string },
    adminEmail?: string
  ): Promise<MockProductCategory> {
    const current = await prisma.productCategory.findUnique({ where: { id } });
    if (!current) throw new Error("প্রোডাক্ট ক্যাটাগরি খুঁজে পাওয়া যায়নি।");

    const nextNameBn = data.nameBn?.trim() || current.nameBn;
    const nextName = data.name?.trim() || current.name;

    const updated = await prisma.productCategory.update({
      where: { id },
      data: { nameBn: nextNameBn, name: nextName },
    });

    await this.writeAuditLog(
      adminEmail,
      "PRODUCT_CATEGORY_UPDATED",
      "ProductCategory",
      id,
      `Updated product category: ${nextNameBn}`
    );

    return mapProductCategory(updated);
  }

  static async deleteProductCategory(id: string, adminEmail?: string) {
    const target = await prisma.productCategory.findUnique({ where: { id } });
    if (!target) throw new Error("প্রোডাক্ট ক্যাটাগরি খুঁজে পাওয়া যায়নি।");

    const inUse = await prisma.product.count({ where: { categoryId: id } });
    if (inUse > 0) {
      throw new Error("এই ক্যাটাগরির অধীনে প্রোডাক্ট রয়েছে, তাই ডিলিট করা যাবে না।");
    }

    await prisma.productCategory.delete({ where: { id } });

    await this.writeAuditLog(
      adminEmail,
      "PRODUCT_CATEGORY_DELETED",
      "ProductCategory",
      id,
      `Deleted product category: ${target.nameBn}`
    );

    return mapProductCategory(target);
  }

  // --- PRODUCTS ---
  static async getProducts(onlyPublished = true): Promise<MockProduct[]> {
    const rows = await prisma.product.findMany({
      where: onlyPublished ? { status: "PUBLISHED" } : undefined,
      include: { category: true },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    });
    return rows.map(mapProduct);
  }

  static async getProductBySlug(slug: string): Promise<MockProduct | null> {
    const row = await prisma.product.findUnique({
      where: { slug },
      include: { category: true },
    });
    return row ? mapProduct(row) : null;
  }

  static async getProductById(id: string): Promise<MockProduct | null> {
    const row = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
    return row ? mapProduct(row) : null;
  }

  static async createProduct(
    data: Partial<MockProduct>,
    adminEmail?: string
  ): Promise<MockProduct> {
    const slugBase =
      data.slug?.trim() ||
      (data.title || data.titleBn || "product")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") ||
      `product-${Date.now()}`;

    const slugExists = await prisma.product.findUnique({ where: { slug: slugBase } });
    const finalSlug = slugExists ? `${slugBase}-${Date.now().toString().slice(-4)}` : slugBase;

    const categories = await this.getProductCategories();
    const requestedSlug = data.categorySlug?.trim() || categories[0]?.slug || "tech-gadgets";
    let category = await prisma.productCategory.findUnique({ where: { slug: requestedSlug } });
    if (!category) {
      category = await prisma.productCategory.create({
        data: {
          name: requestedSlug.replace(/-/g, " "),
          nameBn: data.categoryNameBn?.trim() || requestedSlug,
          slug: requestedSlug,
        },
      });
    }

    const price = Math.max(0, Number(data.price) || 0);
    const originalPrice = Math.max(price, Number(data.originalPrice) || price);
    const highlights = Array.isArray(data.highlights)
      ? data.highlights.map((h) => h.trim()).filter(Boolean)
      : undefined;
    const galleryImages = Array.isArray(data.galleryImages)
      ? data.galleryImages.map((u) => u.trim()).filter(Boolean).slice(0, 4)
      : undefined;

    const rawExternalUrl = data.externalUrl?.trim() || "";
    if (rawExternalUrl && !/^https?:\/\//i.test(rawExternalUrl)) {
      throw new Error("সঠিক ওয়েবসাইট লিংক (http:// বা https://) প্রদান করুন।");
    }

    const resolvedProductType: "PHYSICAL" | "DIGITAL" | "EXTERNAL" =
      data.productType === "EXTERNAL"
        ? "EXTERNAL"
        : data.productType === "DIGITAL"
        ? "DIGITAL"
        : rawExternalUrl
        ? "EXTERNAL"
        : "PHYSICAL";

    const resolvedThumbnail =
      data.thumbnail?.trim() || galleryImages?.[0] || DEFAULT_PRODUCT_THUMBNAIL;

    const created = await prisma.product.create({
      data: {
        title: data.title?.trim() || data.titleBn?.trim() || "New Product",
        titleBn: data.titleBn?.trim() || data.title?.trim() || "নতুন প্রোডাক্ট",
        slug: finalSlug,
        sku: data.sku?.trim() || `SKU-${Date.now().toString().slice(-5)}`,
        summaryBn: data.summaryBn?.trim() || "আকর্ষণীয় মানসম্মত প্রোডাক্ট ও দ্রুত ডেলিভারি সুবিধা।",
        descriptionBn:
          data.descriptionBn?.trim() ||
          "এই প্রোডাক্টটি প্রিমিয়াম মানের এবং অ্যাফিলিয়েট পার্টনারদের প্রচারের জন্য উচ্চ কনভার্সন উপযোগী।",
        thumbnail: resolvedThumbnail,
        galleryImages:
          galleryImages && galleryImages.length > 0
            ? (galleryImages as Prisma.InputJsonValue)
            : undefined,
        externalUrl: rawExternalUrl || null,
        price,
        originalPrice,
        commissionRate: Math.max(0, Math.min(100, Number(data.commissionRate ?? 20))),
        isAffiliateEligible: data.isAffiliateEligible ?? true,
        status: data.status || "PUBLISHED",
        categoryId: category.id,
        productType: resolvedProductType,
        stockCount:
          resolvedProductType === "DIGITAL" || resolvedProductType === "EXTERNAL"
            ? Number(data.stockCount ?? 999)
            : Math.max(0, Number(data.stockCount ?? 50)),
        brand: data.brand?.trim() || "Skilljobs Store",
        highlights: highlights as Prisma.InputJsonValue | undefined,
        featured: data.featured ?? false,
      },
      include: { category: true },
    });

    await this.writeAuditLog(
      adminEmail,
      "PRODUCT_CREATED",
      "Product",
      created.id,
      `Created product: ${created.titleBn} (৳${Number(created.price)})`
    );

    return mapProduct(created);
  }

  static async updateProduct(
    id: string,
    data: Partial<MockProduct>,
    adminEmail?: string
  ): Promise<MockProduct> {
    const current = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!current) throw new Error("প্রোডাক্টটি খুঁজে পাওয়া যায়নি।");

    let categoryId = current.categoryId;
    if (data.categorySlug && data.categorySlug.trim() !== current.category.slug) {
      const slug = data.categorySlug.trim();
      let cat = await prisma.productCategory.findUnique({ where: { slug } });
      if (!cat) {
        cat = await prisma.productCategory.create({
          data: {
            name: slug.replace(/-/g, " "),
            nameBn: data.categoryNameBn?.trim() || slug,
            slug,
          },
        });
      }
      categoryId = cat.id;
    }

    const highlights =
      data.highlights !== undefined
        ? data.highlights.map((h) => h.trim()).filter(Boolean)
        : undefined;
    const galleryImages =
      data.galleryImages !== undefined
        ? data.galleryImages.map((u) => u.trim()).filter(Boolean).slice(0, 4)
        : undefined;

    let nextExternalUrl: string | null | undefined = undefined;
    if (data.externalUrl !== undefined) {
      const trimmedUrl = data.externalUrl.trim();
      if (trimmedUrl && !/^https?:\/\//i.test(trimmedUrl)) {
        throw new Error("সঠিক ওয়েবসাইট লিংক (http:// বা https://) প্রদান করুন।");
      }
      nextExternalUrl = trimmedUrl || null;
    }

    const nextThumbnail =
      data.thumbnail !== undefined
        ? data.thumbnail.trim() || galleryImages?.[0] || current.thumbnail
        : undefined;

    const updated = await prisma.product.update({
      where: { id },
      data: {
        title: data.title !== undefined ? data.title.trim() : undefined,
        titleBn: data.titleBn !== undefined ? data.titleBn.trim() : undefined,
        slug: data.slug !== undefined ? data.slug.trim() : undefined,
        sku: data.sku !== undefined ? data.sku?.trim() || null : undefined,
        summaryBn: data.summaryBn !== undefined ? data.summaryBn.trim() : undefined,
        descriptionBn: data.descriptionBn !== undefined ? data.descriptionBn.trim() : undefined,
        thumbnail: nextThumbnail,
        galleryImages:
          galleryImages !== undefined
            ? ((galleryImages.length > 0 ? galleryImages : []) as Prisma.InputJsonValue)
            : undefined,
        externalUrl: nextExternalUrl,
        price: data.price !== undefined ? Math.max(0, Number(data.price)) : undefined,
        originalPrice:
          data.originalPrice !== undefined ? Math.max(0, Number(data.originalPrice)) : undefined,
        commissionRate:
          data.commissionRate !== undefined
            ? Math.max(0, Math.min(100, Number(data.commissionRate)))
            : undefined,
        isAffiliateEligible: data.isAffiliateEligible,
        status: data.status,
        productType: data.productType,
        stockCount:
          data.stockCount !== undefined ? Math.max(0, Number(data.stockCount)) : undefined,
        brand: data.brand !== undefined ? data.brand?.trim() || null : undefined,
        highlights: highlights !== undefined ? (highlights as Prisma.InputJsonValue) : undefined,
        featured: data.featured,
        categoryId,
      },
      include: { category: true },
    });

    await this.writeAuditLog(
      adminEmail,
      "PRODUCT_UPDATED",
      "Product",
      id,
      `Updated product: ${updated.titleBn}`
    );

    return mapProduct(updated);
  }

  static async deleteProduct(id: string, adminEmail?: string) {
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!existing) throw new Error("প্রোডাক্টটি খুঁজে পাওয়া যায়নি।");

    const orderItemsCount = await prisma.orderItem.count({ where: { productId: id } });
    if (orderItemsCount > 0) {
      throw new Error(
        "এই প্রোডাক্টের সাথে অর্ডার যুক্ত আছে, তাই ডিলিট না করে স্ট্যাটাস UNPUBLISHED বা ARCHIVED করুন।"
      );
    }

    await prisma.product.delete({ where: { id } });

    await this.writeAuditLog(
      adminEmail,
      "PRODUCT_DELETED",
      "Product",
      id,
      `Deleted product: ${existing.titleBn}`
    );

    return mapProduct(existing);
  }

  // --- AFFILIATES & APPLICATIONS ---
  static async getMarketerByUserId(userId: string) {
    const row = await prisma.marketerProfile.findUnique({
      where: { userId },
      include: { user: true },
    });
    return row ? mapMarketer(row) : null;
  }

  static async getMarketerByReferralCode(code: string) {
    const row = await prisma.marketerProfile.findFirst({
      where: { referralCode: { equals: code.trim(), mode: "insensitive" } },
      include: { user: true },
    });
    return row ? mapMarketer(row) : null;
  }

  static async getMarketerById(id: string) {
    const row = await prisma.marketerProfile.findUnique({
      where: { id },
      include: { user: true },
    });
    return row ? mapMarketer(row) : null;
  }

  static async getAllMarketers() {
    const rows = await prisma.marketerProfile.findMany({
      include: { user: true },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapMarketer);
  }

  static async createMarketer(
    data: {
      name: string;
      email: string;
      phone: string;
      password?: string;
      referralCode?: string;
      status?: MockMarketerProfile["status"];
      occupation?: string;
      experience?: string;
      channels?: string;
      whyJoin?: string;
      identityEvidence?: MockIdentityEvidence;
      payoutMethod?: MockMarketerProfile["payoutMethod"];
      payoutAccountNo?: string;
      currentBalance?: number;
    },
    adminEmail?: string
  ) {
    const name = data.name?.trim();
    const email = data.email?.trim().toLowerCase();
    const phone = data.phone?.trim();

    if (!name || !email || !phone) {
      throw new Error("মার্কেটারের নাম, ইমেইল এবং ফোন নম্বর আবশ্যক।");
    }

    const salt = await bcrypt.genSalt(10);
    const fallbackPasswordHash = await bcrypt.hash(data.password?.trim() || "Password@123456", salt);

    const status: MockMarketerProfile["status"] = data.status || "APPROVED";
    const initialBalance = Math.max(0, Number(data.currentBalance) || 0);

    const createdProfile = await prisma.$transaction(async (tx) => {
      let user = await tx.user.findFirst({
        where: { OR: [{ email: { equals: email, mode: "insensitive" } }, { phone }] },
      });

      if (user) {
        const existingMarketer = await tx.marketerProfile.findUnique({
          where: { userId: user.id },
        });
        if (existingMarketer) {
          throw new Error("এই ইমেইল বা ফোন নম্বরে ইতিমধ্যে একজন অ্যাফিলিয়েট মার্কেটার নিবন্ধিত আছেন।");
        }
        user = await tx.user.update({
          where: { id: user.id },
          data: {
            name,
            email,
            phone,
            role: user.role === "ADMIN" ? "ADMIN" : "AFFILIATE",
            status: status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
          },
        });
      } else {
        user = await tx.user.create({
          data: {
            name,
            email,
            phone,
            passwordHash: fallbackPasswordHash,
            role: "AFFILIATE",
            status: status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
          },
        });
      }

      const referralCode = await this.resolveUniqueReferralCode(
        data.referralCode?.trim() || name,
        Boolean(data.referralCode?.trim()),
        tx
      );

      const profile = await tx.marketerProfile.create({
        data: {
          userId: user.id,
          referralCode,
          status,
          occupation: data.occupation?.trim() || "ডিজিটাল মার্কেটার",
          experience: data.experience?.trim() || "",
          channels: data.channels?.trim() || "",
          whyJoin: data.whyJoin?.trim() || "",
          identityEvidence: data.identityEvidence
            ? (data.identityEvidence as unknown as Prisma.InputJsonValue)
            : undefined,
          lifetimeEarnings: initialBalance,
          currentBalance: initialBalance,
          pendingBalance: 0,
          paidEarnings: 0,
          payoutMethod: data.payoutMethod || "BKASH",
          payoutAccountNo: data.payoutAccountNo?.trim() || phone,
          approvedAt: status === "APPROVED" ? new Date() : null,
        },
        include: { user: true },
      });

      if (status === "PENDING") {
        await tx.affiliateApplication.upsert({
          where: { userId: user.id },
          update: {
            fullName: name,
            phone,
            email,
            occupation: data.occupation?.trim() || "ডিজিটাল মার্কেটার",
            channels: data.channels?.trim() || "ফেসবুক, ইউটিউব ও সোশ্যাল মিডিয়া",
            marketingExperience: data.experience?.trim() || "অভিজ্ঞ",
            whyJoin:
              data.whyJoin?.trim() ||
              "স্কিলজবস প্ল্যাটফর্মে অ্যাফিলিয়েট পার্টনার হিসেবে কোর্স প্রচার করে আয় করতে আগ্রহী।",
            identityEvidence: data.identityEvidence
              ? (data.identityEvidence as unknown as Prisma.InputJsonValue)
              : undefined,
            status: "PENDING",
            rejectionReason: null,
          },
          create: {
            userId: user.id,
            fullName: name,
            phone,
            email,
            occupation: data.occupation?.trim() || "ডিজিটাল মার্কেটার",
            channels: data.channels?.trim() || "ফেসবুক, ইউটিউব ও সোশ্যাল মিডিয়া",
            marketingExperience: data.experience?.trim() || "অভিজ্ঞ",
            whyJoin:
              data.whyJoin?.trim() ||
              "স্কিলজবস প্ল্যাটফর্মে অ্যাফিলিয়েট পার্টনার হিসেবে কোর্স প্রচার করে আয় করতে আগ্রহী।",
            identityEvidence: data.identityEvidence
              ? (data.identityEvidence as unknown as Prisma.InputJsonValue)
              : undefined,
            status: "PENDING",
          },
        });
      }

      await this.writeAuditLog(
        adminEmail,
        "MARKETER_CREATED",
        "MarketerProfile",
        profile.id,
        `Created affiliate marketer: ${user.name} (${profile.referralCode})`,
        tx
      );

      return profile;
    });

    return mapMarketer(createdProfile);
  }

  static async updateMarketer(
    id: string,
    data: {
      name?: string;
      userName?: string;
      email?: string;
      userEmail?: string;
      phone?: string;
      userPhone?: string;
      referralCode?: string;
      status?: MockMarketerProfile["status"];
      occupation?: string;
      experience?: string;
      channels?: string;
      whyJoin?: string;
      rejectionReason?: string;
      payoutMethod?: MockMarketerProfile["payoutMethod"];
      payoutAccountNo?: string;
      currentBalance?: number;
      pendingBalance?: number;
      paidEarnings?: number;
      lifetimeEarnings?: number;
    },
    adminEmail?: string
  ) {
    const updatedProfile = await prisma.$transaction(async (tx) => {
      const current = await tx.marketerProfile.findUnique({
        where: { id },
        include: { user: true },
      });
      if (!current) {
        throw new Error("মার্কেটার প্রোফাইল খুঁজে পাওয়া যায়নি।");
      }

      const nextName = (data.name ?? data.userName)?.trim();
      const nextEmail = (data.email ?? data.userEmail)?.trim().toLowerCase();
      const nextPhone = (data.phone ?? data.userPhone)?.trim();
      const nextStatus = data.status ?? current.status;

      if (current.user) {
        if (nextEmail && nextEmail !== current.user.email.toLowerCase()) {
          const emailTaken = await tx.user.findFirst({
            where: {
              id: { not: current.userId },
              email: { equals: nextEmail, mode: "insensitive" },
            },
          });
          if (emailTaken) {
            throw new Error("এই ইমেইলটি অন্য একজন ইউজার ব্যবহার করছেন।");
          }
        }

        if (nextPhone && nextPhone !== current.user.phone) {
          const phoneTaken = await tx.user.findFirst({
            where: { id: { not: current.userId }, phone: nextPhone },
          });
          if (phoneTaken) {
            throw new Error("এই ফোন নম্বরটি অন্য একজন ইউজার ব্যবহার করছেন।");
          }
        }

        let userRole = current.user.role;
        let userStatus = current.user.status;
        if (current.user.role !== "ADMIN") {
          if (nextStatus === "SUSPENDED") {
            userStatus = "SUSPENDED";
          } else if (nextStatus === "APPROVED") {
            userRole = "AFFILIATE";
            userStatus = "ACTIVE";
          }
        }

        await tx.user.update({
          where: { id: current.userId },
          data: {
            name: nextName || undefined,
            email: nextEmail || undefined,
            phone: nextPhone || undefined,
            role: userRole,
            status: userStatus,
          },
        });
      }

      let nextReferralCode = current.referralCode;
      if (data.referralCode !== undefined && data.referralCode.trim()) {
        const normalized = data.referralCode
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, "");
        if (!normalized) {
          throw new Error("সঠিক রেফারেল কোড প্রদান করুন।");
        }
        const codeTaken = await tx.marketerProfile.findFirst({
          where: { id: { not: id }, referralCode: normalized },
        });
        if (codeTaken) {
          throw new Error("এই রেফারেল কোডটি অন্য একজন মার্কেটার ব্যবহার করছেন।");
        }
        nextReferralCode = normalized;
      }

      const updated = await tx.marketerProfile.update({
        where: { id },
        data: {
          referralCode: nextReferralCode,
          status: nextStatus,
          occupation: data.occupation !== undefined ? data.occupation.trim() : undefined,
          experience: data.experience !== undefined ? data.experience.trim() : undefined,
          channels: data.channels !== undefined ? data.channels.trim() : undefined,
          whyJoin: data.whyJoin !== undefined ? data.whyJoin.trim() : undefined,
          rejectionReason:
            data.rejectionReason !== undefined ? data.rejectionReason.trim() : undefined,
          payoutMethod: data.payoutMethod,
          payoutAccountNo:
            data.payoutAccountNo !== undefined ? data.payoutAccountNo.trim() : undefined,
          currentBalance:
            data.currentBalance !== undefined ? Number(data.currentBalance) : undefined,
          pendingBalance:
            data.pendingBalance !== undefined ? Number(data.pendingBalance) : undefined,
          paidEarnings: data.paidEarnings !== undefined ? Number(data.paidEarnings) : undefined,
          lifetimeEarnings:
            data.lifetimeEarnings !== undefined ? Number(data.lifetimeEarnings) : undefined,
          approvedAt:
            nextStatus === "APPROVED" ? current.approvedAt || new Date() : current.approvedAt,
        },
        include: { user: true },
      });

      const linkedApp = await tx.affiliateApplication.findUnique({
        where: { userId: current.userId },
      });
      if (linkedApp) {
        if (nextStatus === "APPROVED") {
          await tx.affiliateApplication.update({
            where: { id: linkedApp.id },
            data: { status: "APPROVED", rejectionReason: null },
          });
        } else if (nextStatus === "REJECTED") {
          await tx.affiliateApplication.update({
            where: { id: linkedApp.id },
            data: {
              status: "REJECTED",
              rejectionReason: updated.rejectionReason || "এডমিন কর্তৃক বাতিল করা হয়েছে।",
            },
          });
        } else if (nextStatus === "PENDING") {
          await tx.affiliateApplication.update({
            where: { id: linkedApp.id },
            data: { status: "PENDING", rejectionReason: null },
          });
        }
      }

      await this.writeAuditLog(
        adminEmail,
        "MARKETER_UPDATED",
        "MarketerProfile",
        id,
        `Updated affiliate marketer: ${updated.user?.name || updated.referralCode} (Status: ${updated.status})`,
        tx
      );

      return updated;
    });

    return mapMarketer(updatedProfile);
  }

  static async deleteMarketer(id: string, adminEmail?: string) {
    const existing = await prisma.marketerProfile.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!existing) {
      throw new Error("মার্কেটার প্রোফাইল খুঁজে পাওয়া যায়নি।");
    }

    const [commCount, payoutCount] = await Promise.all([
      prisma.commission.count({ where: { marketerId: id } }),
      prisma.payout.count({ where: { marketerId: id } }),
    ]);
    if (commCount > 0 || payoutCount > 0) {
      throw new Error(
        "এই মার্কেটারের সাথে কমিশন বা পে-আউট রেকর্ড রয়েছে, তাই ডিলিট না করে SUSPENDED করুন।"
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.marketerProfile.delete({ where: { id } });
      if (existing.user && existing.user.role === "AFFILIATE") {
        await tx.user.update({
          where: { id: existing.userId },
          data: { role: "STUDENT" },
        });
      }
      await this.writeAuditLog(
        adminEmail,
        "MARKETER_DELETED",
        "MarketerProfile",
        id,
        `Deleted affiliate marketer: ${existing.user?.name || existing.referralCode} (${existing.referralCode})`,
        tx
      );
    });

    return mapMarketer(existing);
  }

  static async getAffiliateApplications() {
    const rows = await prisma.affiliateApplication.findMany({
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapApplication);
  }

  static async submitAffiliateApplication(data: {
    userId: string;
    fullName: string;
    phone: string;
    email: string;
    occupation: string;
    channels: string;
    marketingExperience: string;
    whyJoin: string;
  }) {
    const existing = await prisma.affiliateApplication.findUnique({
      where: { userId: data.userId },
    });
    if (existing && existing.status === "PENDING") {
      throw new Error("আপনার একটি আবেদন ইতিমধ্যে পর্যালোচনায় রয়েছে।");
    }

    const app = await prisma.affiliateApplication.upsert({
      where: { userId: data.userId },
      update: {
        fullName: data.fullName,
        phone: data.phone,
        email: data.email,
        occupation: data.occupation,
        channels: data.channels,
        marketingExperience: data.marketingExperience,
        whyJoin: data.whyJoin,
        status: "PENDING",
        rejectionReason: null,
      },
      create: {
        userId: data.userId,
        fullName: data.fullName,
        phone: data.phone,
        email: data.email,
        occupation: data.occupation,
        channels: data.channels,
        marketingExperience: data.marketingExperience,
        whyJoin: data.whyJoin,
        status: "PENDING",
      },
    });

    return mapApplication(app);
  }

  static async getAffiliateApplicationByUserId(userId: string) {
    const app = await prisma.affiliateApplication.findUnique({ where: { userId } });
    return app ? mapApplication(app) : null;
  }

  static async getAffiliateApplicationById(applicationId: string) {
    const app = await prisma.affiliateApplication.findUnique({ where: { id: applicationId } });
    return app ? mapApplication(app) : null;
  }

  static async approveAffiliateApplication(applicationId: string, reviewerEmail: string) {
    const result = await prisma.$transaction(async (tx) => {
      const app = await tx.affiliateApplication.findUnique({ where: { id: applicationId } });
      if (!app) throw new Error("Application not found");
      if (app.status === "APPROVED") throw new Error("আবেদনটি ইতিমধ্যে অনুমোদিত রয়েছে।");

      await tx.affiliateApplication.update({
        where: { id: applicationId },
        data: {
          status: "APPROVED",
          rejectionReason: null,
          reviewedBy: reviewerEmail,
          reviewedAt: new Date(),
        },
      });

      const user = await tx.user.findUnique({ where: { id: app.userId } });
      if (user && user.role !== "ADMIN") {
        await tx.user.update({
          where: { id: user.id },
          data: { role: "AFFILIATE", status: "ACTIVE" },
        });
      }

      const existingProfile = await tx.marketerProfile.findUnique({
        where: { userId: app.userId },
      });

      let profile;
      if (!existingProfile) {
        const referralCode = await this.resolveUniqueReferralCode(app.fullName, false, tx);
        profile = await tx.marketerProfile.create({
          data: {
            userId: app.userId,
            referralCode,
            status: "APPROVED",
            occupation: app.occupation,
            experience: app.marketingExperience,
            channels: app.channels,
            whyJoin: app.whyJoin,
            identityEvidence: app.identityEvidence ?? undefined,
            payoutMethod: "BKASH",
            payoutAccountNo: app.phone,
            approvedAt: new Date(),
          },
          include: { user: true },
        });
      } else {
        profile = await tx.marketerProfile.update({
          where: { id: existingProfile.id },
          data: {
            status: "APPROVED",
            occupation: app.occupation,
            experience: app.marketingExperience,
            channels: app.channels,
            identityEvidence: app.identityEvidence ?? undefined,
            rejectionReason: null,
            approvedAt: new Date(),
          },
          include: { user: true },
        });
      }

      await this.writeAuditLog(
        reviewerEmail,
        "AFFILIATE_APPROVED",
        "AffiliateApplication",
        applicationId,
        `${app.fullName} এর অ্যাফিলিয়েট আবেদন অনুমোদন করা হয়েছে। রেফারেল কোড: ${profile.referralCode}`,
        tx
      );

      return mapMarketer(profile);
    });

    return result;
  }

  static async rejectAffiliateApplication(
    applicationId: string,
    reason: string,
    reviewerEmail: string
  ) {
    const app = await prisma.$transaction(async (tx) => {
      const existing = await tx.affiliateApplication.findUnique({ where: { id: applicationId } });
      if (!existing) throw new Error("Application not found");
      if (existing.status === "APPROVED") {
        throw new Error("অনুমোদিত আবেদন সরাসরি বাতিল করা যাবে না, অনুগ্রহ করে রিভার্স ব্যবহার করুন।");
      }

      const updated = await tx.affiliateApplication.update({
        where: { id: applicationId },
        data: {
          status: "REJECTED",
          rejectionReason: reason,
          reviewedBy: reviewerEmail,
          reviewedAt: new Date(),
        },
      });

      const linkedProfile = await tx.marketerProfile.findUnique({
        where: { userId: existing.userId },
      });
      if (linkedProfile) {
        await tx.marketerProfile.update({
          where: { id: linkedProfile.id },
          data: { status: "REJECTED", rejectionReason: reason },
        });
      }

      await this.writeAuditLog(
        reviewerEmail,
        "AFFILIATE_REJECTED",
        "AffiliateApplication",
        applicationId,
        `${existing.fullName} এর অ্যাফিলিয়েট আবেদন বাতিল করা হয়েছে। কারণ: ${reason}`,
        tx
      );

      return updated;
    });

    return mapApplication(app);
  }

  static async revertAffiliateApplication(
    applicationId: string,
    options: { targetStatus?: "PENDING" | "REJECTED"; reason?: string },
    reviewerEmail: string
  ) {
    const targetStatus: "PENDING" | "REJECTED" =
      options.targetStatus === "REJECTED" ? "REJECTED" : "PENDING";
    const reason =
      options.reason?.trim() || "ভুলবশত অনুমোদন করা হয়েছিল — রিভার্স করা হয়েছে।";

    const updatedApp = await prisma.$transaction(async (tx) => {
      const app = await tx.affiliateApplication.findUnique({ where: { id: applicationId } });
      if (!app) throw new Error("আবেদনটি খুঁজে পাওয়া যায়নি।");
      if (app.status !== "APPROVED") {
        throw new Error("শুধুমাত্র অনুমোদিত (APPROVED) আবেদন রিভার্স করা যাবে।");
      }

      const nextApp = await tx.affiliateApplication.update({
        where: { id: applicationId },
        data: {
          status: targetStatus,
          rejectionReason: targetStatus === "REJECTED" ? reason : null,
        },
      });

      const profile = await tx.marketerProfile.findUnique({ where: { userId: app.userId } });
      if (profile) {
        const hasFinancialActivity =
          profile.totalConversions > 0 ||
          toNumber(profile.lifetimeEarnings) > 0 ||
          toNumber(profile.currentBalance) > 0 ||
          toNumber(profile.pendingBalance) > 0 ||
          toNumber(profile.paidEarnings) > 0;

        if (hasFinancialActivity) {
          await tx.marketerProfile.update({
            where: { id: profile.id },
            data: {
              status: targetStatus === "REJECTED" ? "REJECTED" : "PENDING",
              rejectionReason: targetStatus === "REJECTED" ? reason : undefined,
            },
          });
        } else {
          await tx.marketerProfile.delete({ where: { id: profile.id } });
        }
      }

      const user = await tx.user.findUnique({ where: { id: app.userId } });
      if (user && user.role === "AFFILIATE") {
        await tx.user.update({ where: { id: user.id }, data: { role: "STUDENT" } });
      }

      await this.writeAuditLog(
        reviewerEmail,
        "AFFILIATE_APPROVAL_REVERTED",
        "AffiliateApplication",
        applicationId,
        `${app.fullName} এর অ্যাফিলিয়েট অনুমোদন রিভার্স করে "${targetStatus}" করা হয়েছে। কারণ: ${reason}`,
        tx
      );

      return nextApp;
    });

    return mapApplication(updatedApp);
  }

  static async resolveRejectedAffiliateApplication(
    applicationId: string,
    data: {
      channels?: string;
      occupation?: string;
      marketingExperience?: string;
      approveNow?: boolean;
    },
    reviewerEmail: string
  ) {
    const app = await prisma.affiliateApplication.findUnique({ where: { id: applicationId } });
    if (!app) throw new Error("আবেদনটি খুঁজে পাওয়া যায়নি।");
    if (app.status === "APPROVED") {
      throw new Error("আবেদনটি ইতিমধ্যে অনুমোদিত রয়েছে।");
    }

    const updated = await prisma.affiliateApplication.update({
      where: { id: applicationId },
      data: {
        channels: data.channels?.trim() || app.channels,
        occupation: data.occupation?.trim() || app.occupation,
        marketingExperience: data.marketingExperience?.trim() || app.marketingExperience,
        rejectionReason: null,
        status: data.approveNow ? app.status : "PENDING",
      },
    });

    if (data.approveNow) {
      const profile = await this.approveAffiliateApplication(applicationId, reviewerEmail);
      const refreshedApp = await this.getAffiliateApplicationById(applicationId);
      return { application: refreshedApp || mapApplication(updated), profile };
    }

    const linkedProfile = await prisma.marketerProfile.findUnique({
      where: { userId: app.userId },
    });
    if (linkedProfile) {
      await prisma.marketerProfile.update({
        where: { id: linkedProfile.id },
        data: { status: "PENDING", rejectionReason: null },
      });
    }

    await this.writeAuditLog(
      reviewerEmail,
      "AFFILIATE_ISSUE_RESOLVED",
      "AffiliateApplication",
      applicationId,
      `${app.fullName} এর অ্যাফিলিয়েট আবেদন আপডেট করে পেন্ডিং রিভিউতে পাঠানো হয়েছে।`
    );

    return { application: mapApplication(updated) };
  }

  static async deleteAffiliateApplication(applicationId: string, reviewerEmail: string) {
    const deleted = await prisma.affiliateApplication.findUnique({ where: { id: applicationId } });
    if (!deleted) throw new Error("আবেদনটি খুঁজে পাওয়া যায়নি।");

    await prisma.affiliateApplication.delete({ where: { id: applicationId } });

    await this.writeAuditLog(
      reviewerEmail,
      "AFFILIATE_APPLICATION_DELETED",
      "AffiliateApplication",
      applicationId,
      `${deleted.fullName} (${deleted.email}) এর অ্যাফিলিয়েট আবেদন ডিলিট করা হয়েছে।`
    );

    return mapApplication(deleted);
  }

  // --- ORDERS & BKASH PAYMENTS ---
  static async getAllOrders(): Promise<MockOrder[]> {
    const rows = await prisma.order.findMany({
      include: ORDER_INCLUDE,
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapOrder);
  }

  static async getAllPayments(): Promise<MockPayment[]> {
    const rows = await prisma.payment.findMany({
      include: PAYMENT_INCLUDE,
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapPayment);
  }

  private static async reverseOrderCommissionsTx(
    tx: Prisma.TransactionClient,
    orderId: string,
    paidErrorMessage: string
  ): Promise<number> {
    const orderCommissions = await tx.commission.findMany({
      where: { orderId, status: { not: "REVERSED" } },
    });
    if (orderCommissions.some((c) => c.status === "PAID")) {
      throw new Error(paidErrorMessage);
    }

    let commissionReversed = 0;
    for (const comm of orderCommissions) {
      const amount = toNumber(comm.amount);
      await tx.commission.update({
        where: { id: comm.id },
        data: { status: "REVERSED" },
      });
      commissionReversed += amount;

      const marketer = await tx.marketerProfile.findUnique({ where: { id: comm.marketerId } });
      if (marketer) {
        await tx.marketerProfile.update({
          where: { id: marketer.id },
          data: {
            totalConversions: Math.max(0, marketer.totalConversions - 1),
            lifetimeEarnings: Math.max(0, toNumber(marketer.lifetimeEarnings) - amount),
            currentBalance: Math.max(0, toNumber(marketer.currentBalance) - amount),
          },
        });
      }
    }
    return commissionReversed;
  }

  private static async revokeEnrollmentIfNoOtherPaidOrderTx(
    tx: Prisma.TransactionClient,
    customerId: string,
    courseId: string,
    excludeOrderId: string
  ): Promise<void> {
    const otherPaidOrder = await tx.order.findFirst({
      where: {
        id: { not: excludeOrderId },
        customerId,
        status: "PAID",
        items: { some: { courseId } },
      },
    });
    if (!otherPaidOrder) {
      await tx.enrollment.deleteMany({
        where: { customerId, courseId },
      });
    } else {
      await tx.enrollment.updateMany({
        where: { customerId, courseId, orderId: excludeOrderId },
        data: { orderId: otherPaidOrder.id },
      });
    }
  }

  static async deleteOrder(orderId: string, adminEmail: string) {
    const existing = await prisma.order.findUnique({
      where: { id: orderId },
      include: ORDER_INCLUDE,
    });
    if (!existing) {
      throw new Error("অর্ডার রেকর্ড খুঁজে পাওয়া যায়নি।");
    }

    const mapped = mapOrder(existing);

    await prisma.$transaction(async (tx) => {
      const commissionReversed = await this.reverseOrderCommissionsTx(
        tx,
        orderId,
        "এই অর্ডারের কমিশন ইতিমধ্যে মার্কেটারকে পে-আউট করা হয়েছে, তাই অর্ডারটি ডিলিট করা যাবে না।"
      );

      const commissions = await tx.commission.findMany({
        where: { orderId },
        select: { id: true },
      });
      if (commissions.length > 0) {
        await tx.payoutItem.deleteMany({
          where: { commissionId: { in: commissions.map((c) => c.id) } },
        });
        await tx.commission.deleteMany({ where: { orderId } });
      }

      if (existing.items[0]?.courseId) {
        await this.revokeEnrollmentIfNoOtherPaidOrderTx(
          tx,
          existing.customerId,
          existing.items[0].courseId,
          orderId
        );
      } else {
        await tx.enrollment.deleteMany({ where: { orderId } });
      }

      await tx.payment.deleteMany({ where: { orderId } });
      await tx.order.delete({ where: { id: orderId } });

      await this.writeAuditLog(
        adminEmail,
        "ORDER_DELETED",
        "Order",
        orderId,
        `অর্ডার ${mapped.orderNumber} (${mapped.customerName}, ৳${mapped.price}, স্ট্যাটাস: ${mapped.status}) ডিলিট করা হয়েছে${
          commissionReversed > 0 ? ` এবং ৳${commissionReversed} কমিশন রিভার্স করা হয়েছে` : ""
        }।`,
        tx
      );
    });

    return mapped;
  }

  static async createOrder(data: {
    customerId: string;
    courseId?: string;
    productId?: string;
    refCode?: string | null;
  }) {
    const isProductOrder = Boolean(data.productId && !data.courseId);
    const course = data.courseId ? await this.getCourseById(data.courseId) : null;
    const product = isProductOrder && data.productId ? await this.getProductById(data.productId) : null;

    if (!course && !product) {
      throw new Error(isProductOrder ? "প্রোডাক্টটি পাওয়া যায়নি" : "কোর্সটি পাওয়া যায়নি");
    }

    const customer = await this.findUserById(data.customerId);
    if (!customer) throw new Error("ইউজার সনাক্ত করা যায়নি");

    if (course) {
      const hasEnrollment = await prisma.enrollment.findFirst({
        where: { customerId: customer.id, courseId: course.id, status: "ACTIVE" },
      });
      if (hasEnrollment) {
        throw new Error("আপনি ইতিমধ্যে এই কোর্সে ভর্তি আছেন।");
      }
    }

    if (product) {
      if (product.status !== "PUBLISHED") {
        throw new Error("এই প্রোডাক্টটি বর্তমানে অর্ডারের জন্য উন্মুক্ত নয়।");
      }
      if (product.productType === "PHYSICAL" && product.stockCount <= 0) {
        throw new Error("দুঃখিত, এই প্রোডাক্টটি বর্তমানে স্টক আউট।");
      }
    }

    let marketer: Awaited<ReturnType<typeof this.getMarketerByReferralCode>> = null;
    if (data.refCode) {
      marketer = await this.getMarketerByReferralCode(data.refCode);
      if (marketer && marketer.userId === customer.id) {
        marketer = null;
      }
      if (marketer && marketer.status !== "APPROVED") {
        marketer = null;
      }
    }

    const item = (product || course)!;
    const price = item.price;
    const commissionRate = marketer && item.isAffiliateEligible ? item.commissionRate : 0;
    const commissionAmount = (price * commissionRate) / 100;
    const orderNumber = `SKILL-${Date.now().toString().slice(-6)}-${Math.random()
      .toString(36)
      .slice(2, 5)
      .toUpperCase()}`;

    const created = await prisma.order.create({
      data: {
        orderNumber,
        customerId: customer.id,
        marketerId: marketer ? marketer.id : null,
        totalAmount: price,
        status: "PENDING_PAYMENT",
        attributionDate: marketer ? new Date() : null,
        items: {
          create: {
            itemType: product ? "PRODUCT" : "COURSE",
            courseId: course?.id || null,
            productId: product?.id || null,
            price,
            commissionRate,
            commissionAmount,
          },
        },
      },
      include: ORDER_INCLUDE,
    });

    return mapOrder(created);
  }

  static async submitPayment(data: {
    orderId: string;
    senderNumber: string;
    transactionId: string;
    paymentMethod?: "BKASH_MANUAL" | "NAGAD_MANUAL";
    customerNote?: string;
    customerId?: string;
  }) {
    const trxId = data.transactionId.trim().toUpperCase();

    const created = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: data.orderId } });
      if (!order) throw new Error("অর্ডারটি পাওয়া যায়নি");

      if (data.customerId && order.customerId !== data.customerId) {
        throw new Error("এই অর্ডারের জন্য পেমেন্ট জমা দেওয়ার অনুমতি নেই।");
      }
      if (order.status === "PAID") {
        throw new Error("এই অর্ডারটির মূল্য ইতিমধ্যে পরিশোধ করা হয়েছে।");
      }

      const existing = await tx.payment.findUnique({ where: { transactionId: trxId } });
      if (existing) {
        if (existing.status !== "REJECTED") {
          throw new Error(
            "এই ট্রানজেকশন আইডি (TrxID) ইতিমধ্যে ব্যবহার করা হয়েছে। অনুগ্রহ করে সঠিক TrxID দিন।"
          );
        }
        // Release unique constraint on previously rejected payment record so user can resubmit
        await tx.payment.update({
          where: { id: existing.id },
          data: { transactionId: `${trxId}__REJECTED_${existing.id.slice(-4)}` },
        });
      }

      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          amount: order.totalAmount,
          paymentMethod: data.paymentMethod || "BKASH_MANUAL",
          senderNumber: data.senderNumber.trim(),
          transactionId: trxId,
          status: "SUBMITTED",
          customerNote: data.customerNote?.trim() || null,
        },
        include: PAYMENT_INCLUDE,
      });

      await tx.order.update({
        where: { id: order.id },
        data: { status: "PAYMENT_REVIEW" },
      });

      return payment;
    });

    return mapPayment(created);
  }

  static async approvePayment(paymentId: string, adminEmail: string) {
    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: PAYMENT_INCLUDE,
      });
      if (!payment) throw new Error("Payment not found");
      if (payment.status === "APPROVED") throw new Error("Payment already approved");

      const order = payment.order;
      if (!order) throw new Error("Associated order not found");
      if (order.status === "PAID") {
        throw new Error("এই অর্ডারের জন্য ইতিমধ্যে আরেকটি পেমেন্ট অনুমোদিত হয়েছে।");
      }

      const admin = await tx.user.findUnique({ where: { email: adminEmail } });

      const updatedPayment = await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: "APPROVED",
          rejectionReason: null,
          reviewedById: admin?.id || null,
          reviewedAt: new Date(),
        },
        include: PAYMENT_INCLUDE,
      });

      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: { status: "PAID" },
        include: ORDER_INCLUDE,
      });

      const firstItem = order.items[0];
      if (firstItem?.itemType === "PRODUCT" && firstItem.productId) {
        const product = await tx.product.findUnique({ where: { id: firstItem.productId } });
        if (product && product.productType === "PHYSICAL" && product.stockCount > 0) {
          await tx.product.update({
            where: { id: product.id },
            data: { stockCount: Math.max(0, product.stockCount - 1) },
          });
        }
      } else if (firstItem?.courseId) {
        await tx.enrollment.upsert({
          where: {
            customerId_courseId: {
              customerId: order.customerId,
              courseId: firstItem.courseId,
            },
          },
          update: {
            status: "ACTIVE",
            orderId: order.id,
          },
          create: {
            customerId: order.customerId,
            courseId: firstItem.courseId,
            orderId: order.id,
            status: "ACTIVE",
          },
        });
      }

      if (order.marketerId && firstItem && toNumber(firstItem.commissionAmount) > 0) {
        const commissionAmount = toNumber(firstItem.commissionAmount);
        const existingComm = await tx.commission.findUnique({
          where: { orderItemId: firstItem.id },
        });

        if (!existingComm) {
          await tx.commission.create({
            data: {
              orderId: order.id,
              orderItemId: firstItem.id,
              marketerId: order.marketerId,
              courseId: firstItem.courseId,
              productId: firstItem.productId,
              amount: commissionAmount,
              rate: firstItem.commissionRate,
              status: "APPROVED",
              approvedAt: new Date(),
            },
          });

          await tx.marketerProfile.update({
            where: { id: order.marketerId },
            data: {
              totalConversions: { increment: 1 },
              lifetimeEarnings: { increment: commissionAmount },
              currentBalance: { increment: commissionAmount },
            },
          });
        }
      }

      await this.writeAuditLog(
        adminEmail,
        "PAYMENT_APPROVED",
        "Payment",
        payment.id,
        `অর্ডার ${order.orderNumber} এর জন্য TrxID ${payment.transactionId} (${toNumber(
          payment.amount
        )} টাকা) সফলভাবে ভেরিফাই ও অনুমোদন করা হয়েছে।`,
        tx
      );

      return {
        payment: mapPayment(updatedPayment),
        order: mapOrder(updatedOrder),
      };
    });

    return result;
  }

  static async rejectPayment(paymentId: string, reason: string, adminEmail: string) {
    const updated = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: { order: true },
      });
      if (!payment) throw new Error("Payment not found");
      if (payment.status === "APPROVED") throw new Error("Cannot reject an approved payment");

      const admin = await tx.user.findUnique({ where: { email: adminEmail } });
      const nextPayment = await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: "REJECTED",
          rejectionReason: reason,
          reviewedById: admin?.id || null,
          reviewedAt: new Date(),
        },
        include: PAYMENT_INCLUDE,
      });

      if (payment.order && payment.order.status === "PAYMENT_REVIEW") {
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: "PENDING_PAYMENT" },
        });
      }

      await this.writeAuditLog(
        adminEmail,
        "PAYMENT_REJECTED",
        "Payment",
        payment.id,
        `অর্ডার ${payment.order?.orderNumber} এর TrxID ${payment.transactionId} বাতিল করা হয়েছে। কারণ: ${reason}`,
        tx
      );

      return nextPayment;
    });

    return mapPayment(updated);
  }

  static async revertPaymentApproval(
    paymentId: string,
    options: { targetStatus?: "SUBMITTED" | "REJECTED"; reason?: string },
    adminEmail: string
  ) {
    const targetStatus: "SUBMITTED" | "REJECTED" =
      options.targetStatus === "REJECTED" ? "REJECTED" : "SUBMITTED";
    const reason =
      options.reason?.trim() || "ভুলবশত অনুমোদন করা হয়েছিল — রিভার্স করা হয়েছে।";

    return await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: PAYMENT_INCLUDE,
      });
      if (!payment) throw new Error("পেমেন্ট রেকর্ড খুঁজে পাওয়া যায়নি।");
      if (payment.status !== "APPROVED") {
        throw new Error("শুধুমাত্র অনুমোদিত (APPROVED) পেমেন্ট রিভার্স করা যাবে।");
      }

      const order = payment.order;
      if (!order) throw new Error("সংশ্লিষ্ট অর্ডারটি খুঁজে পাওয়া যায়নি।");

      const commissionReversed = await this.reverseOrderCommissionsTx(
        tx,
        order.id,
        "এই পেমেন্টের কমিশন ইতিমধ্যে মার্কেটারকে পে-আউট করা হয়েছে, তাই অনুমোদন রিভার্স করা যাবে না।"
      );

      const admin = await tx.user.findUnique({ where: { email: adminEmail } });
      const updatedPayment = await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: targetStatus,
          reviewedById: admin?.id || null,
          reviewedAt: new Date(),
          rejectionReason: targetStatus === "REJECTED" ? reason : null,
        },
        include: PAYMENT_INCLUDE,
      });

      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: { status: targetStatus === "REJECTED" ? "PENDING_PAYMENT" : "PAYMENT_REVIEW" },
        include: ORDER_INCLUDE,
      });

      const firstItem = order.items[0];
      if (firstItem?.itemType === "PRODUCT" && firstItem.productId) {
        const product = await tx.product.findUnique({ where: { id: firstItem.productId } });
        if (product && product.productType === "PHYSICAL") {
          await tx.product.update({
            where: { id: product.id },
            data: { stockCount: { increment: 1 } },
          });
        }
      } else if (firstItem?.courseId) {
        await this.revokeEnrollmentIfNoOtherPaidOrderTx(
          tx,
          order.customerId,
          firstItem.courseId,
          order.id
        );
      }

      await this.writeAuditLog(
        adminEmail,
        "PAYMENT_APPROVAL_REVERTED",
        "Payment",
        payment.id,
        `অর্ডার ${order.orderNumber} (TrxID: ${payment.transactionId}) এর ভুল অনুমোদন বাতিল করে "${targetStatus}" করা হয়েছে। কোর্স অ্যাক্সেস প্রত্যাহার${
          commissionReversed > 0 ? ` ও ৳${commissionReversed} কমিশন রিভার্স` : ""
        } করা হয়েছে। কারণ: ${reason}`,
        tx
      );

      return {
        payment: mapPayment(updatedPayment),
        order: mapOrder(updatedOrder),
        commissionReversed,
      };
    });
  }

  static async resolveRejectedPayment(
    paymentId: string,
    data: {
      transactionId?: string;
      senderNumber?: string;
      approveNow?: boolean;
    },
    adminEmail: string
  ) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: PAYMENT_INCLUDE,
    });
    if (!payment) throw new Error("পেমেন্ট রেকর্ড খুঁজে পাওয়া যায়নি।");
    if (payment.status === "APPROVED") {
      throw new Error("এই পেমেন্টটি ইতিমধ্যে অনুমোদিত রয়েছে।");
    }

    const order = payment.order;
    if (!order) throw new Error("সংশ্লিষ্ট অর্ডারটি খুঁজে পাওয়া যায়নি।");
    if (order.status === "PAID") {
      throw new Error("এই অর্ডারের জন্য ইতিমধ্যে আরেকটি পেমেন্ট অনুমোদিত হয়েছে।");
    }

    const nextTrxId = (data.transactionId ?? payment.transactionId).trim().toUpperCase();
    if (nextTrxId.length < 8) {
      throw new Error("সঠিক ট্রানজেকশন আইডি (কমপক্ষে ৮ অক্ষর) প্রদান করুন।");
    }

    const duplicate = await prisma.payment.findFirst({
      where: {
        id: { not: payment.id },
        transactionId: nextTrxId,
        status: { not: "REJECTED" },
      },
    });
    if (duplicate) {
      throw new Error("এই ট্রানজেকশন আইডি (TrxID) ইতিমধ্যে অন্য একটি সক্রিয় পেমেন্টে ব্যবহৃত হয়েছে।");
    }

    const rejectedCollision = await prisma.payment.findFirst({
      where: { id: { not: payment.id }, transactionId: nextTrxId, status: "REJECTED" },
    });

    const updated = await prisma.$transaction(async (tx) => {
      if (rejectedCollision) {
        await tx.payment.update({
          where: { id: rejectedCollision.id },
          data: { transactionId: `${nextTrxId}__REJECTED_${rejectedCollision.id.slice(-4)}` },
        });
      }

      const nextPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          senderNumber: data.senderNumber?.trim() || undefined,
          transactionId: nextTrxId,
          rejectionReason: null,
          status: "SUBMITTED",
        },
        include: PAYMENT_INCLUDE,
      });

      const nextOrder = await tx.order.update({
        where: { id: order.id },
        data: { status: "PAYMENT_REVIEW" },
        include: ORDER_INCLUDE,
      });

      return { nextPayment, nextOrder };
    });

    if (data.approveNow) {
      return await this.approvePayment(payment.id, adminEmail);
    }

    await this.writeAuditLog(
      adminEmail,
      "PAYMENT_ISSUE_RESOLVED",
      "Payment",
      payment.id,
      `অর্ডার ${order.orderNumber} এর সংশোধিত TrxID ${nextTrxId} আপডেট করে পেন্ডিং রিভিউতে পাঠানো হয়েছে।`
    );

    return {
      payment: mapPayment(updated.nextPayment),
      order: mapOrder(updated.nextOrder),
    };
  }

  static async deletePayment(paymentId: string, adminEmail: string) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: PAYMENT_INCLUDE,
    });
    if (!payment) {
      throw new Error("পেমেন্ট রেকর্ড খুঁজে পাওয়া যায়নি।");
    }

    const mapped = mapPayment(payment);
    const order = payment.order;

    await prisma.$transaction(async (tx) => {
      let commissionReversed = 0;
      if (payment.status === "APPROVED" && order) {
        commissionReversed = await this.reverseOrderCommissionsTx(
          tx,
          order.id,
          "এই পেমেন্টের কমিশন ইতিমধ্যে মার্কেটারকে পে-আউট করা হয়েছে, তাই পেমেন্টটি ডিলিট করা যাবে না।"
        );
      }

      await tx.payment.delete({ where: { id: paymentId } });

      if (order) {
        if (payment.status === "APPROVED") {
          const otherApproved = await tx.payment.findFirst({
            where: { orderId: order.id, status: "APPROVED" },
          });
          if (!otherApproved) {
            const hasSubmitted = await tx.payment.findFirst({
              where: { orderId: order.id, status: "SUBMITTED" },
            });
            await tx.order.update({
              where: { id: order.id },
              data: { status: hasSubmitted ? "PAYMENT_REVIEW" : "PENDING_PAYMENT" },
            });
            if (order.items[0]?.courseId) {
              await this.revokeEnrollmentIfNoOtherPaidOrderTx(
                tx,
                order.customerId,
                order.items[0].courseId,
                order.id
              );
            }
          }
        } else if (order.status === "PAYMENT_REVIEW") {
          const hasSubmitted = await tx.payment.findFirst({
            where: { orderId: order.id, status: "SUBMITTED" },
          });
          if (!hasSubmitted) {
            await tx.order.update({
              where: { id: order.id },
              data: { status: "PENDING_PAYMENT" },
            });
          }
        }
      }

      await this.writeAuditLog(
        adminEmail,
        "PAYMENT_DELETED",
        "Payment",
        paymentId,
        `অর্ডার ${mapped.orderNumber} এর পেমেন্ট রেকর্ড (TrxID: ${mapped.transactionId}, ৳${mapped.amount}, স্ট্যাটাস: ${mapped.status}) ডিলিট করা হয়েছে${
          commissionReversed > 0 ? ` এবং ৳${commissionReversed} কমিশন রিভার্স করা হয়েছে` : ""
        }।`,
        tx
      );
    });

    return mapped;
  }

  // --- COMMISSIONS & PAYOUTS ---
  static async getAllCommissions() {
    const rows = await prisma.commission.findMany({
      include: {
        order: { include: { marketer: { include: { user: true } } } },
        marketer: { include: { user: true } },
        course: true,
        product: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapCommission);
  }

  static async deleteCommission(commissionId: string, adminEmail: string) {
    const target = await prisma.commission.findUnique({
      where: { id: commissionId },
      include: {
        order: { include: { marketer: { include: { user: true } } } },
        marketer: { include: { user: true } },
        course: true,
        product: true,
      },
    });
    if (!target) {
      throw new Error("কমিশন রেকর্ড খুঁজে পাওয়া যায়নি।");
    }
    if (target.status === "PAID") {
      throw new Error("ইতিমধ্যে পে-আউট সম্পন্ন হওয়া (PAID) কমিশন ডিলিট করা যাবে না।");
    }

    const mapped = mapCommission(target);
    const amount = toNumber(target.amount);

    await prisma.$transaction(async (tx) => {
      if (target.status === "APPROVED") {
        const marketer = await tx.marketerProfile.findUnique({ where: { id: target.marketerId } });
        if (marketer) {
          await tx.marketerProfile.update({
            where: { id: marketer.id },
            data: {
              currentBalance: Math.max(0, toNumber(marketer.currentBalance) - amount),
              lifetimeEarnings: Math.max(0, toNumber(marketer.lifetimeEarnings) - amount),
              totalConversions: Math.max(0, marketer.totalConversions - 1),
            },
          });
        }
      }

      await tx.payoutItem.deleteMany({ where: { commissionId } });
      await tx.commission.delete({ where: { id: commissionId } });

      await this.writeAuditLog(
        adminEmail,
        "COMMISSION_DELETED",
        "Commission",
        commissionId,
        `অর্ডার ${mapped.orderNumber} এর ৳${mapped.amount} কমিশন (${mapped.status}) লেজার থেকে ডিলিট করা হয়েছে।`,
        tx
      );
    });

    return mapped;
  }

  static async getMarketerCommissions(marketerId: string) {
    const rows = await prisma.commission.findMany({
      where: { marketerId },
      include: {
        order: { include: { marketer: { include: { user: true } } } },
        marketer: { include: { user: true } },
        course: true,
        product: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapCommission);
  }

  static async getMarketerClicks(marketerId: string) {
    const rows = await prisma.affiliateClick.findMany({
      where: { marketerId },
      include: { course: true, product: true },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapClick);
  }

  static async getMarketerPayouts(marketerId: string) {
    const rows = await prisma.payout.findMany({
      where: { marketerId },
      include: PAYOUT_INCLUDE,
      orderBy: { requestedAt: "desc" },
    });
    return rows.map(mapPayout);
  }

  static async requestPayout(data: {
    marketerId: string;
    amount: number;
    method: "BKASH" | "NAGAD" | "BANK_TRANSFER";
    destinationNumber: string;
  }) {
    const created = await prisma.$transaction(async (tx) => {
      const marketer = await tx.marketerProfile.findUnique({ where: { id: data.marketerId } });
      if (!marketer) throw new Error("মার্কেটার প্রোফাইল পাওয়া যায়নি");

      const currentBalance = toNumber(marketer.currentBalance);
      if (currentBalance < 500) {
        throw new Error(
          `ন্যূনতম উত্তোলনের পরিমাণ ৫০০ টাকা। আপনার বর্তমান ব্যালেন্স ৳${currentBalance}।`
        );
      }

      if (Number(data.amount) !== currentBalance) {
        throw new Error(
          `আপনাকে আপনার সম্পূর্ণ ব্যালেন্স (৳${currentBalance}) একবারে উত্তোলন করতে হবে, যাতে কোর্স ট্রানজেকশন আইডি ও অডিট নির্ভুল থাকে।`
        );
      }

      const approvedCommissions = await tx.commission.findMany({
        where: { marketerId: marketer.id, status: "APPROVED" },
        select: { id: true },
      });

      await tx.marketerProfile.update({
        where: { id: marketer.id },
        data: {
          currentBalance: 0,
          pendingBalance: { increment: currentBalance },
        },
      });

      const payoutNumber = `PO-${Date.now().toString().slice(-6)}-${Math.random()
        .toString(36)
        .slice(2, 5)
        .toUpperCase()}`;

      return await tx.payout.create({
        data: {
          payoutNumber,
          marketerId: marketer.id,
          amount: currentBalance,
          method: data.method,
          destinationNumber: data.destinationNumber.trim(),
          status: "REQUESTED",
          payoutItems:
            approvedCommissions.length > 0
              ? {
                  create: approvedCommissions.map((c) => ({ commissionId: c.id })),
                }
              : undefined,
        },
        include: PAYOUT_INCLUDE,
      });
    });

    return mapPayout(created);
  }

  static async getAllPayouts() {
    const rows = await prisma.payout.findMany({
      include: PAYOUT_INCLUDE,
      orderBy: { requestedAt: "desc" },
    });
    return rows.map(mapPayout);
  }

  static async completePayout(payoutId: string, reference: string, adminEmail: string) {
    const updated = await prisma.$transaction(async (tx) => {
      const payout = await tx.payout.findUnique({
        where: { id: payoutId },
        include: { payoutItems: true, marketer: true },
      });
      if (!payout) throw new Error("Payout not found");
      if (payout.status === "PAID") throw new Error("Payout already settled");
      if (payout.status === "REJECTED") {
        throw new Error(
          "বাতিলকৃত পে-আউট সরাসরি নিষ্পত্তি করা যাবে না, অনুগ্রহ করে সমাধান ও অনুমোদন ব্যবহার করুন।"
        );
      }

      const payoutAmount = toNumber(payout.amount);
      if (payout.marketer) {
        await tx.marketerProfile.update({
          where: { id: payout.marketerId },
          data: {
            pendingBalance: Math.max(0, toNumber(payout.marketer.pendingBalance) - payoutAmount),
            paidEarnings: { increment: payoutAmount },
          },
        });
      }

      const admin = await tx.user.findUnique({ where: { email: adminEmail } });
      const nextPayout = await tx.payout.update({
        where: { id: payoutId },
        data: {
          status: "PAID",
          transactionReference: reference.trim(),
          adminNotes: null,
          processedAt: new Date(),
          processedById: admin?.id || null,
        },
        include: PAYOUT_INCLUDE,
      });

      if (payout.payoutItems.length > 0) {
        await tx.commission.updateMany({
          where: { id: { in: payout.payoutItems.map((pi) => pi.commissionId) } },
          data: { status: "PAID", paidAt: new Date() },
        });
      }

      await this.writeAuditLog(
        adminEmail,
        "PAYOUT_COMPLETED",
        "Payout",
        payout.id,
        `পে-আউট ${payout.payoutNumber} (৳${payoutAmount}) সম্পন্ন করা হয়েছে। রেফারেন্স: ${reference.trim()}`,
        tx
      );

      return nextPayout;
    });

    return mapPayout(updated);
  }

  static async rejectPayout(payoutId: string, reason: string, adminEmail: string) {
    const updated = await prisma.$transaction(async (tx) => {
      const payout = await tx.payout.findUnique({
        where: { id: payoutId },
        include: { marketer: true },
      });
      if (!payout) throw new Error("পে-আউট রিকোয়েস্ট খুঁজে পাওয়া যায়নি।");
      if (payout.status === "PAID") {
        throw new Error("পরিশোধিত পে-আউট সরাসরি বাতিল করা যাবে না, অনুগ্রহ করে রিভার্স ব্যবহার করুন।");
      }
      if (payout.status === "REJECTED") {
        throw new Error("এই পে-আউট রিকোয়েস্টটি ইতিমধ্যে বাতিলকৃত রয়েছে।");
      }

      const payoutAmount = toNumber(payout.amount);
      if (payout.marketer) {
        await tx.marketerProfile.update({
          where: { id: payout.marketerId },
          data: {
            pendingBalance: Math.max(0, toNumber(payout.marketer.pendingBalance) - payoutAmount),
            currentBalance: { increment: payoutAmount },
          },
        });
      }

      const admin = await tx.user.findUnique({ where: { email: adminEmail } });
      const nextPayout = await tx.payout.update({
        where: { id: payoutId },
        data: {
          status: "REJECTED",
          adminNotes: reason.trim(),
          processedAt: new Date(),
          processedById: admin?.id || null,
        },
        include: PAYOUT_INCLUDE,
      });

      await this.writeAuditLog(
        adminEmail,
        "PAYOUT_REJECTED",
        "Payout",
        payout.id,
        `পে-আউট ${payout.payoutNumber} (৳${payoutAmount}) বাতিল করা হয়েছে। কারণ: ${reason}`,
        tx
      );

      return nextPayout;
    });

    return mapPayout(updated);
  }

  static async revertPayoutApproval(
    payoutId: string,
    options: { targetStatus?: "REQUESTED" | "REJECTED"; reason?: string },
    adminEmail: string
  ) {
    const targetStatus: "REQUESTED" | "REJECTED" =
      options.targetStatus === "REJECTED" ? "REJECTED" : "REQUESTED";
    const reason =
      options.reason?.trim() || "ভুলবশত পরিশোধিত হিসেবে অনুমোদন করা হয়েছিল।";

    const updated = await prisma.$transaction(async (tx) => {
      const payout = await tx.payout.findUnique({
        where: { id: payoutId },
        include: { marketer: true, payoutItems: true },
      });
      if (!payout) throw new Error("পে-আউট রেকর্ড খুঁজে পাওয়া যায়নি।");
      if (payout.status !== "PAID") {
        throw new Error("শুধুমাত্র পরিশোধিত (PAID) পে-আউট রিভার্স করা যাবে।");
      }

      const payoutAmount = toNumber(payout.amount);
      if (payout.marketer) {
        await tx.marketerProfile.update({
          where: { id: payout.marketerId },
          data: {
            paidEarnings: Math.max(0, toNumber(payout.marketer.paidEarnings) - payoutAmount),
            pendingBalance:
              targetStatus === "REQUESTED" ? { increment: payoutAmount } : undefined,
            currentBalance:
              targetStatus === "REJECTED" ? { increment: payoutAmount } : undefined,
          },
        });
      }

      if (payout.payoutItems.length > 0) {
        await tx.commission.updateMany({
          where: { id: { in: payout.payoutItems.map((pi) => pi.commissionId) } },
          data: { status: "APPROVED", paidAt: null },
        });
      }

      const nextPayout = await tx.payout.update({
        where: { id: payoutId },
        data: {
          status: targetStatus,
          transactionReference: null,
          adminNotes: targetStatus === "REJECTED" ? reason : null,
          processedAt: targetStatus === "REJECTED" ? new Date() : null,
        },
        include: PAYOUT_INCLUDE,
      });

      await this.writeAuditLog(
        adminEmail,
        "PAYOUT_APPROVAL_REVERTED",
        "Payout",
        payout.id,
        `পে-আউট ${payout.payoutNumber} (৳${payoutAmount}) এর অনুমোদন রিভার্স করে "${targetStatus}" করা হয়েছে। কারণ: ${reason}`,
        tx
      );

      return nextPayout;
    });

    return mapPayout(updated);
  }

  static async resolveRejectedPayout(
    payoutId: string,
    data: {
      destinationNumber?: string;
      reference?: string;
      approveNow?: boolean;
    },
    adminEmail: string
  ) {
    await prisma.$transaction(async (tx) => {
      const payout = await tx.payout.findUnique({
        where: { id: payoutId },
        include: { marketer: true },
      });
      if (!payout) throw new Error("পে-আউট রেকর্ড খুঁজে পাওয়া যায়নি।");
      if (payout.status === "PAID") {
        throw new Error("এই পে-আউটটি ইতিমধ্যে পরিশোধিত রয়েছে।");
      }

      const payoutAmount = toNumber(payout.amount);
      if (payout.status === "REJECTED") {
        if (payout.marketer) {
          const curBal = toNumber(payout.marketer.currentBalance);
          if (curBal < payoutAmount) {
            throw new Error(
              `মার্কেটারের বর্তমান ব্যালেন্স (৳${curBal}) এই পে-আউট (৳${payoutAmount}) পুনরায় সক্রিয় করার জন্য পর্যাপ্ত নয়।`
            );
          }
          await tx.marketerProfile.update({
            where: { id: payout.marketerId },
            data: {
              currentBalance: { decrement: payoutAmount },
              pendingBalance: { increment: payoutAmount },
            },
          });
        }
        await tx.payout.update({
          where: { id: payoutId },
          data: {
            status: "REQUESTED",
            adminNotes: null,
            processedAt: null,
          },
        });
      }

      if (data.destinationNumber?.trim()) {
        await tx.payout.update({
          where: { id: payoutId },
          data: { destinationNumber: data.destinationNumber.trim() },
        });
      }
    });

    if (data.approveNow) {
      if (!data.reference?.trim()) {
        throw new Error("পে-আউট অনুমোদন করতে bKash/Bank ট্রানজেকশন রেফারেন্স প্রদান করুন।");
      }
      return await this.completePayout(payoutId, data.reference.trim(), adminEmail);
    }

    const updated = await prisma.payout.findUnique({
      where: { id: payoutId },
      include: PAYOUT_INCLUDE,
    });
    if (!updated) throw new Error("পে-আউট রেকর্ড খুঁজে পাওয়া যায়নি।");

    await this.writeAuditLog(
      adminEmail,
      "PAYOUT_ISSUE_RESOLVED",
      "Payout",
      payoutId,
      `পে-আউট ${updated.payoutNumber} এর তথ্য সংশোধন করে পেন্ডিং রিকোয়েস্টে পাঠানো হয়েছে।`
    );

    return mapPayout(updated);
  }

  static async deletePayout(payoutId: string, adminEmail: string) {
    const target = await prisma.payout.findUnique({
      where: { id: payoutId },
      include: PAYOUT_INCLUDE,
    });
    if (!target) {
      throw new Error("পে-আউট রেকর্ড খুঁজে পাওয়া যায়নি।");
    }

    const mapped = mapPayout(target);
    const amount = toNumber(target.amount);

    await prisma.$transaction(async (tx) => {
      const marketer = await tx.marketerProfile.findUnique({ where: { id: target.marketerId } });
      if (marketer) {
        if (target.status === "PAID") {
          await tx.marketerProfile.update({
            where: { id: marketer.id },
            data: {
              paidEarnings: Math.max(0, toNumber(marketer.paidEarnings) - amount),
              currentBalance: { increment: amount },
            },
          });
        } else if (target.status === "REQUESTED" || target.status === "PROCESSING") {
          await tx.marketerProfile.update({
            where: { id: marketer.id },
            data: {
              pendingBalance: Math.max(0, toNumber(marketer.pendingBalance) - amount),
              currentBalance: { increment: amount },
            },
          });
        }
      }

      if (target.payoutItems.length > 0) {
        await tx.commission.updateMany({
          where: { id: { in: target.payoutItems.map((pi) => pi.commissionId) } },
          data: { status: "APPROVED", paidAt: null },
        });
      }

      await tx.payoutItem.deleteMany({ where: { payoutId } });
      await tx.payout.delete({ where: { id: payoutId } });

      await this.writeAuditLog(
        adminEmail,
        "PAYOUT_DELETED",
        "Payout",
        payoutId,
        `পে-আউট ${mapped.payoutNumber} (৳${mapped.amount}, স্ট্যাটাস: ${mapped.status}) ডিলিট করা হয়েছে।`,
        tx
      );
    });

    return mapped;
  }

  // --- HOMEPAGE SETTINGS & VIDEO ---
  static extractYouTubeEmbedUrl(url: string): string {
    if (!url || !url.trim()) return "";
    const cleanUrl = url.trim();
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([^#\&\?]*).*/;
    const match = cleanUrl.match(regExp);

    if (match && match[2] && match[2].length === 11) {
      return `https://www.youtube-nocookie.com/embed/${match[2]}?autoplay=1&rel=0`;
    }

    if (cleanUrl.includes("/embed/")) {
      return cleanUrl.includes("autoplay=1")
        ? cleanUrl
        : `${cleanUrl}${cleanUrl.includes("?") ? "&" : "?"}autoplay=1&rel=0`;
    }

    return cleanUrl;
  }

  static async getHomepageSettings(): Promise<MockPlatformSettings> {
    const row = await prisma.platformSetting.findUnique({
      where: { key: HOMEPAGE_SETTINGS_KEY },
    });

    if (!row) {
      return DEFAULT_HOMEPAGE_SETTINGS;
    }

    try {
      const parsed = JSON.parse(row.value) as Partial<MockPlatformSettings>;
      return {
        video: {
          ...DEFAULT_HOMEPAGE_SETTINGS.video,
          ...(parsed.video || {}),
        },
        stats: {
          ...DEFAULT_HOMEPAGE_SETTINGS.stats,
          ...(parsed.stats || {}),
        },
        dashboardAnalytics: {
          ...DEFAULT_HOMEPAGE_SETTINGS.dashboardAnalytics!,
          ...(parsed.dashboardAnalytics || {}),
        },
      };
    } catch {
      return DEFAULT_HOMEPAGE_SETTINGS;
    }
  }

  static async updateHomepageSettings(
    data: {
      video?: Partial<MockPlatformSettings["video"]>;
      stats?: Partial<MockPlatformSettings["stats"]>;
      dashboardAnalytics?: Partial<NonNullable<MockPlatformSettings["dashboardAnalytics"]>>;
    },
    actorEmail?: string
  ): Promise<MockPlatformSettings> {
    const current = await this.getHomepageSettings();

    let newEmbedUrl = current.video.embedUrl;
    if (data.video?.videoUrl) {
      newEmbedUrl = this.extractYouTubeEmbedUrl(data.video.videoUrl);
    } else if (data.video?.embedUrl) {
      newEmbedUrl = data.video.embedUrl;
    }

    const nextSettings: MockPlatformSettings = {
      ...current,
      video: {
        ...current.video,
        ...(data.video || {}),
        embedUrl: newEmbedUrl,
      },
      stats: {
        ...current.stats,
        ...(data.stats || {}),
      },
      dashboardAnalytics: {
        ...DEFAULT_HOMEPAGE_SETTINGS.dashboardAnalytics!,
        ...(current.dashboardAnalytics || {}),
        ...(data.dashboardAnalytics || {}),
      },
    };

    await prisma.platformSetting.upsert({
      where: { key: HOMEPAGE_SETTINGS_KEY },
      update: {
        value: JSON.stringify(nextSettings),
        type: "json",
      },
      create: {
        key: HOMEPAGE_SETTINGS_KEY,
        value: JSON.stringify(nextSettings),
        type: "json",
        description: "Homepage hero video, counter stats, and dashboard analytics controls",
      },
    });

    await this.writeAuditLog(
      actorEmail,
      "UPDATE_HOMEPAGE_SETTINGS",
      "PlatformSetting",
      "homepage_settings",
      `হোমপেজ ভিডিও ও কাউন্টার সেটিংস আপডেট করা হয়েছে (ম্যানুয়াল মোড: ${
        nextSettings.stats.isManual ? "অন" : "অফ"
      })`
    );

    return nextSettings;
  }

  // --- STATS & OVERVIEWS ---
  static async getPlatformStats() {
    const [
      totalAffiliates,
      paidOrderAgg,
      paidPayoutAgg,
      totalAvailableCourses,
      settings,
    ] = await Promise.all([
      prisma.marketerProfile.count({ where: { status: "APPROVED" } }),
      prisma.order.aggregate({
        where: { status: "PAID" },
        _count: { id: true },
        _sum: { totalAmount: true },
      }),
      prisma.payout.aggregate({
        where: { status: "PAID" },
        _sum: { amount: true },
      }),
      prisma.course.count({ where: { status: "PUBLISHED" } }),
      this.getHomepageSettings(),
    ]);

    const statsSettings = settings.stats;
    return {
      totalAffiliates,
      totalSales: paidOrderAgg._count.id,
      totalRevenue: toNumber(paidOrderAgg._sum.totalAmount),
      totalCommissionPaid: toNumber(paidPayoutAgg._sum.amount),
      totalAvailableCourses,
      isManual: statsSettings?.isManual ?? false,
      manualAffiliates: statsSettings?.manualAffiliates ?? 0,
      manualSales: statsSettings?.manualSales ?? 0,
      manualCommissionPaid: statsSettings?.manualCommissionPaid ?? 0,
      manualAvailableCourses: statsSettings?.manualAvailableCourses ?? totalAvailableCourses,
    };
  }

  static async getAdminOverviewStats() {
    const [
      totalOrders,
      paidOrderAgg,
      pendingPaymentsCount,
      pendingApplicationsCount,
      pendingPayoutsCount,
      activeMarketersCount,
      marketerAgg,
      clicksCount,
      commissionAgg,
      settings,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.aggregate({
        where: { status: "PAID" },
        _count: { id: true },
        _sum: { totalAmount: true },
      }),
      prisma.payment.count({ where: { status: "SUBMITTED" } }),
      prisma.affiliateApplication.count({ where: { status: "PENDING" } }),
      prisma.payout.count({ where: { status: "REQUESTED" } }),
      prisma.marketerProfile.count({ where: { status: "APPROVED" } }),
      prisma.marketerProfile.aggregate({
        _sum: { totalClicks: true, totalConversions: true },
      }),
      prisma.affiliateClick.count(),
      prisma.commission.aggregate({ _sum: { amount: true } }),
      this.getHomepageSettings(),
    ]);

    const manualAnalytics = settings.dashboardAnalytics;
    const isManual = manualAnalytics?.isManual ?? false;

    const totalClicks =
      isManual && manualAnalytics?.totalClicks !== undefined
        ? manualAnalytics.totalClicks
        : (marketerAgg._sum.totalClicks || 0) + clicksCount;

    const totalConversions =
      isManual && manualAnalytics?.totalConversions !== undefined
        ? manualAnalytics.totalConversions
        : marketerAgg._sum.totalConversions || paidOrderAgg._count.id;

    return {
      totalRevenue: toNumber(paidOrderAgg._sum.totalAmount),
      totalOrders,
      paidOrdersCount: paidOrderAgg._count.id,
      pendingPaymentsCount,
      pendingApplicationsCount,
      pendingPayoutsCount,
      activeMarketersCount,
      totalClicks,
      totalConversions,
      totalCommissionGenerated: toNumber(commissionAgg._sum.amount),
    };
  }

  static async getAdminAnalyticsData(): Promise<AdminAnalyticsData> {
    const [courses, paidOrders, marketerAgg, clicksCount, settings] = await Promise.all([
      prisma.course.findMany({ include: { category: true } }),
      prisma.order.findMany({
        where: { status: "PAID" },
        include: { items: true },
      }),
      prisma.marketerProfile.aggregate({
        _sum: { totalClicks: true, totalConversions: true },
      }),
      prisma.affiliateClick.count(),
      this.getHomepageSettings(),
    ]);

    const courseStats: Record<
      string,
      { sales: number; revenue: number; affiliateSales: number }
    > = {};
    for (const c of courses) {
      courseStats[c.id] = { sales: 0, revenue: 0, affiliateSales: 0 };
    }

    for (const order of paidOrders) {
      const firstItem = order.items[0];
      const cid = firstItem?.courseId;
      if (!cid) continue;
      if (!courseStats[cid]) {
        courseStats[cid] = { sales: 0, revenue: 0, affiliateSales: 0 };
      }
      courseStats[cid].sales += 1;
      courseStats[cid].revenue += toNumber(order.totalAmount);
      if (order.marketerId) {
        courseStats[cid].affiliateSales += 1;
      }
    }

    const courseGradients = [
      "from-blue-600 to-indigo-600",
      "from-emerald-500 to-teal-600",
      "from-purple-500 to-violet-600",
      "from-amber-500 to-orange-600",
      "from-rose-500 to-red-600",
      "from-cyan-500 to-blue-600",
    ];

    const mappedCourses = courses.map((c) => {
      const stat = courseStats[c.id] || { sales: 0, revenue: 0, affiliateSales: 0 };
      return {
        id: c.id,
        name: c.titleBn || c.title,
        category: c.category?.nameBn || "প্রফেশনাল",
        sales: stat.sales,
        revenue: stat.revenue,
        affiliateSales: stat.affiliateSales,
      };
    });

    mappedCourses.sort((a, b) => b.revenue - a.revenue || b.sales - a.sales);

    const maxCourseRev = Math.max(...mappedCourses.map((c) => c.revenue), 0);
    const topCourses: TopCourseItem[] = mappedCourses.slice(0, 5).map((c, idx) => ({
      id: c.id,
      name: c.name,
      category: c.category,
      sales: c.sales,
      revenue: c.revenue,
      percentage:
        maxCourseRev > 0 ? Math.min(100, Math.round((c.revenue / maxCourseRev) * 100)) : 0,
      color: courseGradients[idx % courseGradients.length],
    }));

    const top1 = mappedCourses[0];
    const affiliateShare =
      top1 && top1.sales > 0 ? Math.round((top1.affiliateSales / top1.sales) * 100) : 0;

    const bestPerformer =
      top1 && top1.sales > 0
        ? {
            title: top1.name.length > 25 ? top1.name.substring(0, 22) + "..." : top1.name,
            sales: top1.sales,
            affiliateShare,
          }
        : {
            title: top1
              ? top1.name.length > 25
                ? top1.name.substring(0, 22) + "..."
                : top1.name
              : "—",
            sales: 0,
            affiliateShare: 0,
          };

    let points7d: AdminChartPoint[] = [
      { label: "শনি", revenue: 0, commission: 0, orders: 0 },
      { label: "রবি", revenue: 0, commission: 0, orders: 0 },
      { label: "সোম", revenue: 0, commission: 0, orders: 0 },
      { label: "মঙ্গল", revenue: 0, commission: 0, orders: 0 },
      { label: "বুধ", revenue: 0, commission: 0, orders: 0 },
      { label: "বৃহস্পতি", revenue: 0, commission: 0, orders: 0 },
      { label: "শুক্র", revenue: 0, commission: 0, orders: 0 },
    ];

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    for (const order of paidOrders) {
      if (order.createdAt.getTime() < sevenDaysAgo) continue;
      // Offset UTC+6 for Bangladesh Standard Time
      const bstDate = new Date(order.createdAt.getTime() + 6 * 60 * 60 * 1000);
      const dayOfWeek = bstDate.getUTCDay(); // 0: Sun .. 6: Sat
      const mappedDayIdx = (dayOfWeek + 1) % 7; // 0: Sat .. 6: Fri
      const pt = points7d[mappedDayIdx];
      if (pt) {
        pt.revenue += toNumber(order.totalAmount);
        pt.commission += toNumber(order.items[0]?.commissionAmount);
        pt.orders += 1;
      }
    }

    const manualAnalytics = settings.dashboardAnalytics;
    const isManual = manualAnalytics?.isManual ?? false;

    let base7dTurnover: number;
    let base7dPayout: number;
    let base7dOrders: number;

    if (isManual && manualAnalytics?.summaryTurnover7d !== undefined) {
      base7dTurnover = manualAnalytics.summaryTurnover7d;
      base7dPayout = manualAnalytics.summaryPayout7d ?? Math.round(base7dTurnover * 0.2);
      base7dOrders =
        manualAnalytics.summaryOrders7d ??
        (base7dTurnover > 0 ? Math.max(1, Math.round(base7dTurnover / 2000)) : 0);

      const curSum = points7d.reduce((s, p) => s + p.revenue, 0);
      if (curSum > 0) {
        const scale = base7dTurnover / curSum;
        points7d = points7d.map((p) => ({
          ...p,
          revenue: Math.round(p.revenue * scale),
          commission: Math.round(p.commission * scale),
          orders: Math.max(1, Math.round(p.orders * scale)),
        }));
      }
    } else {
      base7dTurnover = points7d.reduce((s, p) => s + p.revenue, 0);
      base7dPayout = points7d.reduce((s, p) => s + p.commission, 0);
      base7dOrders = points7d.reduce((s, p) => s + p.orders, 0);
    }

    const points30d: AdminChartPoint[] = [
      {
        label: "সপ্তাহ ১",
        revenue: points7d[0].revenue + points7d[1].revenue,
        commission: points7d[0].commission + points7d[1].commission,
        orders: points7d[0].orders + points7d[1].orders,
      },
      {
        label: "সপ্তাহ ২",
        revenue: points7d[2].revenue + points7d[3].revenue,
        commission: points7d[2].commission + points7d[3].commission,
        orders: points7d[2].orders + points7d[3].orders,
      },
      {
        label: "সপ্তাহ ৩",
        revenue: points7d[4].revenue,
        commission: points7d[4].commission,
        orders: points7d[4].orders,
      },
      {
        label: "সপ্তাহ ৪",
        revenue: points7d[5].revenue + points7d[6].revenue,
        commission: points7d[5].commission + points7d[6].commission,
        orders: points7d[5].orders + points7d[6].orders,
      },
    ];

    const base30dTurnover = points30d.reduce((s, p) => s + p.revenue, 0);
    const base30dPayout = points30d.reduce((s, p) => s + p.commission, 0);
    const base30dOrders = points30d.reduce((s, p) => s + p.orders, 0);

    const pointsYear: AdminChartPoint[] = [
      {
        label: "জানু-মার্চ",
        revenue: Math.round(base30dTurnover * 0.78),
        commission: Math.round(base30dPayout * 0.78),
        orders: Math.round(base30dOrders * 0.77),
      },
      {
        label: "এপ্রিল-জুন",
        revenue: Math.round(base30dTurnover * 1.17),
        commission: Math.round(base30dPayout * 1.17),
        orders: Math.round(base30dOrders * 1.19),
      },
      {
        label: "জুলাই-সেপ্টে",
        revenue: Math.round(base30dTurnover * 1.41),
        commission: Math.round(base30dPayout * 1.41),
        orders: Math.round(base30dOrders * 1.44),
      },
      {
        label: "অক্টো-ডিসে",
        revenue: Math.round(base30dTurnover * 1.55),
        commission: Math.round(base30dPayout * 1.55),
        orders: Math.round(base30dOrders * 1.58),
      },
    ];

    const baseYearTurnover = pointsYear.reduce((s, p) => s + p.revenue, 0);
    const baseYearPayout = pointsYear.reduce((s, p) => s + p.commission, 0);
    const baseYearOrders = pointsYear.reduce((s, p) => s + p.orders, 0);

    const chartDatasets = {
      "7d": {
        summaryTurnover: base7dTurnover,
        summaryPayout: base7dPayout,
        summaryOrders: base7dOrders,
        growthText: base7dTurnover > 0 ? "+১৮.২% প্রবৃদ্ধি" : "০% প্রবৃদ্ধি",
        payoutNote: `গড় ${
          base7dTurnover > 0 ? Math.round((base7dPayout / base7dTurnover) * 100) : 20
        }% কমিশন বণ্টন`,
        conversionRateText: `কনভার্সন রেট ${base7dOrders > 0 ? "৪.৮%" : "০.০%"}`,
        points: points7d,
      },
      "30d": {
        summaryTurnover: base30dTurnover,
        summaryPayout: base30dPayout,
        summaryOrders: base30dOrders,
        growthText: base30dTurnover > 0 ? "+২৪.৫% প্রবৃদ্ধি" : "০% প্রবৃদ্ধি",
        payoutNote: `গড় ${
          base30dTurnover > 0 ? Math.round((base30dPayout / base30dTurnover) * 100) : 20
        }% কমিশন বণ্টন`,
        conversionRateText: `কনভার্সন রেট ${base30dOrders > 0 ? "৫.২%" : "০.০%"}`,
        points: points30d,
      },
      year: {
        summaryTurnover: baseYearTurnover,
        summaryPayout: baseYearPayout,
        summaryOrders: baseYearOrders,
        growthText: baseYearTurnover > 0 ? "+৫২.০% বার্ষিক প্রবৃদ্ধি" : "০% প্রবৃদ্ধি",
        payoutNote: `গড় ${
          baseYearTurnover > 0 ? Math.round((baseYearPayout / baseYearTurnover) * 100) : 20
        }% কমিশন বণ্টন`,
        conversionRateText: `কনভার্সন রেট ${baseYearOrders > 0 ? "৫.৫%" : "০.০%"}`,
        points: pointsYear,
      },
    };

    const totalClicks =
      isManual && manualAnalytics?.totalClicks !== undefined
        ? manualAnalytics.totalClicks
        : (marketerAgg._sum.totalClicks || 0) + clicksCount;

    const totalConversions =
      isManual && manualAnalytics?.totalConversions !== undefined
        ? manualAnalytics.totalConversions
        : marketerAgg._sum.totalConversions || paidOrders.length;

    const conversionRate =
      totalClicks > 0 ? ((totalConversions / totalClicks) * 100).toFixed(1) : "0.0";

    return {
      chartDatasets,
      topCourses,
      bestPerformer,
      totalClicks,
      totalConversions,
      conversionRate,
    };
  }

  static async getStudentDashboardData(userId: string) {
    const [enrollments, orders, payments] = await Promise.all([
      prisma.enrollment.findMany({
        where: { customerId: userId, status: "ACTIVE" },
        include: { course: { include: COURSE_INCLUDE } },
        orderBy: { enrolledAt: "desc" },
      }),
      prisma.order.findMany({
        where: { customerId: userId },
        include: ORDER_INCLUDE,
        orderBy: { createdAt: "desc" },
      }),
      prisma.payment.findMany({
        where: { order: { customerId: userId } },
        include: PAYMENT_INCLUDE,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return {
      enrolledCourses: enrollments.map((e) => ({
        ...mapCourse(e.course),
        enrolledAt: e.enrolledAt.toISOString(),
      })),
      orders: orders.map(mapOrder),
      payments: payments.map(mapPayment),
    };
  }

  static async hasCourseAccess(userId: string, courseId: string): Promise<boolean> {
    const enrollment = await prisma.enrollment.findFirst({
      where: { customerId: userId, courseId, status: "ACTIVE" },
      select: { id: true },
    });
    return Boolean(enrollment);
  }

  // --- TESTIMONIALS ---
  static async getTestimonials(onlyPublished = false): Promise<MockTestimonial[]> {
    const rows = await prisma.testimonial.findMany({
      where: onlyPublished ? { isPublished: true } : undefined,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return rows.map(mapTestimonial);
  }

  static async getTestimonialById(id: string): Promise<MockTestimonial | null> {
    const row = await prisma.testimonial.findUnique({ where: { id } });
    return row ? mapTestimonial(row) : null;
  }

  static async createTestimonial(
    data: {
      name: string;
      avatar?: string;
      roleBn: string;
      quoteBn: string;
      earningsText?: string;
      rating?: number;
      isPublished?: boolean;
      sortOrder?: number;
    },
    actorEmail?: string
  ): Promise<MockTestimonial> {
    const count = await prisma.testimonial.count();
    const created = await prisma.testimonial.create({
      data: {
        name: (data.name || "").trim(),
        avatarUrl: (data.avatar || "").trim() || DEFAULT_AVATAR,
        roleBn: (data.roleBn || "").trim(),
        quoteBn: (data.quoteBn || "").trim(),
        earningsText: (data.earningsText || "").trim() || null,
        rating: Number(data.rating) || 5,
        isPublished: data.isPublished !== undefined ? Boolean(data.isPublished) : true,
        sortOrder: Number(data.sortOrder) || count + 1,
      },
    });

    await this.writeAuditLog(
      actorEmail || "admin@skilljobs.com",
      "TESTIMONIAL_CREATED",
      "Testimonial",
      created.id,
      `নতুন রিভিউ/টেস্টিমোনিয়াল যুক্ত করা হয়েছে: ${created.name} (${created.roleBn})`
    );

    return mapTestimonial(created);
  }

  static async updateTestimonial(
    id: string,
    data: Partial<MockTestimonial>,
    actorEmail?: string
  ): Promise<MockTestimonial> {
    const existing = await prisma.testimonial.findUnique({ where: { id } });
    if (!existing) {
      throw new Error("রিভিউটি পাওয়া যায়নি।");
    }

    const updated = await prisma.testimonial.update({
      where: { id },
      data: {
        name: data.name !== undefined ? data.name.trim() : undefined,
        avatarUrl: data.avatar !== undefined ? data.avatar.trim() || DEFAULT_AVATAR : undefined,
        roleBn: data.roleBn !== undefined ? data.roleBn.trim() : undefined,
        quoteBn: data.quoteBn !== undefined ? data.quoteBn.trim() : undefined,
        earningsText:
          data.earningsText !== undefined ? data.earningsText.trim() || null : undefined,
        rating: data.rating !== undefined ? Number(data.rating) : undefined,
        isPublished: data.isPublished !== undefined ? Boolean(data.isPublished) : undefined,
        sortOrder: data.sortOrder !== undefined ? Number(data.sortOrder) : undefined,
      },
    });

    await this.writeAuditLog(
      actorEmail || "admin@skilljobs.com",
      "TESTIMONIAL_UPDATED",
      "Testimonial",
      id,
      `রিভিউ/টেস্টিমোনিয়াল আপডেট করা হয়েছে: ${updated.name}`
    );

    return mapTestimonial(updated);
  }

  static async deleteTestimonial(id: string, actorEmail?: string): Promise<boolean> {
    const existing = await prisma.testimonial.findUnique({ where: { id } });
    if (!existing) {
      throw new Error("রিভিউটি পাওয়া যায়নি।");
    }

    await prisma.testimonial.delete({ where: { id } });

    await this.writeAuditLog(
      actorEmail || "admin@skilljobs.com",
      "TESTIMONIAL_DELETED",
      "Testimonial",
      id,
      `রিভিউ/টেস্টিমোনিয়াল মুছে ফেলা হয়েছে: ${existing.name}`
    );

    return true;
  }

  // --- FAQS & AUDIT LOGS & MAINTENANCE ---
  static async getFaqs() {
    let rows = await prisma.fAQ.findMany({
      where: { isPublished: true },
      orderBy: { sortOrder: "asc" },
    });

    if (rows.length === 0) {
      await prisma.fAQ.createMany({ data: DEFAULT_FAQS });
      rows = await prisma.fAQ.findMany({
        where: { isPublished: true },
        orderBy: { sortOrder: "asc" },
      });
    }

    return rows.map((f) => ({
      id: f.id,
      questionBn: f.questionBn,
      answerBn: f.answerBn,
    }));
  }

  static async getAuditLogs() {
    const rows = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return rows.map(mapAuditLog);
  }

  static async cleanAllData(adminEmail?: string) {
    await prisma.$transaction(async (tx) => {
      await tx.payoutItem.deleteMany();
      await tx.payout.deleteMany();
      await tx.commission.deleteMany();
      await tx.enrollment.deleteMany();
      await tx.payment.deleteMany();
      await tx.orderItem.deleteMany();
      await tx.order.deleteMany();
      await tx.affiliateClick.deleteMany();
      await tx.affiliateLink.deleteMany();
      await tx.commissionRule.deleteMany();
      await tx.courseLesson.deleteMany();
      await tx.courseModule.deleteMany();
      await tx.course.deleteMany();
      await tx.product.deleteMany();
      await tx.testimonial.deleteMany();
      await tx.affiliateApplication.deleteMany();
      await tx.marketerProfile.deleteMany();
      await tx.passwordResetToken.deleteMany();
      await tx.notification.deleteMany();
      await tx.contactMessage.deleteMany();
      await tx.auditLog.deleteMany();
      await tx.user.deleteMany({
        where: { role: { not: "ADMIN" } },
      });
      await tx.platformSetting.deleteMany({
        where: { key: HOMEPAGE_SETTINGS_KEY },
      });

      if (adminEmail) {
        await this.writeAuditLog(
          adminEmail,
          "SYSTEM_DATA_RESET",
          "Database",
          undefined,
          "ডাটাবেজের সকল পরীক্ষামূলক ডাটা মুছে ফেলা হয়েছে।",
          tx
        );
      }
    });
  }
}
