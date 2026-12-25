import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import BeforeAfterSlider from "@/components/ui/BeforeAfterSlider";
import { ParallaxSection, RevealUp } from "@/components/motion/MotionParallax";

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
      <section className="relative overflow-hidden bg-gradient-to-br from-[#051A44] via-[#092968] to-[#051A44] py-14 lg:py-20 border-b border-white/15">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 text-white">
          <RevealUp className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#38BDF8] mb-2">
              Culver City Cosmetic Care
            </p>
            <h1 className="font-display font-extrabold uppercase text-5xl sm:text-6xl leading-[0.94] mb-4">
              Cosmetic Dentistry
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-lg">
              Invisalign aligners, custom porcelain veneers, and supervised teeth whitening tailored to natural-looking results.
            </p>
          </RevealUp>
        </div>
      </section>

      <ParallaxSection zIndex={20} className="py-16 lg:py-20 bg-[#F4F7FB]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="space-y-20">
            {services.map((service, index) => (
              <div
                key={service.title}
                className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center"
              >
                <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                  <span className="font-display font-extrabold text-3xl text-[#0055D4] block mb-3">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="font-display font-bold uppercase text-3xl lg:text-4xl leading-[1.02] text-[#041434] mb-4">
                    {service.title}
                  </h2>
                  <p className="text-base sm:text-lg text-[#334155] mb-6 leading-relaxed">
                    {service.description}
                  </p>
                  {service.note && (
                    <p className="text-sm font-medium text-[#041434] bg-[#EFF6FF] p-4 rounded-xl mb-6 border border-[#BFDBFE]">
                      {service.note}
                    </p>
                  )}
                  <ul className="space-y-3 mb-8">
                    {service.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-3">
                        <span className="w-5 h-5 rounded-full bg-[#38BDF8] text-[#041434] flex items-center justify-center shrink-0">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                        <span className="text-sm sm:text-base text-[#041434] font-medium">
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
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#38BDF8] px-7 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
                  >
                    <span>Book Consultation</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className={index % 2 === 1 ? "lg:order-1" : ""}>
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-white border border-slate-200">
                    {service.hasBeforeAfter ? (
                      <BeforeAfterSlider beforeImage="/images/before-1.jpg" afterImage="/images/after-1.jpg" />
                    ) : service.imageUrl ? (
                      <Image src={service.imageUrl} alt={service.title} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-[#051A44] text-white p-8">
                        <div className="text-center">
                          <span className="font-display font-extrabold text-5xl text-[#38BDF8] block mb-2">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <p className="font-display font-bold uppercase tracking-wider text-lg text-white">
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
      </ParallaxSection>

      <section className="py-20 lg:py-24 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-gradient-to-r from-[#051A44] to-[#092968] p-12 sm:p-14 rounded-3xl relative overflow-hidden text-white">
          <h2 className="font-display font-extrabold uppercase text-3xl sm:text-5xl leading-[0.98] mb-4 relative z-10">
            Schedule a Cosmetic Consultation
          </h2>
          <p className="text-base sm:text-lg text-blue-100 mb-8 max-w-lg mx-auto leading-relaxed relative z-10">
            Meet with Dr. Ferrari to review your goals and compare treatment options.
          </p>
          <Link
            href="/book?service=invisalign-consult"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#38BDF8] px-8 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors relative z-10"
          >
            <span>Book Consultation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
