import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  ParallaxSection,
  ParallaxWatermark,
  RevealUp,
} from "@/components/motion/MotionParallax";

export const metadata: Metadata = {
  title: "Dental Services",
  description:
    "Dental services including cosmetic dentistry, general dentistry, TMJ treatment, and diagnostic technology at Culver City Family Dental Center.",
};

const services = [
  {
    title: "Cosmetic Dentistry",
    description:
      "Invisalign clear aligners, custom porcelain veneers, and in-office teeth whitening.",
    features: ["Invisalign", "Veneers", "Whitening"],
    href: "/services/cosmetic",
    number: "01",
  },
  {
    title: "General Dentistry",
    description:
      "Preventive cleanings, digital X-rays, tooth-colored fillings, and periodontal care.",
    features: ["Digital X-Rays", "Cleanings", "Fillings"],
    href: "/services/general",
    number: "02",
  },
  {
    title: "TMJ Treatment",
    description:
      "Jaw pain and teeth grinding relief with targeted BOTOX therapy and custom night guards.",
    features: ["BOTOX Therapy", "Night Guards", "Pain Relief"],
    href: "/services/tmj",
    number: "03",
  },
  {
    title: "Diagnostic Technology",
    description:
      "VELscope Vx oral cancer screening and low-radiation digital radiography.",
    features: ["VELscope Vx", "Digital X-Rays", "Screening"],
    href: "/services/technology",
    number: "04",
  },
];

export default function ServicesPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-[#051A44] via-[#092968] to-[#051A44] py-16 lg:py-22 border-b border-white/15">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealUp className="max-w-2xl relative z-10 text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#38BDF8] mb-2">
              Comprehensive Care
            </p>
            <h1 className="font-display font-extrabold uppercase text-5xl sm:text-6xl leading-[0.94] mb-4">
              Dental Services
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-lg">
              Preventive checkups, restorative care, Invisalign, and therapeutic TMJ treatments in Culver City.
            </p>
          </RevealUp>
        </div>
      </section>

      <ParallaxSection zIndex={20} className="py-16 lg:py-20 bg-[#F4F7FB] relative overflow-hidden">
        <ParallaxWatermark
          text="SERVICES · TREATMENTS"
          className="text-[#041434]/[0.03]"
          direction="right"
        />
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10">
          <div className="grid md:grid-cols-2 gap-6">
            {services.map((service) => (
              <div key={service.title} className="bg-white p-8 sm:p-10 rounded-2xl border border-slate-200 flex flex-col h-full group hover:border-[#0055D4] transition-colors">
                <div className="flex justify-between items-center pb-5 mb-6 border-b border-slate-200">
                  <span className="font-display font-extrabold text-3xl text-[#0055D4]">
                    {service.number}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Culver City Clinic
                  </span>
                </div>
                
                <h2 className="font-display font-bold uppercase text-3xl text-[#041434] mb-3">
                  {service.title}
                </h2>
                
                <p className="text-[#334155] leading-relaxed mb-8 flex-grow">
                  {service.description}
                </p>
                
                <div className="border-t border-slate-100 pt-6">
                  <ul className="flex flex-wrap items-center gap-3 mb-6">
                    {service.features.map((feature, i) => (
                      <li key={feature} className="flex items-center gap-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#041434]">
                          {feature}
                        </span>
                        {i < service.features.length - 1 && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                        )}
                      </li>
                    ))}
                  </ul>
                  
                  <Link
                    href={service.href}
                    className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0055D4] hover:text-[#041434] transition-colors"
                  >
                    <span>View {service.title}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </ParallaxSection>

      <section className="py-20 lg:py-24 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-gradient-to-r from-[#051A44] to-[#092968] p-12 sm:p-14 rounded-3xl relative overflow-hidden text-white">
          <h2 className="font-display font-extrabold uppercase text-3xl sm:text-5xl leading-[0.98] mb-4 relative z-10">
            Schedule an Appointment
          </h2>
          <p className="text-base sm:text-lg text-blue-100 mb-8 max-w-lg mx-auto leading-relaxed relative z-10">
            Book your visit online with live operatory availability or call our office for assistance.
          </p>
          <Link
            href="/book"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#38BDF8] px-8 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors relative z-10"
          >
            <span>Book Appointment</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}

