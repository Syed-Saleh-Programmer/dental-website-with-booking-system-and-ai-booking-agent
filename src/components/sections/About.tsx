import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";

export default function About() {
  return (
    <section className="py-20 lg:py-28 bg-white relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 flex flex-col">
            <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-[44px] leading-[1.12] text-blue-950 mb-5 tracking-tight">
              Trusted dental care for your family.
            </h2>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-light mb-8 max-w-xl">
              Dr. Cristiana Ferrari brings over 20 years of clinical experience in
              general and cosmetic dentistry to Culver City, with fluent care in
              English, Spanish, and Portuguese.
            </p>

            <div className="grid sm:grid-cols-2 gap-6 mb-9 border-y border-slate-100 py-6">
              <div>
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-3.5">
                  Affiliations
                </h3>
                <ul className="space-y-2.5">
                  <li className="flex items-center gap-3 text-sm text-blue-950 font-semibold">
                    <span className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200/70 flex items-center justify-center font-bold text-[11px] text-blue-900 shrink-0">
                      DDS
                    </span>
                    Doctor of Dental Surgery
                  </li>
                  <li className="flex items-center gap-3 text-sm text-blue-950 font-semibold">
                    <span className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200/70 flex items-center justify-center p-1.5 shrink-0">
                      <Image
                        src="/images/ada-logo.svg"
                        alt="ADA"
                        width={20}
                        height={20}
                        className="object-contain"
                      />
                    </span>
                    American Dental Association
                  </li>
                  <li className="flex items-center gap-3 text-sm text-blue-950 font-semibold">
                    <span className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200/70 flex items-center justify-center p-1.5 shrink-0">
                      <Image
                        src="/images/CDA-logo.webp"
                        alt="CDA"
                        width={20}
                        height={20}
                        className="object-contain"
                      />
                    </span>
                    California Dental Assoc.
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-3.5">
                  Languages Spoken
                </h3>
                <ul className="space-y-2.5">
                  <li className="flex items-center gap-3 text-sm text-blue-950 font-semibold">
                    <span className="h-2.5 w-2.5 rounded-full bg-cyan-500 shrink-0" />
                    English
                  </li>
                  <li className="flex items-center gap-3 text-sm text-blue-950 font-semibold">
                    <span className="h-2.5 w-2.5 rounded-full bg-cyan-500 shrink-0" />
                    Español (Spanish)
                  </li>
                  <li className="flex items-center gap-3 text-sm text-blue-950 font-semibold">
                    <span className="h-2.5 w-2.5 rounded-full bg-cyan-500 shrink-0" />
                    Português (Portuguese)
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap gap-3.5">
              <Link
                href="/about"
                className="inline-flex h-11 items-center justify-center rounded-full border border-slate-300 bg-white px-7 text-sm font-bold text-blue-950 hover:border-cyan-500 hover:text-cyan-600 transition-colors"
              >
                About Practice
              </Link>
              <Link
                href="/book"
                className="inline-flex h-11 items-center justify-center rounded-full bg-cyan-500 px-7 text-sm font-bold text-white shadow-xs hover:bg-cyan-600 transition-colors"
              >
                Book a Visit
              </Link>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5 items-stretch">
            <div className="relative aspect-[3/4] rounded-3xl overflow-hidden border border-slate-200/80 shadow-md">
              <Image
                src="/images/dr-ferrari-portrait.jpg"
                alt="Dr. Cristiana Ferrari, DDS"
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover object-top"
              />
            </div>

            <div className="flex flex-col gap-5 justify-between">
              <div className="relative flex-1 min-h-[210px] rounded-3xl overflow-hidden border border-slate-200/80 shadow-md">
                <Image
                  src="/images/invisalign.jpg"
                  alt="Cosmetic Aligners & Smile Care"
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 shadow-xs space-y-2">
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="text-xs sm:text-sm font-medium text-blue-950 leading-relaxed">
                  &ldquo;Calm, gentle, and clear from consultation to follow-up.&rdquo;
                </p>
                <p className="text-xs font-semibold text-cyan-700">
                  Culver City Dental Patients
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
