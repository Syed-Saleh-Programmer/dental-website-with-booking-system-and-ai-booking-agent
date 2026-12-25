import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowRight, Check } from "lucide-react";
import { ParallaxSection, RevealUp } from "@/components/motion/MotionParallax";

export const metadata: Metadata = {
  title: "TMJ Treatment",
  description:
    "Effective treatment for TMJ/TMD pain and bruxism with therapeutic BOTOX injections in Culver City, CA.",
};

const symptoms = [
  "Jaw pain or tenderness",
  "Clicking or popping sounds",
  "Difficulty chewing",
  "Headaches and migraines",
  "Earaches",
  "Locking of the jaw",
];

const treatments = [
  {
    title: "BOTOX® Therapeutic Injections",
    description:
      "FDA-approved BOTOX injections relax the jaw muscles, relieving pain from TMJ/TMD and bruxism. Treatments typically last 4 to 6 months.",
    benefits: [
      "Quick, in-office procedure",
      "Minimal downtime",
      "Long-lasting relief",
      "Safe and FDA-approved",
    ],
  },
  {
    title: "Custom Night Guards",
    description:
      "Protective dental appliances worn during sleep to prevent teeth grinding and clenching, reducing stress on the jaw joint.",
    benefits: [
      "Custom-fitted for comfort",
      "Prevents tooth damage",
      "Reduces jaw strain",
      "Durable materials",
    ],
  },
  {
    title: "Comprehensive Treatment Plans",
    description:
      "Personalized treatment combining multiple approaches to address the root cause of your TMJ symptoms.",
    benefits: [
      "Thorough diagnosis",
      "Multi-faceted approach",
      "Ongoing monitoring",
      "Preventive strategies",
    ],
  },
];

export default function TMJPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-[#051A44] via-[#092968] to-[#051A44] py-14 lg:py-20 border-b border-white/15">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 text-white">
          <RevealUp className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#38BDF8] mb-2">
              Jaw Pain &amp; Bruxism Relief
            </p>
            <h1 className="font-display font-extrabold uppercase text-5xl sm:text-6xl leading-[0.94] mb-4">
              TMJ &amp; Jaw Pain Treatment
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-lg">
              Targeted relief for jaw soreness, tension headaches, and nighttime teeth grinding using BOTOX therapy and custom night guards.
            </p>
          </RevealUp>
        </div>
      </section>

      <ParallaxSection zIndex={20} className="py-16 lg:py-20 bg-[#F4F7FB]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="font-display font-bold uppercase text-3xl lg:text-4xl leading-[1.02] text-[#041434] mb-4">
                Common TMJ Symptoms
              </h2>
              <p className="text-base sm:text-lg text-[#334155] mb-8 leading-relaxed">
                Temporomandibular joint disorders (TMD) can cause localized pain or radiating tension. We evaluate jaw function and bite alignment before recommending treatment.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {symptoms.map((symptom) => (
                  <div key={symptom} className="flex items-center gap-3 bg-white p-4 rounded-xl border border-slate-200">
                    <span className="w-6 h-6 rounded-full bg-[#38BDF8] text-[#041434] flex items-center justify-center shrink-0">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                    <span className="text-sm font-semibold text-[#041434]">
                      {symptom}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="aspect-square rounded-2xl overflow-hidden bg-[#051A44] border border-white/15 flex items-center justify-center p-8 text-white">
                <div className="text-center px-6">
                  <Activity className="h-12 w-12 text-[#38BDF8] mx-auto mb-4" />
                  <p className="font-display font-bold uppercase text-2xl text-white">
                    Targeted Jaw &amp; Muscle Relief
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ParallaxSection>

      <section className="py-20 lg:py-24 bg-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="font-display font-extrabold uppercase text-3xl lg:text-4xl leading-[1.02] text-[#041434] mb-4">
              Our treatment options
            </h2>
            <p className="text-lg text-[#334155] leading-relaxed">
              We offer multiple approaches to treat TMJ disorders, tailored to
              your specific needs.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {treatments.map((treatment, index) => (
              <div key={treatment.title} className="bg-[#F4F7FB] rounded-2xl p-8 h-full border border-slate-200 flex flex-col hover:border-[#0055D4] transition-colors">
                <span className="font-display font-extrabold text-2xl text-[#0055D4] block pb-4 mb-5 border-b border-slate-200">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="font-display font-bold uppercase text-2xl leading-[1.1] text-[#041434] mb-3">
                  {treatment.title}
                </h3>
                <p className="text-[#334155] text-sm mb-8 leading-relaxed flex-grow">
                  {treatment.description}
                </p>
                <ul className="space-y-3 border-t border-slate-200 pt-5">
                  {treatment.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-center gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] shrink-0" />
                      <span className="text-sm font-bold text-[#041434]">
                        {benefit}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-24 bg-[#F4F7FB] relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-gradient-to-r from-[#051A44] to-[#092968] p-12 sm:p-14 rounded-3xl relative overflow-hidden text-white">
          <h2 className="font-display font-extrabold uppercase text-3xl sm:text-5xl leading-[0.98] mb-4 relative z-10">
            Schedule a TMJ Evaluation
          </h2>
          <p className="text-base sm:text-lg text-blue-100 mb-8 max-w-lg mx-auto leading-relaxed relative z-10">
            Discuss BOTOX jaw therapy or custom night guards with Dr. Ferrari.
          </p>
          <Link
            href="/book?service=tmj-botox-consult"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#38BDF8] px-8 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors relative z-10"
          >
            <span>Book Consultation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
