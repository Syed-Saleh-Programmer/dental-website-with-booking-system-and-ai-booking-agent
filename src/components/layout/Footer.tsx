import Link from "next/link";

const footerLinks = {
  services: [
    { name: "Cosmetic Dentistry", href: "/services/cosmetic" },
    { name: "General Dentistry", href: "/services/general" },
    { name: "TMJ Treatment", href: "/services/tmj" },
    { name: "Teeth Whitening", href: "/services/cosmetic#whitening" },
    { name: "Invisalign", href: "/services/cosmetic#invisalign" },
  ],
  practice: [
    { name: "About Dr. Ferrari", href: "/about" },
    { name: "Our Technology", href: "/services/technology" },
    { name: "Contact Us", href: "/contact" },
  ],
};

export default function Footer() {
  return (
    <footer className="bg-blue-950 text-white">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-8">
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-3 mb-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-600 text-white">
                <span className="text-sm font-semibold">CF</span>
              </div>
              <div>
                <p className="text-[15px] font-semibold leading-tight">
                  Culver City
                </p>
                <p className="text-[12px] text-cyan-300">Family Dental</p>
              </div>
            </Link>
            <p className="text-[14px] text-cyan-300 leading-relaxed mb-5">
              Creating beautiful smiles for over 20 years. Exceptional general
              and cosmetic dentistry in Culver City.
            </p>
            <p className="text-[13px] text-cyan-400">¡Se Habla Español!</p>
          </div>

          <div>
            <h3 className="text-[12px] font-medium uppercase tracking-[0.15em] text-cyan-400 mb-5">
              Services
            </h3>
            <ul className="space-y-3">
              {footerLinks.services.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-[14px] text-cyan-300 hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[12px] font-medium uppercase tracking-[0.15em] text-cyan-400 mb-5">
              Practice
            </h3>
            <ul className="space-y-3">
              {footerLinks.practice.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-[14px] text-cyan-300 hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[12px] font-medium uppercase tracking-[0.15em] text-cyan-400 mb-5">
              Contact
            </h3>
            <ul className="space-y-4 text-[14px]">
              <li>
                <a
                  href="tel:+13106425999"
                  className="text-cyan-300 hover:text-white transition-colors"
                >
                  (310) 642-5999
                </a>
              </li>
              <li>
                <a
                  href="mailto:info@drcrisferrari.com"
                  className="text-cyan-300 hover:text-white transition-colors"
                >
                  info@drcrisferrari.com
                </a>
              </li>
              <li className="text-cyan-300">
                5859 Uplander Way
                <br />
                Culver City, CA 90230
              </li>
            </ul>

            <div className="mt-6">
              <h4 className="text-[11px] font-medium uppercase tracking-[0.15em] text-cyan-500 mb-3">
                Hours
              </h4>
              <p className="text-[13px] text-cyan-400">Mon – Fri: 8am – 5pm</p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-cyan-800">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-[13px] text-cyan-500">
              © {new Date().getFullYear()} Culver City Family Dental Center.
            </p>
            <div className="flex items-center gap-6 text-[13px]">
              <Link
                href="/privacy"
                className="text-cyan-500 hover:text-white transition-colors"
              >
                Privacy
              </Link>
              <Link
                href="/terms"
                className="text-cyan-500 hover:text-white transition-colors"
              >
                Terms
              </Link>
              <Link
                href="/accessibility"
                className="text-cyan-500 hover:text-white transition-colors"
              >
                Accessibility
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
