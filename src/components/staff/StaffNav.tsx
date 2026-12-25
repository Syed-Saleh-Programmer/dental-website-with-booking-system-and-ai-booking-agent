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
  ExternalLink,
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
        icon: <Home className="h-4 w-4" />,
      },
      {
        href: "/staff/appointments",
        label: "Appointments",
        icon: <Calendar className="h-4 w-4" />,
      },
      {
        href: "/staff/calendar",
        label: "Calendar",
        icon: <CalendarDays className="h-4 w-4" />,
      },
      {
        href: "/staff/reviews",
        label: "Review Queue",
        icon: <CheckCircle2 className="h-4 w-4" />,
      },
    ],
  },
  {
    label: "Clinic",
    items: [
      {
        href: "/staff/patients",
        label: "Patients",
        icon: <Users className="h-4 w-4" />,
      },
      {
        href: "/staff/inbox",
        label: "Inbox & Waitlist",
        icon: <Inbox className="h-4 w-4" />,
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        href: "/staff/knowledge",
        label: "AI Knowledge Base",
        icon: <BookOpen className="h-4 w-4" />,
      },
      {
        href: "/staff/settings",
        label: "Settings & Team",
        icon: <Settings className="h-4 w-4" />,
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
    <div className="flex h-full flex-col bg-white border-r border-slate-200 text-slate-900">
      {/* Minimalist Workspace Header */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-2.5 border-b border-slate-200 px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0055D4] text-xs font-bold text-white">
            CF
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold tracking-tight text-slate-900">
              {clinicName}
            </p>
            <p className="text-[11px] text-slate-500 leading-none mt-0.5">
              Clinic Workspace
            </p>
          </div>
        </div>
      </div>

      {/* Categorized Linear-style Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.label}
            </p>
            <div className="space-y-0.5">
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
                    className={`group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
                      active
                        ? "bg-slate-100 font-semibold text-slate-950"
                        : "font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#0055D4]"
                      />
                    )}
                    <span
                      className={
                        active
                          ? "text-[#0055D4]"
                          : "text-slate-400 group-hover:text-slate-700"
                      }
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Clean Account Footer */}
      <div className="shrink-0 border-t border-slate-200 p-3 space-y-2.5 bg-slate-50/60">
        <div className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 text-[11px] font-bold text-white">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p
                className="truncate text-xs font-semibold text-slate-900"
                title={email}
              >
                {email}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  {role}
                </span>
                <span className="text-slate-300">&middot;</span>
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wide ${
                    aal === "aal2" ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {aal === "aal2" ? "MFA Verified" : "AAL1"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            <span>Public Site</span>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{signingOut ? "..." : "Sign out"}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex bg-[#F8FAFC] text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block lg:w-[244px] lg:shrink-0 lg:h-full">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Right Main Panel */}
      <div className="flex-1 min-w-0 flex flex-col lg:h-full lg:overflow-y-auto">
        <header className="sticky top-0 z-30 shrink-0 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center">
          <div className="mx-auto w-full max-w-[1360px] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>

              <span className="hidden lg:inline-block text-sm font-semibold text-slate-900 shrink-0">
                {getPageTitle(pathname)}
              </span>

              <span className="hidden lg:inline-block h-4 w-px bg-slate-200" />

              <form
                onSubmit={handleQuickSearchSubmit}
                className="relative hidden sm:block w-full max-w-sm"
              >
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Search bookings, patient, or code..."
                  aria-label="Search bookings, patient, or confirmation code"
                  className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:border-[#0055D4] focus:outline-none focus:ring-2 focus:ring-[#0055D4]/15"
                />
              </form>

              <div className="sm:hidden flex items-center gap-2 text-sm font-semibold text-slate-900 truncate">
                {getPageTitle(pathname)}
              </div>
            </div>

            {/* Right Utility Controls */}
            <div className="flex items-center gap-2.5 shrink-0">
              <span
                className="hidden xl:inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600"
                title={`Clinic Timezone: ${timezone}`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {timezone}
              </span>

              <Link
                href="/staff/reviews"
                title="Review Queue"
                aria-label="Open Review Queue"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <Bell className="h-4 w-4" />
              </Link>

              <Link
                href="/staff/appointments?new=1"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0055D4] px-3.5 text-xs font-semibold text-white transition hover:bg-[#0044AD]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Booking</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="mx-auto max-w-[1360px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
