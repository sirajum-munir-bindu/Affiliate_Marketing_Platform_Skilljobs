"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowLeft,
  User,
  Mail,
  Phone,
  Lock,
  AlertCircle,
  Home,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
  Briefcase,
  CheckCircle2,
  FileText,
  CreditCard,
  Globe,
  UploadCloud,
  X,
} from "lucide-react";
import { useSearchParams } from "next/navigation";

type IdentityOption = "BIRTH_CERTIFICATE" | "NATIONAL_ID" | "PASSPORT";

const IDENTITY_OPTIONS: {
  id: IdentityOption;
  label: string;
  subLabel: string;
  numberLabel: string;
  numberPlaceholder: string;
  infoLabel: string;
  infoPlaceholder: string;
  frontLabel: string;
  hasBackImage?: boolean;
}[] = [
  {
    id: "BIRTH_CERTIFICATE",
    label: "জন্ম নিবন্ধন",
    subLabel: "Birth Certificate",
    numberLabel: "জন্ম নিবন্ধন নম্বর (১৭ ডিজিট) *",
    numberPlaceholder: "যেমন: 20011234567890123",
    infoLabel: "জন্ম তারিখ / নিবন্ধন তথ্য",
    infoPlaceholder: "যেমন: 15-08-2001, ঢাকা",
    frontLabel: "জন্ম নিবন্ধনের ছবি আপলোড করুন *",
  },
  {
    id: "NATIONAL_ID",
    label: "NID কার্ড",
    subLabel: "National ID",
    numberLabel: "এনআইডি (NID) নম্বর *",
    numberPlaceholder: "যেমন: 1998123456789",
    infoLabel: "NID অনুযায়ী পূর্ণ নাম / তথ্য",
    infoPlaceholder: "যেমন: Md. Tanvir Ahmed",
    frontLabel: "NID সামনের অংশের ছবি *",
    hasBackImage: true,
  },
  {
    id: "PASSPORT",
    label: "পাসপোর্ট",
    subLabel: "Passport",
    numberLabel: "পাসপোর্ট নম্বর *",
    numberPlaceholder: "যেমন: A01234567",
    infoLabel: "পাসপোর্ট মেয়াদ / হোল্ডার তথ্য",
    infoPlaceholder: "যেমন: মেয়াদ ২০৩০ পর্যন্ত",
    frontLabel: "পাসপোর্টের তথ্য পাতার ছবি *",
  },
];

