import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import {
  ParallaxDepthLayer,
  ParallaxSection,
  ParallaxWatermark,
  RevealUp,
} from "@/components/motion/MotionParallax";

export const metadata: Metadata = {
  title: "About Dr. Ferrari",
  description:
    "Learn about Dr. Cristiana Ferrari, DDS - over 20 years of experience in general and cosmetic dentistry in Culver City, CA.",
};

const values = [
  {
    num: "01",
    title: "Compassionate Care",
    description:
      "We provide a calm, unhurried environment designed to make patients with dental anxiety feel comfortable.",
  },
  {
    num: "02",
    title: "Diagnostic Precision",
    description:
      "We use low-radiation digital radiography and VELscope oral cancer screening for accurate early detection.",
  },
  {
    num: "03",
    title: "Multilingual Care",
    description:
      "Fluent communication in English, Spanish, and Portuguese ensures every treatment plan is clear.",
  },
  {
    num: "04",
    title: "Patient-Centered",
    description:
      "We take time to listen to your concerns, explain treatment options clearly, and tailor care to your goals.",
  },
];

export default function AboutPage() {
  return (
    <>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#051A44] via-[#092968] to-[#051A44] py-16 lg:py-24 border-b border-white/15">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealUp className="max-w-3xl relative z-10 text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#38BDF8] mb-3">
              Our Practice · Est. 2001
            </p>
            <h1 className="font-display font-extrabold uppercase text-5xl sm:text-6xl lg:text-[72px] leading-[0.94] mb-5">
              About Dr. Cristiana Ferrari
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-2xl">
              Over 20 years of clinical experience in preventive, restorative, and cosmetic dentistry in Culver City.
            </p>
          </RevealUp>
        </div>
      </section>

      {/* Portrait & Bio Section */}
      <ParallaxSection zIndex={20} className="py-16 lg:py-24 bg-white relative overflow-hidden">
        <ParallaxWatermark
          text="EXPERIENCE · CARE"
          className="text-[#041434]/[0.03]"
          direction="left"
        />
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <ParallaxDepthLayer offsetY={-20} className="relative mx-auto lg:mx-0 w-full max-w-md">
              <div className="relative w-full aspect-[4/5] rounded-3xl overflow-hidden border-2 border-slate-200 bg-white">
                <Image
                  src="/images/dr-ferrari-portrait.jpg"
                  alt="Dr. Cristiana Ferrari"
                  fill
                  sizes="(max-width: 1024px) 90vw, 448px"
                  className="object-cover object-top"
                  loading="eager"
                  priority
                />
                <div className="absolute bottom-5 left-5 bg-[#38BDF8] px-5 py-3.5 rounded-2xl text-[#041434]">
                  <h4 className="font-display text-2xl font-extrabold leading-none mb-0.5">DDS</h4>
                  <p className="text-xs font-bold text-[#051A44]">Doctor of Dental Surgery</p>
                </div>
              </div>
            </ParallaxDepthLayer>

            <RevealUp className="flex flex-col">
              <h2 className="font-display font-extrabold uppercase text-4xl sm:text-5xl leading-[0.96] text-[#041434] mb-6">
                Dr. Cristiana Ferrari, DDS
              </h2>
              
              <div className="space-y-5 text-base sm:text-lg text-[#334155] leading-relaxed mb-10">
                <p>
                  Born in Brazil to a family of dental professionals, Dr. Cristiana Ferrari brings international training and over two decades of U.S. clinical experience to her Culver City practice.
                </p>
                <p>
                  She focuses on preventive care, Invisalign orthodontics, porcelain restorations, and gentle chairside treatment tailored to each patient.
                </p>
              </div>

              {/* Languages Inline Block */}
              <div className="pt-8 border-t border-slate-200">
                 <h4 className="text-xs font-bold text-[#0055D4] uppercase tracking-wider mb-5">
                    Languages Spoken
                 </h4>
                 <div className="flex flex-wrap items-center gap-4">
                    {["English", "Spanish", "Portuguese"].map(lang => (
                       <div key={lang} className="flex items-center gap-3 bg-[#EFF6FF] px-4 py-2.5 rounded-xl border border-[#BFDBFE]">
                          <span className="w-2 h-2 rounded-full bg-[#0055D4]" />
                          <span className="text-sm text-[#041434] font-bold">
                             {lang}
                          </span>
                       </div>
                    ))}
                 </div>
              </div>
            </RevealUp>

          </div>
        </div>
      </ParallaxSection>

      {/* Professional Affiliations Logo Band */}
      <section className="py-16 bg-slate-50 border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 text-center">
           <h3 className="text-[12px] font-bold text-cyan-600 uppercase tracking-wider mb-10">
              Professional Affiliations
           </h3>
           <div className="flex flex-wrap justify-center items-center gap-6 lg:gap-10">
              <div className="rounded-2xl bg-white border border-slate-200/80 px-6 py-4 shadow-2xs flex items-center justify-center w-44 h-22">
                <div className="relative w-32 h-14">
                  <Image src="/images/ada-logo.svg" fill sizes="128px" alt="American Dental Association" className="object-contain" />
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200/80 px-6 py-4 shadow-2xs flex items-center justify-center w-44 h-22">
                <div className="relative w-32 h-14">
                  <Image src="/images/CDA-logo.webp" fill sizes="128px" alt="California Dental Association" className="object-contain" />
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200/80 px-6 py-4 shadow-2xs flex items-center justify-center w-44 h-22">
                <div className="relative w-32 h-14">
                  <Image src="/images/lads_logo.png" fill sizes="128px" alt="Los Angeles Dental Society" className="object-contain" />
                </div>
              </div>
           </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 lg:py-24 bg-[#051A44] text-white relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10">
          <div className="text-center mb-14">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#38BDF8] mb-2">
              Our Standards
            </p>
            <h2 className="font-display font-extrabold uppercase text-4xl sm:text-5xl leading-[0.96]">
              How We Care for Patients
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {values.map((value) => (
              <div key={value.title} className="bg-white p-7 rounded-2xl border border-white text-[#041434]">
                <span className="font-display font-extrabold text-2xl text-[#0055D4] block pb-4 mb-4 border-b border-slate-200">
                  {value.num}
                </span>
                <h3 className="font-display font-bold uppercase text-2xl text-[#041434] mb-2.5">
                  {value.title}
                </h3>
                <p className="text-sm text-[#334155] leading-relaxed">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 lg:py-24 bg-[#F4F7FB] relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-white p-12 sm:p-14 rounded-2xl border border-slate-200">
          <h2 className="font-display font-extrabold uppercase text-3xl sm:text-4xl leading-[0.98] text-[#041434] mb-4">
            Schedule an appointment with Dr. Ferrari
          </h2>
          <p className="text-base sm:text-lg text-[#334155] mb-8 max-w-lg mx-auto leading-relaxed">
            Book an exam, cosmetic consultation, or second opinion online or call our front desk directly.
          </p>
          <Link
            href="/book"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#38BDF8] px-8 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
          >
            <span>Book Appointment</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
