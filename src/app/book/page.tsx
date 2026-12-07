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
      <section className="relative overflow-hidden bg-blue-900 py-10 sm:py-12 border-b border-blue-800/60">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl text-white">
              <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-[44px] tracking-tight leading-[1.1]">
                Book your appointment
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-xl">
                Routine checkups confirm immediately. Specialized consultations
                hold your preferred opening for clinic review.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/booking/manage"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <span>Manage Existing Visit</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 lg:py-14 bg-slate-50 min-h-[60vh]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
          <BookingWizard initialServiceKey={serviceParam} />
        </div>
      </section>
    </>
  );
}
