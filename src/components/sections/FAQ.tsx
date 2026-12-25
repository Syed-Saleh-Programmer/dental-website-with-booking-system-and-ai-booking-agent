"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronDown } from "lucide-react";

interface FAQEntry {
  _id?: string;
  question: string;
  answer: string;
}

const defaultFaqs: FAQEntry[] = [
  {
    question: "Do you accept new patients?",
    answer:
      "Yes. We welcome new patients of all ages and are happy to help you schedule a first visit, review your dental history, and create a personalized treatment plan.",
  },
  {
    question: "Do you accept insurance?",
    answer:
      "Yes, we work with most major PPO dental insurance plans. Our team verifies your benefits before treatment and handles claims filing for you.",
  },
  {
    question: "Do you offer financing?",
    answer:
      "Yes. We accept both CareCredit and Cherry financing with flexible monthly payment options for general, implant, and cosmetic dentistry.",
  },
  {
    question: "What are your Culver City office hours?",
    answer:
      "We are open Monday 9:00 AM – 6:00 PM, Tuesday through Thursday 8:00 AM – 5:00 PM, and Friday 8:00 AM – 1:00 PM (closed Saturday and Sunday).",
  },
  {
    question: "Do you treat dental emergencies?",
    answer:
      "Yes. Call us at (310) 642-5999 or book an emergency slot online for same-day urgent care.",
  },
  {
    question: "Can I book or reschedule my visit online?",
    answer:
      "Yes. Routine cleanings and exams confirm immediately in Pacific Time, and you can reschedule or cancel online anytime.",
  },
  {
    question: "How often should I visit the dentist?",
    answer:
      "We recommend regular checkups every 6 months for preventive exams and cleanings.",
  },
];

function FAQItem({
  faq,
  isOpen,
  onClick,
}: {
  faq: FAQEntry;
  isOpen: boolean;
  onClick: () => void;
}) {
  return (
    <div className="border-b border-slate-200/80 last:border-0">
      <button
        type="button"
        onClick={onClick}
        className="w-full py-4 flex items-center justify-between text-left group cursor-pointer"
      >
        <span
          className={`text-[15px] font-bold transition-colors ${
            isOpen
              ? "text-cyan-600"
              : "text-blue-950 group-hover:text-cyan-600"
          }`}
        >
          {faq.question}
        </span>
        <span
          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ml-4 transition-colors ${
            isOpen
              ? "bg-[#38BDF8] text-[#041434]"
              : "bg-slate-100 text-[#041434] group-hover:bg-slate-200"
          }`}
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>
      {isOpen && (
        <div className="pb-4 pr-8">
          <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
        </div>
      )}
    </div>
  );
}

export default function FAQ({ faqs }: { faqs?: FAQEntry[] }) {
  const items = faqs && faqs.length > 0 ? faqs : defaultFaqs;
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="py-20 lg:py-28 bg-white border-t border-slate-100">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-5">
            <div className="relative w-full aspect-[4/5] rounded-3xl overflow-hidden border border-slate-200/80 shadow-md">
              <Image
                src="/images/hero-bg.jpg"
                alt="Culver City Family Dental Care Suite"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
              <div className="absolute bottom-5 right-5 bg-[#38BDF8] text-[#041434] px-6 py-5 rounded-2xl max-w-[205px]">
                <p className="font-display text-3xl font-extrabold leading-none mb-1">
                  20+
                </p>
                <p className="font-extrabold text-sm leading-snug">
                  Years in Culver City
                </p>
                <p className="text-xs font-semibold text-[#051A44] mt-1">
                  Cosmetic &amp; family dentistry
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <h2 className="font-display font-extrabold uppercase text-3xl sm:text-4xl lg:text-[44px] leading-[1.04] text-[#041434] mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-base sm:text-lg text-[#334155] leading-relaxed mb-8 max-w-xl">
              Common questions about appointments, insurance, and treatments.
            </p>

            <div className="bg-[#F4F7FB] rounded-3xl p-6 sm:p-8 border border-slate-200 mb-7">
              {items.map((faq, index) => (
                <FAQItem
                  key={faq._id ?? faq.question}
                  faq={faq}
                  isOpen={openIndex === index}
                  onClick={() =>
                    setOpenIndex(openIndex === index ? null : index)
                  }
                />
              ))}
            </div>

            <div className="flex flex-wrap gap-3.5">
              <Link
                href="/book"
                className="inline-flex h-11 items-center justify-center rounded-full bg-[#38BDF8] px-7 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
              >
                Book an Appointment
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-11 items-center justify-center rounded-full border-2 border-[#041434] bg-white px-6 text-sm font-bold text-[#041434] hover:bg-[#041434] hover:text-white transition-colors"
              >
                Ask a Question
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
