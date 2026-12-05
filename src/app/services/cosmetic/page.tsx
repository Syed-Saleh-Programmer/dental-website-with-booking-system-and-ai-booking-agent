import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import BeforeAfterSlider from "@/components/ui/BeforeAfterSlider";

export const metadata: Metadata = {
  title: "Cosmetic Dentistry",
  description:
    "Transform your smile with Invisalign clear aligners, porcelain veneers, and professional teeth whitening in Culver City, CA.",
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
    title: "Porcelain Veneers",
    description:
      "Thin, custom-made shells bonded to the front of your teeth to improve their appearance. Perfect for fixing chips, gaps, and discoloration.",
    features: [
      "Natural-looking results",
      "Stain-resistant porcelain",
      "Long-lasting durability",
      "Minimal tooth preparation",
    ],
    image: "Porcelain Veneers",
  },
  {
    title: "Professional Teeth Whitening",
    description:
      "Brighten your smile with professional-grade whitening treatments that are safer and more effective than over-the-counter products.",
    features: [
      "Immediate results",
      "Safe and supervised treatment",
      "Up to 8 shades whiter",
      "Custom take-home trays available",
    ],
    image: "Teeth Whitening",
    note: "Note: Whitening does not work on existing restorative materials like old composites or porcelain.",
  },
];

export default function CosmeticPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-blue-950 py-24 lg:py-32">
        
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 text-white">
          <div className="max-w-2xl">
            <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4">
              Cosmetic Dentistry
            </h2>
            <h1 className="font-sans font-bold text-5xl sm:text-6xl lg:text-[72px] leading-tight mb-6">
              Create your perfect smile.
            </h1>
            <p className="text-lg text-blue-100 leading-relaxed max-w-lg font-light">
              Dr. Ferrari specializes in transforming smiles with advanced cosmetic procedures. From subtle enhancements to complete smile makeovers, we help you achieve the confidence you deserve.
            </p>
          </div>
        </div>
      </section>

      <section className="py-24 bg-slate-50">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="space-y-32">
            {services.map((service, index) => (
              <div
                key={service.title}
                className="grid lg:grid-cols-2 gap-16 lg:gap-20 items-center"
              >
                <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                  <div className="inline-flex items-center gap-4 mb-4">
                    <span className="w-8 h-8 rounded-lg bg-cyan-100 text-cyan-600 flex items-center justify-center font-bold text-sm">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[12px] font-bold text-cyan-600 uppercase tracking-wider">
                      Service
                    </span>
                  </div>
                  <h2 className="font-sans font-bold text-4xl lg:text-[42px] leading-[1.1] text-blue-950 mb-5">
                    {service.title}
                  </h2>
                  <p className="text-lg text-slate-500 mb-8 leading-relaxed font-light">
                    {service.description}
                  </p>
                  {service.note && (
                    <p className="text-[14px] font-bold text-cyan-700 bg-cyan-50 p-6 rounded-2xl mb-8 border-2 border-cyan-100">
                      {service.note}
                    </p>
                  )}
                  <ul className="space-y-4 mb-10">
                    {service.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-4">
                        <div className="w-6 h-6 rounded-md bg-cyan-100 flex items-center justify-center shrink-0">
                          <svg className="h-3.5 w-3.5 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <span className="text-[16px] text-slate-600 font-medium">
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
                    className="inline-flex items-center gap-2 rounded-full bg-cyan-500 px-8 py-4 text-[14px] font-bold text-white hover:bg-cyan-600 transition-colors "
                  >
                    Book Consultation
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </Link>
                </div>

                <div className={index % 2 === 1 ? "lg:order-1" : ""}>
                  <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-slate-200 border-4 border-white ">
                    {service.hasBeforeAfter ? (
                      <BeforeAfterSlider beforeImage="/images/before-1.jpg" afterImage="/images/after-1.jpg" />
                    ) : service.imageUrl ? (
                      <Image src={service.imageUrl} alt={service.title} fill className="object-cover" />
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

      <section className="py-24 lg:py-32 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-blue-950 p-16 rounded-[3rem] relative overflow-hidden text-white border-4 border-slate-50">
          <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4 relative z-10">
            Get Started
          </h2>
          <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] mb-6 relative z-10">
            Ready to transform your smile?
          </h3>
          <p className="text-lg text-blue-100 font-light mb-10 max-w-lg mx-auto leading-relaxed relative z-10">
            Schedule a consultation with Dr. Ferrari to discuss your cosmetic dentistry options.
          </p>
          <Link
            href="/book?service=invisalign-consult"
            className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-10 py-4 text-sm font-bold text-white hover:bg-cyan-600 transition-colors relative z-10"
          >
            Schedule Consultation
          </Link>
        </div>
      </section>
    </>
  );
}
