import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Our Technology",
  description:
    "Advanced dental technology including VELscope Vx oral cancer screening and low-radiation digital radiography in Culver City, CA.",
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
      <section className="relative overflow-hidden bg-blue-950 py-24 lg:py-32">
        
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 text-white">
          <div className="max-w-2xl">
            <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4">
              Advanced Technology
            </h2>
            <h1 className="font-sans font-bold text-5xl sm:text-6xl lg:text-[72px] leading-tight mb-6">
              State-of-the-art dental technology.
            </h1>
            <p className="text-lg text-blue-100 leading-relaxed max-w-lg font-light">
              We invest in the latest dental technology to provide you with the most accurate diagnoses and effective treatments available.
            </p>
          </div>
        </div>
      </section>

      <section className="py-24 bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="space-y-32">
            {technologies.map((tech, index) => (
              <div
                key={tech.title}
                className="grid lg:grid-cols-2 gap-16 lg:gap-20 items-center"
              >
                <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                  <div className="inline-flex items-center gap-4 mb-4">
                    <span className="w-8 h-8 rounded-lg bg-cyan-100 text-cyan-600 flex items-center justify-center font-bold text-sm">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[12px] font-bold text-cyan-600 uppercase tracking-wider">
                      Technology
                    </span>
                  </div>
                  <h2 className="font-sans font-bold text-4xl lg:text-[42px] leading-[1.1] text-blue-950 mb-5">
                    {tech.title}
                  </h2>
                  <p className="text-lg text-slate-500 mb-8 leading-relaxed font-light">
                    {tech.description}
                  </p>
                  <ul className="space-y-4">
                    {tech.benefits.map((benefit) => (
                      <li key={benefit} className="flex items-center gap-4">
                        <div className="w-6 h-6 rounded-md bg-cyan-100 flex items-center justify-center shrink-0">
                          <svg className="h-3.5 w-3.5 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <span className="text-[16px] text-slate-600 font-medium">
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

      <section className="py-24 lg:py-32 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-blue-950 p-16 rounded-[3rem] relative overflow-hidden text-white border-4 border-slate-50">
          <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4 relative z-10">
            Get Started
          </h2>
          <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] mb-6 relative z-10">
            Experience the difference.
          </h3>
          <p className="text-lg text-blue-100 font-light mb-10 max-w-lg mx-auto leading-relaxed relative z-10">
            Visit us to see how advanced technology improves your dental care.
          </p>
          <Link
            href="/book?service=general-checkup"
            className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-10 py-4 text-sm font-bold text-white hover:bg-cyan-600 transition-colors relative z-10"
          >
            Schedule Visit
          </Link>
        </div>
      </section>
    </>
  );
}
