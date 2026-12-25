"use client";

import Image from "next/image";
import { RevealUp } from "@/components/motion/MotionParallax";

export default function AuthorityBadges() {
  return (
    <section className="py-10 bg-[#f3f7fb] border-b border-slate-200/70">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-center">
          <RevealUp delay={0}>
            <div className="flex items-center justify-center gap-3 rounded-2xl bg-white border border-slate-200/70 px-5 py-4 h-20 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all">
              <div className="relative w-10 h-10 shrink-0">
                <Image
                  src="/images/emblem.jpg"
                  alt="Doctor of Dental Surgery"
                  fill
                  sizes="40px"
                  className="object-contain"
                />
              </div>
              <span className="font-sans text-sm sm:text-base text-[#071426] font-bold leading-tight">
                Doctor of Dental Surgery
              </span>
            </div>
          </RevealUp>

          <RevealUp delay={0.06}>
            <div className="flex items-center justify-center rounded-2xl bg-white border border-slate-200/70 px-5 py-4 h-20 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all">
              <div className="relative w-28 h-12">
                <Image
                  src="/images/ada-logo.svg"
                  alt="American Dental Association"
                  fill
                  sizes="112px"
                  className="object-contain"
                />
              </div>
            </div>
          </RevealUp>

          <RevealUp delay={0.12}>
            <div className="flex items-center justify-center rounded-2xl bg-white border border-slate-200/70 px-5 py-4 h-20 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all">
              <div className="relative w-28 h-12">
                <Image
                  src="/images/CDA-logo.webp"
                  alt="California Dental Association"
                  fill
                  sizes="112px"
                  className="object-contain"
                />
              </div>
            </div>
          </RevealUp>

          <RevealUp delay={0.18}>
            <div className="flex items-center justify-center rounded-2xl bg-white border border-slate-200/70 px-5 py-4 h-20 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all">
              <div className="relative w-32 h-12">
                <Image
                  src="/images/lads_logo.png"
                  alt="Los Angeles Dental Society"
                  fill
                  sizes="128px"
                  className="object-contain"
                />
              </div>
            </div>
          </RevealUp>
        </div>
      </div>
    </section>
  );
}
