"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MockPayout, MockCommission } from "@/lib/db/mock-data";
import { formatBDT, formatBnNumber } from "@/lib/utilities/cn";
import {
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Clock,
  Wallet,
  X,
  Loader2,
  Lock,
  ArrowRight,
  ShieldCheck,
  Building2,
  Smartphone,
  ChevronDown,
  ChevronUp,
  Receipt,
  Check,
  Sparkles,
  Link as LinkIcon,
} from "lucide-react";

interface Props {
  currentBalance: number;
  pendingBalance?: number;
  paidEarnings?: number;
  payoutAccountNo?: string;
  initialPayouts: MockPayout[];
  eligibleCommissions?: MockCommission[];
}

export function PayoutRequestClient({
  currentBalance,
  pendingBalance = 0,
  paidEarnings = 0,
  payoutAccountNo = "",
  initialPayouts,
  eligibleCommissions = [],
}: Props) {
  const router = useRouter();
  const [balance, setBalance] = useState(currentBalance);
  const [pending, setPending] = useState(pendingBalance);
  const [payouts, setPayouts] = useState<MockPayout[]>(initialPayouts);
  const [method, setMethod] = useState<"BKASH" | "BANK_TRANSFER">("BKASH");
  const [accountNo, setAccountNo] = useState(payoutAccountNo);
  const [bankDetails, setBankDetails] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [expandedPayoutId, setExpandedPayoutId] = useState<string | null>(null);
  const [showCourseBreakdown, setShowCourseBreakdown] = useState(false);

  const MIN_WITHDRAWAL = 500;
  const isEligible = balance >= MIN_WITHDRAWAL;
  const progressPercent = Math.min(100, Math.round((balance / MIN_WITHDRAWAL) * 100));
  const remainingNeeded = Math.max(0, MIN_WITHDRAWAL - balance);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEligible) {
      setMsg({
        type: "error",
        text: `উত্তোলনের জন্য অ্যাকাউন্টে সর্বনিম্ন ৳${MIN_WITHDRAWAL} থাকতে হবে।`,
      });
      return;
    }

    const finalAccount =
      method === "BANK_TRANSFER" && bankDetails
        ? `${accountNo} (${bankDetails})`
        : accountNo;

    if (!finalAccount.trim()) {
      setMsg({ type: "error", text: "অনুগ্রহ করে সঠিক অ্যাকাউন্ট নম্বর প্রদান করুন।" });
      return;
    }

    setIsLoading(true);
    setMsg(null);

    try {
      const res = await fetch("/api/affiliate/payout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(balance),
          method,
          destinationNumber: finalAccount.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "উত্তোলন আবেদন ব্যর্থ হয়েছে");

      setPayouts([data.payout, ...payouts]);
      const withdrawnAmount = balance;
      setBalance(0);
      setPending((prev) => prev + withdrawnAmount);
      setMsg({ type: "success", text: data.message });
      router.refresh();
    } catch (err: any) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div
          className={`p-4 rounded-2xl text-xs sm:text-sm flex items-center gap-3 border shadow-xs animate-in fade-in duration-200 ${
            msg.type === "success"
              ? "bg-emerald-50 text-emerald-900 border-emerald-200"
              : "bg-rose-50 text-rose-900 border-rose-200"
          }`}
        >
          {msg.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="font-semibold leading-relaxed">{msg.text}</span>
        </div>
      )}

      {/* Main Grid: Left Executive Wallet + Right Payout Request Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* EXECUTIVE WALLET CARD (5 Cols) */}
        <div className="lg:col-span-5 relative overflow-hidden bg-gradient-to-br from-[#0A101F] via-[#101A33] to-[#0B1224] border border-slate-800/90 text-white rounded-3xl p-6 sm:p-7 flex flex-col justify-between shadow-xl">
          <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-16 w-52 h-52 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-5">
            {/* Top Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-400 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-extrabold text-slate-200 block">
                    অ্যাফিলিয়েট ওয়ালেট
                  </span>
                  <span className="text-[10px] text-slate-400">উত্তোলনযোগ্য ব্যালেন্স</span>
                </div>
              </div>

              {isEligible ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  <CheckCircle2 className="w-3.5 h-3.5" /> উত্তোলন প্রস্তুত
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/25">
                  <Sparkles className="w-3 h-3" /> {formatBnNumber(progressPercent)}% সম্পন্ন
                </span>
              )}
            </div>

            {/* Balance Display */}
            <div className="py-1">
              <div className="text-4xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 tracking-tight">
                {formatBDT(balance)}
              </div>
              <p className="text-xs text-slate-400 mt-1.5">
                সর্বনিম্ন উত্তোলনের সীমা: <strong className="text-slate-200">৳৫০০</strong>
              </p>
            </div>

            {/* Progress Card */}
            <div className="space-y-2.5 p-4 rounded-2xl bg-white/[0.04] border border-white/10">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300 font-semibold">ন্যূনতম সীমা (৳৫০০)</span>
                <span className="font-mono font-bold text-emerald-300">{progressPercent}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    isEligible
                      ? "bg-gradient-to-r from-emerald-400 to-teal-300"
                      : "bg-gradient-to-r from-amber-400 to-emerald-400"
                  }`}
                  style={{ width: `${Math.max(progressPercent, 3)}%` }}
                />
              </div>
              {!isEligible ? (
                <p className="text-[11px] text-amber-200/90 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>
                    উত্তোলনের জন্য আর <strong className="text-white">{formatBDT(remainingNeeded)}</strong> প্রয়োজন
                  </span>
                </p>
              ) : (
                <p className="text-[11px] text-emerald-300 font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>আপনার ব্যালেন্স উত্তোলনের জন্য সম্পূর্ণ প্রস্তুত!</span>
                </p>
              )}
            </div>

            {/* KPI Mini Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  <span>প্রক্রিয়াধীন পে-আউট</span>
                </div>
                <p className="text-lg font-black text-amber-300 mt-1.5">{formatBDT(pending)}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>মোট উত্তোলিত অর্থ</span>
                </div>
                <p className="text-lg font-black text-white mt-1.5">{formatBDT(paidEarnings)}</p>
              </div>
            </div>
          </div>

          {/* Policy Footer */}
          <div className="relative z-10 pt-4 mt-5 border-t border-white/10 text-[11px] text-slate-300/90 space-y-2">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">
                <strong className="text-white">পূর্ণ ব্যালেন্স নীতি:</strong> কোর্স ও প্রোডাক্ট বিক্রয়ের অডিট নির্ভুল রাখতে সম্পূর্ণ ব্যালেন্স একবারে উত্তোলন করা হয়।
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>bKash বা DBBL উত্তোলনে কোনো অতিরিক্ত চার্জ নেই।</span>
            </div>
          </div>
        </div>

        {/* REQUEST FORM CARD (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-100 text-[#E53945] flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base sm:text-lg text-[#172033]">
                    টাকা উত্তোলনের রিকোয়েস্ট পাঠান
                  </h3>
                  <p className="text-xs text-slate-500">
                    আপনার পেমেন্ট মাধ্যম ও সঠিক অ্যাকাউন্ট নম্বর দিন
                  </p>
                </div>
              </div>

              {isEligible ? (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  উত্তোলন সক্রিয়
                </span>
              ) : (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                  <Lock className="w-3 h-3" /> ৳৫০০ হলে সক্রিয় হবে
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* AMOUNT SUMMARY BANNER */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-50 to-emerald-50/40 border border-slate-200/80 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold text-slate-500 block">
                    উত্তোলনযোগ্য পরিমাণ
                  </span>
                  <div className="text-2xl font-black text-[#172033] mt-0.5">
                    {formatBDT(balance)}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                  <span>{isEligible ? "পূর্ণ ব্যালেন্স উত্তোলন" : "সর্বনিম্ন ৳৫০০"}</span>
                </span>
              </div>

              {/* PAYMENT METHOD SELECTOR */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#172033]">
                  পেমেন্ট নেওয়ার মাধ্যম সিলেক্ট করুন
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* bKash */}
                  <button
                    type="button"
                    onClick={() => setMethod("BKASH")}
                    className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer relative ${
                      method === "BKASH"
                        ? "border-[#E2136E] bg-pink-50/50 shadow-xs ring-2 ring-pink-100"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#E2136E]">
                        <span className="w-6 h-6 rounded-lg bg-[#E2136E]/10 flex items-center justify-center">
                          <Smartphone className="w-3.5 h-3.5 text-[#E2136E]" />
                        </span>
                        bKash
                      </span>
                      {method === "BKASH" && (
                        <div className="w-4 h-4 rounded-full bg-[#E2136E] text-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <p className="text-xs font-bold text-slate-800">বিকাশ পার্সোনাল</p>
                    <p className="text-[10px] text-slate-500">তাৎক্ষণিক মোবাইল ওয়ালেট</p>
                  </button>

                  {/* DBBL Bank Transfer */}
                  <button
                    type="button"
                    onClick={() => setMethod("BANK_TRANSFER")}
                    className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer relative ${
                      method === "BANK_TRANSFER"
                        ? "border-[#1E40AF] bg-blue-50/50 shadow-xs ring-2 ring-blue-100"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#1E40AF]">
                        <span className="w-6 h-6 rounded-lg bg-[#1E40AF]/10 flex items-center justify-center">
                          <Building2 className="w-3.5 h-3.5 text-[#1E40AF]" />
                        </span>
                        DBBL Bank
                      </span>
                      {method === "BANK_TRANSFER" && (
                        <div className="w-4 h-4 rounded-full bg-[#1E40AF] text-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <p className="text-xs font-bold text-slate-800">ডাচ-বাংলা ব্যাংক (DBBL)</p>
                    <p className="text-[10px] text-slate-500">সরাসরি ব্যাংক ট্রান্সফার</p>
                  </button>
                </div>
              </div>

              {/* ACCOUNT NUMBER INPUT */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#172033]">
                  {method === "BKASH"
                    ? "বিকাশ পার্সোনাল মোবাইল নম্বর"
                    : "DBBL ব্যাংক একাউন্ট নম্বর"}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder={
                      method === "BANK_TRANSFER"
                        ? "যেমন: 123.101.45678 বা একাউন্ট নম্বর"
                        : "যেমন: 01712345678"
                    }
                    value={accountNo}
                    onChange={(e) => setAccountNo(e.target.value)}
                    className="w-full pl-4 pr-11 py-3 rounded-2xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm font-mono font-bold text-slate-800 focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-blue-100 transition-all"
                  />
                  <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                    {method !== "BANK_TRANSFER" ? (
                      <Smartphone className="w-3.5 h-3.5" />
                    ) : (
                      <Building2 className="w-3.5 h-3.5" />
                    )}
                  </div>
                </div>
              </div>

              {/* EXTRA BANK DETAILS IF BANK TRANSFER */}
              {method === "BANK_TRANSFER" && (
                <div className="space-y-1.5 animate-in fade-in duration-150">
                  <label className="block text-xs font-bold text-[#172033]">
                    DBBL ব্রাঞ্চ ও একাউন্টধারীর নাম
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: ধানমন্ডি ব্রাঞ্চ, তানভীর আহমেদ"
                    value={bankDetails}
                    onChange={(e) => setBankDetails(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              )}

              {/* SALES BREAKDOWN ACCORDION */}
              {eligibleCommissions.length > 0 && isEligible && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowCourseBreakdown(!showCourseBreakdown)}
                    className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Receipt className="w-4 h-4 text-slate-500" />
                      অন্তর্ভুক্ত অনুমোদিত কমিশনসমূহ ({eligibleCommissions.length} টি)
                    </span>
                    {showCourseBreakdown ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </button>

                  {showCourseBreakdown && (
                    <div className="pt-2 border-t border-slate-200 space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {eligibleCommissions.map((comm) => (
                        <div
                          key={comm.id}
                          className="flex items-center justify-between text-[11px] p-2 rounded-xl bg-white border border-slate-200/60"
                        >
                          <div>
                            <p className="font-bold text-slate-800 line-clamp-1">
                              {comm.courseTitleBn}
                            </p>
                            <p className="text-[10px] text-slate-500 font-mono">
                              অর্ডার: {comm.orderNumber}
                            </p>
                          </div>
                          <span className="font-black text-emerald-700 whitespace-nowrap">
                            +{formatBDT(comm.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SUBMIT BUTTON */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isLoading || !isEligible}
                  className={`w-full py-3.5 px-6 rounded-2xl font-black text-sm transition-all flex items-center justify-center gap-2 ${
                    isEligible
                      ? "bg-gradient-to-r from-[#E53945] via-red-600 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white shadow-xl shadow-red-500/20 cursor-pointer"
                      : "bg-slate-100 border border-slate-200 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>আবেদন পাঠানো হচ্ছে...</span>
                    </>
                  ) : isEligible ? (
                    <>
                      <span>{formatBDT(balance)} সম্পূর্ণ ব্যালেন্স উত্তোলন নিশ্চিত করুন</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 text-slate-400" />
                      <span>ন্যূনতম ৫০০ টাকা হলে উত্তোলন সম্ভব</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* PAYOUT HISTORY TABLE */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h3 className="font-black text-base text-[#172033]">পে-আউট হিস্ট্রি</h3>
            <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
              {formatBnNumber(payouts.length)} টি আবেদন
            </span>
          </div>
        </div>

        {payouts.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Wallet className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-700">
                এখনো কোনো পে-আউট আবেদন জমা দেওয়া হয়নি
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                আপনার রেফারেল লিংক শেয়ার করে ৳৫০০ বা তার বেশি কমিশন আয় হলেই এখান থেকে উত্তোলন করতে পারবেন।
              </p>
            </div>
            <div className="pt-1">
              <Link
                href="/affiliate/links"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 text-xs font-bold transition-colors"
              >
                <LinkIcon className="w-3.5 h-3.5" />
                <span>রেফারেল লিংক শেয়ার করুন</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full text-left border-collapse text-xs min-w-[700px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[#64748B] font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-5">পে-আউট আইডি</th>
                  <th className="py-3.5 px-4">পরিমাণ</th>
                  <th className="py-3.5 px-4">পেমেন্ট মাধ্যম</th>
                  <th className="py-3.5 px-4">অ্যাকাউন্ট নম্বর</th>
                  <th className="py-3.5 px-4">স্ট্যাটাস</th>
                  <th className="py-3.5 px-4">তারিখ</th>
                  <th className="py-3.5 px-5 text-right">বিক্রয় অডিট বিবরণ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[#172033]">
                {payouts.map((p) => {
                  const isExpanded = expandedPayoutId === p.id;
                  const hasItems = p.commissionItems && p.commissionItems.length > 0;

                  return (
                    <Fragment key={p.id}>
                      <tr className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-5 font-mono font-bold text-blue-600">
                          {p.payoutNumber}
                        </td>
                        <td className="py-4 px-4 font-black text-emerald-600 text-sm">
                          {formatBDT(p.amount)}
                        </td>
                        <td className="py-4 px-4">
                          <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase bg-slate-100 text-slate-700">
                            {p.method === "BANK_TRANSFER" ? "DBBL Bank" : p.method}
                          </span>
                        </td>
                        <td className="py-4 px-4 font-mono font-medium text-slate-700">
                          {p.destinationNumber}
                        </td>
                        <td className="py-4 px-4">
                          {p.status === "PAID" ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> পরিশোধিত (PAID)
                            </span>
                          ) : p.status === "REJECTED" ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1">
                              <X className="w-3 h-3" /> বাতিলকৃত
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" /> অপেক্ষমান (PENDING)
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-slate-500 text-[11px]">
                          {new Date(p.requestedAt).toLocaleDateString("bn-BD")}
                        </td>
                        <td className="py-4 px-5 text-right">
                          {hasItems ? (
                            <button
                              type="button"
                              onClick={() => setExpandedPayoutId(isExpanded ? null : p.id)}
                              className="text-[11px] font-bold text-[#2563EB] hover:underline cursor-pointer inline-flex items-center gap-1"
                            >
                              <span>অডিট বিবরণ ({p.commissionItems?.length})</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          ) : (
                            <span className="text-slate-400 text-[11px]">—</span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={7} className="p-4 sm:p-5 border-y border-slate-200">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="font-mono font-bold text-xs text-blue-700">
                                  {p.payoutNumber} — অন্তর্ভুক্ত বিক্রয় ও কাস্টমার TrxID অডিট:
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setExpandedPayoutId(null)}
                                  className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                                >
                                  বন্ধ করুন ✕
                                </button>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                {p.commissionItems?.map((item) => (
                                  <div
                                    key={item.commissionId}
                                    className="p-3 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-1.5"
                                  >
                                    <div className="flex justify-between items-start gap-2">
                                      <span className="font-bold text-slate-900">{item.courseTitleBn}</span>
                                      <span className="font-black text-emerald-600 whitespace-nowrap">
                                        +{formatBDT(item.amount)}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-slate-500 space-y-1 pt-1 border-t border-slate-100">
                                      <div className="flex justify-between">
                                        <span>অর্ডার নম্বর:</span>
                                        <span className="font-mono font-bold text-slate-700">
                                          {item.orderNumber}
                                        </span>
                                      </div>
                                      {item.studentTransactionId && (
                                        <div className="flex justify-between items-center">
                                          <span>পেমেন্ট TrxID:</span>
                                          <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                            {item.studentTransactionId}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {p.transactionReference && (
                                <div className="text-[11px] font-bold text-emerald-800 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200 flex items-center justify-between">
                                  <span>এডমিন পেমেন্ট রেফারেন্স (Disbursement TrxID):</span>
                                  <span className="font-mono font-bold">{p.transactionReference}</span>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
