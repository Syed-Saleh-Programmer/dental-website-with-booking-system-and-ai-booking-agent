import type { Metadata } from "next";
import Link from "next/link";
import { CLINIC_CONFIG } from "@/config/clinic";

export const metadata: Metadata = {
  title: "Privacy Notice (CCPA & CMIA)",
  description:
    "California Consumer Privacy Act (CCPA) and California Confidentiality of Medical Information Act (CMIA) privacy notice for Culver City Family Dental Center.",
};

export default function PrivacyPage() {
  return (
    <section className="py-16 lg:py-24 bg-slate-50">
      <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 shadow-sm space-y-8">
          <div className="border-b border-slate-100 pb-6">
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-600 mb-2">
              California Privacy &amp; Patient Notice
            </p>
            <h1 className="font-sans font-bold text-3xl sm:text-4xl text-blue-950">
              Privacy Policy &amp; CCPA / CMIA Notice
            </h1>
            <p className="text-sm text-slate-500 mt-2">
              {CLINIC_CONFIG.name} ({CLINIC_CONFIG.doctorName}, {CLINIC_CONFIG.doctorCredentials}) &middot; {CLINIC_CONFIG.address}
            </p>
          </div>

          <div className="space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
            <h2 className="font-bold text-lg text-blue-950">
              1. Information We Collect for Appointments &amp; Inquiries
            </h2>
            <p>
              When you book an appointment, request a consultation or callback, or manage an existing visit, we collect only the minimum information required to coordinate care: your name, preferred language (English, Spanish, or Portuguese), email address and/or phone number, requested service type, and optional scheduling notes.
            </p>

            <h2 className="font-bold text-lg text-blue-950 pt-2">
              2. Email, SMS &amp; Calendar Communications
            </h2>
            <p>
              Appointment confirmations, consultation review updates, and reminder messages are sent strictly for scheduling coordination. Email tracking pixels are disabled for patient communications, and SMS notifications (when opted in) contain only clinic logistics and a secure management link—never clinical diagnoses or treatment charts.
            </p>

            <h2 className="font-bold text-lg text-blue-950 pt-2">
              3. Virtual Receptionist &amp; AI Support Boundaries
            </h2>
            <p>
              Our website assistant provides administrative clinic information and helps look up available appointment times. It does not provide medical diagnoses, prescribe treatment, or replace clinical evaluation. Urgent symptoms, billing disputes, or complex inquiries are escalated directly to our Culver City front-desk team.
            </p>

            <h2 className="font-bold text-lg text-blue-950 pt-2">
              4. California Consumer Privacy Act (CCPA) &amp; CMIA Rights
            </h2>
            <p>
              California residents have the right to know what personal information we collect, request correction or deletion of non-clinical inquiry records where permitted by law, and opt out of automated email or SMS reminders at any time. We do not sell or share personal information for cross-context behavioral advertising.
            </p>

            <h2 className="font-bold text-lg text-blue-950 pt-2">
              5. Contact Us About Privacy
            </h2>
            <p>
              To exercise privacy rights or ask questions about your records, call our office at{" "}
              <a
                href={CLINIC_CONFIG.phoneHref}
                className="font-semibold text-cyan-700 hover:underline"
              >
                {CLINIC_CONFIG.phone}
              </a>{" "}
              or{" "}
              <Link href="/contact" className="font-semibold text-cyan-700 hover:underline">
                submit a callback request
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
