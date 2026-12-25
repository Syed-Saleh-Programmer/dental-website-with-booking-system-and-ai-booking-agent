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
      <section className="relative overflow-hidden bg-gradient-to-br from-[#051A44] via-[#092968] to-[#051A44] py-12 sm:py-14 border-b border-white/15">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl text-white">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#38BDF8] mb-2">
                Patient Self-Service
              </p>
              <h1 className="font-display font-extrabold uppercase text-4xl sm:text-5xl tracking-tight leading-[0.96]">
                Manage your visit
              </h1>
              <p className="mt-3 text-sm sm:text-base text-blue-100 leading-relaxed max-w-xl">
                Check appointment status, move to a new opening, or cancel online.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/book"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#38BDF8] px-6 text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
              >
                <span>Book New Appointment</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 lg:py-14 bg-[#F4F7FB] min-h-[60vh]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
          <ManageBookingClient />
        </div>
      </section>
    </>
  );
}
