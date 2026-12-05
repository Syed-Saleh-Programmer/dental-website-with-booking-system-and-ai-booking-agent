"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const SERVICE_OPTIONS = [
  { key: "routine-cleaning", label: "Routine Cleaning & Exam" },
  { key: "general-checkup", label: "General Dentistry & X-Rays" },
  { key: "emergency-eval", label: "Same-Day Emergency" },
  { key: "invisalign-consult", label: "Invisalign Consultation" },
  { key: "veneers-consult", label: "Porcelain Veneers" },
  { key: "teeth-whitening", label: "Teeth Whitening" },
  { key: "tmj-botox-consult", label: "TMJ / BOTOX Consultation" },
];

export default function HeroQuickBookCard({
  variant,
}: {
  variant: "desktop" | "mobile";
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [serviceKey, setServiceKey] = useState("routine-cleaning");

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      window.sessionStorage.setItem(
        "ccfdc_booking_prefill",
        JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          preferredDate,
          serviceKey,
        })
      );
    } catch {
      // Ignore storage failures
    }
    router.push(`/book?service=${encodeURIComponent(serviceKey)}`);
  };

  if (variant === "mobile") {
    return (
      <div className="bg-white rounded-[2rem] p-8 text-blue-950 mt-12 relative z-20 lg:hidden">
        <h3 className="text-2xl font-bold mb-6">Book an appointment</h3>
        <form onSubmit={handleContinue} className="space-y-4">
          <input
            type="text"
            aria-label="Full Name"
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm"
          />
          <input
            type="tel"
            aria-label="Phone Number"
            placeholder="Phone Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm"
          />
          <input
            type="date"
            aria-label="Preferred Date"
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm text-slate-600"
          />
          <select
            aria-label="Service"
            value={serviceKey}
            onChange={(e) => setServiceKey(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm text-slate-700"
          >
            {SERVICE_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="w-full rounded-full bg-cyan-500 px-8 py-3 text-sm font-semibold text-white hover:bg-cyan-600 transition-colors mt-4"
          >
            See Available Times
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="absolute top-[80%] right-0 w-full lg:w-[120%] bg-white rounded-[2rem] p-8 text-blue-950 z-20 hidden lg:block">
      <h3 className="text-2xl font-bold mb-6">Book an appointment</h3>
      <form onSubmit={handleContinue} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="hero-name"
              className="block text-xs font-semibold text-slate-500 mb-1 ml-1 uppercase"
            >
              Name
            </label>
            <input
              id="hero-name"
              type="text"
              placeholder="Jane Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="hero-phone"
              className="block text-xs font-semibold text-slate-500 mb-1 ml-1 uppercase"
            >
              Phone
            </label>
            <input
              id="hero-phone"
              type="tel"
              placeholder="(310) 642-5999"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="hero-date"
              className="block text-xs font-semibold text-slate-500 mb-1 ml-1 uppercase"
            >
              Date
            </label>
            <input
              id="hero-date"
              type="date"
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm text-slate-600"
            />
          </div>
          <div>
            <label
              htmlFor="hero-service"
              className="block text-xs font-semibold text-slate-500 mb-1 ml-1 uppercase"
            >
              Service
            </label>
            <select
              id="hero-service"
              value={serviceKey}
              onChange={(e) => setServiceKey(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm text-slate-700"
            >
              {SERVICE_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="pt-4 flex justify-between items-center">
          <p className="text-xs text-slate-500">Live availability in Pacific Time</p>
          <button
            type="submit"
            className="rounded-full bg-cyan-500 px-10 py-3 text-sm font-semibold text-white hover:bg-cyan-600 transition-colors"
          >
            Book Now
          </button>
        </div>
      </form>
    </div>
  );
}
