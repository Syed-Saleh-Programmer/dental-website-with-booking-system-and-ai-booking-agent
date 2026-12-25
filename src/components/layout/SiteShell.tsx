"use client";

import { usePathname } from "next/navigation";
import ClinicChatWidget from "@/components/chat/ClinicChatWidget";
import SmoothScrollProvider from "@/components/motion/SmoothScrollProvider";
import { MotionProvider } from "@/components/motion/MotionParallax";

export default function SiteShell({
  header,
  footer,
  backToTop,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  backToTop: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isStaffRoute = pathname.startsWith("/staff");

  if (isStaffRoute) {
    return <main className="flex-1 min-h-screen">{children}</main>;
  }

  return (
    <MotionProvider>
      <SmoothScrollProvider>
        {header}
        <main className="flex-1">{children}</main>
        {footer}
        {backToTop}
        <ClinicChatWidget />
      </SmoothScrollProvider>
    </MotionProvider>
  );
}
