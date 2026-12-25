import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { ParallaxSection, RevealUp } from "@/components/motion/MotionParallax";

export const metadata: Metadata = {
  title: "General Dentistry",
  description:
    "Comprehensive general dentistry services including cleanings, fillings, and preventive care in Culver City, CA.",
};

const services = [
  {
    title: "Digital Dental X-Rays",
    description:
      "Low-radiation digital radiography provides instant, high-quality images for accurate diagnosis while minimizing your exposure to radiation.",
    features: [
      "80% less radiation than traditional X-rays",
      "Instant image viewing",
      "Enhanced diagnostic accuracy",
      "Digital records for easy sharing",
    ],
  },
  {
    title: "Preventive Cleanings",
    description:
      "Professional cleanings remove plaque and tartar buildup that regular brushing can't reach, preventing cavities and gum disease.",
    features: [
      "Thorough plaque and tartar removal",
      "Polishing and fluoride treatment",
      "Oral cancer screening included",
      "Personalized hygiene instructions",
    ],
  },
  {
    title: "Periodontal Treatment",
    description:
      "Comprehensive treatment for gum disease, from early-stage gingivitis to advanced periodontitis, using the latest techniques.",
    features: [
      "Scaling and root planing",
      "Antibiotic therapy",
      "Maintenance programs",
      "Gum contouring",
    ],
  },
  {
    title: "Tooth-Colored Fillings",
    description:
      "Natural-looking composite fillings that blend seamlessly with your teeth while providing durable, long-lasting restoration.",
    features: [
      "Mercury-free materials",
      "Natural appearance",
      "Bonded to tooth structure",
      "Conservative preparation",
    ],
  },
  {
    title: "Dental Implants & Restorations",
    description:
      "Permanent, natural-feeling tooth replacement coordinated with precise digital diagnostics for lasting comfort and bite stability.",
    features: [
      "Single and multi-tooth implant planning",
      "Custom porcelain implant crowns",
      "Digital 3D/X-ray evaluation",
      "Conservative, anxiety-free care",
    ],
  },
  {
    title: "Crowns & Bridges",
    description:
      "Custom porcelain crowns and fixed bridges crafted to restore strength, function, and natural aesthetics to damaged or missing teeth.",
    features: [
      "Metal-free ceramic & porcelain options",
      "Exact shade matching",
      "Protects cracked or worn teeth",
      "Durable bite alignment",
    ],
  },
];

export default function GeneralPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-[#051A44] via-[#092968] to-[#051A44] py-14 lg:py-20 border-b border-white/15">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 text-white">
          <RevealUp className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#38BDF8] mb-2">
              Preventive &amp; Restorative
            </p>
            <h1 className="font-display font-extrabold uppercase text-5xl sm:text-6xl leading-[0.94] mb-4">
              General Dentistry
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-lg">
              Preventive checkups, digital diagnostics, cleanings, and restorative fillings focused on long-term oral health.
            </p>
          </RevealUp>
        </div>
      </section>

      <ParallaxSection zIndex={20} className="py-16 lg:py-20 bg-[#F4F7FB]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid md:grid-cols-2 gap-6">
            {services.map((service, index) => (
              <div key={service.title} className="bg-white p-8 sm:p-10 rounded-2xl border border-slate-200 flex flex-col h-full hover:border-[#0055D4] transition-colors">
                <div className="flex justify-between items-center pb-4 mb-5 border-b border-slate-200">
                  <span className="font-display font-extrabold text-2xl text-[#0055D4]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                
                <h2 className="font-display font-bold uppercase text-2xl lg:text-3xl text-[#041434] mb-3">
                  {service.title}
                </h2>
                
                <p className="text-[#334155] leading-relaxed mb-6 flex-grow">
                  {service.description}
                </p>
                
                <div className="border-t border-slate-100 pt-5">
                  <ul className="grid grid-cols-1 gap-2.5">
                    {service.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-3">
                        <span className="w-5 h-5 rounded-full bg-[#38BDF8] text-[#041434] flex items-center justify-center shrink-0">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                        <span className="text-sm font-medium text-[#041434]">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </ParallaxSection>

      <section className="py-20 lg:py-24 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-gradient-to-r from-[#051A44] to-[#092968] p-12 sm:p-14 rounded-3xl relative overflow-hidden text-white">
          <h2 className="font-display font-extrabold uppercase text-3xl sm:text-5xl leading-[0.98] mb-4 relative z-10">
            Schedule a Checkup &amp; Cleaning
          </h2>
          <p className="text-base sm:text-lg text-blue-100 mb-8 max-w-lg mx-auto leading-relaxed relative z-10">
            Book your next routine exam or dental hygiene appointment online.
          </p>
          <Link
            href="/book?service=routine-cleaning"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#38BDF8] px-8 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors relative z-10"
          >
            <span>Book Cleaning</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
