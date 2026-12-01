import { getSession } from "@/lib/auth/session";
import { DataService } from "@/lib/services/data-service";
import { ReferralLinkBox } from "../dashboard/ReferralLinkBox";
import { formatBDT, formatBnNumber } from "@/lib/utilities/cn";
import Link from "next/link";
import { ExternalLink, Link as LinkIcon, Tag, Sparkles, Clock, BookOpen, Package } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AffiliateLinksPage() {
  const session = await getSession();
  const userId = session?.userId || "";
  const marketer = await DataService.getMarketerByUserId(userId);
  const [courses, products] = await Promise.all([
    DataService.getCourses(true),
    DataService.getProducts(true),
  ]);
  const affiliateProducts = products.filter((p) => p.isAffiliateEligible);
  const affiliateCourses = courses.filter((c) => c.isAffiliateEligible);
  const refCode = marketer?.referralCode || session?.referralCode || "AFFILIATE";

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Pending / Inactive Marketer Banner */}
      {marketer && marketer.status !== "APPROVED" && (
        <div className="p-6 rounded-3xl bg-amber-50 border-2 border-amber-200/80 shadow-md animate-in fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-base font-black text-amber-950">
                রেফারেল লিংক ও কমিশন এক্টিভেশন পেন্ডিং
              </h3>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                {marketer.status === "PENDING"
                  ? "আপনার অ্যাফিলিয়েট আবেদনটি এডমিন পর্যালোচনায় রয়েছে। এডমিন অনুমোদন দেওয়ার সাথে সাথে আপনার রেফারেল লিংক ও কমিশন সক্রিয় হবে।"
                  : "আপনার অ্যাফিলিয়েট অ্যাকাউন্টটি বর্তমানে সক্রিয় নয়। বিস্তারিত জানতে এডমিনের সাথে যোগাযোগ করুন।"}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#172033] tracking-tight flex flex-wrap items-center gap-2.5">
            <span>রেফারেল লিংক ম্যানেজমেন্ট</span>
            <span className="text-xs font-extrabold bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full">
              {formatBnNumber(affiliateCourses.length)} টি কোর্স
            </span>
            <span className="text-xs font-extrabold bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-0.5 rounded-full">
              {formatBnNumber(affiliateProducts.length)} টি প্রোডাক্ট
            </span>
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            কোর্স ও প্রোডাক্ট অনুযায়ী লিংক কপি করুন এবং ফেসবুক, ইউটিউব ও গ্রুপে শেয়ার করে কমিশন আয় শুরু করুন।
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 shadow-2xs">
          <LinkIcon className="w-4 h-4 text-blue-600" />
          <span>আপনার কোড:</span>
          <span className="font-mono font-black text-blue-600">{refCode}</span>
        </div>
      </div>

      <ReferralLinkBox
        referralCode={refCode}
        courses={affiliateCourses}
        products={affiliateProducts}
      />

      {/* Section 1: Courses */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-black text-[#172033]">কোর্স অ্যাফিলিয়েট লিংকসমূহ</h2>
        </div>

        {affiliateCourses.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
            বর্তমানে কোনো অ্যাফিলিয়েট কোর্স পাবলিশ করা নেই।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {affiliateCourses.map((course) => {
              const commission = Math.round((course.price * course.commissionRate) / 100);
              return (
                <div
                  key={course.id}
                  className="group bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                      <img
                        src={course.thumbnail}
                        alt={course.titleBn}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-3 left-3 bg-[#E53945] text-white text-[11px] font-black px-2.5 py-1 rounded-lg shadow-sm flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        <span>{course.commissionRate}% কমিশন</span>
                      </div>
                      <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                        <Tag className="w-3 h-3 text-slate-300" />
                        <span>{course.categoryNameBn}</span>
                      </div>
                    </div>

                    <div className="p-5 space-y-3">
                      <h4 className="font-black text-sm text-[#172033] line-clamp-2 leading-snug">
                        {course.titleBn}
                      </h4>

                      <div className="flex items-baseline justify-between">
                        <span className="text-lg font-black text-[#E53945]">
                          {formatBDT(course.price)}
                        </span>
                        {course.originalPrice > course.price && (
                          <span className="text-xs text-slate-400 line-through">
                            {formatBDT(course.originalPrice)}
                          </span>
                        )}
                      </div>

                      <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-100 flex items-center justify-between text-xs font-bold text-[#16A34A]">
                        <span>প্রতি সেলে কমিশন:</span>
                        <span className="font-black text-sm">{formatBDT(commission)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-500 text-[11px] font-semibold">
                      ?ref={refCode}
                    </span>
                    <Link
                      href={`/courses/${course.slug}?ref=${refCode}`}
                      target="_blank"
                      prefetch={false}
                      className="font-bold text-[#2563EB] hover:text-[#1D4ED8] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-blue-100 hover:bg-blue-50 transition-colors shadow-2xs"
                    >
                      <span>প্রিভিউ দেখুন</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Products */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Package className="w-5 h-5 text-[#E53945]" />
          <h2 className="text-lg font-black text-[#172033]">প্রোডাক্ট অ্যাফিলিয়েট লিংকসমূহ</h2>
        </div>

        {affiliateProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
            বর্তমানে কোনো অ্যাফিলিয়েট প্রোডাক্ট পাবলিশ করা নেই। অ্যাডমিন নতুন প্রোডাক্ট যুক্ত করলে এখানে দেখতে পাবেন।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {affiliateProducts.map((product) => {
              const commission = Math.round((product.price * product.commissionRate) / 100);
              return (
                <div
                  key={product.id}
                  className="group bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                      <img
                        src={product.thumbnail}
                        alt={product.titleBn}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-3 left-3 bg-[#E53945] text-white text-[11px] font-black px-2.5 py-1 rounded-lg shadow-sm flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        <span>{product.commissionRate}% কমিশন</span>
                      </div>
                      <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                        <Tag className="w-3 h-3 text-slate-300" />
                        <span>{product.categoryNameBn}</span>
                      </div>
                    </div>

                    <div className="p-5 space-y-3">
                      <h4 className="font-black text-sm text-[#172033] line-clamp-2 leading-snug">
                        {product.titleBn}
                      </h4>

                      <div className="flex items-baseline justify-between">
                        <span className="text-lg font-black text-[#E53945]">
                          {formatBDT(product.price)}
                        </span>
                        {product.originalPrice > product.price && (
                          <span className="text-xs text-slate-400 line-through">
                            {formatBDT(product.originalPrice)}
                          </span>
                        )}
                      </div>

                      <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-100 flex items-center justify-between text-xs font-bold text-[#16A34A]">
                        <span>প্রতি সেলে কমিশন:</span>
                        <span className="font-black text-sm">{formatBDT(commission)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-500 text-[11px] font-semibold">
                      ?ref={refCode}
                    </span>
                    <Link
                      href={`/products/${product.slug}?ref=${refCode}`}
                      target="_blank"
                      prefetch={false}
                      className="font-bold text-[#E53945] hover:text-red-700 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-rose-100 hover:bg-rose-50 transition-colors shadow-2xs"
                    >
                      <span>প্রিভিউ দেখুন</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
