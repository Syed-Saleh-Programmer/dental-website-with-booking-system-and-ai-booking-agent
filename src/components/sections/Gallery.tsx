"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarCheck, CheckCircle2, Sparkles, Star } from "lucide-react";
import {
  ParallaxDepthLayer,
  ParallaxSection,
  ParallaxWatermark,
  RevealUp,
} from "@/components/motion/MotionParallax";

const journeySteps = [
  {
    step: "Book",
    title: "Pick your time in 60 seconds",
    description:
      "Choose your treatment, select an open Pacific Time slot, and receive instant confirmation—or chat with our AI booking assistant anytime.",
    image: "/images/hero-bg.jpg",
    badgeTitle: "Instant Confirmation",
    badgeSub: "Pacific Time · Zero Phone Wait",
    Icon: CalendarCheck,
  },
  {
    step: "Visit",
    title: "Gentle, transparent diagnostics",
    description:
      "Relax in a quiet Culver City treatment room with low-radiation digital X-rays and clear, upfront pricing before any care begins.",
    image: "/images/dr-ferrari-portrait.jpg",
    badgeTitle: "Comfort-First Care",
    badgeSub: "English · Español · Português",
    Icon: CheckCircle2,
  },
  {
    step: "Smile",
    title: "Long-term confidence & follow-up",
    description:
      "Leave with a healthier, brighter smile and effortless online access to reschedule or manage future preventive visits.",
    image: "/images/invisalign.jpg",
    badgeTitle: "5.0 Patient Rating",
    badgeSub: "330+ Verified Culver City Reviews",
    Icon: Sparkles,
  },
];

const testimonials = [
  {
    id: 1,
    name: "Sarah M.",
    initials: "SM",
    role: "Cosmetic Dentistry",
    content:
      "Dr. Ferrari and her team completely transformed my smile. The porcelain veneers look natural, and every visit felt calm and unhurried.",
    rating: 5,
  },
  {
    id: 2,
    name: "Michael R.",
    initials: "MR",
    role: "Invisalign Aligners",
    content:
      "I used to feel anxious visiting the dentist, but this practice changed that immediately. Scheduling was easy and my results exceeded expectations.",
    rating: 5,
  },
  {
    id: 3,
    name: "Jennifer L.",
    initials: "JL",
    role: "Preventive Care",
    content:
      "I have been coming here for checkups and cleanings for years. Modern diagnostics, bilingual staff, and clear advice every visit.",
    rating: 5,
  },
];

export default function Gallery() {
  return (
    <ParallaxSection
      zIndex={40}
      className="py-20 lg:py-28 bg-[#F4F7FB] border-t border-slate-200 overflow-hidden relative"
    >
      <ParallaxWatermark
        text="BOOK · VISIT · SMILE"
        className="text-[#041434]/[0.03]"
        direction="left"
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 space-y-20 relative z-10">
        {/* Full-Bleed Deep Navy Story Quote Banner */}
        <RevealUp>
          <div className="relative rounded-3xl overflow-hidden bg-[#041434] min-h-[340px] flex items-center p-8 sm:p-14 lg:p-16 border border-[#072052]">
            <ParallaxDepthLayer
              offsetY={22}
              scaleRange={[1.06, 1]}
              className="absolute inset-0"
            >
              <Image
                src="/images/dr-ferrari-portrait.jpg"
                alt="Culver City Patient Story"
                fill
                sizes="100vw"
                className="object-cover object-top opacity-45"
              />
            </ParallaxDepthLayer>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#041434] via-[#041434]/85 to-[#041434]/35"
            />

            <div className="relative z-10 max-w-2xl text-white">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#38BDF8] mb-4">
                330+ Five-Star Reviews
              </p>
              <blockquote className="font-display font-bold uppercase text-3xl sm:text-4xl lg:text-[42px] leading-[1.04] mb-6">
                &ldquo;We switched our whole family to Dr. Ferrari—calm,
                gentle, and crystal clear from day one.&rdquo;
              </blockquote>
              <p className="text-sm text-blue-200 font-medium">
                Verified Culver City Patient · 98.6% Recommend Rate
              </p>
            </div>
          </div>
        </RevealUp>

        {/* 3-Step Layered Parallax Cards: Book. Visit. Smile. */}
        <div>
          <RevealUp className="mb-10">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-700 mb-2">
              Simple Patient Journey
            </p>
            <h2 className="font-display font-extrabold uppercase text-4xl sm:text-5xl text-slate-950">
              Book. Visit. Smile.
            </h2>
          </RevealUp>

          <div className="space-y-6">
            {journeySteps.map((item, idx) => {
              const Icon = item.Icon;
              return (
                <RevealUp key={item.step} delay={idx * 0.05}>
                  <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 lg:p-10 grid lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-6">
                      <span className="inline-block text-xs font-semibold uppercase tracking-[0.2em] text-sky-700 mb-2">
                        0{idx + 1} · {item.step}
                      </span>
                      <h3 className="font-display font-bold uppercase text-3xl sm:text-4xl text-slate-950 mb-3">
                        {item.title}
                      </h3>
                      <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
                        {item.description}
                      </p>
                    </div>

                    <div className="lg:col-span-6 relative">
                      <div className="relative aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200">
                        <ParallaxDepthLayer
                          offsetY={idx % 2 === 0 ? 16 : -16}
                          scaleRange={[1.04, 1]}
                          className="w-full h-full"
                        >
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            sizes="(max-width: 1024px) 100vw, 45vw"
                            className="object-cover object-top"
                          />
                        </ParallaxDepthLayer>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent"
                        />
                      </div>

                      <div className="sm:absolute sm:bottom-4 sm:right-4 mt-3 sm:mt-0 bg-[#38BDF8] text-[#041434] rounded-xl px-4 py-3 flex items-center gap-3">
                        <Icon className="w-4 h-4 text-[#041434] shrink-0" />
                        <div>
                          <p className="text-xs font-extrabold leading-tight">
                            {item.badgeTitle}
                          </p>
                          <p className="text-[11px] font-semibold text-[#051A44]">
                            {item.badgeSub}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </RevealUp>
              );
            })}
          </div>
        </div>

        {/* Verified Patient Reviews Grid */}
        <div>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-700 mb-1.5">
                Patient Stories
              </p>
              <h3 className="font-display font-bold uppercase text-3xl sm:text-4xl text-slate-950">
                Trusted by Culver City Families
              </h3>
            </div>
            <Link
              href="/book"
              className="inline-flex h-10 items-center justify-center rounded-full bg-[#38BDF8] px-6 text-xs font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
            >
              Book Your Visit
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, idx) => (
              <RevealUp key={testimonial.id} delay={idx * 0.06} className="h-full">
                <div className="h-full bg-white rounded-2xl p-6 border border-slate-200 flex flex-col">
                  <div className="flex gap-1 mb-3 text-amber-400">
                    {Array.from({ length: testimonial.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6 flex-grow">
                    &ldquo;{testimonial.content}&rdquo;
                  </p>
                  <div className="pt-4 border-t border-slate-100 flex items-center gap-3 mt-auto">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-950 text-xs font-bold text-white">
                      {testimonial.initials}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-950 leading-tight">
                        {testimonial.name}
                      </p>
                      <p className="text-[11px] text-sky-700 font-semibold uppercase tracking-wider mt-0.5">
                        {testimonial.role}
                      </p>
                    </div>
                  </div>
                </div>
              </RevealUp>
            ))}
          </div>
        </div>
      </div>
    </ParallaxSection>
  );
}
