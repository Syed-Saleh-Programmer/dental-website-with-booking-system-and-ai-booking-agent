import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import ContactForm from "@/components/ui/ContactForm";
import {
  ParallaxSection,
  ParallaxWatermark,
  RevealUp,
} from "@/components/motion/MotionParallax";
import { getPublishedClinicContent } from "@/lib/server/content/clinic-content";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Schedule your appointment at Culver City Family Dental Center. Call (310) 642-5999 or fill out our contact form.",
};

export default async function ContactPage() {
  const clinic = await getPublishedClinicContent();
  const telHref = `tel:${clinic.phone.replace(/[^+\d]/g, "")}`;
  const addressLines = clinic.address.split(/,\s*(?=Culver City)/);
  return (
    <>
      {/* Header Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#051A44] via-[#092968] to-[#051A44] py-14 lg:py-20 border-b border-white/15">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealUp className="max-w-2xl relative z-10 text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#38BDF8] mb-2">
              Culver City, CA
            </p>
            <h1 className="font-display font-extrabold uppercase text-5xl sm:text-6xl leading-[0.94] mb-4">
              Contact Our Office
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-lg">
              Reach out for routine exams, cosmetic consultations, or urgent dental care.
            </p>
          </RevealUp>
        </div>
      </section>

      {/* Main Content Section */}
      <ParallaxSection zIndex={20} className="py-14 lg:py-20 bg-[#F4F7FB] relative overflow-hidden">
        <ParallaxWatermark
          text="CULVER CITY · CONTACT"
          className="text-[#041434]/[0.03]"
          direction="left"
        />
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">
            {/* Form Column */}
            <div className="bg-white p-8 sm:p-10 rounded-2xl border border-slate-200">
              <h2 className="font-display font-bold uppercase text-3xl text-[#041434] mb-6">
                Request a Callback
              </h2>
              <ContactForm />
            </div>

            {/* Info Column */}
            <div className="space-y-8 pt-2">
              <div>
                <h2 className="font-display font-bold uppercase text-3xl text-[#041434] mb-3">
                  Clinic Information
                </h2>
                <p className="text-[#334155] text-base sm:text-lg leading-relaxed">
                  Prefer to call? Our front desk can answer questions or schedule your visit directly.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-xl bg-white border border-slate-200 p-5 flex items-start gap-3">
                  <Phone className="h-4 w-4 text-[#0055D4] shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-[#041434] text-sm mb-0.5">Phone</h4>
                    <a href={telHref} className="text-[#334155] text-sm hover:text-[#0055D4] transition-colors">
                      {clinic.phone}
                    </a>
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-5 flex items-start gap-3">
                  <Mail className="h-4 w-4 text-[#0055D4] shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-[#041434] text-sm mb-0.5">Email</h4>
                    <a href={`mailto:${clinic.email}`} className="text-[#334155] text-sm hover:text-[#0055D4] transition-colors">
                      {clinic.email}
                    </a>
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-5 flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-[#0055D4] shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-[#041434] text-sm mb-0.5">Address</h4>
                    <p className="text-[#334155] text-sm">
                      {addressLines.map((line, i) => (
                        <span key={line}>
                          {line}
                          {i < addressLines.length - 1 && <br />}
                        </span>
                      ))}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-5 flex items-start gap-3">
                  <Clock className="h-4 w-4 text-[#0055D4] shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-[#041434] text-sm mb-0.5">Office Hours</h4>
                    <div className="text-[#334155] space-y-0.5 text-xs">
                      {clinic.publicHours.map((item) => (
                        <p key={item._key ?? item.label}>
                          {item.label}: {item.hours}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#051A44] rounded-2xl p-8 text-white">
                <h4 className="font-display font-bold uppercase text-2xl mb-2">Dental Emergency?</h4>
                <p className="text-blue-100 text-sm mb-6 leading-relaxed">
                  Call our office right away for same-day urgent care evaluation.
                </p>
                <a href={telHref} className="inline-flex h-11 items-center gap-2 bg-[#38BDF8] text-[#041434] font-extrabold px-6 rounded-full text-sm hover:bg-[#7DD3FC] transition-colors">
                  <Phone className="w-4 h-4" />
                  <span>Call {clinic.phone}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </ParallaxSection>

      {/* Map Section */}
      <section className="py-16 lg:py-20 bg-white border-t border-slate-200">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-display font-extrabold uppercase text-3xl sm:text-4xl text-[#041434]">Directions &amp; Map</h2>
          </div>
          <div className="bg-white rounded-2xl overflow-hidden border border-slate-200">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3310.1234567890123!2d-118.3986!3d34.0224!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x80c2b9c5e1b0b0b0%3A0x0!2zNTg1NSBVcGxhbmRlciBXYXksIEN1bHZlciBDaXR5LCBDQSA5MDIzMA!5e0!3m2!1sen!2sus!4v1234567890"
              width="100%"
              height="500"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Culver City Family Dental Center Location"
            />
          </div>
        </div>
      </section>
    </>
  );
}
