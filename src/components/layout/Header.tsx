"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useScroll, useMotionValueEvent } from "motion/react";
import { ChevronDown, Menu, Phone, X } from "lucide-react";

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
  { name: "Practice", href: "/about" },
  { name: "Manage Visit", href: "/booking/manage" },
  { name: "Contact", href: "/contact" },
];

export default function Header({
  phone,
}: {
  phone?: string;
  address?: string;
  publicHours?: Array<{ _key?: string; label: string; hours: string }>;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [isHidden, setIsHidden] = useState(false);
  const lastScrollY = useRef(0);

  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    const prev = lastScrollY.current;
    const diff = latest - prev;

    if (latest <= 64) {
      if (isHidden) setIsHidden(false);
    } else if (diff > 6 && !mobileMenuOpen) {
      if (!isHidden) setIsHidden(true);
    } else if (diff < -6) {
      if (isHidden) setIsHidden(false);
    }

    lastScrollY.current = latest;
  });

  const displayPhone = phone || "(310) 642-5999";
  const telHref = `tel:${displayPhone.replace(/[^+\d]/g, "")}`;

  return (
    <header
      className={`sticky top-0 z-50 bg-white border-b border-slate-200 transition-transform duration-300 ease-out will-change-transform ${
        isHidden ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12"
      >
        <div className="flex h-[72px] items-center justify-between gap-6">
          {/* High-Contrast Editorial Wordmark */}
          <Link href="/" className="flex flex-col shrink-0 group">
            <span className="font-display font-extrabold uppercase text-xl tracking-tight text-[#041434] leading-none">
              Ferrari Dental
            </span>
            <span className="text-[11px] font-semibold tracking-wider uppercase text-[#0055D4] mt-1">
              Culver City · DDS
            </span>
          </Link>

          {/* Desktop Navigation */}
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
                  className="flex items-center gap-1 px-3.5 py-2 text-[13px] font-semibold text-[#041434] hover:text-[#0055D4] transition-colors"
                >
                  {item.name}
                  {item.children && (
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#0055D4] transition-transform duration-200 ${
                        activeDropdown === item.name ? "rotate-180" : ""
                      }`}
                    />
                  )}
                </Link>

                {item.children && activeDropdown === item.name && (
                  <div className="absolute left-0 top-full z-50 pt-1.5">
                    <div className="w-56 rounded-xl bg-white p-1.5 border border-slate-200 shadow-md">
                      {item.children.map((child) => (
                        <Link
                          key={child.name}
                          href={child.href}
                          className="block px-3.5 py-2 text-[13px] font-semibold text-[#041434] hover:bg-[#EFF6FF] hover:text-[#0055D4] rounded-lg transition-colors"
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

          {/* Right Actions */}
          <div className="flex items-center gap-5 shrink-0">
            <a
              href={telHref}
              className="hidden xl:inline-flex items-center gap-2 text-[13px] font-semibold text-[#041434] hover:text-[#0055D4] transition-colors"
            >
              <Phone className="h-3.5 w-3.5 text-[#0055D4]" />
              <span>{displayPhone}</span>
            </a>

            <Link
              href="/book"
              className="hidden sm:inline-flex h-10 items-center justify-center rounded-full bg-[#38BDF8] px-6 text-[13px] font-bold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
            >
              Book Visit
            </Link>

            <button
              type="button"
              className="lg:hidden rounded-lg p-2 text-[#041434] hover:bg-slate-100 transition-colors"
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
          <div className="lg:hidden border-t border-slate-200 py-4 space-y-1">
            {navigation.map((item) => (
              <div key={item.name}>
                <Link
                  href={item.href}
                  className="block px-3 py-2 text-[15px] font-semibold text-[#041434] hover:bg-[#EFF6FF] rounded-lg transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.name}
                </Link>
                {item.children && (
                  <div className="pl-5 py-1 space-y-0.5">
                    {item.children.map((child) => (
                      <Link
                        key={child.name}
                        href={child.href}
                        className="block px-3 py-1.5 text-[13px] font-medium text-[#334155] hover:text-[#0055D4] transition-colors"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {child.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div className="pt-3 px-3 space-y-2">
              <Link
                href="/book"
                className="block w-full text-center rounded-full bg-[#38BDF8] px-5 py-2.5 text-sm font-bold text-[#041434] hover:bg-[#7DD3FC] transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Book Visit
              </Link>
              <a
                href={telHref}
                className="block w-full text-center rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-[#041434] hover:bg-slate-50 transition-colors"
              >
                Call {displayPhone}
              </a>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
