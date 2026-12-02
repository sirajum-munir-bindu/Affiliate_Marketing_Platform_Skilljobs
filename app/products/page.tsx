import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { DataService } from "@/lib/services/data-service";
import { getSession } from "@/lib/auth/session";
import { formatBDT, formatBnNumber } from "@/lib/utilities/cn";
import { headers } from "next/headers";
import Link from "next/link";
import { Package, ShoppingBag, ExternalLink, Globe } from "lucide-react";
import { ProductMediaStrip, getSafeExternalUrl } from "@/components/public/ProductMediaStrip";
import {
  processAffiliateClick,
  extractRequestContext,
  isPrefetchRequest,
} from "@/lib/affiliate/tracking";

export const dynamic = "force-dynamic";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: { category?: string; q?: string; ref?: string };
}) {
  if (searchParams.ref) {
    const reqHeaders = headers();
    if (!isPrefetchRequest(reqHeaders)) {
      const cleanRef = searchParams.ref.trim().toUpperCase();
      const ctx = extractRequestContext(reqHeaders);
      try {
        await processAffiliateClick({
          referralCode: cleanRef,
          landingPage: searchParams.category
            ? `/products?category=${searchParams.category}`
            : "/products",
          ...ctx,
        });
      } catch {
        // Safe fallback
      }
    }
  }

  const session = await getSession();
  const isMarketer = Boolean(
    session && (session.role === "AFFILIATE" || session.role === "ADMIN")
  );

  const [allProducts, dynamicCategories] = await Promise.all([
    DataService.getProducts(true),
    DataService.getProductCategories(),
  ]);

  const filteredProducts = allProducts.filter((product) => {
    if (searchParams.category && product.categorySlug !== searchParams.category) {
      return false;
    }
    if (searchParams.q) {
      const q = searchParams.q.toLowerCase();
      return (
        product.titleBn.toLowerCase().includes(q) ||
        product.title.toLowerCase().includes(q) ||
        product.summaryBn.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const categories = [
    { label: "সকল প্রোডাক্ট", slug: "" },
    ...dynamicCategories.map((cat) => ({
      label: cat.nameBn,
      slug: cat.slug,
    })),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="max-w-3xl mb-6 sm:mb-10">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#172033] tracking-tight">
            প্রোডাক্ট ও ডিজিটাল পণ্যসমূহ
          </h1>
          <p className="mt-2 sm:mt-3 text-sm sm:text-base text-[#475569]">
            সেরা মানের ফিজিক্যাল ও ডিজিটাল প্রোডাক্ট—সরাসরি অর্ডার করুন অথবা অ্যাফিলিয়েট লিংক শেয়ার করে কমিশন আয় করুন।
          </p>
        </div>

        {/* Categories Bar */}
        <div className="flex items-center gap-2 mb-6 sm:mb-8 overflow-x-auto pb-2 scrollbar-none sm:flex-wrap">
          {categories.map((cat) => {
            const isActive = (searchParams.category || "") === cat.slug;
            return (
              <Link
                key={cat.slug}
                href={cat.slug ? `/products?category=${cat.slug}` : "/products"}
                className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all border whitespace-nowrap shrink-0 ${
                  isActive
                    ? "bg-[#E53945] text-white border-[#E53945] shadow-sm"
                    : "bg-white text-[#475569] border-[#E2E8F0] hover:border-slate-300"
                }`}
              >
                {cat.label}
              </Link>
            );
          })}
        </div>

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center text-[#64748B] space-y-3">
            <Package className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-base font-semibold">কোনো প্রোডাক্ট পাওয়া যায়নি।</p>
            <Link href="/products" className="text-sm text-[#2563EB] font-bold underline">
              সকল প্রোডাক্ট দেখুন
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredProducts.map((product) => {
              const externalUrl = getSafeExternalUrl(product.externalUrl);
              const isExternal = product.productType === "EXTERNAL" || Boolean(externalUrl);
              const commissionAmount = Math.round((product.price * product.commissionRate) / 100);
              const discountPercent =
                product.originalPrice > product.price
                  ? Math.round(
                      ((product.originalPrice - product.price) / product.originalPrice) * 100
                    )
                  : 0;

              let externalHost = "";
              if (externalUrl) {
                try {
                  externalHost = new URL(externalUrl).hostname.replace(/^www\./, "");
                } catch {
                  externalHost = "";
                }
              }

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden hover:border-[#E53945]/40 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between group"
                >
                  <div>
                    {externalUrl ? (
                      <a
                        href={externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative aspect-video w-full overflow-hidden bg-slate-100 block"
                      >
                        <ProductMediaStrip product={product} />
                        {product.isAffiliateEligible && isMarketer && (
                          <div className="absolute top-3 left-3 bg-[#E53945] text-white text-[11px] font-extrabold px-2.5 py-1 rounded-lg shadow-sm">
                            {product.commissionRate}% কমিশন
                          </div>
                        )}
                        <div className="absolute top-3 right-3 bg-blue-600/90 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-0.5 rounded inline-flex items-center gap-1">
                          <Globe className="w-3 h-3" />
                          <span>ওয়েবসাইট</span>
                        </div>
                        <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-1 rounded">
                          {product.categoryNameBn}
                        </div>
                      </a>
                    ) : (
                      <Link
                        href={`/products/${product.slug}`}
                        className="relative aspect-video w-full overflow-hidden bg-slate-100 block"
                      >
                        <ProductMediaStrip product={product} />
                        {product.isAffiliateEligible && isMarketer && (
                          <div className="absolute top-3 left-3 bg-[#E53945] text-white text-[11px] font-extrabold px-2.5 py-1 rounded-lg shadow-sm">
                            {product.commissionRate}% কমিশন
                          </div>
                        )}
                        <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-1 rounded">
                          {product.categoryNameBn}
                        </div>
                      </Link>
                    )}

                    <div className="p-6 space-y-3">
                      {externalUrl ? (
                        <a
                          href={externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-lg text-[#172033] line-clamp-2 group-hover:text-[#E53945] transition-colors block"
                        >
                          {product.titleBn}
                        </a>
                      ) : (
                        <Link
                          href={`/products/${product.slug}`}
                          className="font-bold text-lg text-[#172033] line-clamp-2 group-hover:text-[#E53945] transition-colors block"
                        >
                          {product.titleBn}
                        </Link>
                      )}
                      <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                        {product.summaryBn}
                      </p>

                      <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                        <span>{product.brand || "Skilljobs Store"}</span>
                        <span className="font-semibold text-emerald-700">
                          {isExternal
                            ? externalHost || "এক্সটার্নাল লিংক"
                            : product.productType === "DIGITAL"
                            ? "ডিজিটাল প্রোডাক্ট"
                            : product.stockCount > 0
                            ? `স্টক: ${formatBnNumber(product.stockCount)}`
                            : "স্টক আউট"}
                        </span>
                      </div>

                      {product.price > 0 ? (
                        <div className="bg-slate-50 p-3.5 rounded-xl space-y-1.5 border border-slate-100">
                          <div className="flex items-baseline justify-between">
                            <div>
                              <span className="text-xl font-black text-[#172033]">
                                {formatBDT(product.price)}
                              </span>
                              {product.originalPrice > product.price && (
                                <span className="text-xs text-slate-400 line-through ml-2">
                                  {formatBDT(product.originalPrice)}
                                </span>
                              )}
                            </div>
                            {!isMarketer && discountPercent > 0 && (
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                                {discountPercent}% ছাড়
                              </span>
                            )}
                          </div>

                          {product.isAffiliateEligible && isMarketer && (
                            <div className="text-xs font-bold text-[#16A34A] flex items-center justify-between pt-1 border-t border-slate-200/60">
                              <span>প্রতি বিক্রয়ে আয়:</span>
                              <span>{formatBDT(commissionAmount)}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        externalUrl && (
                          <div className="bg-blue-50/70 p-3 rounded-xl border border-blue-100 flex items-center justify-between text-xs font-bold text-blue-700">
                            <span className="inline-flex items-center gap-1.5 truncate">
                              <Globe className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{externalHost || "ওয়েবসাইট ভিজিট"}</span>
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  <div className="px-6 pb-6 grid grid-cols-2 gap-2.5">
                    <Link
                      href={`/products/${product.slug}`}
                      className="text-center py-2.5 px-3 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-bold text-[#172033]"
                    >
                      বিস্তারিত
                    </Link>
                    {externalUrl ? (
                      <a
                        href={externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-center py-2.5 px-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>ভিজিট করুন</span>
                      </a>
                    ) : (
                      <Link
                        href={`/products/${product.slug}?checkout=true`}
                        className="text-center py-2.5 px-3 rounded-xl bg-[#E53945] hover:bg-[#D12B37] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>অর্ডার করুন</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
