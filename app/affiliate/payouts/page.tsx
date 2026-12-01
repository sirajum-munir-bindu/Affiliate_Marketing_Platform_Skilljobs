import { getSession } from "@/lib/auth/session";
import { DataService } from "@/lib/services/data-service";
import { PayoutRequestClient } from "./PayoutRequestClient";
import { Clock, ShieldCheck, Wallet } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AffiliatePayoutsPage() {
  const session = await getSession();
  const userId = session?.userId || "";
  const marketer = await DataService.getMarketerByUserId(userId);
  const payouts = await DataService.getMarketerPayouts(marketer?.id || "");
  const allCommissions = await DataService.getMarketerCommissions(marketer?.id || "");
  const eligibleCommissions = allCommissions.filter((c) => c.status === "APPROVED");

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#E53945] to-rose-600 text-white flex items-center justify-center shadow-md shadow-rose-500/20 shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#172033] tracking-tight">
              টাকা উত্তোলন ও পে-আউট হিস্ট্রি
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              আপনার অর্জিত ব্যালেন্স bKash বা DBBL ব্যাংক ট্রান্সফারের মাধ্যমে সরাসরি উত্তোলন করুন।
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-bold self-start sm:self-auto shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>ন্যূনতম ৳৫০০ • ০% চার্জ</span>
        </div>
      </div>

      {/* Pending / Inactive Marketer Notice */}
      {marketer && marketer.status !== "APPROVED" && (
        <div className="p-6 rounded-3xl bg-amber-50 border-2 border-amber-200/80 shadow-md animate-in fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-base font-black text-amber-950">
                পে-আউট রিকোয়েস্টের জন্য অ্যাকাউন্ট অনুমোদন আবশ্যক
              </h3>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                {marketer.status === "PENDING"
                  ? "আপনার অ্যাফিলিয়েট আবেদনটি বর্তমানে এডমিন পর্যালোচনায় রয়েছে। অনুমোদন পাওয়ার পর আপনি পে-আউট রিকোয়েস্ট পাঠাতে পারবেন।"
                  : "আপনার অ্যাফিলিয়েট অ্যাকাউন্টটি বর্তমানে সক্রিয় নয়। বিস্তারিত জানতে এডমিনের সাথে যোগাযোগ করুন।"}
              </p>
            </div>
          </div>
        </div>
      )}

      <PayoutRequestClient
        currentBalance={marketer?.currentBalance || 0}
        pendingBalance={marketer?.pendingBalance || 0}
        paidEarnings={marketer?.paidEarnings || 0}
        payoutAccountNo={marketer?.payoutAccountNo || ""}
        initialPayouts={payouts}
        eligibleCommissions={eligibleCommissions}
      />
    </div>
  );
}
