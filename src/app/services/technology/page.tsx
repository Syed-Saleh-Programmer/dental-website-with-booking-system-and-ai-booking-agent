import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

export const metadata: Metadata = {
  title: "Diagnostic Technology",
  description:
    "Dental technology including VELscope Vx oral cancer screening and low-radiation digital radiography in Culver City, CA.",
};

const technologies = [
  {
    title: "VELscope Vx Oral Cancer Screening",
    description:
      "The VELscope Vx system uses specialized light technology to detect oral tissue abnormalities that may indicate cancer or pre-cancerous conditions, often before they're visible to the naked eye.",
    benefits: [
      "Early detection of oral cancer",
      "Non-invasive screening",
      "Quick and painless",
      "Can detect abnormalities before they're visible",
    ],
  },
  {
    title: "Low-Radiation Digital X-Rays",
    description:
      "Our digital radiography system uses up to 80% less radiation than traditional film X-rays while providing instant, high-quality images for accurate diagnosis.",
    benefits: [
      "80% less radiation exposure",
      "Instant image viewing",
      "Enhanced diagnostic accuracy",
      "Environmentally friendly",
    ],
  },
  {
    title: "Advanced Diagnostic Tools",
    description:
      "We utilize the latest diagnostic technology to ensure accurate assessments and effective treatment planning for every patient.",
    benefits: [
      "Comprehensive oral examinations",
      "Precise treatment planning",
      "Monitor treatment progress",
      "Detailed patient education",
    ],
  },
];

export default function TechnologyPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-blue-900 py-12 lg:py-16 border-b border-blue-800/60">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 text-white">
          <div className="max-w-2xl">
            <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl leading-tight mb-4">
              Diagnostic Technology
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-lg font-light">
              Low-radiation digital imaging and VELscope fluorescence screening for clear diagnostics and preventive exams.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="space-y-24">
            {technologies.map((tech, index) => (
              <div
                key={tech.title}
                className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center"
              >
                <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-cyan-100 text-cyan-700 font-bold text-sm mb-4">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="font-sans font-bold text-3xl lg:text-[38px] leading-[1.15] text-blue-950 mb-4">
                    {tech.title}
                  </h2>
                  <p className="text-base sm:text-lg text-slate-600 mb-6 leading-relaxed font-light">
                    {tech.description}
                  </p>
                  <ul className="space-y-3">
                    {tech.benefits.map((benefit) => (
                      <li key={benefit} className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-md bg-cyan-100 text-cyan-600 flex items-center justify-center shrink-0">
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </div>
                        <span className="text-sm sm:text-base text-slate-700 font-medium">
                          {benefit}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={index % 2 === 1 ? "lg:order-1" : ""}>
                  <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-slate-200 border-4 border-white ">
                    <div className="absolute inset-0 flex items-center justify-center bg-cyan-50">
                      <div className="text-center">
                        <div className="w-20 h-20 mx-auto rounded-2xl bg-cyan-100 mb-4 flex items-center justify-center">
                          <span className="text-3xl font-bold text-cyan-500">
                            {index + 1}
                          </span>
                        </div>
                        <p className="text-cyan-600 font-bold uppercase tracking-wider text-sm">
                          {tech.title}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-24 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-blue-950 p-12 sm:p-14 rounded-3xl relative overflow-hidden text-white">
          <h2 className="font-sans font-bold text-3xl sm:text-4xl leading-[1.1] mb-4 relative z-10">
            Book a Comprehensive Exam
          </h2>
          <p className="text-base sm:text-lg text-blue-100 font-light mb-8 max-w-lg mx-auto leading-relaxed relative z-10">
            Schedule an exam with digital X-rays and VELscope screening.
          </p>
          <Link
            href="/book?service=general-checkup"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-500 px-8 py-4 text-sm font-bold text-white hover:bg-cyan-600 transition-colors relative z-10"
          >
            <span>Book Exam</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
