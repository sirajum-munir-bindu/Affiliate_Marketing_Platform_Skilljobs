"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { MockProduct } from "@/lib/db/mock-data";
import { formatBDT, formatBnNumber } from "@/lib/utilities/cn";
import { ArrowRight, Package, ShoppingBag, Sparkles, ExternalLink, Globe } from "lucide-react";
import { ProductMediaStrip, getSafeExternalUrl } from "./ProductMediaStrip";

interface FeaturedProductsProps {
  products: MockProduct[];
}

export function FeaturedProducts({ products }: FeaturedProductsProps) {
  const [isMarketer, setIsMarketer] = useState<boolean>(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (
          data?.authenticated &&
          (data.user?.role === "AFFILIATE" || data.user?.role === "ADMIN")
        ) {
          setIsMarketer(true);
        } else {
          setIsMarketer(false);
        }
      })
      .catch(() => {
        setIsMarketer(false);
      });
  }, []);

  const displayProducts = products.slice(0, 8);

  return (
    <section className="py-20 bg-[#F8FAFC] border-t border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200/70 text-[#E53945] text-xs font-extrabold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>অ্যাফিলিয়েট প্রোডাক্ট শোকেস</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#172033] tracking-tight">
              জনপ্রিয় প্রোডাক্ট ও ডিজিটাল পণ্যসমূহ
            </h2>
            <p className="mt-2 text-base text-[#475569]">
              {isMarketer
                ? "কোর্সের পাশাপাশি এই প্রোডাক্টগুলো মার্কেটিং করেও সরাসরি আকর্ষণীয় কমিশন আয় করুন।"
                : "মানসম্মত ডিজিটাল ও ফিজিক্যাল প্রোডাক্টসমূহ সাশ্রয়ী মূল্যে সরাসরি অর্ডার করুন।"}
            </p>
          </div>

          <Link
            href="/products"
            className="mt-4 md:mt-0 inline-flex items-center gap-2 text-sm font-bold text-[#2563EB] hover:text-[#1D4ED8] transition-colors"
          >
            <span>সব প্রোডাক্ট দেখুন ({formatBnNumber(products.length)} টি)</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Products Grid */}
        {displayProducts.length === 0 ? (
          <div className="text-center py-16 px-4 bg-white rounded-3xl border border-dashed border-slate-200">
            <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-700">বর্তমানে কোনো প্রোডাক্ট উপলব্ধ নেই</h3>
            <p className="text-sm text-slate-500 mt-1">
              শীঘ্রই নতুন প্রোডাক্ট যুক্ত করা হবে। অ্যাডমিন প্যানেল থেকে নতুন প্রোডাক্ট যোগ করা যাবে।
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayProducts.map((product) => {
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
                  className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden hover:border-[#E53945]/40 shadow-sm hover:shadow-lg transition-all flex flex-col group"
                >
                  {/* Thumbnail / Multi-Image Strip & Badges */}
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
                      <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-0.5 rounded">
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
                      <div className="absolute top-3 right-3 bg-slate-900/75 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-0.5 rounded">
                        {product.productType === "DIGITAL" ? "ডিজিটাল" : "ফিজিক্যাল"}
                      </div>
                      <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-0.5 rounded">
                        {product.categoryNameBn}
                      </div>
                    </Link>
                  )}

                  {/* Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      {externalUrl ? (
                        <a
                          href={externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-[#172033] text-base leading-snug line-clamp-2 group-hover:text-[#E53945] transition-colors block"
                        >
                          {product.titleBn}
                        </a>
                      ) : (
                        <Link
                          href={`/products/${product.slug}`}
                          className="font-bold text-[#172033] text-base leading-snug line-clamp-2 group-hover:text-[#E53945] transition-colors block"
                        >
                          {product.titleBn}
                        </Link>
                      )}
                      <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                        {product.summaryBn}
                      </p>
                    </div>

                    {/* Meta */}
                    <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-2 border-t border-slate-100">
                      <span className="flex items-center gap-1 truncate">
                        <Package className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{product.brand || "Skilljobs Store"}</span>
                      </span>
                      <span className="font-semibold text-emerald-700 shrink-0">
                        {isExternal
                          ? externalHost || "এক্সটার্নাল লিংক"
                          : product.productType === "DIGITAL"
                          ? "ইনস্ট্যান্ট ডেলিভারি"
                          : product.stockCount > 0
                          ? `স্টক: ${formatBnNumber(product.stockCount)}`
                          : "স্টক আউট"}
                      </span>
                    </div>

                    {/* Pricing / External Site Box */}
                    {product.price > 0 ? (
                      <div className="bg-slate-50 p-3 rounded-xl space-y-1.5 border border-slate-100">
                        <div className="flex items-baseline justify-between">
                          <div>
                            <span className="text-lg font-extrabold text-[#172033]">
                              {formatBDT(product.price)}
                            </span>
                            {product.originalPrice > product.price && (
                              <span className="text-xs text-[#64748B] line-through ml-2">
                                {formatBDT(product.originalPrice)}
                              </span>
                            )}
                          </div>
                          {!isMarketer && discountPercent > 0 && (
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-md">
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

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link
                        href={`/products/${product.slug}`}
                        className="text-center py-2 px-3 rounded-lg border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#172033] transition-colors"
                      >
                        বিস্তারিত
                      </Link>
                      {externalUrl ? (
                        <a
                          href={externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-center py-2 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-colors shadow-sm inline-flex items-center justify-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>ভিজিট করুন</span>
                        </a>
                      ) : (
                        <Link
                          href={`/products/${product.slug}?checkout=true`}
                          className="text-center py-2 px-3 rounded-lg bg-[#E53945] hover:bg-[#D12B37] text-white text-xs font-bold transition-colors shadow-sm inline-flex items-center justify-center gap-1"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>অর্ডার করুন</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
