import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowRight, Cpu, ShieldCheck, Sparkles } from "lucide-react";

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
    icon: <Sparkles className="w-7 h-7" />,
    href: "/services/cosmetic",
    number: "01",
  },
  {
    title: "General Dentistry",
    description:
      "Preventive cleanings, digital X-rays, tooth-colored fillings, and periodontal care.",
    features: ["Digital X-Rays", "Cleanings", "Fillings"],
    icon: <ShieldCheck className="w-7 h-7" />,
    href: "/services/general",
    number: "02",
  },
  {
    title: "TMJ Treatment",
    description:
      "Jaw pain and teeth grinding relief with targeted BOTOX therapy and custom night guards.",
    features: ["BOTOX Therapy", "Night Guards", "Pain Relief"],
    icon: <Activity className="w-7 h-7" />,
    href: "/services/tmj",
    number: "03",
  },
  {
    title: "Diagnostic Technology",
    description:
      "VELscope Vx oral cancer screening and low-radiation digital radiography.",
    features: ["VELscope Vx", "Digital X-Rays", "Screening"],
    icon: <Cpu className="w-7 h-7" />,
    href: "/services/technology",
    number: "04",
  },
];

export default function ServicesPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-blue-900 py-12 lg:py-16 border-b border-blue-800/60">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl relative z-10 text-white">
            <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl leading-tight mb-4">
              Dental Services
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-lg font-light">
              Preventive checkups, restorative care, Invisalign, and therapeutic TMJ treatments in Culver City.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid md:grid-cols-2 gap-8">
            {services.map((service) => (
              <div key={service.title} className="bg-white p-10 lg:p-12 rounded-3xl border border-slate-100 flex flex-col h-full group hover:border-cyan-500 transition-colors">
                <div className="flex justify-between items-start mb-8">
                  <div className="w-14 h-14 bg-cyan-50 rounded-2xl flex items-center justify-center text-cyan-600 group-hover:bg-cyan-500 group-hover:text-white transition-colors">
                    {service.icon}
                  </div>
                  <span className="font-bold text-3xl text-slate-200 group-hover:text-cyan-200 transition-colors">
                    {service.number}
                  </span>
                </div>
                
                <h2 className="font-sans font-bold text-2xl lg:text-3xl text-blue-950 mb-4">
                  {service.title}
                </h2>
                
                <p className="text-slate-600 leading-relaxed font-light mb-8 flex-grow">
                  {service.description}
                </p>
                
                <div className="border-t border-slate-100 pt-6">
                  <ul className="flex flex-wrap items-center gap-3 mb-8">
                    {service.features.map((feature, i) => (
                      <li key={feature} className="flex items-center gap-3">
                        <span className="text-[12px] font-bold uppercase tracking-wider text-blue-950">
                          {feature}
                        </span>
                        {i < service.features.length - 1 && (
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                        )}
                      </li>
                    ))}
                  </ul>
                  
                  <Link
                    href={service.href}
                    className="inline-flex items-center gap-2 text-sm font-bold text-cyan-600 hover:text-cyan-700 transition-colors"
                  >
                    <span>View {service.title}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-24 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-blue-950 p-12 sm:p-14 rounded-3xl relative overflow-hidden text-white">
          <h2 className="font-sans font-bold text-3xl sm:text-4xl leading-[1.1] mb-4 relative z-10">
            Schedule an Appointment
          </h2>
          <p className="text-base sm:text-lg text-blue-100 font-light mb-8 max-w-lg mx-auto leading-relaxed relative z-10">
            Book your visit online with live operatory availability or call our office for assistance.
          </p>
          <Link
            href="/book"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-500 px-8 py-4 text-sm font-bold text-white hover:bg-cyan-600 transition-colors relative z-10"
          >
            <span>Book Appointment</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}

