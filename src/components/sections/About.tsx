import Link from "next/link";
import Image from "next/image";

export default function About() {
  return (
    <section className="py-24 lg:py-32 bg-white relative">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-8 items-center">
          
          {/* Left Column - Text */}
          <div className="flex flex-col pt-12 lg:pt-0">
            <h2 className="text-[12px] font-bold text-cyan-500 uppercase tracking-wider mb-4">
              Our Practice
            </h2>

            <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] text-blue-950 mb-8 tracking-tight">
              Trusted dental services for you and your family.
            </h3>

            <p className="text-lg text-slate-500 leading-relaxed font-light mb-8 max-w-lg">
              Born in Brazil and coming from a family of dental professionals, Dr. Cristiana Ferrari brings a unique blend of international perspective and American dental excellence to her practice. With over 20 years of clinical experience, she has established herself as a trusted name in cosmetic and general dentistry.
            </p>

            <div className="grid grid-cols-2 gap-8 mb-10 border-y border-slate-100 py-6">
              <div>
                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">
                  Affiliations
                </h4>
                <ul className="flex flex-col gap-3">
                  <li className="flex items-center gap-3 text-sm text-blue-950 font-semibold">
                    <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center font-bold text-xs text-blue-900 shrink-0">DDS</div>
                    Doctor of Dental Surgery
                  </li>
                  <li className="flex items-center gap-3 text-sm text-blue-950 font-semibold">
                    <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center p-1.5 shrink-0"><Image src="/images/ada-logo.svg" alt="ADA" width={20} height={20} className="object-contain" /></div>
                    American Dental Association
                  </li>
                  <li className="flex items-center gap-3 text-sm text-blue-950 font-semibold">
                    <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center p-1.5 shrink-0"><Image src="/images/CDA-logo.webp" alt="CDA" width={20} height={20} className="object-contain" /></div>
                    California Dental Assoc.
                  </li>
                </ul>
              </div>
              
              <div>
                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">
                  Languages
                </h4>
                <ul className="flex flex-col gap-3">
                  <li className="flex items-center gap-3 text-sm text-blue-950 font-semibold">
                    <img src="https://flagcdn.com/us.svg" alt="US" className="w-5 h-auto rounded-sm shrink-0" />
                    English
                  </li>
                  <li className="flex items-center gap-3 text-sm text-blue-950 font-semibold">
                    <img src="https://flagcdn.com/es.svg" alt="Spain" className="w-5 h-auto rounded-sm shrink-0" />
                    Spanish
                  </li>
                  <li className="flex items-center gap-3 text-sm text-blue-950 font-semibold">
                    <img src="https://flagcdn.com/br.svg" alt="Brazil" className="w-5 h-auto rounded-sm shrink-0" />
                    Portuguese
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/about"
                className="inline-flex items-center justify-center rounded-full border-2 border-slate-200 bg-white px-8 py-3.5 text-sm font-semibold text-blue-950 hover:border-cyan-500 hover:text-cyan-500 transition-colors"
              >
                Learn More
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-8 py-3.5 text-sm font-semibold text-white hover:bg-cyan-600 transition-colors "
              >
                Book a Visit
              </Link>
            </div>
          </div>

          {/* Right Column - Image Collage */}
          <div className="relative mx-auto lg:mx-0 w-full max-w-lg">
            {/* Main Image */}
            <div className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden ml-auto md:w-[90%]">
              <Image
                src="/images/dr-ferrari-portrait.jpg"
                alt="Dr. Cristiana Ferrari with patient"
                fill
                className="object-cover"
              />
            </div>
            
            {/* Overlapping Bottom Image */}
            <div className="absolute -bottom-10 right-10 w-2/3 aspect-[4/3] rounded-3xl overflow-hidden border-4 border-white hidden md:block">
              <Image
                src="/images/hero-bg.jpg"
                alt="Dental Clinic"
                fill
                className="object-cover"
              />
            </div>

            {/* Floating Top Rated Card */}
            <div className="absolute top-10 -left-6 md:-left-12 bg-white p-6 rounded-2xl max-w-[200px] border border-slate-100 flex flex-col gap-3">
              <div className="w-10 h-10 bg-blue-50 text-blue-900 rounded-full flex items-center justify-center">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
              <p className="text-sm font-bold text-blue-950 leading-snug">
                Top rated dental clinic
              </p>
              <p className="text-xs text-slate-500">
                With an experience of 20+ years
              </p>
            </div>
          </div>
          
        </div>
      </div>
    </section>
  );
}
