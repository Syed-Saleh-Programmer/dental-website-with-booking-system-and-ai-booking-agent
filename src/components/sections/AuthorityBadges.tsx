import ScrollReveal from "@/components/ui/ScrollReveal";
import Image from "next/image";

export default function AuthorityBadges() {
  return (
    <section className="py-12 bg-slate-50 border-y border-cyan-100">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <ScrollReveal>
          <div className="flex flex-wrap items-center justify-center gap-10 md:gap-16 opacity-60 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-500">
            {/* Doctor of Dental Surgery (DDS) */}
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-12">
                <Image src="/images/emblem.jpg" alt="Doctor of Dental Surgery" fill className="object-contain" />
              </div>
              <span className="font-sans text-[18px] text-cyan-500 font-bold">Doctor of Dental Surgery</span>
            </div>

            {/* American Dental Association (ADA) */}
            <div className="flex items-center gap-3">
              <div className="relative w-24 h-12">
                <Image src="/images/ada-logo.svg" alt="American Dental Association" fill className="object-contain" />
              </div>
            </div>
            
            {/* California Dental Association (CDA) */}
            <div className="flex items-center gap-3">
              <div className="relative w-24 h-12">
                <Image src="/images/CDA-logo.webp" alt="California Dental Association" fill className="object-contain" />
              </div>
            </div>

            {/* Los Angeles Dental Society (LADS) */}
            <div className="flex items-center gap-3">
              <div className="relative w-32 h-16">
                <Image src="/images/lads_logo.png" alt="Los Angeles Dental Society" fill className="object-contain" />
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

