"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useScroll, useTransform, useSpring } from "motion/react";
import { ArrowRight, PhoneCall } from "lucide-react";
import HeroQuickBookCard from "@/components/booking/HeroQuickBookCard";
import HeroScene3D from "@/components/motion/HeroScene3D";
import { ParallaxDepthLayer } from "@/components/motion/MotionParallax";

const HERO_HEADLINE = "PRECISION FAMILY & COSMETIC DENTISTRY.";
const HEADLINE_WORDS = HERO_HEADLINE.split(" ");

const trustStrip = [
  {
    num: "01",
    title: "Same-Day Emergency",
    desc: "Urgent dental care slots reserved daily.",
  },
  {
    num: "02",
    title: "20+ Years Experience",
    desc: "Trusted Culver City practice since 2001.",
  },
  {
    num: "03",
    title: "Digital Diagnostics",
    desc: "Low-radiation X-rays & VELscope screening.",
  },
  {
    num: "04",
    title: "Trilingual Care",
    desc: "Fluent in English, Español, and Português.",
  },
];

export default function Hero() {
  const heroBandRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroBandRef,
    offset: ["start start", "end start"],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
  });
  const heroScale = useTransform(smoothScroll, [0, 1], [1, 0.94]);
  const heroOpacity = useTransform(smoothScroll, [0, 0.85, 1], [1, 0.85, 0.45]);
  const heroY = useTransform(smoothScroll, [0, 1], [0, 48]);

  return (
    <section className="relative bg-[#051A44]">
      {/* Rich Royal Navy Hero Canvas with 3D Recede on Scroll */}
      <motion.div
        ref={heroBandRef}
        style={{
          scale: heroScale,
          opacity: heroOpacity,
          y: heroY,
          transformPerspective: 1400,
        }}
        className="relative overflow-hidden bg-gradient-to-br from-[#051A44] via-[#092968] to-[#051A44] pt-14 pb-28 lg:pt-20 lg:pb-36 will-change-transform"
      >
        <HeroScene3D />

        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            {/* Left High-Contrast Editorial Column */}
            <div className="lg:col-span-7 flex flex-col text-white">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="text-xs font-bold uppercase tracking-[0.22em] text-[#38BDF8] mb-5"
              >
                Dr. Cristiana Ferrari, DDS · Culver City
              </motion.p>

              <h1
                aria-label={HERO_HEADLINE}
                className="font-display font-extrabold uppercase text-5xl sm:text-6xl lg:text-[78px] leading-[0.92] tracking-tight mb-6 text-white"
              >
                {HEADLINE_WORDS.map((word, idx) => (
                  <motion.span
                    key={`${word}-${idx}`}
                    aria-hidden="true"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.5,
                      delay: 0.05 + idx * 0.05,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`inline-block mr-[0.22em] last:mr-0 ${
                      word === "DENTISTRY." ? "text-[#38BDF8]" : "text-white"
                    }`}
                  >
                    {word}
                  </motion.span>
                ))}
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: 0.3,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="text-base sm:text-lg text-blue-100 mb-9 max-w-xl leading-relaxed font-normal"
              >
                Preventive checkups, Invisalign &amp; veneers, and same-day
                emergency visits with transparent treatment plans and instant
                online booking.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.45,
                  delay: 0.38,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="flex flex-wrap items-center gap-4"
              >
                <Link
                  href="/book"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#38BDF8] px-8 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
                >
                  <span>Book Online</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/booking/manage"
                  className="inline-flex h-12 items-center justify-center rounded-full border-2 border-white/40 px-7 text-sm font-bold text-white hover:bg-white hover:text-[#041434] transition-colors"
                >
                  Manage Visit
                </Link>
              </motion.div>

              {/* Clean Architectural Metrics Row */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.48 }}
                className="mt-12 pt-7 border-t border-white/20 grid grid-cols-3 gap-6 max-w-lg"
              >
                <div>
                  <p className="font-display font-bold text-3xl text-white">
                    20+ Yrs
                  </p>
                  <p className="text-xs text-blue-200 mt-1">
                    Clinical Practice
                  </p>
                </div>
                <div>
                  <p className="font-display font-bold text-3xl text-[#38BDF8]">
                    5.0 ★
                  </p>
                  <p className="text-xs text-blue-200 mt-1">330+ Reviews</p>
                </div>
                <div>
                  <p className="font-display font-bold text-3xl text-white">
                    3 Lang
                  </p>
                  <p className="text-xs text-blue-200 mt-1">EN · ES · PT</p>
                </div>
              </motion.div>
            </div>

            {/* Right Clean Architectural Portrait */}
            <div className="lg:col-span-5 relative flex justify-center lg:justify-end">
              <ParallaxDepthLayer
                offsetY={22}
                className="w-full max-w-[420px]"
              >
                <div className="relative w-full aspect-[4/5] rounded-3xl overflow-hidden border-2 border-white/25 bg-white">
                  <Image
                    src="/images/dr-ferrari-portrait.jpg"
                    alt="Dr. Cristiana Ferrari, DDS"
                    fill
                    sizes="(max-width: 1024px) 90vw, 420px"
                    className="object-cover object-top"
                    loading="eager"
                    priority
                  />

                  {/* Crisp High-Contrast Emergency Callout Bar */}
                  <div className="absolute bottom-4 left-4 right-4 bg-[#38BDF8] text-[#041434] py-3.5 px-4 rounded-2xl flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <PhoneCall className="w-5 h-5 text-[#041434] shrink-0" />
                      <div>
                        <p className="font-extrabold text-sm leading-tight">
                          Same-day emergency
                        </p>
                        <p className="text-xs font-semibold text-[#051A44]">
                          (310) 642-5999
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider bg-[#041434] text-white px-3 py-1 rounded-full">
                      Open
                    </span>
                  </div>
                </div>
              </ParallaxDepthLayer>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Overlapping Crisp White Curtain: Clean Numbered Strip + Quick-Book */}
      <div className="relative z-20 -mt-10 rounded-t-[28px] sm:rounded-t-[40px] bg-[#F4F7FB] border-t border-slate-200 overflow-hidden">
        <div className="bg-white border-b border-slate-200">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 py-9">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
              {trustStrip.map((item) => (
                <div
                  key={item.num}
                  className="border-t-2 border-[#051A44] pt-4"
                >
                  <span className="text-xs font-bold uppercase tracking-widest text-[#0055D4]">
                    {item.num}
                  </span>
                  <p className="text-base font-bold text-[#041434] mt-1">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#334155] leading-relaxed mt-1">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bridging Quick-Book Band */}
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <ParallaxDepthLayer offsetY={16} className="lg:col-span-5">
              <div className="h-full bg-white rounded-2xl border border-slate-200 p-7 sm:p-8 flex flex-col justify-between gap-6">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0055D4] mb-2">
                    Culver City Family Dental
                  </p>
                  <h2 className="font-display font-bold uppercase text-3xl sm:text-4xl text-[#041434] leading-none mb-3">
                    Over 20 years of clinical care
                  </h2>
                  <p className="text-sm text-[#334155] leading-relaxed">
                    Quiet treatment rooms, low-radiation digital X-rays, and
                    transparent treatment plans before care begins.
                  </p>
                </div>

                <div className="flex items-end justify-between gap-4 pt-2">
                  <Link
                    href="/about"
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#38BDF8] px-5 text-xs font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors shrink-0"
                  >
                    <span>About Our Practice</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <div className="relative w-32 h-20 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                    <Image
                      src="/images/invisalign.jpg"
                      alt="Cosmetic Aligners"
                      fill
                      sizes="128px"
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>
            </ParallaxDepthLayer>

            <ParallaxDepthLayer offsetY={-16} className="lg:col-span-7">
              <HeroQuickBookCard />
            </ParallaxDepthLayer>
          </div>
        </div>
      </div>
    </section>
  );
}
