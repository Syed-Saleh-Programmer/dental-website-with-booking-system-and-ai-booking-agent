"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Cpu } from "lucide-react";
import {
  ParallaxDepthLayer,
  ParallaxExpandSection,
  ParallaxWatermark,
  RevealUp,
} from "@/components/motion/MotionParallax";

const services = [
  {
    num: "01",
    title: "Cosmetic Dentistry",
    description:
      "Invisalign clear aligners, porcelain veneers, and in-office whitening tailored to natural proportions.",
    href: "/services/cosmetic",
    badge: "Invisalign · Veneers",
  },
  {
    num: "02",
    title: "General Dentistry",
    description:
      "Preventive cleanings, tooth-colored fillings, and gentle comprehensive family exams.",
    href: "/services/general",
    badge: "Exams · Cleanings",
  },
  {
    num: "03",
    title: "TMJ Treatment",
    description:
      "Targeted jaw pain and teeth grinding relief with BOTOX therapy and custom night guards.",
    href: "/services/tmj",
    badge: "BOTOX · Night Guards",
  },
  {
    num: "04",
    title: "Advanced Tech",
    description:
      "VELscope Vx oral cancer screening and ultra-low-radiation digital X-ray diagnostics.",
    href: "/services/technology",
    badge: "VELscope · Digital X-Ray",
  },
];

const diagnosticStats = [
  { value: "20+", label: "Years Clinical Experience" },
  { value: "98.6%", label: "Patient Recommendation Rate" },
  { value: "3", label: "Languages Spoken Fluently" },
];

export default function Services() {
  return (
    <ParallaxExpandSection
      zIndex={30}
      className="py-20 lg:py-28 bg-gradient-to-b from-[#051A44] via-[#092968] to-[#051A44] text-white relative overflow-hidden"
    >
      <ParallaxWatermark
        text="PRECISION · DIAGNOSTICS"
        className="text-white/[0.03]"
        direction="right"
      />

      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10">
        {/* Top Editorial Header + Layered Studio Showcase */}
        <div className="grid lg:grid-cols-12 gap-12 items-center mb-16">
          <div className="lg:col-span-5">
            <RevealUp>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#38BDF8] mb-3">
                Clinical Precision
              </p>
              <h2 className="font-display font-extrabold uppercase text-4xl sm:text-5xl lg:text-[52px] leading-[0.96] mb-5">
                You can&apos;t rush lasting dental care.
              </h2>
              <p className="text-base sm:text-lg text-blue-100 leading-relaxed mb-8">
                Every visit combines digital diagnostics, gentle chairside care,
                and clear treatment roadmaps—so you always know your options.
              </p>
              <Link
                href="/services"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#38BDF8] px-7 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
              >
                <span>Explore All Services</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </RevealUp>
          </div>

          {/* Layered Parallax Studio Visual */}
          <div className="lg:col-span-7 relative">
            <ParallaxDepthLayer
              offsetY={24}
              scaleRange={[1.04, 0.98]}
              className="relative"
            >
              <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border-2 border-white/20">
                <Image
                  src="/images/hero-bg.jpg"
                  alt="Culver City Dental Studio"
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </div>
            </ParallaxDepthLayer>

            <ParallaxDepthLayer
              offsetY={-32}
              className="hidden sm:flex absolute -bottom-5 left-6 right-6 sm:right-auto bg-[#38BDF8] text-[#041434] rounded-xl px-5 py-3.5 items-center gap-3.5"
            >
              <Cpu className="w-5 h-5 text-[#041434] shrink-0" />
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#051A44]">
                  Digital Diagnostics
                </p>
                <p className="text-sm font-bold text-[#041434]">
                  Low-radiation X-rays &amp; VELscope Vx screening
                </p>
              </div>
            </ParallaxDepthLayer>
          </div>
        </div>

        {/* Big Tabular Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-10 mb-14 border-y border-white/20">
          {diagnosticStats.map((stat, idx) => (
            <RevealUp key={stat.label} delay={idx * 0.06}>
              <div className="text-center sm:text-left">
                <p className="font-display font-extrabold text-4xl sm:text-5xl text-[#38BDF8] tracking-tight">
                  {stat.value}
                </p>
                <p className="text-sm text-blue-100 mt-1">{stat.label}</p>
              </div>
            </RevealUp>
          ))}
        </div>

        {/* 4 Clean Numbered Treatment Cards (No AI-Slop Icon Boxes) */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {services.map((service, idx) => (
            <RevealUp key={service.title} delay={idx * 0.05} className="h-full">
              <div className="bg-white rounded-2xl p-7 border border-white hover:border-[#38BDF8] transition-colors flex flex-col h-full group text-[#041434]">
                <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-200">
                  <span className="font-display font-extrabold text-2xl text-[#0055D4]">
                    {service.num}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    {service.badge}
                  </span>
                </div>

                <h3 className="font-display font-bold uppercase text-2xl text-[#041434] mb-2.5">
                  {service.title}
                </h3>
                <p className="text-sm text-[#334155] leading-relaxed mb-6 flex-grow">
                  {service.description}
                </p>
                <Link
                  href={service.href}
                  className="text-xs font-extrabold uppercase tracking-wider text-[#0055D4] hover:text-[#041434] transition-colors inline-flex items-center gap-1.5 mt-auto"
                >
                  <span>Read more</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </RevealUp>
          ))}
        </div>
      </div>
    </ParallaxExpandSection>
  );
}
