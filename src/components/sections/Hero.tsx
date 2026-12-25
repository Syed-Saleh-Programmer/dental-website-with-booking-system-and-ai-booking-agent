import Link from "next/link";
import Image from "next/image";
import { ArrowRight, PhoneCall } from "lucide-react";
import HeroQuickBookCard from "@/components/booking/HeroQuickBookCard";

export default function Hero() {
  return (
    <section className="relative bg-slate-50">
      {/* Cobalt-Navy Hero Band */}
      <div className="relative overflow-hidden bg-blue-900 pt-12 pb-28 lg:pt-16 lg:pb-36">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-[460px] w-[460px] rounded-full bg-blue-800/45 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-[380px] w-[380px] rounded-full bg-cyan-500/10 blur-2xl"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Portrait Column */}
            <div className="lg:col-span-5 flex justify-center lg:justify-start">
              <div className="relative w-full max-w-[400px] aspect-[4/5] rounded-3xl overflow-hidden border-4 border-white/15 shadow-2xl">
                <Image
                  src="/images/dr-ferrari-portrait.jpg"
                  alt="Dr. Cristiana Ferrari, DDS"
                  fill
                  sizes="(max-width: 1024px) 90vw, 400px"
                  className="object-cover object-top"
                  loading="eager"
                  priority
                />

                <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-cyan-500 text-white py-3 px-4 rounded-2xl flex items-center gap-3 shadow-lg">
                  <div className="w-8 h-8 shrink-0 bg-white text-cyan-600 rounded-full flex items-center justify-center">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-sm leading-tight">
                      Same-day emergency
                    </p>
                    <p className="text-xs text-cyan-50">
                      Appointments available
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Editorial Hero Copy */}
            <div className="lg:col-span-7 flex flex-col text-white">
              <p className="text-xs font-bold text-cyan-300 uppercase tracking-widest mb-4">
                Dr. Cristiana Ferrari, DDS
              </p>

              <h1 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[56px] leading-[1.08] tracking-tight mb-5">
                Family and cosmetic dentistry in Culver City.
              </h1>

              <p className="text-base sm:text-lg text-blue-100/95 mb-8 max-w-xl leading-relaxed font-light">
                Preventive checkups, cosmetic care, and same-day emergency visits
                with bilingual support in English, Spanish, and Portuguese.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <Link
                  href="/book"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-cyan-500 px-8 text-sm font-bold text-white shadow-sm hover:bg-cyan-600 transition-colors"
                >
                  Book Online
                </Link>
                <Link
                  href="/booking/manage"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-white/30 bg-white/10 px-6 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
                >
                  Manage Visit
                </Link>
                <Link
                  href="/services"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-white/20 px-6 text-sm font-semibold text-blue-100 hover:text-white hover:bg-white/10 transition-colors"
                >
                  Explore Services
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Split Cards Bridging the Hero Bottom */}
      <div className="relative z-20 mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 -mt-16 lg:-mt-20 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xl shadow-blue-950/8 p-7 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <h2 className="font-sans font-bold text-2xl sm:text-3xl text-blue-950 leading-tight mb-3">
                Over 20 years in Culver City
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Quiet treatment rooms, low-radiation digital X-rays, and clear
                treatment plans before care begins.
              </p>
            </div>

            <div className="flex items-end justify-between gap-4 pt-2">
              <Link
                href="/about"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-xs font-bold text-blue-950 hover:border-cyan-500 hover:text-cyan-600 transition-colors shrink-0"
              >
                <span>About Our Practice</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>

              <div className="relative w-36 h-24 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                <Image
                  src="/images/hero-bg.jpg"
                  alt="Dental Care Studio"
                  fill
                  sizes="144px"
                  loading="eager"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <HeroQuickBookCard />
          </div>
        </div>
      </div>
    </section>
  );
}
