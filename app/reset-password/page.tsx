"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  KeyRound,
} from "lucide-react";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [isValidating, setIsValidating] = useState(true);
  const [tokenError, setTokenError] = useState("");
  const [accountEmail, setAccountEmail] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    async function validate() {
      if (!token) {
        if (active) {
          setTokenError("পাসওয়ার্ড রিসেট টোকেন পাওয়া যায়নি। অনুগ্রহ করে নতুন রিসেট লিংক নিন।");
          setIsValidating(false);
        }
        return;
      }

      try {
        const res = await fetch(`/api/auth/reset-password?token=${encodeURIComponent(token)}`);
        const data = await res.json();
        if (!active) return;

        if (!res.ok || !data.valid) {
          setTokenError(data.message || "রিসেট লিংকটি অকার্যকর বা মেয়াদোত্তীর্ণ।");
        } else {
          setAccountEmail(data.email || "");
        }
      } catch {
        if (active) {
          setTokenError("লিংক যাচাই করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
        }
      } finally {
        if (active) setIsValidating(false);
      }
    }

    validate();
    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    if (password.length < 6) {
      setSubmitError("নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
      return;
    }

    if (password !== confirmPassword) {
      setSubmitError("উভয় পাসওয়ার্ড এক হতে হবে।");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "পাসওয়ার্ড রিসেট ব্যর্থ হয়েছে।");
      }

      setIsSuccess(true);
    } catch (err: any) {
      setSubmitError(err.message || "পাসওয়ার্ড রিসেট ব্যর্থ হয়েছে।");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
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
          নতুন পাসওয়ার্ড সেট করুন
        </h1>
        {accountEmail && !tokenError && (
          <p className="text-xs text-[#64748B]">
            অ্যাকাউন্ট: <span className="font-bold text-[#172033]">{accountEmail}</span>
          </p>
        )}
      </div>

      {isValidating ? (
        <div className="py-8 flex flex-col items-center justify-center gap-3 text-xs text-slate-500 font-semibold">
          <Loader2 className="w-6 h-6 animate-spin text-[#E53945]" />
          <span>রিসেট লিংক যাচাই করা হচ্ছে...</span>
        </div>
      ) : tokenError ? (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span className="font-semibold leading-relaxed">{tokenError}</span>
          </div>
          <Link
            href="/forgot-password"
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#E53945] via-rose-600 to-red-600 hover:from-red-600 hover:to-rose-700 text-white font-black text-sm shadow-xl shadow-red-500/25 transition-all flex items-center justify-center gap-2"
          >
            <span>নতুন রিসেট লিংক নিন</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : isSuccess ? (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span className="font-semibold leading-relaxed">
              আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে! এখন নতুন পাসওয়ার্ড ব্যবহার করে লগইন করুন।
            </span>
          </div>
          <Link
            href="/login"
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#E53945] via-rose-600 to-red-600 hover:from-red-600 hover:to-rose-700 text-white font-black text-sm shadow-xl shadow-red-500/25 transition-all flex items-center justify-center gap-2"
          >
            <span>লগইন পেজে যান</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {submitError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-semibold leading-relaxed">{submitError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#172033]">নতুন পাসওয়ার্ড</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#E53945] transition-colors">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                placeholder="কমপক্ষে ৬ অক্ষর"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-11 py-3 rounded-2xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945] focus:ring-4 focus:ring-red-500/10 transition-all shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#172033]">পাসওয়ার্ড নিশ্চিত করুন</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#E53945] transition-colors">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showConfirmPassword ? "text" : "password"}
                required
                minLength={6}
                placeholder="পুনরায় পাসওয়ার্ড দিন"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-10 pr-11 py-3 rounded-2xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945] focus:ring-4 focus:ring-red-500/10 transition-all shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#E53945] via-rose-600 to-red-600 hover:from-red-600 hover:to-rose-700 active:scale-[0.99] text-white font-black text-sm shadow-xl shadow-red-500/25 hover:shadow-red-500/40 disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>আপডেট করা হচ্ছে...</span>
              </>
            ) : (
              <>
                <span>পাসওয়ার্ড পরিবর্তন করুন</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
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
        <Suspense
          fallback={
            <div className="bg-white/95 rounded-[32px] p-8 text-center text-xs text-slate-500 font-semibold">
              লোড হচ্ছে...
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
