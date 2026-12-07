import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import StaffNav from "@/components/staff/StaffNav";
import { getStaffSessionContext } from "@/lib/server/staff/auth";

export const dynamic = "force-dynamic";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-portal-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-portal-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Booking Admin Portal",
  robots: { index: false, follow: false },
};

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getStaffSessionContext();
  const fontWrapperClass = `${jakarta.variable} ${jetbrainsMono.variable} font-[family-name:var(--font-portal-sans)] text-slate-900 antialiased`;

  if (!session) {
    return (
      <div className={`${fontWrapperClass} min-h-screen bg-[#F4F7F6]`}>
        {children}
      </div>
    );
  }

  return (
    <div className={fontWrapperClass}>
      <StaffNav
        email={session.ctx.email}
        role={session.ctx.role}
        aal={session.ctx.aal}
        clinicName={session.ctx.clinicName}
        timezone={session.ctx.timezone}
      >
        {children}
      </StaffNav>
    </div>
  );
}
