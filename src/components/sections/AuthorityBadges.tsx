import ScrollReveal from "@/components/ui/ScrollReveal";
import Image from "next/image";

export default function AuthorityBadges() {
  return (
    <section className="py-10 bg-slate-50 border-b border-slate-200/70">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <ScrollReveal>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-center">
            <div className="flex items-center justify-center gap-3 rounded-2xl bg-white border border-slate-200/70 px-5 py-4 h-20 shadow-2xs">
              <div className="relative w-10 h-10 shrink-0">
                <Image
                  src="/images/emblem.jpg"
                  alt="Doctor of Dental Surgery"
                  fill
                  sizes="40px"
                  className="object-contain"
                />
              </div>
              <span className="font-sans text-sm sm:text-base text-blue-950 font-bold leading-tight">
                Doctor of Dental Surgery
              </span>
            </div>

            <div className="flex items-center justify-center rounded-2xl bg-white border border-slate-200/70 px-5 py-4 h-20 shadow-2xs">
              <div className="relative w-28 h-12">
                <Image
                  src="/images/ada-logo.svg"
                  alt="American Dental Association"
                  fill
                  sizes="112px"
                  className="object-contain"
                />
              </div>
            </div>

            <div className="flex items-center justify-center rounded-2xl bg-white border border-slate-200/70 px-5 py-4 h-20 shadow-2xs">
              <div className="relative w-28 h-12">
                <Image
                  src="/images/CDA-logo.webp"
                  alt="California Dental Association"
                  fill
                  sizes="112px"
                  className="object-contain"
                />
              </div>
            </div>

            <div className="flex items-center justify-center rounded-2xl bg-white border border-slate-200/70 px-5 py-4 h-20 shadow-2xs">
              <div className="relative w-32 h-12">
                <Image
                  src="/images/lads_logo.png"
                  alt="Los Angeles Dental Society"
                  fill
                  sizes="128px"
                  className="object-contain"
                />
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
