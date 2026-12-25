import Image from "next/image";
import { Star } from "lucide-react";

const testimonials = [
  {
    id: 1,
    name: "Sarah M.",
    initials: "SM",
    role: "Cosmetic Dentistry",
    content:
      "Dr. Ferrari and her team completely transformed my smile. The porcelain veneers look natural, and every visit felt calm and unhurried.",
    image: "/images/hero-bg.jpg",
    rating: 5,
  },
  {
    id: 2,
    name: "Michael R.",
    initials: "MR",
    role: "Invisalign Aligners",
    content:
      "I used to feel anxious visiting the dentist, but this practice changed that immediately. Scheduling was easy and my results exceeded expectations.",
    image: "/images/invisalign.jpg",
    rating: 5,
  },
  {
    id: 3,
    name: "Jennifer L.",
    initials: "JL",
    role: "Preventive Care",
    content:
      "I have been coming here for checkups and cleanings for years. Modern diagnostics, bilingual staff, and clear advice every visit.",
    image: "/images/dr-ferrari-portrait.jpg",
    rating: 5,
  },
];

export default function Gallery() {
  return (
    <section className="py-20 lg:py-28 bg-white">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-600 mb-2">
            5.0 Rating Across 330+ Verified Reviews
          </p>
          <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-[44px] leading-[1.12] text-blue-950 mb-3">
            Patient Reviews
          </h2>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-light">
            Trusted by Culver City families since 2001 — 237 Google reviews, 90+ verified Demandforce reviews (98.6% recommend rate), and top Yelp ratings.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-7 items-stretch">
          {testimonials.map((testimonial) => (
            <div key={testimonial.id} className="flex flex-col">
              <div className="relative h-52 w-full rounded-2xl overflow-hidden border border-slate-200/70">
                <Image
                  src={testimonial.image}
                  alt={testimonial.role}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover object-top"
                />
              </div>

              <div className="-mt-12 mx-3 sm:mx-4 relative z-10 flex-1 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-lg shadow-blue-950/6 flex flex-col">
                <div className="flex gap-1 mb-3 text-amber-400">
                  {Array.from({ length: testimonial.rating }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" />
                  ))}
                </div>

                <p className="text-sm text-slate-600 leading-relaxed mb-5 flex-grow">
                  &ldquo;{testimonial.content}&rdquo;
                </p>

                <div className="pt-4 border-t border-slate-100 flex items-center gap-3 mt-auto">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cyan-50 text-xs font-bold text-cyan-700 border border-cyan-200/70">
                    {testimonial.initials}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-blue-950 leading-tight">
                      {testimonial.name}
                    </p>
                    <p className="text-[11px] text-cyan-600 font-bold uppercase tracking-wider mt-0.5">
                      {testimonial.role}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
