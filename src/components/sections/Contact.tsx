"use client";

import Link from "next/link";
import { ArrowRight, MapPin, Phone } from "lucide-react";
import {
  ParallaxSection,
  ParallaxWatermark,
  RevealUp,
} from "@/components/motion/MotionParallax";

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
    <ParallaxSection
      zIndex={60}
      recedeOnExit={false}
      className="py-20 lg:py-24 bg-[#F8FAFC] border-t border-slate-200 relative overflow-hidden"
    >
      <ParallaxWatermark
        text="CULVER CITY"
        className="text-slate-900/[0.025]"
        direction="left"
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10 space-y-20">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <RevealUp className="lg:col-span-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-700 mb-2">
                Location &amp; Hours
              </p>
              <h2 className="font-display font-extrabold uppercase text-4xl sm:text-5xl leading-[0.96] text-slate-950 mb-4">
                Visit our Culver City office
              </h2>

              <p className="text-base sm:text-lg text-slate-600 mb-8 leading-relaxed max-w-lg">
                New patients are welcome, with same-day availability for dental
                emergencies.
              </p>

              <div className="grid sm:grid-cols-2 gap-4 mb-6">
                <a
                  href={telHref}
                  className="rounded-xl bg-white border border-slate-200 p-5 hover:border-[#0055D4] transition-colors flex items-start gap-3"
                >
                  <Phone className="h-4 w-4 text-[#0055D4] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Phone
                    </p>
                    <p className="text-base font-bold text-[#041434] mt-0.5">
                      {displayPhone}
                    </p>
                  </div>
                </a>

                <div className="rounded-xl bg-white border border-slate-200 p-5 flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-[#0055D4] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Address
                    </p>
                    <p className="text-sm font-semibold text-[#041434] mt-0.5 leading-snug">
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

              <div className="rounded-xl bg-white border border-slate-200 p-5 mb-8">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Office Hours
                </p>
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm font-semibold text-slate-950">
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
                  className="inline-flex h-11 items-center justify-center rounded-full bg-[#38BDF8] px-7 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
                >
                  Book Online
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex h-11 items-center justify-center rounded-full border-2 border-[#041434] bg-white px-6 text-sm font-bold text-[#041434] hover:bg-[#041434] hover:text-white transition-colors"
                >
                  Request a Callback
                </Link>
              </div>
            </div>
          </RevealUp>

          <RevealUp className="lg:col-span-6" delay={0.1}>
            <div className="rounded-2xl overflow-hidden h-[440px] border border-slate-200 bg-white relative">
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
          </RevealUp>
        </div>

        {/* Final Architectural CTA Banner */}
        <RevealUp>
          <div className="rounded-3xl bg-gradient-to-r from-[#051A44] to-[#092968] p-8 sm:p-12 lg:p-14 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#38BDF8] mb-2">
                Ready When You Are
              </p>
              <h3 className="font-display font-extrabold uppercase text-3xl sm:text-5xl leading-[0.98]">
                Make a healthy smile part of your routine.
              </h3>
            </div>
            <div className="flex flex-wrap gap-3.5 shrink-0">
              <Link
                href="/book"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#38BDF8] px-7 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
              >
                <span>Book Appointment</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </RevealUp>
      </div>
    </ParallaxSection>
  );
}
