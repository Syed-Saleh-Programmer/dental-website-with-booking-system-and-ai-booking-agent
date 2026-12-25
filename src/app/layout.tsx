import type { Metadata } from "next";
import { Inter, Barlow_Condensed } from "next/font/google";
import { draftMode } from "next/headers";
import { VisualEditing } from "next-sanity/visual-editing";
import Layout from "@/components/layout/Layout";
import { isSanityConfigured } from "@/sanity/env";
import { SanityLive } from "@/sanity/lib/live";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans-main",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-display-condensed",
  subsets: ["latin"],
  display: "swap",
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://drcrisferrari.com"
  ),
  title: {
    default: "Culver City Family Dental Center | Dr. Cristiana Ferrari, DDS",
    template: "%s | Culver City Family Dental Center",
  },
  description:
    "New patient dental care in Culver City, CA. Dr. Cristiana Ferrari offers family dentistry, cosmetic dentistry, Invisalign, veneers, whitening, and emergency dental care. Same-day appointments available. ¡Se Habla Español!",
  keywords: [
    "dentist Culver City",
    "family dentist Culver City",
    "cosmetic dentist Los Angeles",
    "Invisalign Culver City",
    "porcelain veneers",
    "teeth whitening",
    "TMJ treatment",
    "emergency dentist Culver City",
    "Dr. Ferrari dentist",
    "family dental center",
    "sedation dentistry",
    "new patient dentist Culver City",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://drcrisferrari.com",
    siteName: "Culver City Family Dental Center",
    title: "Culver City Family Dental Center | Dr. Cristiana Ferrari, DDS",
    description:
      "Exceptional general and cosmetic dentistry in Culver City, CA. Over 20 years of experience.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Culver City Family Dental Center | Dr. Cristiana Ferrari, DDS",
    description:
      "Exceptional general and cosmetic dentistry in Culver City, CA.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "https://drcrisferrari.com",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const isDraftMode = (await draftMode()).isEnabled;

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${barlowCondensed.variable} h-full antialiased`}
    >
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </head>
      <body className="min-h-full flex flex-col bg-slate-50">
        <Layout>{children}</Layout>
        {isSanityConfigured && <SanityLive />}
        {isSanityConfigured && isDraftMode && <VisualEditing />}
      </body>
    </html>
  );
}
