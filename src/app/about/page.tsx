import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Heart, MessageSquare, Sparkles, Star } from "lucide-react";

export const metadata: Metadata = {
  title: "About Dr. Ferrari",
  description:
    "Learn about Dr. Cristiana Ferrari, DDS - over 20 years of experience in general and cosmetic dentistry in Culver City, CA.",
};

const values = [
  {
    title: "Compassionate Care",
    description:
      "We provide a calm, unhurried environment designed to make patients with dental anxiety feel comfortable.",
    icon: <Heart className="h-6 w-6 text-cyan-400 group-hover:text-white transition-colors" />,
  },
  {
    title: "Diagnostic Precision",
    description:
      "We use low-radiation digital radiography and VELscope oral cancer screening for accurate early detection.",
    icon: <Sparkles className="h-6 w-6 text-cyan-400 group-hover:text-white transition-colors" />,
  },
  {
    title: "Multilingual Care",
    description:
      "Fluent communication in English, Spanish, and Portuguese ensures every treatment plan is clear.",
    icon: <MessageSquare className="h-6 w-6 text-cyan-400 group-hover:text-white transition-colors" />,
  },
  {
    title: "Patient-Centered",
    description:
      "We take time to listen to your concerns, explain treatment options clearly, and tailor care to your goals.",
    icon: <Star className="h-6 w-6 text-cyan-400 group-hover:text-white transition-colors" />,
  },
];

export default function AboutPage() {
  return (
    <>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-blue-900 py-12 lg:py-16 border-b border-blue-800/60">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="max-w-3xl relative z-10 text-white">
            <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl leading-tight mb-4">
              About Dr. Cristiana Ferrari
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-2xl font-light">
              Over 20 years of clinical experience in preventive, restorative, and cosmetic dentistry in Culver City.
            </p>
          </div>
        </div>
      </section>

      {/* Portrait & Bio Section */}
      <section className="py-16 lg:py-24 bg-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div className="relative mx-auto lg:mx-0 w-full max-w-md">
              <div className="relative w-full aspect-[4/5] rounded-3xl overflow-hidden border border-slate-200 shadow-sm">
                <Image
                  src="/images/dr-ferrari-portrait.jpg"
                  alt="Dr. Cristiana Ferrari"
                  fill
                  sizes="(max-width: 1024px) 90vw, 448px"
                  className="object-cover object-top"
                  loading="eager"
                  priority
                />
                <div className="absolute bottom-5 left-5 bg-blue-950/95 backdrop-blur-xs px-5 py-4 rounded-2xl text-white border border-white/15 shadow-lg">
                  <h4 className="text-2xl font-bold text-cyan-400 leading-none mb-1">DDS</h4>
                  <p className="text-xs text-blue-100">Doctor of Dental Surgery</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col">
              <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-[46px] leading-[1.1] text-blue-950 mb-6">
                Dr. Cristiana Ferrari, DDS
              </h2>
              
              <div className="space-y-5 text-base sm:text-lg text-slate-600 font-light leading-relaxed mb-10">
                <p>
                  Born in Brazil to a family of dental professionals, Dr. Cristiana Ferrari brings international training and over two decades of U.S. clinical experience to her Culver City practice.
                </p>
                <p>
                  She focuses on preventive care, Invisalign orthodontics, porcelain restorations, and gentle chairside treatment tailored to each patient.
                </p>
              </div>

              {/* Languages Inline Block */}
              <div className="pt-8 border-t border-slate-100">
                 <h4 className="text-[12px] font-bold text-blue-950 uppercase tracking-wider mb-5">
                    Languages Spoken
                 </h4>
                 <div className="flex flex-wrap items-center gap-6 lg:gap-10">
                    {["English", "Spanish", "Portuguese"].map(lang => (
                       <div key={lang} className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-lg border border-slate-100">
                          <span className="w-2 h-2 rounded-full bg-cyan-500" />
                          <span className="text-[14px] text-blue-950 font-bold">
                             {lang}
                          </span>
                       </div>
                    ))}
                 </div>
              </div>
            </div>

          </div>
        </div>
      </section>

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
      <section className="py-20 lg:py-24 bg-blue-900 text-white relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10">
          <div className="text-center mb-14">
            <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-[44px] leading-[1.1]">
              How We Care for Patients
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value) => (
              <div key={value.title} className="bg-blue-950/50 p-8 rounded-3xl border border-blue-800 hover:border-cyan-500 transition-colors group">
                <div className="w-12 h-12 bg-blue-900 rounded-2xl flex items-center justify-center mb-5 group-hover:bg-cyan-500 transition-colors">
                  {value.icon}
                </div>
                <h3 className="font-bold text-xl text-white mb-3">
                  {value.title}
                </h3>
                <p className="text-sm text-blue-100/80 font-light leading-relaxed">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 lg:py-24 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-slate-50 p-12 sm:p-14 rounded-3xl border border-slate-200/80">
          <h2 className="font-sans font-bold text-3xl sm:text-4xl leading-[1.1] text-blue-950 mb-4">
            Schedule an appointment with Dr. Ferrari
          </h2>
          <p className="text-base sm:text-lg text-slate-600 font-light mb-8 max-w-lg mx-auto leading-relaxed">
            Book an exam, cosmetic consultation, or second opinion online or call our front desk directly.
          </p>
          <Link
            href="/book"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-500 px-8 py-4 text-sm font-semibold text-white hover:bg-cyan-600 transition-colors"
          >
            <span>Book Appointment</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
