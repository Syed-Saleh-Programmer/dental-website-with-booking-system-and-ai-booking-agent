"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import SmileAssessment from "../ui/SmileAssessment";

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
  { name: "Consultation", href: "/contact" },
];

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [isScrollingDown, setIsScrollingDown] = useState(false);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const updateScrollDirection = () => {
      const scrollY = window.scrollY;
      const direction = scrollY > lastScrollY ? true : false;
      if (direction !== isScrollingDown && (scrollY - lastScrollY > 10 || scrollY - lastScrollY < -10)) {
        setIsScrollingDown(direction);
      }
      // Show header immediately if near top
      if (scrollY < 50) {
        setIsScrollingDown(false);
      }
      lastScrollY = scrollY > 0 ? scrollY : 0;
    };

    window.addEventListener("scroll", updateScrollDirection);
    return () => window.removeEventListener("scroll", updateScrollDirection);
  }, [isScrollingDown]);

  return (
    <header className={`sticky top-0 z-50 bg-white border-b border-slate-100 transition-transform duration-300 ${isScrollingDown ? "-translate-y-full" : "translate-y-0"}`}>
      <nav className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="flex h-20 items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-cyan-500 text-slate-50 transition-colors group-hover:bg-cyan-600">
              <span className="text-base font-semibold tracking-tight">CF</span>
            </div>
            <div className="hidden sm:block">
              <p className="text-[15px] font-semibold text-blue-900 leading-tight tracking-tight">
                Culver City
              </p>
              <p className="text-[13px] text-cyan-600 tracking-wide">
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
                  className="flex items-center gap-1 px-4 py-2 text-[14px] font-medium text-blue-800 hover:text-cyan-600 transition-colors"
                >
                  {item.name}
                  {item.children && (
                    <svg
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${activeDropdown === item.name ? "rotate-180" : ""}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  )}
                </Link>

                {item.children && activeDropdown === item.name && (
                  <div className="absolute left-0 top-full z-50 pt-2">
                    <div className="w-56 rounded-2xl bg-white p-2 ring-1 ring-black/5">
                      {item.children.map((child) => (
                        <Link
                          key={child.name}
                          href={child.href}
                          className="block px-4 py-2.5 text-[14px] text-blue-700 hover:bg-cyan-50 hover:text-blue-900 rounded-xl transition-colors"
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

          <div className="flex items-center gap-3">
            <Link
              href="/book"
              className="hidden sm:inline-flex items-center justify-center rounded-full bg-blue-950 px-5 py-2.5 text-[14px] font-bold text-white hover:bg-blue-900 transition-colors"
            >
              Book Visit
            </Link>
            <div className="hidden md:block">
              <SmileAssessment />
            </div>

            <button
              type="button"
              className="lg:hidden rounded-xl p-2.5 text-blue-700 hover:bg-cyan-50 transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <span className="sr-only">Open main menu</span>
              {mobileMenuOpen ? (
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-cyan-200">
            <div className="space-y-1 py-6">
              {navigation.map((item) => (
                <div key={item.name}>
                  <Link
                    href={item.href}
                    className="block px-4 py-3 text-[15px] font-medium text-blue-800 hover:bg-cyan-50 rounded-xl transition-colors"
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
                          className="block px-4 py-2.5 text-[14px] text-cyan-600 hover:text-blue-800 transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          {child.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className="pt-4 px-4">
                <Link
                  href="/book"
                  className="block w-full text-center rounded-full bg-cyan-500 px-6 py-3.5 text-[15px] font-medium text-white hover:bg-cyan-600 transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Book Appointment
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
