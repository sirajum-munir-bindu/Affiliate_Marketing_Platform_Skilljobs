"use client";

import { useState, useEffect } from "react";
import { MockProduct } from "@/lib/db/mock-data";
import { formatBDT } from "@/lib/utilities/cn";
import { ProductOrderModal } from "@/components/public/ProductOrderModal";
import { Share2, Check, ArrowRight, ShoppingBag, ExternalLink } from "lucide-react";
import { ProductMediaStrip, getSafeExternalUrl } from "@/components/public/ProductMediaStrip";

interface ProductDetailClientProps {
  product: MockProduct;
  commissionAmount: number;
  autoOpenCheckout?: boolean;
  bkashReceiverNumber?: string;
}

export function ProductDetailClient({
  product,
  commissionAmount,
  autoOpenCheckout = false,
  bkashReceiverNumber,
}: ProductDetailClientProps) {
  const [isModalOpen, setIsModalOpen] = useState(autoOpenCheckout);
  const [copied, setCopied] = useState(false);
  const [isMarketer, setIsMarketer] = useState(false);
  const [refCode, setRefCode] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (
          data?.authenticated &&
          (data.user?.role === "AFFILIATE" || data.user?.role === "ADMIN")
        ) {
          setIsMarketer(true);
          if (data.user?.referralCode) {
            setRefCode(data.user.referralCode);
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleShare = () => {
    if (typeof window !== "undefined") {
      const shareUrl = refCode
        ? `${window.location.origin}/products/${product.slug}?ref=${refCode}`
        : window.location.href;
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const externalUrl = getSafeExternalUrl(product.externalUrl);
  const outOfStock = product.productType === "PHYSICAL" && product.stockCount <= 0;
  const discountPercent =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <>
      <div className="sticky top-28 bg-white rounded-2xl border border-[#E2E8F0] shadow-lg overflow-hidden space-y-4 sm:space-y-6 p-4 sm:p-6">
        <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-100 group">
          {externalUrl ? (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full h-full"
            >
              <ProductMediaStrip product={product} />
            </a>
          ) : (
            <ProductMediaStrip product={product} />
          )}
        </div>

        {product.price > 0 && (
          <div className="space-y-2">
            <div className="flex items-baseline gap-2 sm:gap-3 flex-wrap">
              <span className="text-2xl sm:text-3xl font-black text-[#172033]">
                {formatBDT(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="text-sm sm:text-base text-[#64748B] line-through">
                  {formatBDT(product.originalPrice)}
                </span>
              )}
              {discountPercent > 0 && (
                <span className="text-xs font-bold text-[#E53945] bg-red-50 px-2 py-0.5 rounded">
                  {discountPercent}% ছাড়
                </span>
              )}
            </div>

            {product.isAffiliateEligible && isMarketer && (
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 flex items-center justify-between text-xs font-bold text-[#16A34A]">
                <span>অ্যাফিলিয়েট আর্নিং:</span>
                <span>
                  {formatBDT(commissionAmount)} ({product.commissionRate}%)
                </span>
              </div>
            )}
          </div>
        )}

        <div className="space-y-3">
          {externalUrl ? (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 sm:py-4 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-extrabold text-sm sm:text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>ওয়েবসাইটে ভিজিট করুন</span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </a>
          ) : (
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => setIsModalOpen(true)}
              className="w-full py-3.5 sm:py-4 px-4 rounded-xl bg-[#E53945] hover:bg-[#D12B37] disabled:bg-slate-400 text-white font-extrabold text-sm sm:text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>{outOfStock ? "বর্তমানে স্টক আউট" : "এখনই অর্ডার করুন (bKash)"}</span>
              {!outOfStock && <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
          )}

          {isMarketer && (
            <button
              type="button"
              onClick={handleShare}
              className="w-full py-2.5 px-4 rounded-xl border border-blue-200 bg-blue-50/50 hover:bg-blue-50 text-xs font-bold text-[#2563EB] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
              <span>
                {copied ? "রেফারেল লিংক কপি হয়েছে!" : "প্রোডাক্ট রেফারেল লিংক কপি করুন"}
              </span>
            </button>
          )}
        </div>
      </div>

      <ProductOrderModal
        product={product}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        bkashReceiverNumber={bkashReceiverNumber}
      />
    </>
  );
}
