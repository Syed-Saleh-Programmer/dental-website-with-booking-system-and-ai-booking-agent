import Link from "next/link";
import Image from "next/image";
import HeroQuickBookCard from "@/components/booking/HeroQuickBookCard";

export default function Hero() {
  return (
    <section className="relative bg-blue-900 pt-16 pb-48 lg:pb-64 overflow-visible">
      {/* Decorative semi-circle */}

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          
          {/* Left Column - Image */}
          <div className="relative mx-auto lg:mx-0 w-full max-w-md lg:max-w-none flex justify-center lg:justify-start">
            <div className="relative w-full max-w-[450px] aspect-[4/5]">
              <Image
                src="/images/dr-ferrari-portrait.jpg"
                alt="Dr. Cristiana Ferrari"
                fill
                className="object-cover object-top rounded-3xl"
                priority
              />
              
              {/* Floating badge */}
              <div className="absolute bottom-10 -left-6 bg-cyan-500 text-white py-3 px-6 rounded-xl flex items-center gap-3 ">
                <div className="w-8 h-8 bg-white text-cyan-500 rounded-full flex items-center justify-center font-bold text-lg">
                  +
                </div>
                <div>
                  <p className="font-semibold text-sm">Same-day emergency</p>
                  <p className="text-xs opacity-90">Appointments available</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Text & Form Container */}
          <div className="flex flex-col text-white relative">
            <div className="inline-flex items-center gap-2 mb-4">
              <span className="text-[12px] font-bold text-cyan-400 uppercase tracking-widest">
                New Patients Welcome
              </span>
            </div>
            
            <h1 className="font-sans font-bold text-5xl sm:text-6xl lg:text-[64px] leading-[1.05] mb-6">
              Beautiful smiles for every stage of life.
            </h1>
            
            <p className="text-lg text-blue-100 mb-8 max-w-md leading-relaxed font-light">
              Gentle family and cosmetic dentistry in Culver City, with same-day emergency visits, flexible financing, and bilingual care for your peace of mind.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-12">
              <Link
                href="/book"
                className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-8 py-4 text-sm font-semibold text-white hover:bg-cyan-600 transition-colors "
              >
                Book Online
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-full border border-white/30 px-8 py-4 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
              >
                Contact Us
              </Link>
            </div>
            
            {/* Quick Contact Form Overlay Card - Positioned to break out of the section */}
            <HeroQuickBookCard variant="desktop" />
          </div>
        </div>

        {/* Mobile Form (visible only on small screens) */}
        <HeroQuickBookCard variant="mobile" />
      </div>
    </section>
  );
}
