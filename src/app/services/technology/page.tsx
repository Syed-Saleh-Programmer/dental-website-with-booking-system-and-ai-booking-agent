import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { ParallaxSection, RevealUp } from "@/components/motion/MotionParallax";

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
      <section className="relative overflow-hidden bg-gradient-to-br from-[#051A44] via-[#092968] to-[#051A44] py-14 lg:py-20 border-b border-white/15">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 text-white">
          <RevealUp className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#38BDF8] mb-2">
              Modern Diagnostics
            </p>
            <h1 className="font-display font-extrabold uppercase text-5xl sm:text-6xl leading-[0.94] mb-4">
              Diagnostic Technology
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-lg">
              Low-radiation digital imaging and VELscope fluorescence screening for clear diagnostics and preventive exams.
            </p>
          </RevealUp>
        </div>
      </section>

      <ParallaxSection zIndex={20} className="py-16 lg:py-20 bg-[#F4F7FB]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="space-y-20">
            {technologies.map((tech, index) => (
              <div
                key={tech.title}
                className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center"
              >
                <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                  <span className="font-display font-extrabold text-3xl text-[#0055D4] block mb-3">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="font-display font-bold uppercase text-3xl lg:text-4xl leading-[1.02] text-[#041434] mb-4">
                    {tech.title}
                  </h2>
                  <p className="text-base sm:text-lg text-[#334155] mb-6 leading-relaxed">
                    {tech.description}
                  </p>
                  <ul className="space-y-3">
                    {tech.benefits.map((benefit) => (
                      <li key={benefit} className="flex items-center gap-3">
                        <span className="w-5 h-5 rounded-full bg-[#38BDF8] text-[#041434] flex items-center justify-center shrink-0">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                        <span className="text-sm sm:text-base text-[#041434] font-medium">
                          {benefit}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={index % 2 === 1 ? "lg:order-1" : ""}>
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#051A44] border border-white/15 flex items-center justify-center p-8 text-white">
                    <div className="text-center">
                      <span className="font-display font-extrabold text-5xl text-[#38BDF8] block mb-2">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <p className="font-display font-bold uppercase tracking-wider text-lg text-white">
                        {tech.title}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </ParallaxSection>

      <section className="py-20 lg:py-24 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-gradient-to-r from-[#051A44] to-[#092968] p-12 sm:p-14 rounded-3xl relative overflow-hidden text-white">
          <h2 className="font-display font-extrabold uppercase text-3xl sm:text-5xl leading-[0.98] mb-4 relative z-10">
            Book a Comprehensive Exam
          </h2>
          <p className="text-base sm:text-lg text-blue-100 mb-8 max-w-lg mx-auto leading-relaxed relative z-10">
            Schedule an exam with digital X-rays and VELscope screening.
          </p>
          <Link
            href="/book?service=general-checkup"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#38BDF8] px-8 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors relative z-10"
          >
            <span>Book Exam</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
