import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Our Services",
  description:
    "Comprehensive dental services including cosmetic dentistry, general dentistry, TMJ treatment, and advanced technology at Culver City Family Dental Center.",
};

const services = [
  {
    title: "Cosmetic Dentistry",
    description:
      "Transform your smile with Invisalign clear aligners, porcelain veneers, and professional teeth whitening.",
    features: ["Invisalign", "Veneers", "Whitening"],
    icon: (
      <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21.5c-2.3 0-4-1.9-4-4.5 0-1.4.6-2.7 1.5-3.5C8 12.3 7 10 7 7c0-2.8 2.2-5 5-5s5 2.2 5 5c0 3-1 5.3-2.5 6.5.9.8 1.5 2.1 1.5 3.5 0 2.6-1.7 4.5-4 4.5z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21.5v-6" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 6v1.5m0 0V9m0-1.5h1.5M19 7.5h-1.5M21 4l-.5.5M17 10l-.5.5" />
      </svg>
    ),
    href: "/services/cosmetic",
    number: "01"
  },
  {
    title: "General Dentistry",
    description:
      "Comprehensive care including digital X-rays, cleanings, tooth-colored fillings, and periodontal treatment.",
    features: ["Digital X-Rays", "Cleanings", "Fillings"],
    icon: (
      <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M11 21c-2 0-3.5-1.6-3.5-3.8 0-1.2.5-2.3 1.3-3C7.5 13.2 6.6 11.2 6.6 8.7c0-2.4 1.9-4.3 4.4-4.3s4.4 1.9 4.4 4.3c0 2.5-.9 4.5-2.2 5.5.8.7 1.3 1.8 1.3 3 0 2.2-1.5 3.8-3.5 3.8z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M11 21v-5" />
        <circle cx="18" cy="6" r="3" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.5L22 11" />
      </svg>
    ),
    href: "/services/general",
    number: "02"
  },
  {
    title: "TMJ Treatment",
    description:
      "Relief from jaw pain and teeth grinding with targeted BOTOX therapy and custom-fitted night guards.",
    features: ["BOTOX Therapy", "Night Guards", "Pain Relief"],
    icon: (
      <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 4a8 8 0 00-11 7c0 3.5 2 6 4 9l3 2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M14 20l2-2c1.5-1.5 2-4 2-6" />
        <circle cx="14" cy="13" r="2" fill="currentColor" fillOpacity="0.1" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 12l2-1" />
      </svg>
    ),
    href: "/services/tmj",
    number: "03"
  },
  {
    title: "Advanced Technology",
    description:
      "State-of-the-art diagnostics including VELscope Vx oral cancer screening and low-radiation digital radiography.",
    features: ["VELscope Vx", "Digital X-Rays", "Screening"],
    icon: (
      <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 18c-2 0-3.5-1.5-3.5-3.5 0-1.1.5-2.1 1.2-2.8-.9-.9-1.7-2.7-1.7-5C8 4.6 9.8 3 12 3s4 1.6 4 3.7c0 2.3-.8 4.1-1.7 5 .7.7 1.2 1.7 1.2 2.8 0 2-1.5 3.5-3.5 3.5z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18" strokeDasharray="3 3" />
      </svg>
    ),
    href: "/services/technology",
    number: "04"
  },
];

export default function ServicesPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-blue-950 py-24 lg:py-32">
        
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl relative z-10 text-white">
            <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4">
              Our Services
            </h2>
            <h1 className="font-sans font-bold text-5xl sm:text-6xl lg:text-[72px] leading-tight mb-6">
              Comprehensive dental care.
            </h1>
            <p className="text-lg text-blue-100 leading-relaxed max-w-lg font-light">
              From routine checkups to complete smile makeovers, we offer a full range of dental services utilizing the latest technology and techniques.
            </p>
          </div>
        </div>
      </section>

      <section className="py-24 bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid md:grid-cols-2 gap-8">
            {services.map((service, index) => (
              <div key={service.title} className="bg-white p-10 lg:p-12 rounded-3xl border border-slate-100 flex flex-col h-full group hover:border-cyan-500 transition-colors">
                <div className="flex justify-between items-start mb-8">
                  <div className="w-16 h-16 bg-cyan-50 rounded-2xl flex items-center justify-center text-cyan-500 group-hover:bg-cyan-500 group-hover:text-white transition-colors">
                    {service.icon}
                  </div>
                  <span className="font-bold text-3xl text-slate-200 group-hover:text-cyan-200 transition-colors">
                    {service.number}
                  </span>
                </div>
                
                <h3 className="font-sans font-bold text-2xl lg:text-3xl text-blue-950 mb-4">
                  {service.title}
                </h3>
                
                <p className="text-slate-500 leading-relaxed font-light mb-8 flex-grow">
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
                    className="inline-flex items-center gap-2 text-[14px] font-bold uppercase tracking-wider text-cyan-500 hover:text-cyan-700 transition-colors"
                  >
                    Explore Service
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 lg:py-32 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-blue-950 p-16 rounded-[3rem] relative overflow-hidden text-white border-4 border-slate-50">
          <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4 relative z-10">
            Get Started
          </h2>
          <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] mb-6 relative z-10">
            Ready to schedule your visit?
          </h3>
          <p className="text-lg text-blue-100 font-light mb-10 max-w-lg mx-auto leading-relaxed relative z-10">
            Contact us to schedule your appointment and experience exceptional dental care in Culver City.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-10 py-4 text-sm font-bold text-white hover:bg-cyan-600 transition-colors relative z-10"
          >
            Book Appointment
          </Link>
        </div>
      </section>
    </>
  );
}

