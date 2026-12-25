"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import {
  ParallaxExpandSection,
  ParallaxWatermark,
  RevealUp,
} from "@/components/motion/MotionParallax";

const insuranceProviders = [
  { name: "Delta Dental", logo: "/images/delta-dental.png" },
  { name: "Cigna", logo: "/images/cigna.png" },
  { name: "MetLife", logo: "/images/metlife.png" },
  { name: "Guardian", logo: "/images/guardian.png" },
  { name: "Humana", logo: "/images/humana.webp" },
];

export default function Insurance() {
  return (
    <ParallaxExpandSection
      zIndex={50}
      className="py-20 lg:py-28 bg-gradient-to-b from-[#051A44] via-[#092968] to-[#051A44] relative overflow-hidden text-white"
    >
      <ParallaxWatermark
        text="COVERAGE · CLARITY"
        className="text-white/[0.03]"
        direction="right"
      />

      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left Financing Column */}
          <div className="lg:col-span-6 flex flex-col">
            <RevealUp>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#38BDF8] mb-3">
                Transparent Coverage
              </p>
              <h2 className="font-display font-extrabold uppercase text-4xl sm:text-5xl lg:text-[52px] leading-[0.96] mb-5">
                Insurance &amp; flexible payment options.
              </h2>

              <p className="text-base sm:text-lg text-blue-100 mb-8 max-w-lg leading-relaxed">
                We file PPO claims on your behalf and offer flexible monthly
                financing through CareCredit and Cherry with clear, upfront
                treatment estimates.
              </p>

              <ul className="space-y-3.5 mb-9">
                {[
                  "Flexible monthly payment plans through CareCredit and Cherry",
                  "In-network with major PPO dental insurance plans",
                  "Instant online confirmation for cleanings and exams",
                  "Clear cost breakdown before any procedure",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-3.5 text-blue-50 text-sm sm:text-[15px]"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#38BDF8] text-[#041434] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-3.5">
                <Link
                  href="/book"
                  className="inline-flex h-11 items-center justify-center rounded-full bg-[#38BDF8] px-7 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
                >
                  Book Appointment
                </Link>
                <a
                  href="https://www.carecredit.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center rounded-full border-2 border-white/40 px-6 text-sm font-bold text-white hover:bg-white hover:text-[#041434] transition-colors"
                >
                  Apply for CareCredit
                </a>
              </div>
            </RevealUp>
          </div>

          {/* Right White PPO Insurance Card */}
          <div className="lg:col-span-6">
            <div className="bg-white rounded-2xl p-7 sm:p-10 flex flex-col text-slate-950 border border-slate-200">
              <h3 className="font-display font-bold uppercase text-3xl sm:text-4xl mb-2">
                Accepted Insurance
              </h3>
              <p className="text-sm sm:text-base text-slate-600 mb-7 leading-relaxed">
                In-network with major PPO plans. We verify coverage and handle
                claims filing for you.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
                {insuranceProviders.map((provider) => (
                  <div
                    key={provider.name}
                    className="aspect-[3/2] rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center p-4 hover:border-slate-400 hover:bg-white transition-colors"
                  >
                    <div className="w-full flex-grow relative mb-2.5 flex items-center justify-center">
                      <div className="relative w-full h-full">
                        <Image
                          src={provider.logo}
                          alt={provider.name}
                          fill
                          sizes="(max-width: 640px) 45vw, 180px"
                          className="object-contain"
                        />
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-slate-700 text-center">
                      {provider.name}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <span className="text-slate-600 font-medium">
                  Questions about coverage?
                </span>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 font-semibold text-slate-950 hover:text-sky-700 hover:underline"
                >
                  <span>Verify Benefits</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ParallaxExpandSection>
  );
}
