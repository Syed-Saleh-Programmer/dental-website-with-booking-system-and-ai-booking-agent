import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import BeforeAfterSlider from "@/components/ui/BeforeAfterSlider";

export const metadata: Metadata = {
  title: "Cosmetic Dentistry",
  description:
    "Invisalign clear aligners, porcelain veneers, and professional teeth whitening in Culver City, CA.",
};

const services = [
  {
    title: "Invisalign Clear Aligners",
    description:
      "Straighten your teeth without metal braces. Custom-made clear aligners are virtually invisible and can be removed for eating and brushing.",
    features: [
      "Virtually invisible treatment",
      "Removable for eating and cleaning",
      "Custom-made for your teeth",
      "Faster treatment than traditional braces",
    ],
    image: "Invisalign Treatment",
    imageUrl: "/images/invisalign.jpg",
    hasBeforeAfter: true,
  },
  {
    title: "Porcelain Veneers & Lumineers",
    description:
      "Thin, custom-crafted porcelain veneers and ultra-thin Lumineers bonded to the front of your teeth to refine chips, gaps, and discoloration with conservative preparation.",
    features: [
      "Natural-looking, custom-shaded results",
      "Stain-resistant porcelain & Lumineers options",
      "Long-lasting durability",
      "Conservative, minimal tooth preparation",
    ],
    image: "Porcelain Veneers & Lumineers",
  },
  {
    title: "ZOOM In-Office Whitening",
    description:
      "Brighten your smile safely with supervised Philips ZOOM in-office whitening that delivers dramatic results without harsh sensitivity.",
    features: [
      "Immediate single-visit brightness",
      "Clinician-supervised sensitivity protection",
      "Up to 8 shades brighter",
      "Custom take-home touch-up trays available",
    ],
    image: "ZOOM Whitening",
    note: "Note: Whitening does not work on existing restorative materials like old composites or porcelain.",
  },
];

export default function CosmeticPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-blue-900 py-12 lg:py-16 border-b border-blue-800/60">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 text-white">
          <div className="max-w-2xl">
            <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl leading-tight mb-4">
              Cosmetic Dentistry
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-lg font-light">
              Invisalign aligners, custom porcelain veneers, and supervised teeth whitening tailored to natural-looking results.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="space-y-24">
            {services.map((service, index) => (
              <div
                key={service.title}
                className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center"
              >
                <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-cyan-100 text-cyan-700 font-bold text-sm mb-4">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="font-sans font-bold text-3xl lg:text-[38px] leading-[1.15] text-blue-950 mb-4">
                    {service.title}
                  </h2>
                  <p className="text-base sm:text-lg text-slate-600 mb-6 leading-relaxed font-light">
                    {service.description}
                  </p>
                  {service.note && (
                    <p className="text-sm font-medium text-cyan-800 bg-cyan-50 p-4 rounded-xl mb-6 border border-cyan-100">
                      {service.note}
                    </p>
                  )}
                  <ul className="space-y-3 mb-8">
                    {service.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-md bg-cyan-100 text-cyan-600 flex items-center justify-center shrink-0">
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </div>
                        <span className="text-sm sm:text-base text-slate-700 font-medium">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={
                      service.title.includes("Invisalign")
                        ? "/book?service=invisalign-consult"
                        : service.title.includes("Veneers")
                          ? "/book?service=veneers-consult"
                          : "/book?service=teeth-whitening"
                    }
                    className="inline-flex items-center gap-2 rounded-full bg-cyan-500 px-7 py-3.5 text-sm font-bold text-white hover:bg-cyan-600 transition-colors"
                  >
                    <span>Book Consultation</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className={index % 2 === 1 ? "lg:order-1" : ""}>
                  <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-slate-200 border-4 border-white ">
                    {service.hasBeforeAfter ? (
                      <BeforeAfterSlider beforeImage="/images/before-1.jpg" afterImage="/images/after-1.jpg" />
                    ) : service.imageUrl ? (
                      <Image src={service.imageUrl} alt={service.title} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-cyan-50">
                        <div className="text-center">
                          <div className="w-20 h-20 mx-auto rounded-2xl bg-cyan-100 mb-4 flex items-center justify-center">
                            <span className="text-3xl font-bold text-cyan-500">
                              {index + 1}
                            </span>
                          </div>
                          <p className="text-cyan-600 font-bold uppercase tracking-wider text-sm">
                            {service.image}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-24 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-blue-950 p-12 sm:p-14 rounded-3xl relative overflow-hidden text-white">
          <h2 className="font-sans font-bold text-3xl sm:text-4xl leading-[1.1] mb-4 relative z-10">
            Schedule a Cosmetic Consultation
          </h2>
          <p className="text-base sm:text-lg text-blue-100 font-light mb-8 max-w-lg mx-auto leading-relaxed relative z-10">
            Meet with Dr. Ferrari to review your goals and compare treatment options.
          </p>
          <Link
            href="/book?service=invisalign-consult"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-500 px-8 py-4 text-sm font-bold text-white hover:bg-cyan-600 transition-colors relative z-10"
          >
            <span>Book Consultation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
