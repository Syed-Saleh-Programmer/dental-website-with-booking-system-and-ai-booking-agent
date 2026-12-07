"use client";

import { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronLeft, X } from "lucide-react";

const emptySubscribe = () => () => {};

export default function SmileAssessment() {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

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

  const modalContent =
    isOpen && mounted ? (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-blue-950/80">
        <div className="absolute inset-0" onClick={toggleModal} />

        <div className="relative w-full max-w-lg bg-white rounded-3xl overflow-hidden min-h-[450px] max-h-[90vh] flex flex-col border border-slate-100">
          <button
            onClick={toggleModal}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center hover:bg-slate-200 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5 text-slate-600" />
          </button>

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
              <div
                className={`col-start-1 row-start-1 p-6 sm:p-12 flex flex-col justify-center transition-all duration-500 ${
                  step === 1 && !isSubmitted
                    ? "opacity-100 translate-x-0 z-10"
                    : "opacity-0 -translate-x-10 pointer-events-none invisible"
                }`}
              >
                <h3 className="font-sans font-bold text-[24px] sm:text-[28px] text-blue-950 mb-2 leading-tight pr-8">
                  What would you like to improve?
                </h3>
                <p className="text-slate-600 mb-6 text-[15px] font-medium">
                  Select all that apply.
                </p>

                <div className="space-y-3 mb-8">
                  {[
                    "Crooked teeth",
                    "Staining or discoloration",
                    "Chipped or worn teeth",
                    "Gaps between teeth",
                  ].map((option) => (
                    <label
                      key={option}
                      className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 bg-white cursor-pointer hover:border-cyan-500 transition-colors"
                    >
                      <input
                        type="checkbox"
                        className="w-5 h-5 text-cyan-500 rounded border-slate-300 focus:ring-cyan-500"
                      />
                      <span className="text-[14px] sm:text-[15px] font-bold text-blue-950">
                        {option}
                      </span>
                    </label>
                  ))}
                </div>
                <button
                  onClick={handleNext}
                  className="w-full py-3.5 sm:py-4 bg-cyan-500 text-white rounded-full font-bold hover:bg-cyan-600 transition-colors mt-auto cursor-pointer"
                >
                  Continue
                </button>
              </div>

              <div
                className={`col-start-1 row-start-1 p-6 sm:p-12 flex flex-col justify-center transition-all duration-500 ${
                  step === 2 && !isSubmitted
                    ? "opacity-100 translate-x-0 z-10"
                    : "opacity-0 translate-x-10 pointer-events-none invisible"
                }`}
              >
                <button
                  onClick={handlePrev}
                  className="absolute top-6 left-6 sm:top-8 sm:left-8 text-slate-500 hover:text-cyan-600 transition-colors z-20 cursor-pointer"
                  aria-label="Previous step"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <h3 className="font-sans font-bold text-[24px] sm:text-[28px] text-blue-950 mb-6 sm:mb-8 leading-tight pt-6 sm:pt-0">
                  When would you like to get started?
                </h3>

                <div className="space-y-3 mb-8">
                  {[
                    "As soon as possible",
                    "Within the next month",
                    "In 3-6 months",
                    "Just exploring options",
                  ].map((option) => (
                    <label
                      key={option}
                      className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 bg-white cursor-pointer hover:border-cyan-500 transition-colors"
                    >
                      <input
                        type="radio"
                        name="timeline"
                        className="w-5 h-5 text-cyan-500 border-slate-300 focus:ring-cyan-500"
                      />
                      <span className="text-[14px] sm:text-[15px] font-bold text-blue-950">
                        {option}
                      </span>
                    </label>
                  ))}
                </div>
                <button
                  onClick={handleNext}
                  className="w-full py-3.5 sm:py-4 bg-cyan-500 text-white rounded-full font-bold hover:bg-cyan-600 transition-colors mt-auto cursor-pointer"
                >
                  Continue
                </button>
              </div>

              <div
                className={`col-start-1 row-start-1 p-6 sm:p-12 flex flex-col justify-center transition-all duration-500 ${
                  step === 3 && !isSubmitted
                    ? "opacity-100 translate-x-0 z-10"
                    : "opacity-0 translate-x-10 pointer-events-none invisible"
                }`}
              >
                <button
                  onClick={handlePrev}
                  className="absolute top-6 left-6 sm:top-8 sm:left-8 text-slate-500 hover:text-cyan-600 transition-colors z-20 cursor-pointer"
                  aria-label="Previous step"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <h3 className="font-sans font-bold text-[24px] sm:text-[28px] text-blue-950 mb-2 leading-tight pt-6 sm:pt-0">
                  Where should we send your options?
                </h3>
                <p className="text-slate-600 mb-6 text-[15px] font-medium">
                  Enter your name and email address.
                </p>

                <form onSubmit={handleSubmit} className="space-y-4 flex flex-col flex-1">
                  <input
                    type="text"
                    placeholder="First Name"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 font-medium focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white"
                  />
                  <input
                    type="email"
                    placeholder="Email Address"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 font-medium focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-colors bg-white"
                  />
                  <div className="mt-auto pt-6">
                    <button
                      type="submit"
                      className="w-full py-3.5 sm:py-4 bg-cyan-500 text-white rounded-full font-bold hover:bg-cyan-600 transition-colors cursor-pointer"
                    >
                      Submit
                    </button>
                  </div>
                </form>
              </div>

              <div
                className={`col-start-1 row-start-1 p-6 sm:p-12 flex flex-col items-center justify-center text-center transition-all duration-500 ${
                  isSubmitted
                    ? "opacity-100 translate-y-0 z-10"
                    : "opacity-0 translate-y-10 pointer-events-none invisible"
                }`}
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-cyan-100 rounded-full flex items-center justify-center mb-6">
                  <Check className="w-8 h-8 sm:w-10 sm:h-10 text-cyan-600" />
                </div>
                <h3 className="font-sans font-bold text-[24px] sm:text-[32px] text-blue-950 mb-4 leading-tight">
                  Thank you
                </h3>
                <p className="text-slate-600 text-[15px] sm:text-[16px] font-medium mb-8 max-w-sm">
                  Our team received your preferences and will follow up shortly.
                </p>
                <button
                  onClick={toggleModal}
                  className="w-full py-3.5 sm:py-4 border-2 border-slate-200 text-slate-700 rounded-full font-bold hover:bg-slate-100 transition-colors mt-auto cursor-pointer"
                >
                  Close
                </button>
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
        className="px-6 py-2.5 bg-cyan-500 text-white text-[14px] font-bold rounded-full hover:bg-cyan-600 transition-all cursor-pointer"
      >
        Smile Assessment
      </button>

      {modalContent && typeof document !== "undefined"
        ? createPortal(modalContent, document.body)
        : null}
    </>
  );
}
