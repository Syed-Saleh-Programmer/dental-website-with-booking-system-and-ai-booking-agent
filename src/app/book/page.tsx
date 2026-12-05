import type { Metadata } from "next";
import BookingWizard from "@/components/booking/BookingWizard";

export const metadata: Metadata = {
  title: "Book Appointment",
  description:
    "Schedule routine checkups or request specialized dental consultations at Culver City Family Dental Center.",
  robots: {
    index: true,
    follow: true,
  },
};

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const params = await searchParams;
  const serviceParam =
    typeof params.service === "string" && /^[a-z0-9-]+$/i.test(params.service)
      ? params.service
      : undefined;

  return (
    <>
      <section className="relative overflow-hidden bg-blue-950 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl text-white">
            <p className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-3">
              Online Scheduling
            </p>
            <h1 className="font-sans font-bold text-4xl sm:text-5xl lg:text-6xl leading-tight mb-5">
              Book your visit.
            </h1>
            <p className="text-lg text-blue-100 font-light leading-relaxed">
              Live clinic availability in Pacific Time. Routine visits confirm
              immediately, and specialized consultations reserve your preferred
              slot for front-desk review.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-slate-50">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12">
          <BookingWizard initialServiceKey={serviceParam} />
        </div>
      </section>
    </>
  );
}
