import Link from "next/link";
import Image from "next/image";

const insuranceProviders = [
  { name: "Delta Dental", logo: "/images/delta-dental.png" },
  { name: "Cigna", logo: "/images/cigna.png" },
  { name: "MetLife", logo: "/images/metlife.png" },
  { name: "Guardian", logo: "/images/guardian.png" },
  { name: "Humana", logo: "/images/humana.webp" },
];

export default function Insurance() {
  return (
    <section className="py-24 lg:py-32 bg-blue-950 relative overflow-hidden text-white">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          
          <div className="flex flex-col">
            <h2 className="text-[12px] font-bold text-cyan-500 uppercase tracking-wider mb-4">
              Easy Payments
            </h2>
            <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] mb-6">
              Flexible financing and easy insurance.
            </h3>
            
            <p className="text-lg text-blue-100 font-light mb-10 max-w-lg leading-relaxed">
              We believe everyone deserves access to exceptional dental care. Our team is here to help you navigate your payment options and maximize your benefits. We are in-network with most major PPO plans.
            </p>

            <ul className="space-y-4 mb-10 bg-blue-900/50 p-8 rounded-3xl border border-blue-800">
              {[
                "0% interest for up to 12 months",
                "No upfront costs or pre-payment penalties",
                "Instant approval decision",
                "Use for both cosmetic and general dentistry",
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-4 text-blue-50 text-[15px]">
                  <div className="w-5 h-5 rounded-full bg-cyan-500 flex items-center justify-center shrink-0">
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  {item}
                </li>
              ))}
            </ul>

            <div>
              <a
                href="https://www.carecredit.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-8 py-4 text-sm font-semibold text-white hover:bg-cyan-600 transition-colors "
              >
                Apply for CareCredit
              </a>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-100 h-full flex flex-col text-blue-950">
            <h3 className="font-sans font-bold text-3xl mb-4">
              Accepted Insurance
            </h3>
            <p className="text-[16px] text-slate-500 font-light mb-10 leading-relaxed">
              We are in-network with most major PPO plans and will happily file claims on your behalf to maximize your benefits.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8 flex-grow">
              {insuranceProviders.map((provider) => (
                <div
                  key={provider.name}
                  className="aspect-[3/2] rounded-xl border border-slate-100 bg-slate-50 flex flex-col items-center justify-center p-4 hover:border-cyan-500 transition-colors group"
                >
                  <div className="w-full flex-grow relative mb-3 flex items-center justify-center">
                    {provider.logo ? (
                      <div className="relative w-full h-full grayscale group-hover:grayscale-0 transition-all duration-300">
                        <Image
                          src={provider.logo}
                          alt={provider.name}
                          fill
                          className="object-contain"
                        />
                      </div>
                    ) : (
                      <div className="w-full h-full border border-dashed border-slate-300 rounded-lg flex items-center justify-center bg-white">
                        <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                          Logo
                        </span>
                      </div>
                    )}
                  </div>
                  <span className="text-[13px] font-bold text-slate-600 text-center">
                    {provider.name}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-auto pt-6 border-t border-slate-100">
              <p className="text-[14.5px] text-slate-500 text-center font-medium">
                Don&apos;t see your provider?{" "}
                <Link
                  href="/contact"
                  className="font-bold underline decoration-cyan-500 underline-offset-4 hover:text-blue-950 transition-colors"
                >
                  Contact us
                </Link>{" "}
                to verify coverage.
              </p>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
