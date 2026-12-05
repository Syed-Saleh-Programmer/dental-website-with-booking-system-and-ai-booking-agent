import Link from "next/link";
import Image from "next/image";

export default function Hero() {
  return (
    <section className="relative bg-blue-900 pt-16 pb-48 lg:pb-64 overflow-visible">
      {/* Decorative semi-circle */}

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          
          {/* Left Column - Image */}
          <div className="relative mx-auto lg:mx-0 w-full max-w-md lg:max-w-none flex justify-center lg:justify-start">
            <div className="relative w-full max-w-[450px] aspect-[4/5]">
              <Image
                src="/images/dr-ferrari-portrait.jpg"
                alt="Dr. Cristiana Ferrari"
                fill
                className="object-cover object-top rounded-3xl"
                priority
              />
              
              {/* Floating badge */}
              <div className="absolute bottom-10 -left-6 bg-cyan-500 text-white py-3 px-6 rounded-xl flex items-center gap-3 ">
                <div className="w-8 h-8 bg-white text-cyan-500 rounded-full flex items-center justify-center font-bold text-lg">
                  +
                </div>
                <div>
                  <p className="font-semibold text-sm">Same-day emergency</p>
                  <p className="text-xs opacity-90">Appointments available</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Text & Form Container */}
          <div className="flex flex-col text-white relative">
            <div className="inline-flex items-center gap-2 mb-4">
              <span className="text-[12px] font-bold text-cyan-400 uppercase tracking-widest">
                New Patients Welcome
              </span>
            </div>
            
            <h1 className="font-sans font-bold text-5xl sm:text-6xl lg:text-[64px] leading-[1.05] mb-6">
              Beautiful smiles for every stage of life.
            </h1>
            
            <p className="text-lg text-blue-100 mb-8 max-w-md leading-relaxed font-light">
              Gentle family and cosmetic dentistry in Culver City, with same-day emergency visits, flexible financing, and bilingual care for your peace of mind.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-12">
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-8 py-4 text-sm font-semibold text-white hover:bg-cyan-600 transition-colors "
              >
                Learn More
              </Link>
            </div>
            
            {/* Quick Contact Form Overlay Card - Positioned to break out of the section */}
            <div className="absolute top-[80%] right-0 w-full lg:w-[120%] bg-white rounded-[2rem] p-8 text-blue-950 z-20 hidden lg:block">
              <h3 className="text-2xl font-bold mb-6">Book an appointment</h3>
              <form className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1 ml-1 uppercase">Name</label>
                    <input type="text" placeholder="John Doe" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1 ml-1 uppercase">Phone</label>
                    <input type="tel" placeholder="+1 (310) 642-5999" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1 ml-1 uppercase">Date</label>
                    <input type="date" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm text-slate-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1 ml-1 uppercase">Service</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm text-slate-500">
                      <option>General Dentistry</option>
                      <option>Cosmetic Dentistry</option>
                    </select>
                  </div>
                </div>
                <div className="pt-4 flex justify-between items-center">
                  <p className="text-xs text-slate-500">Fast and easy booking</p>
                  <button type="button" className="rounded-full bg-cyan-500 px-10 py-3 text-sm font-semibold text-white hover:bg-cyan-600 transition-colors ">
                    Book Now
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Mobile Form (visible only on small screens) */}
        <div className="bg-white rounded-[2rem] p-8 text-blue-950 mt-12 relative z-20 lg:hidden">
          <h3 className="text-2xl font-bold mb-6">Book an appointment</h3>
          <form className="space-y-4">
            <input type="text" placeholder="Full Name" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm" />
            <input type="tel" placeholder="Phone Number" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm" />
            <input type="date" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm text-slate-500" />
            <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-500 bg-transparent text-sm text-slate-500">
              <option>General Dentistry</option>
              <option>Cosmetic Dentistry</option>
            </select>
            <button type="button" className="w-full rounded-full bg-cyan-500 px-8 py-3 text-sm font-semibold text-white hover:bg-cyan-600 transition-colors mt-4">
              Book Now
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
