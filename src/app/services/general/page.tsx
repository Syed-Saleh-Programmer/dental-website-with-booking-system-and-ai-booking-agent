import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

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
      <section className="relative overflow-hidden bg-blue-900 py-12 lg:py-16 border-b border-blue-800/60">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 text-white">
          <div className="max-w-2xl">
            <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl leading-tight mb-4">
              General Dentistry
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-lg font-light">
              Preventive checkups, digital diagnostics, cleanings, and restorative fillings focused on long-term oral health.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid md:grid-cols-2 gap-8">
            {services.map((service, index) => (
              <div key={service.title} className="bg-white p-10 lg:p-12 rounded-3xl border border-slate-100 flex flex-col h-full group hover:border-cyan-500 transition-colors">
                <div className="flex justify-between items-start mb-6">
                  <div className="w-12 h-12 bg-cyan-50 rounded-xl flex items-center justify-center font-bold text-base text-cyan-600 group-hover:bg-cyan-500 group-hover:text-white transition-colors">
                    {String(index + 1).padStart(2, "0")}
                  </div>
                </div>
                
                <h2 className="font-sans font-bold text-2xl lg:text-3xl text-blue-950 mb-3">
                  {service.title}
                </h2>
                
                <p className="text-slate-600 leading-relaxed font-light mb-8 flex-grow">
                  {service.description}
                </p>
                
                <div className="border-t border-slate-100 pt-6">
                  <ul className="grid grid-cols-1 gap-3">
                    {service.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-md bg-cyan-100 text-cyan-600 flex items-center justify-center shrink-0">
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </div>
                        <span className="text-sm font-medium text-slate-700">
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
      </section>

      <section className="py-20 lg:py-24 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-blue-950 p-12 sm:p-14 rounded-3xl relative overflow-hidden text-white">
          <h2 className="font-sans font-bold text-3xl sm:text-4xl leading-[1.1] mb-4 relative z-10">
            Schedule a Checkup &amp; Cleaning
          </h2>
          <p className="text-base sm:text-lg text-blue-100 font-light mb-8 max-w-lg mx-auto leading-relaxed relative z-10">
            Book your next routine exam or dental hygiene appointment online.
          </p>
          <Link
            href="/book?service=routine-cleaning"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-500 px-8 py-4 text-sm font-bold text-white hover:bg-cyan-600 transition-colors relative z-10"
          >
            <span>Book Cleaning</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