function RegisterContent() {
  const searchParams = useSearchParams();
  const isAffiliateIntent = searchParams.get("role") === "affiliate";

  const [step, setStep] = useState<1 | 2>(1);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    occupation: "",
    channels: "",
    experience: "",
    whyJoin: "",
    identityType: "NATIONAL_ID" as IdentityOption,
    identityNumber: "",
    identityInfo: "",
    identityFrontImage: "",
    identityBackImage: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const activeIdentityMeta =
    IDENTITY_OPTIONS.find((opt) => opt.id === formData.identityType) || IDENTITY_OPTIONS[1];

  const handleSelectIdentityType = (nextType: IdentityOption) => {
    if (nextType === formData.identityType) return;
    setErrorMessage("");
    setFormData((prev) => ({
      ...prev,
      identityType: nextType,
      identityNumber: "",
      identityInfo: "",
      identityFrontImage: "",
      identityBackImage: "",
    }));
  };

  const handleImageUpload = (
    field: "identityFrontImage" | "identityBackImage",
    file: File | null
  ) => {
    if (!file) return;
    setErrorMessage("");

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setErrorMessage("শুধুমাত্র JPG, PNG অথবা WEBP ফরম্যাটের ছবি আপলোড করুন।");
      return;
    }

    if (file.size > 2.5 * 1024 * 1024) {
      setErrorMessage("প্রতিটি ছবির সাইজ ২.৫ মেগাবাইটের কম হতে হবে।");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setFormData((prev) => ({ ...prev, [field]: result }));
    };
    reader.onerror = () => {
      setErrorMessage("ছবি পড়তে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
    };
    reader.readAsDataURL(file);
  };

  const validateStepOne = (): string | null => {
    if (formData.name.trim().length < 2) {
      return "পূর্ণ নাম কমপক্ষে ২ অক্ষরের হতে হবে";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      return "সঠিক ইমেইল অ্যাড্রেস প্রদান করুন";
    }
    if (!/^(?:\+88|88)?(01[3-9]\d{8})$/.test(formData.phone.trim())) {
      return "সঠিক বাংলাদেশী মোবাইল নম্বর প্রদান করুন (যেমন: 01712345678)";
    }
    if (formData.password.length < 6) {
      return "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে";
    }
    if (formData.password !== formData.confirmPassword) {
      return "উভয় পাসওয়ার্ড এক হতে হবে";
    }
    return null;
  };

  const handleNextStep = () => {
    setErrorMessage("");
    const err = validateStepOne();
    if (err) {
      setErrorMessage(err);
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isAffiliateIntent && step === 1) {
      handleNextStep();
      return;
    }

    setErrorMessage("");
    const stepOneErr = validateStepOne();
    if (stepOneErr) {
      setErrorMessage(stepOneErr);
      return;
    }

    if (isAffiliateIntent) {
      if (!formData.occupation.trim()) {
        setErrorMessage("অনুগ্রহ করে আপনার বর্তমান পেশা লিখুন");
        return;
      }
      if (!formData.channels.trim()) {
        setErrorMessage("অনুগ্রহ করে প্রমোশনের মাধ্যম (Channels) লিখুন");
        return;
      }
      if (!formData.identityNumber.trim() || formData.identityNumber.trim().length < 4) {
        setErrorMessage(`অনুগ্রহ করে সঠিক ${activeIdentityMeta.label} নম্বর প্রদান করুন`);
        return;
      }
      if (!formData.identityFrontImage) {
        setErrorMessage(`অনুগ্রহ করে ${activeIdentityMeta.label} এর ছবি আপলোড করুন`);
        return;
      }
    }

    setIsLoading(true);
    try {
      const payload = isAffiliateIntent
        ? {
            ...formData,
            role: "affiliate",
            identityBackImage:
              formData.identityType === "NATIONAL_ID" ? formData.identityBackImage : undefined,
          }
        : {
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
            password: formData.password,
            confirmPassword: formData.confirmPassword,
            role: "student",
          };

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "রেজিস্ট্রেশন ব্যর্থ হয়েছে");
      }

      window.location.href =
        data.redirectUrl || (isAffiliateIntent ? "/affiliate/dashboard" : "/student/dashboard");
    } catch (err: any) {
      setErrorMessage(err.message || "রেজিস্ট্রেশন ব্যর্থ হয়েছে");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`bg-white/95 backdrop-blur-xl rounded-[32px] border border-white/80 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] p-6 sm:p-9 space-y-6 relative overflow-hidden transition-all w-full ${
        isAffiliateIntent && step === 2 ? "max-w-[560px]" : "max-w-[480px]"
      }`}
    >
      {/* Top Brand Accent Line */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#E53945] via-rose-500 to-amber-500" />

      {/* Top Nav Bar */}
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
          <span>নিরাপদ রেজিস্ট্রেশন</span>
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
        <h1 className="text-2xl sm:text-[26px] font-black text-[#172033] tracking-tight">
          {isAffiliateIntent ? "অ্যাফিলিয়েট হিসেবে যোগ দিন" : "নতুন একাউন্ট খুলুন"}
        </h1>
        <p className="text-xs text-[#64748B] leading-relaxed max-w-xs mx-auto">
          {isAffiliateIntent
            ? "সফলভাবে রেজিস্ট্রেশন সম্পন্ন করে অ্যাফিলিয়েট পার্টনারশিপ আবেদন করুন"
            : "স্কিলজবস প্ল্যাটফর্মে শিক্ষার্থী বা মেম্বার হিসেবে যুক্ত হোন"}
        </p>
      </div>

      {/* Step Indicator for Affiliate 2-Step Sign Up */}
      {isAffiliateIntent && (
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100/90 border border-slate-200/70 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => {
              setErrorMessage("");
              setStep(1);
            }}
            className={`py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              step === 1
                ? "bg-white text-[#172033] shadow-2xs"
                : "text-emerald-700 bg-emerald-50/70"
            }`}
          >
            {step === 2 ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <span className="w-4 h-4 rounded-full bg-[#E53945] text-white text-[10px] font-black flex items-center justify-center shrink-0">
                1
              </span>
            )}
            <span>একাউন্ট তথ্য</span>
          </button>

          <div
            className={`py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              step === 2 ? "bg-white text-purple-800 shadow-2xs" : "text-slate-500"
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${
                step === 2 ? "bg-purple-600 text-white" : "bg-slate-300 text-white"
              }`}
            >
              2
            </span>
            <span>পার্টনারশিপ ও প্রমাণ</span>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5 shadow-2xs animate-in fade-in duration-150">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span className="font-semibold leading-relaxed">{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* STEP 1 (or single-step for Student) */}
        {(!isAffiliateIntent || step === 1) && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#172033]">আপনার পূর্ণ নাম</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#E53945] transition-colors">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  placeholder="যেমন: তানভীর আহমেদ"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945] focus:ring-4 focus:ring-red-500/10 transition-all shadow-2xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#172033]">ইমেইল অ্যাড্রেস</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#E53945] transition-colors">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  placeholder="example@mail.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945] focus:ring-4 focus:ring-red-500/10 transition-all shadow-2xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#172033]">মোবাইল নম্বর (bKash সহ)</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#E53945] transition-colors">
                  <Phone className="w-4 h-4" />
                </div>
                <input
                  type="tel"
                  required
                  placeholder="01712345678"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945] focus:ring-4 focus:ring-red-500/10 transition-all shadow-2xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#172033]">পাসওয়ার্ড</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#E53945] transition-colors">
                    <Lock className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="কমপক্ষে ৬ অক্ষর"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full pl-9 pr-3 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/60 focus:bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945] focus:ring-4 focus:ring-red-500/10 transition-all shadow-2xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#172033]">নিশ্চিত করুন</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#E53945] transition-colors">
                    <Lock className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="পুনরায় পাসওয়ার্ড"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="w-full pl-9 pr-8 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/60 focus:bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945] focus:ring-4 focus:ring-red-500/10 transition-all shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                    title={showPassword ? "লুকান" : "দেখুন"}
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2">
              {isAffiliateIntent ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#E53945] via-rose-600 to-red-600 hover:from-red-600 hover:to-rose-700 active:scale-[0.99] text-white font-black text-sm shadow-xl shadow-red-500/25 hover:shadow-red-500/40 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>পরবর্তী ধাপ (Next)</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#E53945] via-rose-600 to-red-600 hover:from-red-600 hover:to-rose-700 active:scale-[0.99] text-white font-black text-sm shadow-xl shadow-red-500/25 hover:shadow-red-500/40 disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>একাউন্ট তৈরি হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <span>একাউন্ট তৈরি করুন</span>
                      <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 2 (Affiliate Partnership Details + Single Identity Document Evidence) */}
        {isAffiliateIntent && step === 2 && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Partnership Info */}
            <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-100 space-y-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900 border-b border-purple-100/80 pb-2">
                <Briefcase className="w-3.5 h-3.5 text-purple-600" />
                <span>অ্যাফিলিয়েট পার্টনারশিপ তথ্য</span>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#172033]">
                  আপনার বর্তমান পেশা *
                </label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: ছাত্র, ডিজিটাল মার্কেটার, ফ্রিল্যান্সার বা চাকরিজীবী"
                  value={formData.occupation}
                  onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#172033]">
                  কোর্স ও প্রোডাক্ট প্রমোশনের মাধ্যম (Channels) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: ফেসবুক পেজ, গ্রুপ, ইউটিউব, টিকটক বা ওয়েবসাইট"
                  value={formData.channels}
                  onChange={(e) => setFormData({ ...formData, channels: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-[#172033]">
                    মার্কেটিং বা সেলস অভিজ্ঞতা
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: নতুন, ৬ মাস, ১ বছর"
                    value={formData.experience}
                    onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-[#172033]">
                    কেন যুক্ত হতে চান?
                  </label>
                  <input
                    type="text"
                    placeholder="সংক্ষিপ্ত কারণ..."
                    value={formData.whyJoin}
                    onChange={(e) => setFormData({ ...formData, whyJoin: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945]"
                  />
                </div>
              </div>
            </div>

            {/* Single-Option Identity Document & Picture Evidence */}
            <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#172033]">
                  <ShieldCheck className="w-4 h-4 text-[#E53945]" />
                  <span>পরিচয়পত্র ও প্রমাণ (যেকোনো ১টি নির্বাচন করুন)</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-[#E53945] border border-rose-200">
                  শুধুমাত্র ১টি
                </span>
              </div>

              {/* 1-of-3 Selector */}
              <div className="grid grid-cols-3 gap-2">
                {IDENTITY_OPTIONS.map((opt) => {
                  const isSelected = formData.identityType === opt.id;
                  const Icon =
                    opt.id === "BIRTH_CERTIFICATE"
                      ? FileText
                      : opt.id === "NATIONAL_ID"
                      ? CreditCard
                      : Globe;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectIdentityType(opt.id)}
                      className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#E53945] bg-white shadow-xs ring-2 ring-red-100"
                          : "border-slate-200 bg-white/60 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Icon
                          className={`w-3.5 h-3.5 ${
                            isSelected ? "text-[#E53945]" : "text-slate-400"
                          }`}
                        />
                        <span
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                            isSelected
                              ? "border-[#E53945] bg-[#E53945]"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </span>
                      </div>
                      <p className="text-[11px] font-black text-[#172033] leading-tight">
                        {opt.label}
                      </p>
                      <p className="text-[9px] text-slate-400 truncate">{opt.subLabel}</p>
                    </button>
                  );
                })}
              </div>

              {/* Active Option Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-[#172033]">
                    {activeIdentityMeta.numberLabel}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={activeIdentityMeta.numberPlaceholder}
                    value={formData.identityNumber}
                    onChange={(e) => setFormData({ ...formData, identityNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-[#172033]">
                    {activeIdentityMeta.infoLabel}
                  </label>
                  <input
                    type="text"
                    placeholder={activeIdentityMeta.infoPlaceholder}
                    value={formData.identityInfo}
                    onChange={(e) => setFormData({ ...formData, identityInfo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#E53945]"
                  />
                </div>
              </div>

              {/* Image Evidence Upload */}
              <div
                className={`grid grid-cols-1 ${
                  activeIdentityMeta.hasBackImage ? "sm:grid-cols-2" : ""
                } gap-3`}
              >
                {/* Front / Main Picture */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-[#172033]">
                    {activeIdentityMeta.frontLabel}
                  </label>
                  {formData.identityFrontImage ? (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-white">
                      <img
                        src={formData.identityFrontImage}
                        alt={activeIdentityMeta.frontLabel}
                        className="w-full h-28 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, identityFrontImage: "" })}
                        className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/70 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                        title="ছবি সরান"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#E53945] bg-white hover:bg-rose-50/30 transition-all cursor-pointer text-center">
                      <UploadCloud className="w-5 h-5 text-[#E53945]" />
                      <span className="text-[11px] font-bold text-slate-700">
                        ছবি নির্বাচন করুন
                      </span>
                      <span className="text-[10px] text-slate-400">JPG, PNG, WEBP (সর্বোচ্চ ২.৫ MB)</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) =>
                          handleImageUpload("identityFrontImage", e.target.files?.[0] || null)
                        }
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Back Picture (Only for NID Card) */}
                {activeIdentityMeta.hasBackImage && (
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-[#172033]">
                      NID পেছনের অংশের ছবি (ঐচ্ছিক)
                    </label>
                    {formData.identityBackImage ? (
                      <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-white">
                        <img
                          src={formData.identityBackImage}
                          alt="NID পেছনের অংশ"
                          className="w-full h-28 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, identityBackImage: "" })}
                          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/70 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                          title="ছবি সরান"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 bg-white hover:bg-blue-50/30 transition-all cursor-pointer text-center">
                        <UploadCloud className="w-5 h-5 text-blue-600" />
                        <span className="text-[11px] font-bold text-slate-700">
                          পেছনের ছবি দিন
                        </span>
                        <span className="text-[10px] text-slate-400">JPG, PNG, WEBP</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) =>
                            handleImageUpload("identityBackImage", e.target.files?.[0] || null)
                          }
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                )}
              </div>

              <p className="text-[10px] text-purple-700 bg-purple-100/60 p-2.5 rounded-lg leading-relaxed">
                * রেজিস্ট্রেশনের পর আপনার আবেদন ও ডকুমেন্ট প্রমাণ এডমিন পর্যালোচনায় (Pending for Admin Approval) থাকবে। এডমিন অনুমোদন দিলে আপনার রেফারেল লিংক ও কমিশন সক্রিয় হবে।
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setErrorMessage("");
                  setStep(1);
                }}
                className="px-4 py-3.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>পিছনে</span>
              </button>

              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#E53945] via-rose-600 to-red-600 hover:from-red-600 hover:to-rose-700 active:scale-[0.99] text-white font-black text-sm shadow-xl shadow-red-500/25 hover:shadow-red-500/40 disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>একাউন্ট তৈরি হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <span>একাউন্ট তৈরি করুন</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </form>

      <div className="text-center pt-3 border-t border-slate-100 space-y-3">
        <p className="text-xs text-[#64748B]">
          ইতিমধ্যে একাউন্ট আছে?{" "}
          <Link
            href="/login"
            className="text-[#2563EB] hover:text-blue-700 font-black hover:underline transition-colors"
          >
            লগইন করুন
          </Link>
        </p>

        <div className="pt-1">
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
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-gradient-to-br from-slate-50 via-slate-100/70 to-rose-50/30">
      <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-rose-200/20 via-transparent to-teal-200/20 blur-3xl pointer-events-none" />

      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(#0F172A 1px, transparent 1px)`,
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative z-10 w-full flex justify-center">
        <Suspense fallback={<div className="text-xs text-slate-400">লোড হচ্ছে...</div>}>
          <RegisterContent />
        </Suspense>
      </div>
    </div>
  );
}
