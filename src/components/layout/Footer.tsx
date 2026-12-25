import Link from "next/link";

const footerLinks = {
  services: [
    { name: "Cosmetic Dentistry", href: "/services/cosmetic" },
    { name: "General Dentistry", href: "/services/general" },
    { name: "TMJ Treatment", href: "/services/tmj" },
    { name: "Advanced Technology", href: "/services/technology" },
  ],
  practice: [
    { name: "Book Appointment", href: "/book" },
    { name: "Manage Appointment", href: "/booking/manage" },
    { name: "About Dr. Ferrari", href: "/about" },
    { name: "Contact Us", href: "/contact" },
  ],
};

interface FooterProps {
  phone?: string;
  email?: string;
  address?: string;
  publicHours?: Array<{ _key?: string; label: string; hours: string }>;
}

export default function Footer({
  phone,
  email,
  address,
  publicHours,
}: FooterProps) {
  const displayPhone = phone || "(310) 642-5999";
  const telHref = `tel:${displayPhone.replace(/[^+\d]/g, "")}`;
  const displayEmail = email || "info@drcrisferrari.com";
  const addressLines = (
    address || "5859 Uplander Way, Culver City, CA 90230"
  ).split(/,\s*(?=Culver City)/);
  const hoursList =
    publicHours && publicHours.length > 0
      ? publicHours
      : [
          { label: "Monday", hours: "9:00 AM – 6:00 PM" },
          { label: "Tue – Thu", hours: "8:00 AM – 5:00 PM" },
          { label: "Friday", hours: "8:00 AM – 1:00 PM" },
        ];

  return (
    <footer className="bg-blue-950 text-white">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          <div className="lg:col-span-4">
            <Link href="/" className="flex items-center gap-3 mb-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500 text-white">
                <span className="text-sm font-bold">CF</span>
              </div>
              <div>
                <p className="text-[15px] font-bold leading-tight">
                  Culver City Family Dental
                </p>
                <p className="text-[12px] text-cyan-300">
                  Dr. Cristiana Ferrari, DDS
                </p>
              </div>
            </Link>
            <p className="text-sm text-blue-100/90 leading-relaxed max-w-sm mb-4">
              Over 20 years of family, preventive, and cosmetic dentistry in
              Culver City.
            </p>
            <p className="text-xs font-semibold text-cyan-300">
              English / Español / Português
            </p>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-5">
              Treatments
            </h3>
            <ul className="space-y-3">
              {footerLinks.services.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-sm text-blue-100/90 hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-5">
              Clinic
            </h3>
            <ul className="space-y-3">
              {footerLinks.practice.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-sm text-blue-100/90 hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-5">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-4">
                Contact
              </h3>
              <div className="space-y-2 text-sm text-blue-100/90">
                <p>
                  <a href={telHref} className="font-semibold hover:text-white">
                    {displayPhone}
                  </a>
                </p>
                <p>
                  <a href={`mailto:${displayEmail}`} className="hover:text-white">
                    {displayEmail}
                  </a>
                </p>
                <p>
                  {addressLines.map((line, i) => (
                    <span key={line}>
                      {line}
                      {i < addressLines.length - 1 && <br />}
                    </span>
                  ))}
                </p>
                {hoursList.slice(0, 2).map((item) => (
                  <p
                    key={item._key ?? item.label}
                    className="text-xs text-blue-200/85 pt-1"
                  >
                    {item.label}: {item.hours}
                  </p>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <Link
                href="/contact"
                className="inline-flex h-10 items-center justify-center rounded-full border border-white/25 px-5 text-xs font-bold text-white hover:bg-white/10 transition-colors"
              >
                Contact Us
              </Link>
              <Link
                href="/book"
                className="inline-flex h-10 items-center justify-center rounded-full bg-cyan-500 px-5 text-xs font-bold text-white hover:bg-cyan-600 transition-colors"
              >
                Book Appointment
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-blue-900">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 py-5">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-blue-200/80">
            <p>
              Culver City Family Dental Center &middot; {new Date().getFullYear()}
            </p>
            <div className="flex items-center gap-6">
              <Link href="/book" className="hover:text-white transition-colors">
                Book Online
              </Link>
              <Link
                href="/booking/manage"
                className="hover:text-white transition-colors"
              >
                Manage Visit
              </Link>
              <Link href="/privacy" className="hover:text-white transition-colors">
                Privacy (CCPA/CMIA)
              </Link>
              <Link href="/staff" className="hover:text-white transition-colors">
                Staff Portal
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
