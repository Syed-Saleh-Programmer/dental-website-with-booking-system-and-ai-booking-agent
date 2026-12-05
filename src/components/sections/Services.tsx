import Link from "next/link";
import Image from "next/image";

const services = [
  {
    title: "Cosmetic Dentistry",
    description: "Transform your smile with Invisalign, porcelain veneers, and professional whitening.",
    icon: (
      <svg className="w-6 h-6 text-cyan-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 21.5c-2.3 0-4-1.9-4-4.5 0-1.4.6-2.7 1.5-3.5C8 12.3 7 10 7 7c0-2.8 2.2-5 5-5s5 2.2 5 5c0 3-1 5.3-2.5 6.5.9.8 1.5 2.1 1.5 3.5 0 2.6-1.7 4.5-4 4.5z" />
      </svg>
    ),
    href: "/services/cosmetic",
    bgClass: "bg-cyan-50"
  },
  {
    title: "General Dentistry",
    description: "Comprehensive care including cleanings, fillings, and preventive treatments.",
    icon: (
      <svg className="w-6 h-6 text-green-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 21c-2 0-3.5-1.6-3.5-3.8 0-1.2.5-2.3 1.3-3C7.5 13.2 6.6 11.2 6.6 8.7c0-2.4 1.9-4.3 4.4-4.3s4.4 1.9 4.4 4.3c0 2.5-.9 4.5-2.2 5.5.8.7 1.3 1.8 1.3 3 0 2.2-1.5 3.8-3.5 3.8z" />
      </svg>
    ),
    href: "/services/general",
    bgClass: "bg-green-50"
  },
  {
    title: "TMJ Treatment",
    description: "Relief from jaw pain and teeth grinding with BOTOX therapy and night guards.",
    icon: (
      <svg className="w-6 h-6 text-purple-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 4a8 8 0 00-11 7c0 3.5 2 6 4 9l3 2" />
      </svg>
    ),
    href: "/services/tmj",
    bgClass: "bg-purple-50"
  },
  {
    title: "Advanced Tech",
    description: "State-of-the-art diagnostics including VELscope and digital radiography.",
    icon: (
      <svg className="w-6 h-6 text-orange-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 18c-2 0-3.5-1.5-3.5-3.5 0-1.1.5-2.1 1.2-2.8-.9-.9-1.7-2.7-1.7-5C8 4.6 9.8 3 12 3s4 1.6 4 3.7c0 2.3-.8 4.1-1.7 5 .7.7 1.2 1.7 1.2 2.8 0 2-1.5 3.5-3.5 3.5z" />
      </svg>
    ),
    href: "/services/technology",
    bgClass: "bg-orange-50"
  }
];

export default function Services() {
  return (
    <section className="py-24 lg:py-32 bg-slate-50 relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        {/* Top part: Image and Title */}
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center mb-24">
          <div className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden lg:mr-auto md:w-11/12">
            <Image
              src="/images/hero-bg.jpg"
              alt="Dental Care"
              fill
              className="object-cover"
            />
          </div>
          <div className="flex flex-col">
            <h2 className="text-[12px] font-bold text-cyan-500 uppercase tracking-wider mb-4">
              Our Services
            </h2>
            <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] text-blue-950 mb-6">
              We provide dental care for you
            </h3>
            <p className="text-lg text-slate-500 leading-relaxed font-light mb-8 max-w-lg">
              Comprehensive dental care with the latest technology, delivered with compassion and expertise. We ensure your smile stays healthy and beautiful for a lifetime.
            </p>
          </div>
        </div>

        {/* Bottom part: Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service, i) => (
            <div key={i} className="bg-white rounded-3xl p-8 border border-slate-100 hover:transition-shadow group flex flex-col h-full relative">
              <div className={`w-14 h-14 ${service.bgClass} rounded-2xl flex items-center justify-center mb-6`}>
                {service.icon}
              </div>
              <h4 className="font-bold text-xl text-blue-950 mb-4">{service.title}</h4>
              <p className="text-sm text-slate-500 leading-relaxed mb-8 flex-grow">
                {service.description}
              </p>
              <Link href={service.href} className="text-sm font-semibold text-cyan-500 hover:text-cyan-600 transition-colors inline-flex items-center gap-2 mt-auto">
                Read more
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
