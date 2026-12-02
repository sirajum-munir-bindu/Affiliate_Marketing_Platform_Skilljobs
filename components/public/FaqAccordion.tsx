"use client";

import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";

export interface FaqItem {
  id: string;
  questionBn: string;
  answerBn: string;
}

const DEFAULT_FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq_1",
    questionBn: "স্কিলজবস অ্যাফিলিয়েট প্রোগ্রাম কী এবং কীভাবে কাজ করে?",
    answerBn:
      "এটি একটি নির্ভরযোগ্য পারফরম্যান্স-ভিত্তিক ইনকাম মডেল। আপনি আমাদের প্ল্যাটফর্মে একজন অনুমোদিত অ্যাফিলিয়েট মার্কেটার হিসেবে যুক্ত হয়ে প্রতিটি কোর্সের ইউনিক রেফারেল লিংক পাবেন। আপনার লিংক দিয়ে কোনো শিক্ষার্থী কোর্স কিনলে এবং তা bKash ভেরিফিকেশনে নিশ্চিত হলে আপনি স্বয়ংক্রিয়ভাবে ২০% থেকে ৩৫% কমিশন পাবেন।",
  },
  {
    id: "faq_2",
    questionBn: "রেজিস্ট্রেশনের পর অ্যাফিলিয়েট অনুমোদন হতে কত সময় লাগে?",
    answerBn:
      "সাধারণত ২৪ ঘণ্টার মধ্যে আমাদের টিম আপনার প্রোফাইল ও প্রচারের মাধ্যমগুলো যাচাই করে একাউন্ট অনুমোদন করে। অনুমোদিত হওয়ার সাথে সাথে আপনার ড্যাশবোর্ডে লিংক জেনারেটর এবং লাইভ অ্যানালিটিক্স অ্যাক্টিভ হয়ে যাবে।",
  },
  {
    id: "faq_3",
    questionBn: "কমিশন উত্তোলনের (Payout) নিয়ম কী?",
    answerBn:
      "আপনার অ্যাফিলিয়েট ব্যালেন্সে ন্যূনতম ৫০০ টাকা জমা হলেই আপনি bKash বা ব্যাংক ট্রান্সফারের মাধ্যমে পেমেন্ট রিকোয়েস্ট পাঠাতে পারবেন। আমাদের এডমিন টিম দ্রুত bKash এর মাধ্যমে পেমেন্ট সম্পন্ন করে।",
  },
  {
    id: "faq_4",
    questionBn: "রেফারেল কুকি কতদিন স্থায়ী থাকে?",
    answerBn:
      "আমাদের ট্র্যাকিং সিস্টেমে ৩০ দিনের (30-day attribution window) কুকি মেয়াদ রয়েছে। কোনো শিক্ষার্থী আপনার লিংকে ক্লিক করে ৩০ দিনের মধ্যে কোর্স কিনলেই আপনি কমিশন পাবেন (লাস্ট-ক্লিক অ্যাট্রিবিউশন অনুসারে)।",
  },
  {
    id: "faq_5",
    questionBn: "আমি কি নিজের লিংকে নিজে কিনে কমিশন পেতে পারি?",
    answerBn:
      "না, আত্ম-রেফারেল (Self-referral) সম্পূর্ণ নিষিদ্ধ। আমাদের সিকিউরিটি ইঞ্জিন আইপি এবং ইউজার আইডি ট্র্যাক করে স্ব-রেফারেল বাতিল করে দেয়।",
  },
];

export function FaqAccordion({ faqs: initialFaqs }: { faqs?: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const faqs = initialFaqs && initialFaqs.length > 0 ? initialFaqs : DEFAULT_FAQ_ITEMS;

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="py-20 bg-[#F8FAFC]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#2563EB] text-xs font-semibold mb-3">
            <HelpCircle className="w-3.5 h-3.5" />
            সাধারণ প্রশ্নোত্তর
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#172033] tracking-tight">
            সচরাচর জিজ্ঞাসিত প্রশ্নাবলী (FAQ)
          </h2>
          <p className="mt-3 text-base text-[#475569]">
            অ্যাফিলিয়েট প্রোগ্রাম সম্পর্কে আপনার যেকোনো প্রশ্নের উত্তর জেনে নিন।
          </p>
        </div>

        {/* Accordion List */}
        <div className="space-y-4">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={faq.id}
                className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden transition-all"
              >
                <button
                  type="button"
                  onClick={() => toggle(index)}
                  className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-[#172033] hover:text-[#2563EB] transition-colors"
                >
                  <span>{faq.questionBn}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#64748B] shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[#2563EB]" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-sm text-[#475569] leading-relaxed border-t border-slate-100">
                    {faq.answerBn}
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
