import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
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
      <section className="relative overflow-hidden bg-gradient-to-br from-[#051A44] via-[#092968] to-[#051A44] py-12 sm:py-14 border-b border-white/15">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl text-white">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#38BDF8] mb-2">
                Online Scheduling · Pacific Time
              </p>
              <h1 className="font-display font-extrabold uppercase text-4xl sm:text-5xl tracking-tight leading-[0.96]">
                Book your appointment
              </h1>
              <p className="mt-3 text-sm sm:text-base text-blue-100 leading-relaxed max-w-xl">
                Routine checkups confirm immediately. Specialized consultations
                hold your preferred opening for clinic review.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/booking/manage"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#38BDF8] px-6 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
              >
                <span>Manage Existing Visit</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 lg:py-14 bg-[#F4F7FB] min-h-[60vh]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
          <BookingWizard initialServiceKey={serviceParam} />
        </div>
      </section>
    </>
  );
}
