"use client";

import { useState } from "react";
import Link from "next/link";

export default function ContactForm() {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    service: "",
    message: "",
  });

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const nextStep = (e: React.MouseEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStep(2);
  };

  const prevStep = (e: React.MouseEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStep(1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await fetch("/api/booking/callback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          serviceInterest: formData.service,
          message: formData.message,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.message || "Unable to send your callback request.");
      }

      setSuccessMessage(
        json.message ||
          "Callback request received. Our front desk will follow up during office hours."
      );
      setStep(1);
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        service: "",
        message: "",
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to send your callback request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-cyan-50 border border-cyan-100 p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm font-medium text-blue-950">
          Ready to pick a specific date and time?
        </p>
        <Link
          href={
            formData.service
              ? `/book?service=${encodeURIComponent(formData.service)}`
              : "/book"
          }
          className="rounded-full bg-blue-950 px-5 py-2 text-xs font-bold text-white hover:bg-blue-900 transition-colors"
        >
          Book Live Slot
        </Link>
      </div>

      {successMessage && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900"
        >
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {step === 1 ? (
          <div>
            <h3 className="text-xl font-bold text-blue-950 mb-6">
              Step 1: How can we help?
            </h3>

            <div className="mb-6">
              <label
                htmlFor="service"
                className="block text-[14px] font-bold text-blue-950 mb-2"
              >
                Primary Service Interest
              </label>
              <select
                id="service"
                name="service"
                value={formData.service}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white font-medium"
              >
                <option value="">General question / callback</option>
                <option value="routine-cleaning">Routine Cleaning & Exam</option>
                <option value="general-checkup">General Dentistry</option>
                <option value="invisalign-consult">Invisalign</option>
                <option value="veneers-consult">Porcelain Veneers</option>
                <option value="teeth-whitening">Teeth Whitening</option>
                <option value="tmj-botox-consult">TMJ Treatment</option>
              </select>
            </div>

            <div className="mb-6">
              <label
                htmlFor="message"
                className="block text-[14px] font-bold text-blue-950 mb-2"
              >
                Tell us more (Optional)
              </label>
              <textarea
                id="message"
                name="message"
                value={formData.message}
                onChange={handleChange}
                rows={4}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors resize-none bg-white font-medium"
                placeholder="Tell us about your scheduling question..."
              />
            </div>

            <button
              type="button"
              onClick={nextStep}
              className="w-full rounded-full bg-cyan-500 px-6 py-4 text-[15px] font-bold text-white hover:bg-cyan-600 transition-colors"
            >
              Continue to Details
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3 mb-6">
              <button
                type="button"
                onClick={prevStep}
                className="text-slate-400 hover:text-cyan-500 transition-colors"
                aria-label="Go back"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>
              <h3 className="text-xl font-bold text-blue-950">
                Step 2: Your Details
              </h3>
            </div>

            <div className="grid sm:grid-cols-2 gap-6 mb-6">
              <div>
                <label
                  htmlFor="firstName"
                  className="block text-[14px] font-bold text-blue-950 mb-2"
                >
                  First Name *
                </label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  required
                  value={formData.firstName}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white font-medium"
                />
              </div>
              <div>
                <label
                  htmlFor="lastName"
                  className="block text-[14px] font-bold text-blue-950 mb-2"
                >
                  Last Name *
                </label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  required
                  value={formData.lastName}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white font-medium"
                />
              </div>
            </div>

            <div className="mb-6">
              <label
                htmlFor="email"
                className="block text-[14px] font-bold text-blue-950 mb-2"
              >
                Email Address *
              </label>
              <input
                type="email"
                id="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white font-medium"
              />
            </div>

            <div className="mb-8">
              <label
                htmlFor="phone"
                className="block text-[14px] font-bold text-blue-950 mb-2"
              >
                Phone Number *
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                required
                value={formData.phone}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-cyan-500 px-6 py-4 text-[15px] font-bold text-white hover:bg-cyan-600 transition-colors disabled:opacity-60"
            >
              {submitting ? "Sending Request..." : "Request Callback"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
