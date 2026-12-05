"use client";

import { useState } from "react";
import Image from "next/image";

const faqs = [
  {
    question: "Do you accept new patients?",
    answer: "Yes. We welcome new patients of all ages and are happy to help you schedule a first visit, review your dental history, and create a personalized treatment plan that meets your goals.",
  },
  {
    question: "Do you accept insurance?",
    answer: "Yes, we work with most major dental insurance plans. Our team will help maximize your benefits and explain your coverage before any treatment. We also offer flexible payment options for uninsured patients.",
  },
  {
    question: "Do you offer financing?",
    answer: "Absolutely. We've partnered with CareCredit to offer flexible financing options with low monthly payments. We believe everyone deserves access to quality dental care.",
  },
  {
    question: "How long does teeth whitening take?",
    answer: "Our in-office professional whitening takes about 60-90 minutes and can brighten your teeth up to 8 shades. We also offer take-home custom trays for gradual whitening at your convenience.",
  },
  {
    question: "Do you treat dental emergencies?",
    answer: "Yes, we understand dental emergencies happen. Call us immediately and we'll do our best to see you the same day. Same-day appointments are available for urgent situations.",
  },
  {
    question: "Do you provide family dentistry?",
    answer: "Yes. We care for children, teens, adults, and seniors with preventive, restorative, and cosmetic dental services designed for the whole family.",
  },
  {
    question: "Is Invisalign right for me?",
    answer: "Invisalign can treat most orthodontic issues including crowding, gaps, and bite problems. During a consultation, Dr. Ferrari will evaluate your smile and create a customized treatment plan.",
  },
  {
    question: "How often should I visit the dentist?",
    answer: "We recommend regular checkups every 6 months for optimal oral health. However, depending on your individual needs, Dr. Ferrari may recommend more frequent visits.",
  },
];

function FAQItem({
  faq,
  isOpen,
  onClick,
}: {
  faq: (typeof faqs)[0];
  isOpen: boolean;
  onClick: () => void;
}) {
  return (
    <div className="border-b border-slate-200 last:border-0">
      <button
        onClick={onClick}
        className="w-full py-5 flex items-center justify-between text-left group"
      >
        <span
          className={`text-[16px] font-bold transition-colors ${
            isOpen
              ? "text-cyan-500"
              : "text-blue-950 group-hover:text-cyan-600"
          }`}
        >
          {faq.question}
        </span>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ml-4 transition-colors ${isOpen ? 'bg-cyan-500 text-white' : 'bg-slate-100 text-blue-950'}`}>
          <svg
            className={`h-4 w-4 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ${
          isOpen ? "max-h-48 pb-5" : "max-h-0"
        }`}
      >
        <p className="text-[15px] text-slate-500 leading-relaxed">
          {faq.answer}
        </p>
      </div>
    </div>
  );
}

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="py-24 lg:py-32 bg-white">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">
          
          {/* Left side - Image with overlapping blue box */}
          <div className="relative mx-auto lg:mx-0 w-full max-w-lg mb-12 lg:mb-0">
            <div className="relative w-full aspect-[4/5] rounded-3xl overflow-hidden z-10">
              <Image
                src="/images/dr-ferrari-portrait.jpg"
                alt="Patient consultation"
                fill
                className="object-cover"
              />
            </div>
            
            <div className="absolute -bottom-10 -right-6 lg:-right-12 bg-blue-950 p-8 rounded-3xl z-20 text-white max-w-[220px]">
              <h4 className="text-4xl font-bold text-cyan-400 mb-2">20+</h4>
              <p className="font-bold text-lg leading-tight mb-2">Years of<br />Experience</p>
              <p className="text-xs text-blue-200">Providing top-tier dental care in Culver City.</p>
            </div>
          </div>

          {/* Right side - Text and Accordion */}
          <div>
            <h2 className="text-[12px] font-bold text-cyan-500 uppercase tracking-wider mb-4">
              Patient Info
            </h2>
            <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] text-blue-950 mb-6">
              Why choose our service?
            </h3>
            <p className="text-lg text-slate-500 leading-relaxed font-light mb-10">
              We combine years of expertise with the latest technology to ensure your visits are comfortable, efficient, and effective.
            </p>

            <div className="bg-white rounded-3xl p-6 border border-slate-100">
              {faqs.map((faq, index) => (
                <FAQItem
                  key={faq.question}
                  faq={faq}
                  isOpen={openIndex === index}
                  onClick={() =>
                    setOpenIndex(openIndex === index ? null : index)
                  }
                />
              ))}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
