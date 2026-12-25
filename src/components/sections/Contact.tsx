"use client";

import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import ScrollReveal from "@/components/ui/ScrollReveal";

interface ContactProps {
  phone?: string;
  address?: string;
  publicHours?: Array<{ _key?: string; label: string; hours: string }>;
}

export default function Contact({ phone, address, publicHours }: ContactProps) {
  const displayPhone = phone || "(310) 642-5999";
  const telHref = `tel:${displayPhone.replace(/[^+\d]/g, "")}`;
  const addressLines = (
    address || "5859 Uplander Way, Culver City, CA 90230"
  ).split(/,\s*(?=Culver City)/);
  const hoursList =
    publicHours && publicHours.length > 0
      ? publicHours
      : [
          { label: "Monday", hours: "9:00 AM – 6:00 PM" },
          { label: "Tue – Thu", hours: "8:00 AM – 5:00 PM" },
          { label: "Friday", hours: "8:00 AM – 1:00 PM" },
          { label: "Sat – Sun", hours: "Closed" },
        ];

  return (
    <section className="py-20 lg:py-24 bg-slate-50 border-t border-slate-200/80 relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <ScrollReveal className="scroll-reveal-left lg:col-span-6">
            <div>
              <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-[44px] leading-[1.12] text-blue-950 mb-4">
                Visit our Culver City office
              </h2>

              <p className="text-base sm:text-lg text-slate-600 mb-8 leading-relaxed max-w-lg font-light">
                New patients are welcome, with same-day availability for dental
                emergencies.
              </p>

              <div className="grid sm:grid-cols-2 gap-4 mb-6">
                <a
                  href={telHref}
                  className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs hover:border-cyan-400 transition-colors flex items-start gap-3.5"
                >
                  <span className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
                    <Phone className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Phone
                    </p>
                    <p className="text-base font-bold text-blue-950 mt-0.5">
                      {displayPhone}
                    </p>
                  </div>
                </a>

                <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Address
                    </p>
                    <p className="text-sm font-semibold text-blue-950 mt-0.5 leading-snug">
                      {addressLines.map((line, i) => (
                        <span key={line}>
                          {line}
                          {i < addressLines.length - 1 && <br />}
                        </span>
                      ))}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs mb-8">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Office Hours
                </p>
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm font-semibold text-blue-950">
                  {hoursList.map((item) => (
                    <span key={item._key ?? item.label}>
                      {item.label}:{" "}
                      <span className="text-slate-600 font-normal">
                        {item.hours}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3.5">
                <Link
                  href="/book"
                  className="inline-flex h-11 items-center justify-center rounded-full bg-cyan-500 px-7 text-sm font-bold text-white shadow-xs hover:bg-cyan-600 transition-colors"
                >
                  Book Online
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex h-11 items-center justify-center rounded-full border border-slate-300 bg-white px-6 text-sm font-bold text-blue-950 hover:border-cyan-500 hover:text-cyan-600 transition-colors"
                >
                  Request a Callback
                </Link>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal className="scroll-reveal-right lg:col-span-6" delay={150}>
            <div className="rounded-3xl overflow-hidden h-[440px] border border-slate-200/80 shadow-lg bg-white relative">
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
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
