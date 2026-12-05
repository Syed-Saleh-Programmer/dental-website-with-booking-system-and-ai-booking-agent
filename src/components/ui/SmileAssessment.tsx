"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";

export default function SmileAssessment() {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleModal = () => {
    setIsOpen(!isOpen);
    if (isOpen) {
      setTimeout(() => {
        setStep(1);
        setIsSubmitted(false);
      }, 300);
    }
  };

  const handleNext = () => setStep(step + 1);
  const handlePrev = () => setStep(step - 1);
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  const modalContent = isOpen && mounted ? (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-blue-950/80">
      <div 
        className="absolute inset-0" 
        onClick={toggleModal}
      />
      
      <div className="relative w-full max-w-lg bg-white rounded-3xl overflow-hidden min-h-[450px] max-h-[90vh] flex flex-col border border-slate-100">
        {/* Close Button */}
        <button 
          onClick={toggleModal}
          className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center hover:bg-slate-200 transition-colors"
        >
          <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Progress Bar */}
        {!isSubmitted && (
          <div className="h-1.5 w-full bg-slate-100 shrink-0">
            <div 
              className="h-full bg-cyan-500 transition-all duration-500"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        )}

        <div className="flex-1 overflow-y-auto relative bg-slate-50">
          <div className="grid">
            {/* Step 1 */}
            <div className={`col-start-1 row-start-1 p-6 sm:p-12 flex flex-col justify-center transition-all duration-500 ${step === 1 && !isSubmitted ? "opacity-100 translate-x-0 z-10" : "opacity-0 -translate-x-10 pointer-events-none invisible"}`}>
              <h3 className="font-sans font-bold text-[24px] sm:text-[28px] text-blue-950 mb-2 leading-tight pr-8">What bothers you most about your smile?</h3>
              <p className="text-slate-500 mb-6 text-[15px] font-medium">Select all that apply.</p>
              
              <div className="space-y-3 mb-8">
                {["Crooked teeth", "Staining or discoloration", "Chipped or worn teeth", "Gaps between teeth"].map(option => (
                  <label key={option} className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 bg-white cursor-pointer hover:border-cyan-500 transition-colors">
                    <input type="checkbox" className="w-5 h-5 text-cyan-500 rounded border-slate-300 focus:ring-cyan-500" />
                    <span className="text-[14px] sm:text-[15px] font-bold text-blue-950">{option}</span>
                  </label>
                ))}
              </div>
              <button onClick={handleNext} className="w-full py-3.5 sm:py-4 bg-cyan-500 text-white rounded-full font-bold hover:bg-cyan-600 transition-colors mt-auto ">Continue</button>
            </div>

            {/* Step 2 */}
            <div className={`col-start-1 row-start-1 p-6 sm:p-12 flex flex-col justify-center transition-all duration-500 ${step === 2 && !isSubmitted ? "opacity-100 translate-x-0 z-10" : "opacity-0 translate-x-10 pointer-events-none invisible"}`}>
              <button onClick={handlePrev} className="absolute top-6 left-6 sm:top-8 sm:left-8 text-slate-400 hover:text-cyan-500 transition-colors z-20">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>
              <h3 className="font-sans font-bold text-[24px] sm:text-[28px] text-blue-950 mb-6 sm:mb-8 leading-tight pt-6 sm:pt-0">When would you like to begin your transformation?</h3>
              
              <div className="space-y-3 mb-8">
                {["As soon as possible", "Within the next month", "In 3-6 months", "Just exploring options"].map(option => (
                  <label key={option} className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 bg-white cursor-pointer hover:border-cyan-500 transition-colors">
                    <input type="radio" name="timeline" className="w-5 h-5 text-cyan-500 border-slate-300 focus:ring-cyan-500" />
                    <span className="text-[14px] sm:text-[15px] font-bold text-blue-950">{option}</span>
                  </label>
                ))}
              </div>
              <button onClick={handleNext} className="w-full py-3.5 sm:py-4 bg-cyan-500 text-white rounded-full font-bold hover:bg-cyan-600 transition-colors mt-auto ">Continue</button>
            </div>

            {/* Step 3 (Submit) */}
            <div className={`col-start-1 row-start-1 p-6 sm:p-12 flex flex-col justify-center transition-all duration-500 ${step === 3 && !isSubmitted ? "opacity-100 translate-x-0 z-10" : "opacity-0 translate-x-10 pointer-events-none invisible"}`}>
              <button onClick={handlePrev} className="absolute top-6 left-6 sm:top-8 sm:left-8 text-slate-400 hover:text-cyan-500 transition-colors z-20">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>
              <h3 className="font-sans font-bold text-[24px] sm:text-[28px] text-blue-950 mb-2 leading-tight pt-6 sm:pt-0">Let&apos;s view your results.</h3>
              <p className="text-slate-500 mb-6 text-[15px] font-medium">Where should we send your personalized smile recommendations?</p>
              
              <form onSubmit={handleSubmit} className="space-y-4 flex flex-col flex-1">
                <input type="text" placeholder="First Name" required className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 font-medium focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white" />
                <input type="email" placeholder="Email Address" required className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 font-medium focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white" />
                <div className="mt-auto pt-6">
                  <button type="submit" className="w-full py-3.5 sm:py-4 bg-cyan-500 text-white rounded-full font-bold hover:bg-cyan-600 transition-colors ">Get My Recommendations</button>
                </div>
              </form>
            </div>

            {/* Success */}
            <div className={`col-start-1 row-start-1 p-6 sm:p-12 flex flex-col items-center justify-center text-center transition-all duration-500 ${isSubmitted ? "opacity-100 translate-y-0 z-10" : "opacity-0 translate-y-10 pointer-events-none invisible"}`}>
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-cyan-100 rounded-full flex items-center justify-center mb-6">
                <svg className="w-8 h-8 sm:w-10 sm:h-10 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              </div>
              <h3 className="font-sans font-bold text-[24px] sm:text-[32px] text-blue-950 mb-4 leading-tight">Thank you!</h3>
              <p className="text-slate-500 text-[15px] sm:text-[16px] font-medium mb-8 max-w-sm">We&apos;ve received your assessment and will be in touch shortly with personalized recommendations from Dr. Ferrari.</p>
              <button onClick={toggleModal} className="w-full py-3.5 sm:py-4 border-2 border-slate-200 text-slate-600 rounded-full font-bold hover:bg-slate-100 transition-colors mt-auto">Close</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <button 
        onClick={toggleModal}
        className="px-6 py-2.5 bg-cyan-500 text-white text-[14px] font-bold rounded-full hover:bg-cyan-600 transition-all "
      >
        Take Smile Assessment
      </button>

      {modalContent && typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null}
    </>
  );
}

