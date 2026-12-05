import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";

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
];

export default function GeneralPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-blue-950 py-24 lg:py-32">
        
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 text-white">
          <div className="max-w-2xl">
            <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4">
              General Dentistry
            </h2>
            <h1 className="font-sans font-bold text-5xl sm:text-6xl lg:text-[72px] leading-tight mb-6">
              Foundational care for a lasting smile.
            </h1>
            <p className="text-lg text-blue-100 leading-relaxed max-w-lg font-light">
              From routine checkups to advanced treatments, we provide complete general dentistry services focused on prevention, comfort, and long-term oral health.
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
                  <div className="w-16 h-16 bg-cyan-50 rounded-2xl flex items-center justify-center font-bold text-xl text-cyan-500 group-hover:bg-cyan-500 group-hover:text-white transition-colors">
                    {String(index + 1).padStart(2, "0")}
                  </div>
                </div>
                
                <h3 className="font-sans font-bold text-2xl lg:text-3xl text-blue-950 mb-4">
                  {service.title}
                </h3>
                
                <p className="text-slate-500 leading-relaxed font-light mb-8 flex-grow">
                  {service.description}
                </p>
                
                <div className="border-t border-slate-100 pt-6">
                  <ul className="grid grid-cols-1 gap-3 mb-8">
                    {service.features.map((feature, i) => (
                      <li key={feature} className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-md bg-cyan-100 flex items-center justify-center shrink-0">
                          <svg className="h-3.5 w-3.5 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <span className="text-[14px] font-medium text-slate-600">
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

      <section className="py-24 lg:py-32 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-blue-950 p-16 rounded-[3rem] relative overflow-hidden text-white border-4 border-slate-50">
          <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4 relative z-10">
            Get Started
          </h2>
          <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] mb-6 relative z-10">
            Keep your smile healthy.
          </h3>
          <p className="text-lg text-blue-100 font-light mb-10 max-w-lg mx-auto leading-relaxed relative z-10">
            Schedule your next checkup and cleaning with our experienced team to maintain optimal oral health.
          </p>
          <Link
            href="/book?service=routine-cleaning"
            className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-10 py-4 text-sm font-bold text-white hover:bg-cyan-600 transition-colors relative z-10"
          >
            Schedule Appointment
          </Link>
        </div>
      </section>
    </>
  );
}
