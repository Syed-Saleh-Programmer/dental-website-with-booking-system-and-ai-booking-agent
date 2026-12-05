"use client";

import { useState } from "react";

export default function ContactForm() {
  const [step, setStep] = useState(1);
  const [showToast, setShowToast] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    service: "",
    message: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const nextStep = (e: React.MouseEvent) => {
    e.preventDefault();
    setStep(2);
  };

  const prevStep = (e: React.MouseEvent) => {
    e.preventDefault();
    setStep(1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate form submission
    setTimeout(() => {
      setShowToast(true);
      setStep(1);
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        service: "",
        message: "",
      });
      setTimeout(() => setShowToast(false), 5000);
    }, 500);
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6 relative min-h-[400px]">
        {/* Step 1: Service Interest */}
        <div className={`transition-all duration-500 absolute inset-0 ${step === 1 ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-10 pointer-events-none"}`}>
          <h3 className="text-xl font-bold text-blue-950 mb-6">Step 1: How can we help?</h3>
          
          <div className="mb-6">
            <label htmlFor="service" className="block text-[14px] font-bold text-blue-950 mb-2">
              Primary Service Interest
            </label>
            <select
              id="service"
              name="service"
              value={formData.service}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white font-medium"
            >
              <option value="">Select a service</option>
              <option value="cosmetic">Cosmetic Dentistry</option>
              <option value="general">General Dentistry</option>
              <option value="tmj">TMJ Treatment</option>
              <option value="whitening">Teeth Whitening</option>
              <option value="invisalign">Invisalign</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="mb-6">
            <label htmlFor="message" className="block text-[14px] font-bold text-blue-950 mb-2">
              Tell us more (Optional)
            </label>
            <textarea
              id="message"
              name="message"
              value={formData.message}
              onChange={handleChange}
              rows={4}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors resize-none bg-white font-medium"
              placeholder="Tell us about your dental needs..."
            />
          </div>

          <button
            type="button"
            onClick={nextStep}
            className="w-full rounded-full bg-cyan-500 px-6 py-4 text-[15px] font-bold text-white hover:bg-cyan-600 transition-colors "
          >
            Continue to Details
          </button>
        </div>

        {/* Step 2: Personal Details */}
        <div className={`transition-all duration-500 absolute inset-0 ${step === 2 ? "opacity-100 translate-x-0" : "opacity-0 translate-x-10 pointer-events-none"}`}>
          <div className="flex items-center gap-3 mb-6">
            <button type="button" onClick={prevStep} className="text-slate-400 hover:text-cyan-500 transition-colors" aria-label="Go back">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
            </button>
            <h3 className="text-xl font-bold text-blue-950">Step 2: Your Details</h3>
          </div>

          <div className="grid sm:grid-cols-2 gap-6 mb-6">
            <div>
              <label htmlFor="firstName" className="block text-[14px] font-bold text-blue-950 mb-2">First Name *</label>
              <input type="text" id="firstName" name="firstName" required value={formData.firstName} onChange={handleChange} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white font-medium" />
            </div>
            <div>
              <label htmlFor="lastName" className="block text-[14px] font-bold text-blue-950 mb-2">Last Name *</label>
              <input type="text" id="lastName" name="lastName" required value={formData.lastName} onChange={handleChange} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white font-medium" />
            </div>
          </div>

          <div className="mb-6">
            <label htmlFor="email" className="block text-[14px] font-bold text-blue-950 mb-2">Email Address *</label>
            <input type="email" id="email" name="email" required value={formData.email} onChange={handleChange} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white font-medium" />
          </div>

          <div className="mb-8">
            <label htmlFor="phone" className="block text-[14px] font-bold text-blue-950 mb-2">Phone Number *</label>
            <input type="tel" id="phone" name="phone" required value={formData.phone} onChange={handleChange} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white font-medium" />
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-cyan-500 px-6 py-4 text-[15px] font-bold text-white hover:bg-cyan-600 transition-colors "
          >
            Request Appointment
          </button>
        </div>
      </form>

      {/* Toast Notification */}
      <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-blue-950 px-6 py-4 rounded-full transition-all duration-500 ${showToast ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10 pointer-events-none"}`}>
        <div className="w-8 h-8 rounded-full bg-cyan-500 flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
        </div>
        <p className="text-white font-bold text-sm">Message sent! We&apos;ll be in touch soon.</p>
      </div>
    </>
  );
}
