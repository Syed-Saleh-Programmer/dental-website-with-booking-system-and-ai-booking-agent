import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";

const insuranceProviders = [
  { name: "Delta Dental", logo: "/images/delta-dental.png" },
  { name: "Cigna", logo: "/images/cigna.png" },
  { name: "MetLife", logo: "/images/metlife.png" },
  { name: "Guardian", logo: "/images/guardian.png" },
  { name: "Humana", logo: "/images/humana.webp" },
];

export default function Insurance() {
  return (
    <section className="py-20 lg:py-28 bg-blue-900 relative overflow-hidden text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-blue-800/50 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-cyan-500/15 blur-2xl"
      />

      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left Financing Column */}
          <div className="lg:col-span-6 flex flex-col">
            <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-[44px] leading-[1.12] mb-5">
              Insurance and flexible payment options.
            </h2>

            <p className="text-base sm:text-lg text-blue-100/95 font-light mb-8 max-w-lg leading-relaxed">
              We file PPO claims on your behalf and offer flexible monthly
              financing through CareCredit and Cherry with clear, upfront
              treatment estimates.
            </p>

            <ul className="space-y-3.5 mb-9">
              {[
                "Flexible monthly payment plans through CareCredit and Cherry",
                "In-network with major PPO dental insurance plans",
                "Instant online confirmation for cleanings and exams",
                "Clear cost breakdown before any procedure",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3.5 text-blue-50 text-sm sm:text-[15px]"
                >
                  <span className="w-6 h-6 rounded-full bg-cyan-500 flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-3.5">
              <Link
                href="/book"
                className="inline-flex h-11 items-center justify-center rounded-full bg-cyan-500 px-7 text-sm font-bold text-white shadow-xs hover:bg-cyan-600 transition-colors"
              >
                Book Appointment
              </Link>
              <a
                href="https://www.carecredit.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center rounded-full border border-white/30 bg-white/10 px-6 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                Apply for CareCredit
              </a>
            </div>
          </div>

          {/* Right White PPO Insurance Card */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-7 sm:p-10 shadow-xl shadow-blue-950/20 flex flex-col text-blue-950">
            <h3 className="font-sans font-bold text-2xl sm:text-3xl mb-2">
              Accepted Insurance
            </h3>
            <p className="text-sm sm:text-base text-slate-600 font-light mb-7 leading-relaxed">
              In-network with major PPO plans. We verify coverage and handle
              claims filing for you.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
              {insuranceProviders.map((provider) => (
                <div
                  key={provider.name}
                  className="aspect-[3/2] rounded-2xl border border-slate-200/80 bg-slate-50/70 flex flex-col items-center justify-center p-4 hover:border-cyan-500 hover:bg-white transition-all group"
                >
                  <div className="w-full flex-grow relative mb-2.5 flex items-center justify-center">
                    <div className="relative w-full h-full">
                      <Image
                        src={provider.logo}
                        alt={provider.name}
                        fill
                        sizes="(max-width: 640px) 45vw, 180px"
                        className="object-contain"
                      />
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-700 text-center">
                    {provider.name}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <span className="text-slate-600 font-medium">
                Questions about coverage?
              </span>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 font-bold text-cyan-600 hover:text-cyan-700 hover:underline"
              >
                <span>Verify Benefits</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
