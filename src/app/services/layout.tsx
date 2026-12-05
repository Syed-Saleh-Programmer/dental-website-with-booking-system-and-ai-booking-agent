import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Our Services",
  description:
    "Comprehensive dental services including cosmetic dentistry, general dentistry, TMJ treatment, and advanced technology at Culver City Family Dental Center.",
};

export default function ServicesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
