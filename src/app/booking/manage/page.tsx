import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ManageBookingClient from "@/components/booking/ManageBookingClient";

export const metadata: Metadata = {
  title: "Manage Appointment",
  description:
    "View, reschedule, or cancel your dental appointment at Culver City Family Dental Center.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ManageBookingPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-blue-900 py-10 sm:py-12 border-b border-blue-800/60">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl text-white">
              <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-[44px] tracking-tight leading-[1.1]">
                Manage your visit
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-xl">
                Check appointment status, move to a new opening, or cancel online.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/book"
                className="inline-flex items-center gap-2 rounded-full bg-cyan-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-cyan-600 transition-colors"
              >
                <span>Book New Appointment</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 lg:py-14 bg-slate-50 min-h-[60vh]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
          <ManageBookingClient />
        </div>
      </section>
    </>
  );
}
