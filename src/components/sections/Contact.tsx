"use client";

import ScrollReveal from "@/components/ui/ScrollReveal";

export default function Contact() {
  return (
    <section className="py-28 lg:py-36 bg-cyan-500 relative overflow-hidden">
      {/* Decorative clean shapes */}

      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-24">
          <ScrollReveal className="scroll-reveal-left">
            <div>
              <div className="inline-flex items-center gap-3 mb-8">
                <span className="w-12 h-[1px] bg-cyan-400" />
                <span className="text-[12px] font-medium text-cyan-200 uppercase tracking-[0.25em]">
                  Private Consultation
                </span>
              </div>

              <h2 className="font-sans font-bold text-4xl lg:text-[52px] leading-[1.08] text-white mb-8">
                We look forward to welcoming you.
              </h2>

              <p className="text-[17px] text-cyan-100 mb-12 leading-[1.75] max-w-md">
                New patients are welcome, and same-day appointments are available for dental emergencies. Call our team today to begin your personalized care plan.
              </p>

              <div className="space-y-8">
                <a
                  href="tel:+13106425999"
                  className="group flex items-center gap-5"
                >
                  <div className="w-14 h-14 rounded-2xl bg-cyan-600 flex items-center justify-center group-hover:bg-cyan-500 transition-colors">
                    <svg
                      className="h-6 w-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-[13px] text-cyan-300 mb-0.5">Call Us</p>
                    <p className="text-xl font-sans font-bold text-white group-hover:text-cyan-100 transition-colors">
                      (310) 642-5999
                    </p>
                  </div>
                </a>

                <div className="flex items-start gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-cyan-600 flex items-center justify-center shrink-0">
                    <svg
                      className="h-6 w-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-[13px] text-cyan-300 mb-0.5">Visit Us</p>
                    <p className="text-[16px] text-white leading-[1.6]">
                      5859 Uplander Way
                      <br />
                      Culver City, CA 90230
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-cyan-600 flex items-center justify-center shrink-0">
                    <svg
                      className="h-6 w-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-[13px] text-cyan-300 mb-0.5">
                      Receiving Hours
                    </p>
                    <div className="text-[16px] text-white space-y-1">
                      <p>Mon – Fri: 8:00 AM – 5:00 PM</p>
                      <p>Saturday: By Appointment</p>
                      <p>Sunday: Closed</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal className="scroll-reveal-right" delay={200}>
            <div className="relative">
              <div className="bg-cyan-600 rounded-[2rem] overflow-hidden h-[500px] flex items-center justify-center border border-cyan-500 relative">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3310.1234567890123!2d-118.3986!3d34.0224!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x80c2b9c5e1b0b0b0%3A0x0!2zNTg1NSBVcGxhbmRlciBXYXksIEN1bHZlciBDaXR5LCBDQSA5MDIzMA!5e0!3m2!1sen!2sus!4v1234567890"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Culver City Family Dental Center Location"
                  className="absolute inset-0"
                />
              </div>

              <div className="absolute -bottom-6 -left-6 w-32 h-32 bg-cyan-500 rounded-2xl -z-10" />
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
