"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowLeft,
  Lock,
  Mail,
  AlertCircle,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
  Home,
  User,
  Briefcase,
  PhoneCall
} from "lucide-react";

export default function LoginPage() {
  const [roleTab, setRoleTab] = useState<"STUDENT" | "AFFILIATE">("STUDENT");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "লগইন ব্যর্থ হয়েছে");
      }

      const searchParams =
        typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const requestedRedirect = searchParams?.get("redirect")?.trim() || "";
      const safeRedirect =
        requestedRedirect.startsWith("/") && !requestedRedirect.startsWith("//")
          ? requestedRedirect
          : "";

      window.location.href = safeRedirect || data.redirectUrl || "/student/dashboard";
    } catch (err: any) {
      setErrorMessage(err.message || "লগইন ব্যর্থ হয়েছে");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-gradient-to-br from-slate-50 via-slate-100/70 to-rose-50/30">
      {/* Decorative ambient background glows */}
      <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-rose-200/20 via-transparent to-teal-200/20 blur-3xl pointer-events-none" />

      {/* Subtle background grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(#0F172A 1px, transparent 1px)`,
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative z-10 max-w-[480px] w-full">
        {/* Card */}
        <div className="bg-white/95 backdrop-blur-xl rounded-[32px] border border-white/80 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] p-6 sm:p-8 space-y-6 relative overflow-hidden transition-all">
          {/* Top Brand Accent Line */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#E53945] via-rose-500 to-amber-500" />

          {/* Top Nav Bar: Back to Home + Security Badge */}
          <div className="flex items-center justify-between pt-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#E53945] px-3 py-1.5 rounded-full bg-slate-100/80 hover:bg-red-50 border border-slate-200/60 transition-all group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span>হোমে ফিরুন</span>
            </Link>

            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/70">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>নিরাপদ লগইন</span>
            </span>
          </div>

          {/* Logo & Header */}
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
            <h1 className="text-2xl sm:text-[26px] font-black text-[#172033] tracking-tight">
              লগইন করুন
            </h1>
            <p className="text-xs text-[#64748B] leading-relaxed max-w-xs mx-auto">
              আপনার ইমেইল বা ফোন নম্বর ও পাসওয়ার্ড দিয়ে একাউন্টে প্রবেশ করুন
            </p>
          </div>

          {/* Role Tabs for Login (Student / User vs Affiliate) */}
          <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-100/80 border border-slate-200/70 text-xs font-bold">
            <button
              type="button"
              onClick={() => setRoleTab("STUDENT")}
              className={`py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                roleTab === "STUDENT"
                  ? "bg-white text-[#2563EB] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>শিক্ষার্থী / ইউজার</span>
            </button>
            <button
              type="button"
              onClick={() => setRoleTab("AFFILIATE")}
              className={`py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                roleTab === "AFFILIATE"
                  ? "bg-white text-[#E53945] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>অ্যাফিলিয়েট পার্টনার</span>
            </button>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5 shadow-2xs animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-semibold leading-relaxed">{errorMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            {/* Identifier (Email / Phone) */}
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
                  placeholder={
                    roleTab === "AFFILIATE"
                      ? "marketer@skilljobs.com বা 017XXXXXXXX"
                      : "student@skilljobs.com বা 017XXXXXXXX"
                  }
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945] focus:ring-4 focus:ring-red-500/10 transition-all shadow-2xs"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#172033]">পাসওয়ার্ড</label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] text-[#2563EB] hover:text-blue-700 hover:underline font-bold transition-colors"
                >
                  পাসওয়ার্ড ভুলে গেছেন?
                </Link>
              </div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#E53945] transition-colors">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-3 rounded-2xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945] focus:ring-4 focus:ring-red-500/10 transition-all shadow-2xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  title={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-[#E53945] focus:ring-red-400 border-slate-300 accent-[#E53945]"
                />
                <span className="text-xs text-slate-600 font-medium">আমাকে মনে রাখুন</span>
              </label>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#E53945] via-rose-600 to-red-600 hover:from-red-600 hover:to-rose-700 active:scale-[0.99] text-white font-black text-sm shadow-xl shadow-red-500/25 hover:shadow-red-500/40 disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>যাচাই করা হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {roleTab === "AFFILIATE"
                        ? "অ্যাফিলিয়েট লগইন করুন"
                        : "শিক্ষার্থী লগইন করুন"}
                    </span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* New to skilljobs? Create an account (Affiliate & User / Student Cards) */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="text-center">
              <p className="text-xs font-black text-[#172033]">
                New to skill.jobs? Create an account
              </p>
              <p className="text-[11px] text-[#64748B]">
                স্কিলজবসে নতুন? আপনার প্রয়োজনীয় একাউন্ট বেছে নিন
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* User / Learner Sign Up */}
              <Link
                href="/register"
                className="p-3 rounded-2xl border border-slate-200 hover:border-blue-400 bg-white hover:bg-blue-50/30 transition-all flex items-center justify-between group shadow-2xs hover:shadow-xs"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] text-[#64748B] font-medium leading-none mb-1">
                      কোর্স শিখতে চান?
                    </p>
                    <p className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                      Student Sign Up
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0 ml-1" />
              </Link>

              {/* Affiliate Sign Up */}
              <Link
                href="/register?role=affiliate"
                className="p-3 rounded-2xl border border-purple-200 hover:border-purple-400 bg-white hover:bg-purple-50/30 transition-all flex items-center justify-between group shadow-2xs hover:shadow-xs"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] text-[#64748B] font-medium leading-none mb-1">
                      কমিশন আয় করবেন?
                    </p>
                    <p className="text-xs font-bold text-purple-700 group-hover:text-purple-900 transition-colors">
                      Affiliate Sign Up
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-purple-400 group-hover:text-purple-700 group-hover:translate-x-0.5 transition-all shrink-0 ml-1" />
              </Link>
            </div>

            {/* Need Help Phone */}
            <div className="pt-1 text-center">
              <a
                href="tel:+8801847334785"
                className="inline-flex items-center gap-2 text-xs font-semibold text-sky-700 hover:text-sky-900 hover:underline transition-colors py-1 px-3 rounded-full hover:bg-sky-50"
              >
                <PhoneCall className="w-3.5 h-3.5 text-sky-600" />
                <span>Need help? Call us now (+880 1847-334785)</span>
              </a>
            </div>

            {/* Return to Home link */}
            <div className="pt-1 text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-400 hover:text-slate-700 transition-colors"
              >
                <Home className="w-3.5 h-3.5" />
                <span>স্কিলজবস হোমপেজে ফিরে যান</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
