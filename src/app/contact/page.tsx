import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import ContactForm from "@/components/ui/ContactForm";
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
      <section className="relative overflow-hidden bg-blue-900 py-12 lg:py-16 border-b border-blue-800/60">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl relative z-10 text-white">
            <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl leading-tight mb-4">
              Contact Our Culver City Office
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-lg font-light">
              Reach out for routine exams, cosmetic consultations, or urgent dental care.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Section */}
      <section className="py-14 lg:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">
            {/* Form Column */}
            <div className="bg-slate-50 p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-2xs">
              <h2 className="font-sans font-bold text-2xl sm:text-3xl text-blue-950 mb-6">
                Request a Callback
              </h2>
              <ContactForm />
            </div>

            {/* Info Column */}
            <div className="space-y-10 pt-2">
              <div>
                <h2 className="font-sans font-bold text-2xl sm:text-3xl text-blue-950 mb-3">
                  Clinic Information
                </h2>
                <p className="text-slate-600 text-base sm:text-lg leading-relaxed font-light">
                  Prefer to call? Our front desk can answer questions or schedule your visit directly.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-8">
                <div className="flex flex-col gap-3">
                  <div className="w-11 h-11 rounded-xl bg-cyan-50 flex items-center justify-center border border-cyan-100 text-cyan-600">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-blue-950 mb-1">Phone</h4>
                    <a href={telHref} className="text-slate-600 hover:text-cyan-600 transition-colors">
                      {clinic.phone}
                    </a>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="w-11 h-11 rounded-xl bg-cyan-50 flex items-center justify-center border border-cyan-100 text-cyan-600">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-blue-950 mb-1">Email</h4>
                    <a href={`mailto:${clinic.email}`} className="text-slate-600 hover:text-cyan-600 transition-colors">
                      {clinic.email}
                    </a>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="w-11 h-11 rounded-xl bg-cyan-50 flex items-center justify-center border border-cyan-100 text-cyan-600">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-blue-950 mb-1">Address</h4>
                    <p className="text-slate-600">
                      {addressLines.map((line, i) => (
                        <span key={line}>
                          {line}
                          {i < addressLines.length - 1 && <br />}
                        </span>
                      ))}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="w-11 h-11 rounded-xl bg-cyan-50 flex items-center justify-center border border-cyan-100 text-cyan-600">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-blue-950 mb-1">Office Hours</h4>
                    <div className="text-slate-600 space-y-1 text-sm">
                      {clinic.publicHours.map((item) => (
                        <p key={item._key ?? item.label}>
                          {item.label}: {item.hours}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-blue-950 rounded-2xl p-8 text-white relative overflow-hidden">
                <h4 className="font-bold text-xl mb-2 relative z-10">Dental Emergency?</h4>
                <p className="text-blue-100 text-sm mb-6 relative z-10 leading-relaxed">
                  Call our office right away for same-day urgent care evaluation.
                </p>
                <a href={telHref} className="inline-flex items-center gap-2 bg-cyan-500 text-white font-bold py-3 px-6 rounded-full text-sm hover:bg-cyan-600 transition-colors relative z-10">
                  <Phone className="w-4 h-4" />
                  <span>Call {clinic.phone}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section className="py-20 bg-slate-50 border-t border-slate-200">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-sans font-bold text-3xl sm:text-4xl text-blue-950">Directions &amp; Map</h2>
          </div>
          <div className="bg-white rounded-[2rem] overflow-hidden border-8 border-white ">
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
