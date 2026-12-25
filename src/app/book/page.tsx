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
      <section className="relative overflow-hidden bg-gradient-to-r from-[#051A44] via-[#092968] to-[#051A44] py-6 sm:py-7 border-b border-white/15">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-white">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#38BDF8] mb-1">
                Online Scheduling · Pacific Time
              </p>
              <h1 className="font-display font-extrabold uppercase text-3xl sm:text-4xl tracking-tight leading-none">
                Book your appointment
              </h1>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/booking/manage"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#38BDF8] px-5 text-xs sm:text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
              >
                <span>Manage Existing Visit</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-6 lg:py-8 bg-[#F4F7FB] min-h-[calc(100vh-180px)]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <BookingWizard initialServiceKey={serviceParam} />
        </div>
      </section>
    </>
  );
}
