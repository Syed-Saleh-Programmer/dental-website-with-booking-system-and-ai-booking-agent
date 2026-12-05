import type { Metadata } from "next";
import Link from "next/link";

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
      <section className="relative overflow-hidden bg-blue-950 py-24 lg:py-32">
        
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 text-white">
          <div className="max-w-2xl">
            <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4">
              TMJ Treatment
            </h2>
            <h1 className="font-sans font-bold text-5xl sm:text-6xl lg:text-[72px] leading-tight mb-6">
              Find relief from TMJ pain.
            </h1>
            <p className="text-lg text-blue-100 leading-relaxed max-w-lg font-light">
              Suffering from jaw pain, headaches, or teeth grinding? Dr. Ferrari
              offers effective treatments including therapeutic BOTOX injections
              to provide lasting relief.
            </p>
          </div>
        </div>
      </section>

      <section className="py-24 bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="font-sans font-bold text-3xl lg:text-4xl leading-[1.1] text-blue-950 mb-6">
                Do you experience these symptoms?
              </h2>
              <p className="text-lg text-slate-500 mb-8 leading-relaxed font-light">
                Temporomandibular joint disorders (TMD) affect millions of
                people. If you experience any of these symptoms, we can help.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {symptoms.map((symptom) => (
                  <div key={symptom} className="flex items-center gap-3 bg-white p-4 rounded-xl border border-slate-100">
                    <div className="w-8 h-8 rounded-lg bg-cyan-100 flex items-center justify-center shrink-0">
                      <svg className="h-4 w-4 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span className="text-[14px] font-bold text-blue-950">
                      {symptom}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="aspect-square rounded-[3rem] overflow-hidden bg-slate-200 border-4 border-white relative z-10">
                <div className="absolute inset-0 flex items-center justify-center bg-cyan-50">
                  <div className="text-center">
                    <div className="w-24 h-24 mx-auto rounded-3xl bg-cyan-100 mb-6 flex items-center justify-center ">
                      <svg
                        className="h-10 w-10 text-cyan-500"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z"
                        />
                      </svg>
                    </div>
                    <p className="text-cyan-600 font-bold text-lg uppercase tracking-wider">TMJ Treatment</p>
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

      <section className="py-24 lg:py-32 bg-slate-50 relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-blue-950 p-16 rounded-[3rem] relative overflow-hidden text-white border-4 border-white">
          <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4 relative z-10">
            Get Started
          </h2>
          <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] mb-6 relative z-10">
            Don&apos;t live with TMJ pain.
          </h3>
          <p className="text-lg text-blue-100 font-light mb-10 max-w-lg mx-auto leading-relaxed relative z-10">
            Schedule a consultation to learn how we can help relieve your symptoms.
          </p>
          <Link
            href="/book?service=tmj-botox-consult"
            className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-10 py-4 text-sm font-bold text-white hover:bg-cyan-600 transition-colors relative z-10"
          >
            Schedule Consultation
          </Link>
        </div>
      </section>
    </>
  );
}
