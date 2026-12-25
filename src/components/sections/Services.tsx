import Link from "next/link";
import Image from "next/image";
import { Activity, ArrowRight, Cpu, ShieldCheck, Sparkles } from "lucide-react";

const services = [
  {
    title: "Cosmetic Dentistry",
    description:
      "Invisalign clear aligners, porcelain veneers, and in-office whitening.",
    Icon: Sparkles,
    href: "/services/cosmetic",
    bgClass: "bg-cyan-50 border-cyan-100 text-cyan-600",
  },
  {
    title: "General Dentistry",
    description:
      "Preventive cleanings, tooth-colored fillings, and family exams.",
    Icon: ShieldCheck,
    href: "/services/general",
    bgClass: "bg-emerald-50 border-emerald-100 text-emerald-600",
  },
  {
    title: "TMJ Treatment",
    description:
      "Jaw pain and teeth grinding relief with BOTOX therapy and night guards.",
    Icon: Activity,
    href: "/services/tmj",
    bgClass: "bg-indigo-50 border-indigo-100 text-indigo-600",
  },
  {
    title: "Advanced Tech",
    description:
      "VELscope Vx oral cancer screening and low-radiation digital X-rays.",
    Icon: Cpu,
    href: "/services/technology",
    bgClass: "bg-amber-50 border-amber-100 text-amber-600",
  },
];

export default function Services() {
  return (
    <section className="py-20 lg:py-28 bg-slate-50 relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6">
            <div className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden shadow-md border border-slate-200/70">
              <Image
                src="/images/hero-bg.jpg"
                alt="Culver City Dental Studio"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col lg:pb-12">
            <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-[44px] leading-[1.12] text-blue-950 mb-5">
              Dental Services
            </h2>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-light mb-6 max-w-lg">
              Preventive, restorative, and cosmetic dentistry with digital
              diagnostics in a comfortable office.
            </p>
            <div>
              <Link
                href="/services"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-300 bg-white px-6 text-sm font-bold text-blue-950 hover:border-cyan-500 hover:text-cyan-600 transition-colors"
              >
                <span>View All Services</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8 lg:-mt-12 relative z-10">
          {services.map((service) => {
            const Icon = service.Icon;
            return (
              <div
                key={service.title}
                className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-lg shadow-blue-950/5 hover:border-cyan-400 transition-all flex flex-col h-full group"
              >
                <div
                  className={`w-12 h-12 ${service.bgClass} border rounded-xl flex items-center justify-center mb-5`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-blue-950 mb-2.5">
                  {service.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-6 flex-grow">
                  {service.description}
                </p>
                <Link
                  href={service.href}
                  className="text-xs font-bold uppercase tracking-wider text-cyan-600 hover:text-cyan-700 transition-colors inline-flex items-center gap-1.5 mt-auto"
                >
                  <span>Read more</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
