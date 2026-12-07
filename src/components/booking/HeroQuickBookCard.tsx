"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

const SERVICE_OPTIONS = [
  { key: "routine-cleaning", label: "Routine Cleaning & Exam" },
  { key: "general-checkup", label: "Comprehensive Exam & X-Rays" },
  { key: "emergency-eval", label: "Same-Day Emergency" },
  { key: "invisalign-consult", label: "Invisalign Consultation" },
  { key: "veneers-consult", label: "Porcelain Veneers" },
  { key: "teeth-whitening", label: "Teeth Whitening" },
  { key: "tmj-botox-consult", label: "TMJ / BOTOX Consultation" },
];

const INPUT_CLS =
  "h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm font-medium text-blue-950 placeholder:text-slate-400 transition focus:bg-white focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/15";

const LABEL_CLS =
  "block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5";

export default function HeroQuickBookCard({
  variant: _variant,
}: {
  variant?: "desktop" | "mobile";
}) {
  void _variant;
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

  return (
    <div className="h-full bg-white rounded-2xl p-7 sm:p-8 text-blue-950 border border-slate-200/80 shadow-xl shadow-blue-950/8 flex flex-col justify-between">
      <div className="mb-5">
        <h2 className="text-2xl font-bold text-blue-950">
          Book an appointment
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Check available times in Pacific Time.
        </p>
      </div>

      <form onSubmit={handleContinue} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col">
            <label htmlFor="hero-name" className={LABEL_CLS}>
              Full Name
            </label>
            <input
              id="hero-name"
              type="text"
              placeholder="Jane Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={INPUT_CLS}
            />
          </div>

          <div className="flex flex-col">
            <label htmlFor="hero-phone" className={LABEL_CLS}>
              Phone Number
            </label>
            <input
              id="hero-phone"
              type="tel"
              placeholder="(310) 642-5999"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={INPUT_CLS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col">
            <label htmlFor="hero-date" className={LABEL_CLS}>
              Preferred Date
            </label>
            <input
              id="hero-date"
              type="date"
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className={INPUT_CLS}
            />
          </div>

          <div className="flex flex-col">
            <label htmlFor="hero-service" className={LABEL_CLS}>
              Visit Type
            </label>
            <select
              id="hero-service"
              value={serviceKey}
              onChange={(e) => setServiceKey(e.target.value)}
              className={`${INPUT_CLS} cursor-pointer`}
            >
              {SERVICE_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs font-medium text-slate-500">
            Routine visits confirm immediately
          </p>
          <button
            type="submit"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-cyan-500 px-8 text-sm font-bold text-white shadow-xs hover:bg-cyan-600 transition-colors cursor-pointer"
          >
            <span>See Available Times</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
