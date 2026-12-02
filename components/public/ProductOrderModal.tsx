"use client";

import { useState } from "react";
import { MockProduct } from "@/lib/db/mock-data";
import { formatBDT } from "@/lib/utilities/cn";
import { X, CheckCircle2, ShieldCheck, Copy, AlertCircle, ArrowRight } from "lucide-react";
import Link from "next/link";

interface ProductOrderModalProps {
  product: MockProduct;
  isOpen: boolean;
  onClose: () => void;
  bkashReceiverNumber?: string;
}

export function ProductOrderModal({
  product,
  isOpen,
  onClose,
  bkashReceiverNumber = "01712345678",
}: ProductOrderModalProps) {
  const [step, setStep] = useState<"ORDER_CREATE" | "PAYMENT_SUBMIT" | "SUCCESS">("ORDER_CREATE");
  const [order, setOrder] = useState<any>(null);
  const [senderNumber, setSenderNumber] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const copyBkash = () => {
    navigator.clipboard.writeText(bkashReceiverNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCreateOrder = async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const urlParams =
        typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const refCode = urlParams?.get("ref") || undefined;

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, refCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          const checkoutTarget = refCode
            ? `/products/${product.slug}?checkout=true&ref=${encodeURIComponent(refCode)}`
            : `/products/${product.slug}?checkout=true`;
          window.location.href = `/login?redirect=${encodeURIComponent(checkoutTarget)}`;
          return;
        }
        throw new Error(data.message || "অর্ডার তৈরি করা সম্ভব হয়নি");
      }
      setOrder(data.order);
      setStep("PAYMENT_SUBMIT");
    } catch (err: any) {
      setErrorMessage(err.message || "ত্রুটি হয়েছে");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");
    try {
      const res = await fetch("/api/payments/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          senderNumber,
          transactionId,
          customerNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "পেমেন্ট তথ্য জমায় ত্রুটি");
      }
      setStep("SUCCESS");
    } catch (err: any) {
      setErrorMessage(err.message || "পেমেন্ট জমায় ত্রুটি");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden my-auto max-h-[94vh] flex flex-col">
        <div className="bg-[#172033] text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E53945]" />
            <h3 className="font-bold text-sm sm:text-base">প্রোডাক্ট অর্ডার ও পেমেন্ট</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto">
          {errorMessage && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {step === "ORDER_CREATE" && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-500">নির্বাচিত প্রোডাক্ট:</div>
                <div className="font-bold text-[#172033] text-base">{product.titleBn}</div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                  <span className="text-xs text-slate-500">মোট মূল্য:</span>
                  <span className="text-xl font-black text-[#E53945]">
                    {formatBDT(product.price)}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  bKash ম্যানুয়াল পেমেন্টের মাধ্যমে নিরাপদ অর্ডার। পেমেন্ট যাচাই হওয়ার পরপরই আপনার অর্ডার কনফার্ম হবে।
                </span>
              </div>

              <button
                type="button"
                onClick={handleCreateOrder}
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl bg-[#E53945] hover:bg-[#D12B37] text-white font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <span>{isLoading ? "অর্ডার তৈরি হচ্ছে..." : "অর্ডার তৈরি করে পেমেন্ট করুন"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === "PAYMENT_SUBMIT" && order && (
            <form onSubmit={handleSubmitPayment} className="space-y-4">
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-2 text-xs">
                <div className="font-bold text-rose-900">
                  অর্ডার নম্বর: <span className="font-mono">{order.orderNumber}</span>
                </div>
                <div className="text-rose-800">
                  নিচের bKash নম্বরে <strong>{formatBDT(order.price)}</strong> টাকা Send Money / Make Payment করুন:
                </div>
                <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-rose-200">
                  <span className="font-mono font-black text-sm text-[#172033]">
                    {bkashReceiverNumber}
                  </span>
                  <button
                    type="button"
                    onClick={copyBkash}
                    className="text-xs font-bold text-[#E53945] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copied ? "কপি হয়েছে" : "কপি"}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">আপনার bKash নম্বর *</label>
                <input
                  type="text"
                  required
                  placeholder="017XXXXXXXX"
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">bKash TrxID *</label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: 9A7BC123DE"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono uppercase"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  ডেলিভারি ঠিকানা / নোট (ফিজিক্যাল প্রোডাক্টের জন্য)
                </label>
                <textarea
                  rows={2}
                  placeholder="আপনার পূর্ণ ঠিকানা ও যোগাযোগ নম্বর লিখুন..."
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl bg-[#E53945] hover:bg-[#D12B37] text-white font-black text-sm shadow-md cursor-pointer disabled:opacity-60"
              >
                {isLoading ? "জমা দেওয়া হচ্ছে..." : "পেমেন্ট তথ্য জমা দিন"}
              </button>
            </form>
          )}

          {step === "SUCCESS" && (
            <div className="text-center py-4 space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-lg font-black text-slate-900">পেমেন্ট তথ্য জমা হয়েছে!</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                আমাদের এডমিন টিম আপনার bKash TrxID যাচাই করে দ্রুত অর্ডার অনুমোদন করবে।
              </p>
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <Link
                  href="/student/orders"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#172033] text-white text-xs font-bold text-center"
                >
                  অর্ডার স্ট্যাটাস দেখুন
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
