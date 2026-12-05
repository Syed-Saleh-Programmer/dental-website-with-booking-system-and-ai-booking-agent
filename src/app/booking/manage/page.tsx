import type { Metadata } from "next";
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
      <section className="relative overflow-hidden bg-blue-950 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl text-white">
            <p className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-3">
              Patient Scheduling
            </p>
            <h1 className="font-sans font-bold text-4xl sm:text-5xl lg:text-6xl leading-tight mb-5">
              Manage your visit.
            </h1>
            <p className="text-lg text-blue-100 font-light leading-relaxed">
              Check your appointment status, reschedule to a new opening, or
              cancel with instant calendar updates.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-slate-50">
        <div className="mx-auto max-w-3xl px-5 sm:px-8 lg:px-12">
          <ManageBookingClient />
        </div>
      </section>
    </>
  );
}
