import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";

export const metadata: Metadata = {
  title: "About Dr. Ferrari",
  description:
    "Learn about Dr. Cristiana Ferrari, DDS - over 20 years of experience in general and cosmetic dentistry in Culver City, CA.",
};

const values = [
  {
    title: "Compassionate Care",
    description:
      "We understand dental anxiety and provide a calm, comfortable environment for every patient. Your emotional comfort is just as important as your physical health.",
    icon: (
      <svg className="h-8 w-8 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
      </svg>
    ),
  },
  {
    title: "Advanced Technology",
    description:
      "We invest in the latest dental technology, including low-radiation digital radiography and VELscope oral cancer screening, for highly accurate diagnoses.",
    icon: (
      <svg className="h-8 w-8 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09l2.846.813-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
      </svg>
    ),
  },
  {
    title: "Multilingual Service",
    description:
      "We proudly serve our diverse Culver City community with fluent communication in English, Spanish, and Portuguese to ensure you always understand your care.",
    icon: (
      <svg className="h-8 w-8 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
      </svg>
    ),
  },
  {
    title: "Patient-Centered",
    description:
      "Your satisfaction is our priority. We take the time to listen to your concerns, explain all treatment options, and tailor care specifically to your goals.",
    icon: (
      <svg className="h-8 w-8 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
      </svg>
    ),
  },
];

export default function AboutPage() {
  return (
    <>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-blue-950 py-24 lg:py-32">
        
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="max-w-3xl relative z-10 text-white">
            <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4">
              About Dr. Ferrari
            </h2>
            <h1 className="font-sans font-bold text-5xl sm:text-6xl lg:text-[72px] leading-tight mb-8">
              A legacy of dental excellence.
            </h1>
            <p className="text-lg text-blue-100 leading-relaxed max-w-2xl font-light">
              With over 20 years of experience, Dr. Cristiana Ferrari combines artistry with advanced technology to create beautiful, healthy smiles.
            </p>
          </div>
        </div>
      </section>

      {/* Portrait & Bio Section */}
      <section className="py-24 lg:py-32 bg-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">
            
            <div className="relative mx-auto lg:mx-0 w-full max-w-lg mb-12 lg:mb-0">
              <div className="relative w-full aspect-[4/5] rounded-3xl overflow-hidden z-10 border-8 border-white">
                <Image 
                  src="/images/dr-ferrari-portrait.jpg" 
                  alt="Dr. Cristiana Ferrari" 
                  fill 
                  className="object-cover" 
                  priority
                />
              </div>
              <div className="absolute -bottom-8 -left-8 bg-blue-950 p-6 rounded-3xl z-20 text-white max-w-[200px] border-4 border-white">
                <h4 className="text-3xl font-bold text-cyan-400 mb-1">DDS</h4>
                <p className="text-xs text-blue-200">Doctor of Dental Surgery</p>
              </div>
            </div>

            <div className="flex flex-col">
              <h2 className="text-[12px] font-bold text-cyan-500 uppercase tracking-wider mb-4">
                Meet the Doctor
              </h2>
              <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] text-blue-950 mb-8">
                Dr. Cristiana Ferrari
              </h3>
              
              <div className="space-y-6 text-lg text-slate-500 font-light leading-relaxed mb-12">
                <p>
                  Born in Brazil and coming from a family of dental professionals, Dr. Cristiana Ferrari brings a unique blend of international perspective and American dental excellence to her practice.
                </p>
                <p>
                  With over 20 years of clinical experience, she has established herself as a trusted name in cosmetic and general dentistry in the Culver City community. Her passion for creating beautiful smiles is matched only by her commitment to patient comfort and safety.
                </p>
              </div>

              {/* Languages Inline Block */}
              <div className="pt-8 border-t border-slate-100">
                 <h4 className="text-[12px] font-bold text-blue-950 uppercase tracking-wider mb-5">
                    Languages Spoken
                 </h4>
                 <div className="flex flex-wrap items-center gap-6 lg:gap-10">
                    {["English", "Spanish", "Portuguese"].map(lang => (
                       <div key={lang} className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-lg border border-slate-100">
                          <span className="w-2 h-2 rounded-full bg-cyan-500" />
                          <span className="text-[14px] text-blue-950 font-bold">
                             {lang}
                          </span>
                       </div>
                    ))}
                 </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Professional Affiliations Logo Band */}
      <section className="py-20 bg-slate-50 border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 text-center">
           <h3 className="text-[12px] font-bold text-cyan-500 uppercase tracking-wider mb-12">
              Professional Affiliations
           </h3>
           <div className="flex flex-wrap justify-center items-center gap-12 lg:gap-24 grayscale hover:grayscale-0 opacity-70 transition-all duration-500">
              <div className="relative w-32 h-16">
                <Image src="/images/ada-logo.svg" fill alt="American Dental Association" className="object-contain" />
              </div>
              <div className="relative w-32 h-16">
                <Image src="/images/CDA-logo.webp" fill alt="California Dental Association" className="object-contain" />
              </div>
              <div className="relative w-32 h-16">
                <Image src="/images/lads_logo.png" fill alt="Los Angeles Dental Society" className="object-contain" />
              </div>
           </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-24 lg:py-32 bg-blue-900 text-white relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 relative z-10">
          <div className="text-center mb-16 lg:mb-24">
            <h2 className="text-[12px] font-bold text-cyan-400 uppercase tracking-wider mb-4">
              Core Values
            </h2>
            <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1]">
              Our Philosophy
            </h3>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, index) => (
              <div key={value.title} className="bg-blue-950/50 p-8 rounded-3xl border border-blue-800 hover:border-cyan-500 transition-colors group">
                <div className="w-14 h-14 bg-blue-900 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-cyan-500 transition-colors">
                  {value.icon}
                </div>
                <h4 className="font-bold text-xl text-white mb-4">
                  {value.title}
                </h4>
                <p className="text-sm text-blue-200 font-light leading-relaxed">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 lg:py-32 bg-white relative">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 text-center bg-slate-50 p-16 rounded-[3rem] border border-slate-100 ">
          <h2 className="text-[12px] font-bold text-cyan-500 uppercase tracking-wider mb-4">
            Get Started
          </h2>
          <h3 className="font-sans font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] text-blue-950 mb-6">
            Experience the difference.
          </h3>
          <p className="text-lg text-slate-500 font-light mb-10 max-w-lg mx-auto leading-relaxed">
            Schedule a consultation with Dr. Ferrari and discover how we can help you achieve your smile goals.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-10 py-4 text-sm font-semibold text-white hover:bg-cyan-600 transition-colors "
          >
            Schedule Consultation
          </Link>
        </div>
      </section>
    </>
  );
}
