"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  Bell,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Home,
  Inbox,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Users,
} from "lucide-react";
import type { StaffRole } from "@/lib/server/staff/auth";

interface NavGroup {
  label: string;
  items: Array<{
    href: string;
    label: string;
    icon: React.ReactNode;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Operations",
    items: [
      {
        href: "/staff",
        label: "Overview",
        icon: <Home className="h-[18px] w-[18px]" />,
      },
      {
        href: "/staff/appointments",
        label: "Appointments",
        icon: <Calendar className="h-[18px] w-[18px]" />,
      },
      {
        href: "/staff/calendar",
        label: "Calendar",
        icon: <CalendarDays className="h-[18px] w-[18px]" />,
      },
      {
        href: "/staff/reviews",
        label: "Review Queue",
        icon: <CheckCircle2 className="h-[18px] w-[18px]" />,
      },
    ],
  },
  {
    label: "Clinic",
    items: [
      {
        href: "/staff/patients",
        label: "Patients",
        icon: <Users className="h-[18px] w-[18px]" />,
      },
      {
        href: "/staff/inbox",
        label: "Inbox & Waitlist",
        icon: <Inbox className="h-[18px] w-[18px]" />,
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        href: "/staff/knowledge",
        label: "AI Knowledge Base",
        icon: <BookOpen className="h-[18px] w-[18px]" />,
      },
      {
        href: "/staff/settings",
        label: "Settings & Team",
        icon: <Settings className="h-[18px] w-[18px]" />,
      },
    ],
  },
];

function getPageTitle(pathname: string): string {
  if (pathname === "/staff") return "Overview";
  if (pathname.startsWith("/staff/appointments/")) return "Appointment Detail";
  if (pathname.startsWith("/staff/appointments")) return "Appointments";
  if (pathname.startsWith("/staff/calendar")) return "Calendar";
  if (pathname.startsWith("/staff/reviews")) return "Review Queue";
  if (pathname.startsWith("/staff/patients")) return "Patients";
  if (pathname.startsWith("/staff/inbox")) return "Inbox & Waitlist";
  if (pathname.startsWith("/staff/knowledge")) return "AI Knowledge Base";
  if (pathname.startsWith("/staff/settings")) return "Settings & Team";
  return "Portal";
}

function getInitials(email: string): string {
  const local = email.split("@")[0] ?? "ST";
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return local.slice(0, 2).toUpperCase();
}

export default function StaffNav({
  email,
  role,
  aal,
  clinicName,
  timezone,
  children,
}: {
  email: string;
  role: StaffRole;
  aal: "aal1" | "aal2";
  clinicName: string;
  timezone: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/staff/auth/logout", { method: "POST" });
      router.push("/staff/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function handleQuickSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const term = quickSearch.trim();
    if (!term) {
      router.push("/staff/appointments");
      return;
    }
    router.push(`/staff/appointments?q=${encodeURIComponent(term)}`);
  }

  const initials = getInitials(email);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F4C3A] text-emerald-50">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-sm font-bold text-white ring-1 ring-white/20">
          CF
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-tight text-white">
            {clinicName}
          </p>
          <p className="text-xs font-medium text-emerald-200/80">
            Clinic Operations
          </p>
        </div>
      </div>

      {/* Categorized navigation */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-200/60">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const active =
                  item.href === "/staff"
                    ? pathname === "/staff"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                      active
                        ? "bg-white/16 text-white shadow-xs ring-1 ring-white/15"
                        : "text-emerald-100/80 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={
                          active
                            ? "text-white"
                            : "text-emerald-200/70 group-hover:text-white"
                        }
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full bg-white"
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom account block with generous bottom clearance */}
      <div className="shrink-0 border-t border-white/10 px-3.5 pt-3.5 pb-6 space-y-3">
        <div className="rounded-xl bg-black/20 p-3 ring-1 ring-white/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p
              className="truncate text-xs font-semibold text-white"
              title={email}
            >
              {email}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
                {role}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                  aal === "aal2"
                    ? "bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/30"
                    : "bg-amber-400/20 text-amber-100 ring-1 ring-amber-300/30"
                }`}
              >
                {aal === "aal2" ? "MFA" : "AAL1"}
              </span>
            </div>
            <Link
              href="/"
              className="text-xs font-medium text-emerald-200 hover:text-white underline-offset-2 hover:underline"
            >
              Public Site
            </Link>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0F4C3A] shadow-xs transition-colors hover:bg-emerald-50 disabled:opacity-60 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex bg-[#F4F7F6] text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block lg:w-[252px] lg:shrink-0 lg:h-full">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Right Main Panel (independently scrollable on desktop) */}
      <div className="flex-1 min-w-0 flex flex-col lg:h-full lg:overflow-y-auto">
        <header className="sticky top-0 z-30 shrink-0 bg-[#F4F7F6]/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3">
          <div className="mx-auto max-w-[1320px] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 shadow-xs"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>

              <form
                onSubmit={handleQuickSearchSubmit}
                className="relative hidden sm:block w-full max-w-sm"
              >
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Search bookings, patient, or code..."
                  aria-label="Search bookings, patient, or confirmation code"
                  className="h-10 w-full rounded-full border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-[#135D47] focus:outline-none focus:ring-2 focus:ring-[#135D47]/15"
                />
              </form>

              <div className="sm:hidden flex items-center gap-2 text-sm font-bold text-slate-900 truncate">
                {getPageTitle(pathname)}
              </div>
            </div>

            {/* Right Action Capsule */}
            <div className="flex items-center gap-2.5 shrink-0">
              <span
                className="hidden xl:inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs"
                title={`Clinic Timezone: ${timezone}`}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {timezone}
              </span>

              <div className="flex items-center gap-1.5 rounded-full bg-[#0F4C3A] p-1.5 pl-2.5 text-white shadow-sm">
                <Link
                  href="/staff/appointments?new=1"
                  className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-emerald-200/50 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Booking</span>
                </Link>

                <Link
                  href="/staff/reviews"
                  title="Review Queue"
                  aria-label="Open Review Queue"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-emerald-100 transition hover:bg-white/15 hover:text-white"
                >
                  <Bell className="h-[18px] w-[18px]" />
                </Link>

                <Link
                  href="/staff/settings"
                  title={email}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-xs font-bold text-[#0F4C3A] shadow-2xs transition hover:bg-emerald-50"
                >
                  {initials}
                </Link>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="mx-auto max-w-[1320px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
