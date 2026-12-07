import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowRight, Check } from "lucide-react";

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
      <section className="relative overflow-hidden bg-blue-900 py-12 lg:py-16 border-b border-blue-800/60">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 text-white">
          <div className="max-w-2xl">
            <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl leading-tight mb-4">
              TMJ &amp; Jaw Pain Treatment
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-lg font-light">
              Targeted relief for jaw soreness, tension headaches, and nighttime teeth grinding using BOTOX therapy and custom night guards.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="font-sans font-bold text-3xl lg:text-4xl leading-[1.1] text-blue-950 mb-4">
                Common TMJ Symptoms
              </h2>
              <p className="text-base sm:text-lg text-slate-600 mb-8 leading-relaxed font-light">
                Temporomandibular joint disorders (TMD) can cause localized pain or radiating tension. We evaluate jaw function and bite alignment before recommending treatment.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {symptoms.map((symptom) => (
                  <div key={symptom} className="flex items-center gap-3 bg-white p-4 rounded-xl border border-slate-100">
                    <div className="w-8 h-8 rounded-lg bg-cyan-100 text-cyan-600 flex items-center justify-center shrink-0">
                      <Check className="h-4 w-4 stroke-[2.5]" />
                    </div>
                    <span className="text-sm font-semibold text-blue-950">
                      {symptom}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="aspect-square rounded-3xl overflow-hidden bg-slate-200 border-4 border-white relative z-10">
                <div className="absolute inset-0 flex items-center justify-center bg-cyan-50">
                  <div className="text-center px-6">
                    <div className="w-20 h-20 mx-auto rounded-2xl bg-cyan-100 text-cyan-600 mb-5 flex items-center justify-center">
                      <Activity className="h-9 w-9" />
                    </div>
                    <p className="text-blue-950 font-bold text-lg">Targeted Jaw &amp; Muscle Relief</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-24 bg-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="font-sans font-bold text-3xl lg:text-4xl leading-[1.1] text-blue-950 mb-4">
              Our treatment options.
            </h2>
            <p className="text-lg text-slate-500 font-light leading-relaxed">
              We offer multiple approaches to treat TMJ disorders, tailored to
              your specific needs.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {treatments.map((treatment, index) => (
              <div key={treatment.title} className="bg-slate-50 rounded-3xl p-10 h-full border border-slate-100 flex flex-col group hover:border-cyan-500 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-cyan-100 flex items-center justify-center font-bold text-cyan-600 mb-8 group-hover:bg-cyan-500 group-hover:text-white transition-colors">
                  {String(index + 1).padStart(2, "0")}
                </div>
                <h3 className="font-sans font-bold text-2xl leading-[1.2] text-blue-950 mb-4">
                  {treatment.title}
                </h3>
                <p className="text-slate-500 mb-8 leading-relaxed font-light flex-grow">
                  {treatment.description}
                </p>
                <ul className="space-y-4 border-t border-slate-200 pt-6">
                  {treatment.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-center gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 shrink-0" />
                      <span className="text-[14px] font-bold text-blue-950">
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

      <section className="py-20 lg:py-24 bg-slate-50 relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-blue-950 p-12 sm:p-14 rounded-3xl relative overflow-hidden text-white">
          <h2 className="font-sans font-bold text-3xl sm:text-4xl leading-[1.1] mb-4 relative z-10">
            Schedule a TMJ Evaluation
          </h2>
          <p className="text-base sm:text-lg text-blue-100 font-light mb-8 max-w-lg mx-auto leading-relaxed relative z-10">
            Discuss BOTOX jaw therapy or custom night guards with Dr. Ferrari.
          </p>
          <Link
            href="/book?service=tmj-botox-consult"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-500 px-8 py-4 text-sm font-bold text-white hover:bg-cyan-600 transition-colors relative z-10"
          >
            <span>Book Consultation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
