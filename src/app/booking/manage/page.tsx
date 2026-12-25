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
      <section className="relative overflow-hidden bg-gradient-to-r from-[#051A44] via-[#092968] to-[#051A44] py-6 sm:py-7 border-b border-white/15">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-white">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#38BDF8] mb-1">
                Patient Self-Service
              </p>
              <h1 className="font-display font-extrabold uppercase text-3xl sm:text-4xl tracking-tight leading-none">
                Manage your visit
              </h1>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/book"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#38BDF8] px-5 text-xs sm:text-sm font-extrabold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
              >
                <span>Book New Appointment</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-6 lg:py-8 bg-[#F4F7FB] min-h-[calc(100vh-180px)]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <ManageBookingClient />
        </div>
      </section>
    </>
  );
}
