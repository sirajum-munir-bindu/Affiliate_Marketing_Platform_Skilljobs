"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  KeyRound,
  ExternalLink,
} from "lucide-react";

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [previewResetUrl, setPreviewResetUrl] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");
    setPreviewResetUrl(null);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "অনুরোধ সম্পন্ন করা যায়নি।");
      }

      setSuccessMessage(data.message);
      if (data.previewResetUrl) {
        setPreviewResetUrl(data.previewResetUrl);
      }
    } catch (err: any) {
      setErrorMessage(err.message || "অনুরোধ সম্পন্ন করা যায়নি।");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-gradient-to-br from-slate-50 via-slate-100/70 to-rose-50/30">
      <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(#0F172A 1px, transparent 1px)`,
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative z-10 max-w-[480px] w-full">
        <div className="bg-white/95 backdrop-blur-xl rounded-[32px] border border-white/80 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] p-6 sm:p-8 space-y-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#E53945] via-rose-500 to-amber-500" />

          <div className="flex items-center justify-between pt-1">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#E53945] px-3 py-1.5 rounded-full bg-slate-100/80 hover:bg-red-50 border border-slate-200/60 transition-all group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span>লগইনে ফিরুন</span>
            </Link>

            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/70">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>নিরাপদ রিসেট</span>
            </span>
          </div>

          <div className="text-center space-y-2 pt-1">
            <Link href="/" className="inline-flex items-center justify-center group mb-1">
              <Image
                src="/images/logo.png"
                alt="Skilljobs Affiliation"
                width={190}
                height={70}
                priority
                className="h-11 w-auto object-contain group-hover:scale-105 transition-transform"
              />
            </Link>
            <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 text-[#E53945] flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <h1 className="text-2xl sm:text-[26px] font-black text-[#172033] tracking-tight">
              পাসওয়ার্ড রিসেট করুন
            </h1>
            <p className="text-xs text-[#64748B] leading-relaxed max-w-sm mx-auto">
              আপনার রেজিস্টার্ড ইমেইল অথবা মোবাইল নম্বর দিন। আমরা পাসওয়ার্ড পরিবর্তনের একটি নিরাপদ লিংক প্রদান করব।
            </p>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-semibold leading-relaxed">{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="font-semibold leading-relaxed">{successMessage}</span>
              </div>
              {previewResetUrl && (
                <div className="pt-2 border-t border-emerald-200/80 space-y-2">
                  <p className="text-[11px] font-bold text-emerald-800">
                    রিসেট লিংক (৩০ মিনিটের জন্য কার্যকর):
                  </p>
                  <Link
                    href={previewResetUrl}
                    className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors"
                  >
                    <span>নতুন পাসওয়ার্ড সেট করতে এগিয়ে যান</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#172033]">
                ইমেইল বা মোবাইল নম্বর
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#E53945] transition-colors">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  placeholder="marketer@skilljobs.com বা 017XXXXXXXX"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945] focus:ring-4 focus:ring-red-500/10 transition-all shadow-2xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#E53945] via-rose-600 to-red-600 hover:from-red-600 hover:to-rose-700 active:scale-[0.99] text-white font-black text-sm shadow-xl shadow-red-500/25 hover:shadow-red-500/40 disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>লিংক তৈরি হচ্ছে...</span>
                </>
              ) : (
                <>
                  <span>রিসেট লিংক পাঠান</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </>
              )}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 text-center">
            <p className="text-xs text-[#64748B]">
              পাসওয়ার্ড মনে আছে?{" "}
              <Link href="/login" className="font-bold text-[#2563EB] hover:underline">
                লগইন করুন
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
