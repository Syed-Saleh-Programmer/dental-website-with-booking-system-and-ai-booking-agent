"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronDown, Clock, MapPin, Menu, Phone, X } from "lucide-react";

const navigation = [
  { name: "Home", href: "/" },
  {
    name: "Treatments",
    href: "/services",
    children: [
      { name: "Cosmetic Dentistry", href: "/services/cosmetic" },
      { name: "General Dentistry", href: "/services/general" },
      { name: "TMJ Therapy", href: "/services/tmj" },
      { name: "Advanced Technology", href: "/services/technology" },
    ],
  },
  { name: "Our Practice", href: "/about" },
  { name: "Manage Visit", href: "/booking/manage" },
  { name: "Contact", href: "/contact" },
];

export default function Header({
  phone,
  address,
  publicHours,
}: {
  phone?: string;
  address?: string;
  publicHours?: Array<{ _key?: string; label: string; hours: string }>;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [isScrollingDown, setIsScrollingDown] = useState(false);

  const displayPhone = phone || "(310) 642-5999";
  const telHref = `tel:${displayPhone.replace(/[^+\d]/g, "")}`;
  const displayAddress =
    address || "5859 Uplander Way, Culver City, CA 90230";
  const primaryHours =
    publicHours && publicHours.length > 0
      ? `${publicHours[0].label}: ${publicHours[0].hours}`
      : "Mon – Fri: 8:00 AM – 5:00 PM";

  useEffect(() => {
    let lastScrollY = window.scrollY;
    const updateScrollDirection = () => {
      const scrollY = window.scrollY;
      const direction = scrollY > lastScrollY;
      if (
        direction !== isScrollingDown &&
        (scrollY - lastScrollY > 10 || scrollY - lastScrollY < -10)
      ) {
        setIsScrollingDown(direction);
      }
      if (scrollY < 50) {
        setIsScrollingDown(false);
      }
      lastScrollY = scrollY > 0 ? scrollY : 0;
    };

    window.addEventListener("scroll", updateScrollDirection);
    return () => window.removeEventListener("scroll", updateScrollDirection);
  }, [isScrollingDown]);

  return (
    <header
      className={`sticky top-0 z-50 bg-white shadow-2xs transition-transform duration-300 ${
        isScrollingDown ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      {/* Top Info Bar */}
      <div className="bg-blue-950 text-blue-100 text-xs py-2 border-b border-blue-900">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
            <span className="truncate">{displayAddress}</span>
          </p>

          <div className="hidden sm:flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-cyan-400" />
              {primaryHours}
            </span>
            <span className="font-semibold text-cyan-300">
              Se Habla Español
            </span>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <nav className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="flex h-[74px] items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500 text-white shadow-xs transition-colors group-hover:bg-cyan-600">
              <span className="text-sm font-bold tracking-tight">CF</span>
            </div>
            <div className="hidden sm:block">
              <p className="text-[15px] font-bold text-blue-950 leading-tight tracking-tight">
                Culver City
              </p>
              <p className="text-[12px] font-semibold text-cyan-600 tracking-wide">
                Family Dental
              </p>
            </div>
          </Link>

          <div className="hidden lg:flex lg:items-center lg:gap-1">
            {navigation.map((item) => (
              <div
                key={item.name}
                className="relative"
                onMouseEnter={() =>
                  item.children && setActiveDropdown(item.name)
                }
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <Link
                  href={item.href}
                  className="flex items-center gap-1 px-3.5 py-2 text-[14px] font-semibold text-blue-950 hover:text-cyan-600 transition-colors"
                >
                  {item.name}
                  {item.children && (
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        activeDropdown === item.name ? "rotate-180" : ""
                      }`}
                    />
                  )}
                </Link>

                {item.children && activeDropdown === item.name && (
                  <div className="absolute left-0 top-full z-50 pt-2">
                    <div className="w-56 rounded-2xl bg-white p-2 shadow-lg ring-1 ring-slate-200/80">
                      {item.children.map((child) => (
                        <Link
                          key={child.name}
                          href={child.href}
                          className="block px-4 py-2.5 text-[14px] font-medium text-blue-950 hover:bg-cyan-50 hover:text-cyan-700 rounded-xl transition-colors"
                        >
                          {child.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <a
              href={telHref}
              className="hidden xl:inline-flex items-center gap-2 text-sm font-bold text-blue-950 hover:text-cyan-600 transition-colors"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cyan-50 text-cyan-600">
                <Phone className="h-4 w-4" />
              </span>
              <span>{displayPhone}</span>
            </a>

            <Link
              href="/book"
              className="hidden sm:inline-flex h-10 items-center justify-center rounded-full bg-cyan-500 px-6 text-[13px] font-bold text-white shadow-xs hover:bg-cyan-600 transition-colors"
            >
              Book Appointment
            </Link>

            <button
              type="button"
              className="lg:hidden rounded-xl p-2.5 text-blue-950 hover:bg-cyan-50 transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <span className="sr-only">Open main menu</span>
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-100">
            <div className="space-y-1 py-5">
              {navigation.map((item) => (
                <div key={item.name}>
                  <Link
                    href={item.href}
                    className="block px-4 py-2.5 text-[15px] font-semibold text-blue-950 hover:bg-cyan-50 rounded-xl transition-colors"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {item.name}
                  </Link>
                  {item.children && (
                    <div className="pl-6 py-1">
                      {item.children.map((child) => (
                        <Link
                          key={child.name}
                          href={child.href}
                          className="block px-4 py-2 text-[14px] text-cyan-700 hover:text-blue-950 transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          {child.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className="pt-4 px-4 space-y-2.5">
                <Link
                  href="/book"
                  className="block w-full text-center rounded-full bg-cyan-500 px-6 py-3 text-[15px] font-bold text-white hover:bg-cyan-600 transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Book Appointment
                </Link>
                <a
                  href={telHref}
                  className="block w-full text-center rounded-full border border-slate-200 px-6 py-2.5 text-sm font-bold text-blue-950"
                >
                  Call {displayPhone}
                </a>
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
