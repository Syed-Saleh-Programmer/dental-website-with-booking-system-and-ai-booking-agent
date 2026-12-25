"use client";

import Link from "next/link";
import Image from "next/image";
import { Check, Minus } from "lucide-react";
import {
  ParallaxDepthLayer,
  ParallaxSection,
  ParallaxWatermark,
  RevealUp,
} from "@/components/motion/MotionParallax";

const comparisonRows = [
  {
    feature: "Same-day emergency availability",
    ferrari: true,
    traditional: false,
  },
  {
    feature: "Trilingual care (EN / ES / PT)",
    ferrari: true,
    traditional: false,
  },
  {
    feature: "Low-radiation digital X-rays & VELscope",
    ferrari: true,
    traditional: "Partial",
  },
  {
    feature: "Upfront, transparent treatment pricing",
    ferrari: true,
    traditional: false,
  },
  {
    feature: "Instant online booking & rescheduling",
    ferrari: true,
    traditional: false,
  },
];

export default function About() {
  return (
    <ParallaxSection
      zIndex={20}
      className="py-16 lg:py-24 bg-white border-t border-slate-200/80 relative overflow-hidden"
    >
      <ParallaxWatermark
        text="CONFIDENCE · PRECISION · CARE"
        className="text-[#041434]/[0.03]"
        direction="left"
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 space-y-20 relative z-10">
        {/* Clean Architectural Split Card */}
        <div className="relative rounded-3xl bg-[#EFF6FF] border border-[#BFDBFE] p-8 sm:p-12 lg:p-14 overflow-hidden">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
            <div className="lg:col-span-6">
              <RevealUp>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0055D4] mb-3">
                  Patient-First Philosophy
                </p>
                <h2 className="font-display font-extrabold uppercase text-4xl sm:text-5xl lg:text-[54px] leading-[0.96] text-[#041434] mb-5">
                  Your smile powers your confidence.
                </h2>
                <p className="text-base sm:text-lg text-[#1E293B] leading-relaxed mb-8 max-w-xl">
                  Dr. Cristiana Ferrari brings over 20 years of clinical
                  experience in general and cosmetic dentistry to Culver City,
                  delivering unhurried care in English, Spanish, and Portuguese.
                </p>
                <div className="flex flex-wrap gap-3.5">
                  <Link
                    href="/about"
                    className="inline-flex h-11 items-center justify-center rounded-full bg-[#38BDF8] px-7 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
                  >
                    Meet Dr. Ferrari
                  </Link>
                  <Link
                    href="/book"
                    className="inline-flex h-11 items-center justify-center rounded-full border-2 border-[#041434] bg-white px-7 text-sm font-bold text-[#041434] hover:bg-[#041434] hover:text-white transition-colors"
                  >
                    Book a Visit
                  </Link>
                </div>
              </RevealUp>
            </div>

            {/* Layered Right Portrait */}
            <div className="lg:col-span-6 relative">
              <ParallaxDepthLayer offsetY={-22}>
                <div className="relative aspect-[16/11] w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                  <Image
                    src="/images/dr-ferrari-portrait.jpg"
                    alt="Dr. Cristiana Ferrari, DDS"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover object-top"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-slate-950/40 via-transparent to-transparent"
                  />
                  <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-md rounded-xl px-4 py-2.5 border border-slate-200">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">
                      ADA · CDA · LADS Member
                    </p>
                    <p className="text-xs font-bold text-slate-950">
                      Doctor of Dental Surgery
                    </p>
                  </div>
                </div>
              </ParallaxDepthLayer>
            </div>
          </div>
        </div>

        {/* Comparison Matrix */}
        <RevealUp>
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0055D4] mb-2">
              The Difference
            </p>
            <h3 className="font-display font-bold uppercase text-3xl sm:text-4xl text-[#041434]">
              More than a standard checkup
            </h3>
          </div>

          <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="grid grid-cols-12 items-center text-xs sm:text-sm font-bold border-b border-slate-200">
              <div className="col-span-6 p-5 text-[#334155] uppercase tracking-wider">
                Clinical Standard
              </div>
              <div className="col-span-3 p-5 bg-[#041434] text-white text-center">
                Dr. Ferrari, DDS
              </div>
              <div className="col-span-3 p-5 text-[#334155] text-center">
                Typical Clinic
              </div>
            </div>

            {comparisonRows.map((row) => (
              <div
                key={row.feature}
                className="grid grid-cols-12 items-center border-b border-slate-100 last:border-0 text-sm"
              >
                <div className="col-span-6 p-4 sm:p-5 font-semibold text-[#041434]">
                  {row.feature}
                </div>
                <div className="col-span-3 p-4 sm:p-5 bg-[#051A44] text-white flex justify-center">
                  <span className="w-6 h-6 rounded-full bg-[#38BDF8] text-[#041434] flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                </div>
                <div className="col-span-3 p-4 sm:p-5 text-slate-500 flex justify-center text-xs font-semibold">
                  {row.traditional === "Partial" ? (
                    <span>Varies</span>
                  ) : (
                    <Minus className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </RevealUp>
      </div>
    </ParallaxSection>
  );
}
