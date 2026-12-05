import Image from "next/image";

const testimonials = [
  {
    id: 1,
    name: "Sarah M.",
    role: "Cosmetic Patient",
    content: "Dr. Ferrari and her team completely transformed my smile. The porcelain veneers look so natural, and the entire process was painless and professional. Highly recommended!",
    image: "/images/hero-bg.jpg",
    rating: 5,
  },
  {
    id: 2,
    name: "Michael R.",
    role: "Invisalign Patient",
    content: "I've always been nervous about the dentist, but this clinic changed that. The staff is incredibly welcoming, and my teeth alignment results exceeded my expectations.",
    image: "/images/hero-bg.jpg",
    rating: 5,
  },
  {
    id: 3,
    name: "Jennifer L.",
    role: "General Dentistry",
    content: "Top rated dental clinic! I've been coming here for 5 years for all my checkups and cleanings. They use the latest technology and always make you feel like family.",
    image: "/images/dr-ferrari-portrait.jpg",
    rating: 5,
  },
];

export default function Gallery() {
  return (
    <section className="py-24 lg:py-32 bg-slate-50">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-[12px] font-bold text-cyan-500 uppercase tracking-wider mb-4">
            Testimonials
          </h2>
          <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] text-blue-950 mb-6">
            Our happy patient says
          </h3>
          <p className="text-lg text-slate-500 leading-relaxed font-light">
            Don't just take our word for it. Read what our satisfied patients have to say about their experience with our dental care services.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {testimonials.map((testimonial) => (
            <div key={testimonial.id} className="bg-white rounded-[2rem] p-8 border border-slate-100 flex flex-col">
              <div className="relative w-20 h-20 rounded-full overflow-hidden mb-6 border-4 border-cyan-50">
                <Image
                  src={testimonial.image}
                  alt={testimonial.name}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex gap-1 mb-6">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <svg key={i} className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <h4 className="font-bold text-xl text-blue-950 mb-4">Highly recommended</h4>
              <p className="text-sm text-slate-500 leading-relaxed mb-8 flex-grow">
                "{testimonial.content}"
              </p>
              <div className="pt-6 border-t border-slate-100 mt-auto">
                <p className="font-bold text-blue-950">{testimonial.name}</p>
                <p className="text-xs text-cyan-500 font-semibold uppercase tracking-wider mt-1">{testimonial.role}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
