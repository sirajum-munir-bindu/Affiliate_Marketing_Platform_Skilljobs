"use client";

import Link from "next/link";
import Image from "next/image";
import { Clock, Home, LogOut, PhoneCall, XCircle, Mail } from "lucide-react";

interface AffiliateStatusGateProps {
  status: "PENDING" | "REJECTED" | "SUSPENDED";
  fullName?: string;
  email?: string;
  rejectionReason?: string;
}

export function AffiliateStatusGate({
  status,
  fullName,
  email,
  rejectionReason,
}: AffiliateStatusGateProps) {
  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Redirect regardless
    }
    window.location.href = "/login";
  };

  const isRejected = status === "REJECTED" || status === "SUSPENDED";

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-slate-50">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200/90 shadow-lg p-6 sm:p-8 text-center space-y-6">
        <div className="flex justify-center">
          <Image
            src="/images/logo.png"
            alt="Skilljobs Affiliation"
            width={170}
            height={60}
            priority
            className="h-10 w-auto object-contain"
          />
        </div>

        <div className="space-y-3">
          <div
            className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
              isRejected
                ? "bg-rose-50 text-rose-600 border border-rose-200"
                : "bg-amber-50 text-amber-600 border border-amber-200"
            }`}
          >
            {isRejected ? <XCircle className="w-7 h-7" /> : <Clock className="w-7 h-7" />}
          </div>

          <div>
            <span
              className={`inline-block px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wide ${
                isRejected
                  ? "bg-rose-100 text-rose-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {status === "REJECTED"
                ? "Status: Rejected"
                : status === "SUSPENDED"
                ? "Status: Suspended"
                : "Status: Pending"}
            </span>
          </div>

          <h1 className="text-xl font-black text-[#172033]">
            {status === "REJECTED"
              ? "আপনার আবেদনটি বাতিল করা হয়েছে"
              : status === "SUSPENDED"
              ? "আপনার অ্যাকাউন্ট সাময়িকভাবে স্থগিত"
              : "আপনার আবেদন পর্যালোচনাধীন রয়েছে"}
          </h1>

          {fullName && (
            <p className="text-xs font-bold text-slate-600">
              {fullName} {email ? `(${email})` : ""}
            </p>
          )}

          {!isRejected ? (
            <div className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
              <p>
                আপনার মার্কেটার ড্যাশবোর্ড বর্তমানে লক অবস্থায় আছে। এডমিন আপনার আবেদনটি অনুমোদন করার পর আপনি আপনার একই ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করে ড্যাশবোর্ডে প্রবেশ করতে পারবেন।
              </p>
              <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700">
                <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>পেন্ডিং স্ট্যাটাস সম্পর্কে আপনার ইমেইলে বার্তা পাঠানো হয়েছে।</span>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              {rejectionReason && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                  কারণ: {rejectionReason}
                </div>
              )}
              <p>
                বিস্তারিত তথ্যের জন্য অনুগ্রহ করে আমাদের হটলাইনে কল করুন (For more info call hotline):
              </p>
              <a
                href="tel:+8801847334785"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[#E53945] font-black text-xs transition-colors"
              >
                <PhoneCall className="w-4 h-4" />
                <span>+880 1847-334785</span>
              </a>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center gap-2.5">
          <Link
            href="/"
            className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>হোমপেজ</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#172033] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>লগআউট</span>
          </button>
        </div>
      </div>
    </div>
  );
}
