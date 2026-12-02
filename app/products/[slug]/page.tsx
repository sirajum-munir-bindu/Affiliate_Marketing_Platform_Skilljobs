import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { DataService } from "@/lib/services/data-service";
import { formatBnNumber } from "@/lib/utilities/cn";
import { notFound } from "next/navigation";
import { CheckCircle, Package, ShieldCheck, Truck } from "lucide-react";
import { headers } from "next/headers";
import { ProductDetailClient } from "./ProductDetailClient";
import {
  processAffiliateClick,
  extractRequestContext,
  isPrefetchRequest,
} from "@/lib/affiliate/tracking";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { ref?: string; checkout?: string };
}) {
  const product = await DataService.getProductBySlug(params.slug);
  if (!product) {
    notFound();
  }

  if (searchParams.ref) {
    const reqHeaders = headers();
    if (!isPrefetchRequest(reqHeaders)) {
      const cleanRef = searchParams.ref.trim().toUpperCase();
      const ctx = extractRequestContext(reqHeaders);
      try {
        await processAffiliateClick({
          referralCode: cleanRef,
          productId: product.id,
          landingPage: `/products/${product.slug}`,
          ...ctx,
        });
      } catch {
        // Safe fallback
      }
    }
  }

  const commissionAmount = Math.round((product.price * product.commissionRate) / 100);
  const highlights =
    product.highlights && product.highlights.length > 0
      ? product.highlights
      : [
          "১০০% অরিজিনাল ও মানসম্মত প্রোডাক্ট গ্যারান্টি",
          "নিরাপদ bKash পেমেন্ট ও দ্রুত ডেলিভারি",
          "অর্ডার ট্র্যাকিং ও কাস্টমার সাপোর্ট",
        ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />

      <main className="flex-1 pb-20">
        {/* Hero Banner */}
        <div className="bg-[#172033] text-white py-14 border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-rose-500/20 text-rose-300 text-xs font-semibold">
                <span>{product.categoryNameBn}</span>
                <span>•</span>
                <span>
                  {product.productType === "EXTERNAL"
                    ? "এক্সটার্নাল ওয়েবসাইট প্রোডাক্ট"
                    : product.productType === "DIGITAL"
                    ? "ডিজিটাল প্রোডাক্ট"
                    : "ফিজিক্যাল প্রোডাক্ট"}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold leading-snug">
                {product.titleBn}
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {product.summaryBn}
              </p>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-xs sm:text-sm text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#E53945]" />
                  {product.brand || "Skilljobs Store"}
                </span>
                <span className="flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#60A5FA]" />
                  {product.productType === "EXTERNAL"
                    ? "ডিরেক্ট ওয়েবসাইট ভিজিট"
                    : product.productType === "DIGITAL"
                    ? "ইনস্ট্যান্ট ডিজিটাল ডেলিভারি"
                    : `স্টক উপলব্ধ: ${formatBnNumber(product.stockCount)} টি`}
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                  ভেরিফায়েড কোয়ালিটি
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8 space-y-8">
              <div className="bg-white p-8 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4">
                <h2 className="text-xl font-bold text-[#172033]">প্রোডাক্ট সম্পর্কে বিস্তারিত</h2>
                <div className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                  {product.descriptionBn}
                </div>
              </div>

              <div className="bg-white p-8 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4">
                <h2 className="text-xl font-bold text-[#172033]">মূল বৈশিষ্ট্যসমূহ</h2>
                <ul className="space-y-3">
                  {highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-[#334155]">
                      <CheckCircle className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-4">
              <ProductDetailClient
                product={product}
                commissionAmount={commissionAmount}
                autoOpenCheckout={searchParams.checkout === "true"}
                bkashReceiverNumber={process.env.BKASH_RECEIVER_NUMBER || "01847334829"}
              />
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
