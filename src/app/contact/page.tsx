import type { Metadata } from "next";
import ContactForm from "@/components/ui/ContactForm";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Schedule your appointment at Culver City Family Dental Center. Call (310) 642-5999 or fill out our contact form.",
};

export default function ContactPage() {
  return (
    <>
      {/* Header Section */}
      <section className="relative overflow-hidden bg-blue-950 py-24 lg:py-32">
        
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl relative z-10 text-white">
            <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4">
              Contact Us
            </h2>
            <h1 className="font-sans font-bold text-5xl sm:text-6xl lg:text-[72px] leading-tight mb-8">
              Schedule your appointment.
            </h1>
            <p className="text-lg text-blue-100 leading-relaxed max-w-lg font-light">
              Whether you are seeking preventive care, cosmetic treatment, or support for a dental emergency, our team is here to help you feel confident and cared for.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Section */}
      <section className="py-24 lg:py-32 bg-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid lg:grid-cols-2 gap-16 lg:gap-24">
            
            {/* Form Column */}
            <div className="bg-slate-50 p-8 sm:p-12 rounded-3xl border border-slate-100 ">
              <h2 className="text-[12px] font-bold text-cyan-500 uppercase tracking-wider mb-4">
                Booking
              </h2>
              <h3 className="font-sans font-bold text-3xl sm:text-4xl text-blue-950 mb-8">
                Request an appointment.
              </h3>
              <ContactForm />
            </div>

            {/* Info Column */}
            <div className="space-y-12">
              <div>
                <h2 className="text-[12px] font-bold text-cyan-500 uppercase tracking-wider mb-4">
                  Information
                </h2>
                <h3 className="font-sans font-bold text-3xl sm:text-4xl text-blue-950 mb-6">
                  Get in touch.
                </h3>
                <p className="text-slate-500 text-lg leading-relaxed font-light">
                  Prefer to call? We're happy to answer your questions or schedule your appointment over the phone.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-8">
                <div className="flex flex-col gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-50 flex items-center justify-center border border-cyan-100 text-cyan-500">
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-blue-950 mb-1">Phone</h4>
                    <a href="tel:+13106425999" className="text-slate-500 hover:text-cyan-500 transition-colors">
                      (310) 642-5999
                    </a>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-50 flex items-center justify-center border border-cyan-100 text-cyan-500">
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-blue-950 mb-1">Email</h4>
                    <a href="mailto:info@drcrisferrari.com" className="text-slate-500 hover:text-cyan-500 transition-colors">
                      info@drcrisferrari.com
                    </a>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-50 flex items-center justify-center border border-cyan-100 text-cyan-500">
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-blue-950 mb-1">Address</h4>
                    <p className="text-slate-500">
                      5859 Uplander Way<br />Culver City, CA 90230
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-50 flex items-center justify-center border border-cyan-100 text-cyan-500">
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-blue-950 mb-1">Office Hours</h4>
                    <div className="text-slate-500 space-y-1 text-sm">
                      <p>Mon - Fri: 8:00 AM - 5:00 PM</p>
                      <p>Sat & Sun: Closed</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-blue-950 rounded-2xl p-8 text-white relative overflow-hidden">
                <h4 className="font-bold text-xl mb-2 relative z-10">Dental Emergency?</h4>
                <p className="text-blue-100 text-sm mb-6 relative z-10 leading-relaxed">
                  If you have a dental emergency, please call us immediately. Same-day appointments are available for urgent situations.
                </p>
                <a href="tel:+13106425999" className="inline-block bg-cyan-500 text-white font-bold py-3 px-6 rounded-full text-sm hover:bg-cyan-600 transition-colors relative z-10 ">
                  Call (310) 642-5999
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section className="py-24 bg-slate-50 border-t border-slate-200">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-[12px] font-bold text-cyan-500 uppercase tracking-wider mb-4">Location</h2>
            <h3 className="font-sans font-bold text-4xl sm:text-5xl text-blue-950">Find us.</h3>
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
